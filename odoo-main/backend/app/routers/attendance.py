from fastapi import APIRouter, HTTPException, status, Depends, Query
from typing import List, Optional
from datetime import datetime, timedelta
from app.models.attendance import (
    AttendanceCreate,
    AttendanceCheckIn,
    AttendanceCheckOut,
    AttendanceResponse,
    AttendanceSummary,
    AttendanceStatus
)
from app.models.auth import TokenData
from app.utils.dependencies import get_current_active_user, require_admin, check_employee_access
from app.pymongo_database import get_database
from bson import ObjectId

router = APIRouter(prefix="/attendance", tags=["Attendance Management"])

@router.post("/check-in", response_model=AttendanceResponse)
async def check_in(current_user: TokenData = Depends(get_current_active_user)):
    """
    Check in for attendance
    
    Creates or updates today's attendance record with check-in time
    """
    db = get_database()
    attendance_collection = db["attendance"]
    users_collection = db["users"]
    
    # Get today's date (start of day)
    today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    employee_id = current_user.employee_id
    
    # Check if already checked in today
    existing = attendance_collection.find_one({
        "employee_id": employee_id,
        "date": today
    })
    
    if existing and existing.get("check_in"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Already checked in today"
        )
    
    check_in_time = datetime.utcnow()
    
    if existing:
        # Update existing record
        attendance_collection.update_one(
            {"_id": existing["_id"]},
            {
                "$set": {
                    "check_in": check_in_time,
                    "status": AttendanceStatus.PRESENT,
                    "updated_at": datetime.utcnow()
                }
            }
        )
        record_id = existing["_id"]
    else:
        # Create new record
        attendance_doc = {
            "employee_id": employee_id,
            "date": today,
            "check_in": check_in_time,
            "check_out": None,
            "status": AttendanceStatus.PRESENT,
            "working_hours": None,
            "remarks": None,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        result = attendance_collection.insert_one(attendance_doc)
        record_id = result.inserted_id
    
    # Get employee name
    user = users_collection.find_one({"job_details.employee_id": employee_id})
    employee_name = f"{user['personal_details']['first_name']} {user['personal_details']['last_name']}" if user else None
    
    attendance = attendance_collection.find_one({"_id": record_id})
    return _format_attendance_response(attendance, employee_name)

@router.post("/check-out", response_model=AttendanceResponse)
async def check_out(current_user: TokenData = Depends(get_current_active_user)):
    """
    Check out from attendance
    
    Updates today's attendance record with check-out time and calculates working hours
    """
    db = get_database()
    attendance_collection = db["attendance"]
    users_collection = db["users"]
    
    today = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    employee_id = current_user.employee_id
    
    # Find today's attendance
    attendance = attendance_collection.find_one({
        "employee_id": employee_id,
        "date": today
    })
    
    if not attendance:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No check-in record found for today"
        )
    
    if not attendance.get("check_in"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Must check in before checking out"
        )
    
    if attendance.get("check_out"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Already checked out today"
        )
    
    check_out_time = datetime.utcnow()
    check_in_time = attendance["check_in"]
    
    # Calculate working hours
    time_diff = check_out_time - check_in_time
    working_hours = time_diff.total_seconds() / 3600  # Convert to hours
    
    # Determine status based on working hours
    if working_hours >= 8:
        final_status = AttendanceStatus.PRESENT
    elif working_hours >= 4:
        final_status = AttendanceStatus.HALF_DAY
    else:
        final_status = AttendanceStatus.HALF_DAY
    
    # Update record
    attendance_collection.update_one(
        {"_id": attendance["_id"]},
        {
            "$set": {
                "check_out": check_out_time,
                "working_hours": round(working_hours, 2),
                "status": final_status,
                "updated_at": datetime.utcnow()
            }
        }
    )
    
    # Get employee name
    user = users_collection.find_one({"job_details.employee_id": employee_id})
    employee_name = f"{user['personal_details']['first_name']} {user['personal_details']['last_name']}" if user else None
    
    updated_attendance = attendance_collection.find_one({"_id": attendance["_id"]})
    return _format_attendance_response(updated_attendance, employee_name)

@router.get("/my-attendance", response_model=List[AttendanceResponse])
async def get_my_attendance(
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    current_user: TokenData = Depends(get_current_active_user)
):
    """
    Get current user's attendance records
    
    - **start_date**: Filter from this date (optional)
    - **end_date**: Filter until this date (optional)
    """
    db = get_database()
    attendance_collection = db["attendance"]
    users_collection = db["users"]
    
    # Default to last 30 days if no dates provided
    if not end_date:
        end_date = datetime.utcnow()
    if not start_date:
        start_date = end_date - timedelta(days=30)
    
    query = {
        "employee_id": current_user.employee_id,
        "date": {
            "$gte": start_date.replace(hour=0, minute=0, second=0, microsecond=0),
            "$lte": end_date.replace(hour=23, minute=59, second=59, microsecond=999999)
        }
    }
    
    records = list(attendance_collection.find(query).sort("date", -1))
    
    # Get employee name
    user = users_collection.find_one({"job_details.employee_id": current_user.employee_id})
    employee_name = f"{user['personal_details']['first_name']} {user['personal_details']['last_name']}" if user else None
    
    return [_format_attendance_response(record, employee_name) for record in records]

@router.get("/employee/{employee_id}", response_model=List[AttendanceResponse])
async def get_employee_attendance(
    employee_id: str,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    current_user: TokenData = Depends(get_current_active_user)
):
    """
    Get employee attendance records
    
    - Employees can only view their own attendance
    - Admin/HR can view any employee's attendance
    """
    if not check_employee_access(employee_id, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    db = get_database()
    attendance_collection = db["attendance"]
    users_collection = db["users"]
    
    if not end_date:
        end_date = datetime.utcnow()
    if not start_date:
        start_date = end_date - timedelta(days=30)
    
    query = {
        "employee_id": employee_id,
        "date": {
            "$gte": start_date.replace(hour=0, minute=0, second=0, microsecond=0),
            "$lte": end_date.replace(hour=23, minute=59, second=59, microsecond=999999)
        }
    }
    
    records = list(attendance_collection.find(query).sort("date", -1))
    
    # Get employee name
    user = users_collection.find_one({"job_details.employee_id": employee_id})
    employee_name = f"{user['personal_details']['first_name']} {user['personal_details']['last_name']}" if user else None
    
    return [_format_attendance_response(record, employee_name) for record in records]

@router.get("/all", response_model=List[AttendanceResponse])
async def get_all_attendance(
    date: Optional[datetime] = None,
    current_user: TokenData = Depends(require_admin)
):
    """
    Get all employees' attendance for a specific date (Admin/HR only)
    
    Defaults to today if no date provided
    """
    db = get_database()
    attendance_collection = db["attendance"]
    users_collection = db["users"]
    
    if not date:
        date = datetime.utcnow()
    
    query_date = date.replace(hour=0, minute=0, second=0, microsecond=0)
    
    records = list(attendance_collection.find({"date": query_date}))
    
    # Enrich with employee names
    result = []
    for record in records:
        user = users_collection.find_one({"job_details.employee_id": record["employee_id"]})
        employee_name = f"{user['personal_details']['first_name']} {user['personal_details']['last_name']}" if user else None
        result.append(_format_attendance_response(record, employee_name))
    
    return result

@router.get("/summary/{employee_id}", response_model=AttendanceSummary)
async def get_attendance_summary(
    employee_id: str,
    month: int = Query(default=None, ge=1, le=12),
    year: int = Query(default=None, ge=2020),
    current_user: TokenData = Depends(get_current_active_user)
):
    """
    Get attendance summary for an employee
    
    - Defaults to current month if not specified
    """
    if not check_employee_access(employee_id, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    db = get_database()
    attendance_collection = db["attendance"]
    users_collection = db["users"]
    
    # Default to current month/year
    if not month:
        month = datetime.utcnow().month
    if not year:
        year = datetime.utcnow().year
    
    # Calculate date range for the month
    start_date = datetime(year, month, 1)
    if month == 12:
        end_date = datetime(year + 1, 1, 1) - timedelta(seconds=1)
    else:
        end_date = datetime(year, month + 1, 1) - timedelta(seconds=1)
    
    # Get all attendance records for the month
    records = list(attendance_collection.find({
        "employee_id": employee_id,
        "date": {"$gte": start_date, "$lte": end_date}
    }))
    
    # Calculate summary
    total_days = len(records)
    present_days = len([r for r in records if r["status"] == AttendanceStatus.PRESENT])
    absent_days = len([r for r in records if r["status"] == AttendanceStatus.ABSENT])
    half_days = len([r for r in records if r["status"] == AttendanceStatus.HALF_DAY])
    leave_days = len([r for r in records if r["status"] == AttendanceStatus.LEAVE])
    
    attendance_percentage = (present_days + (half_days * 0.5)) / total_days * 100 if total_days > 0 else 0
    
    # Get employee name
    user = users_collection.find_one({"job_details.employee_id": employee_id})
    employee_name = f"{user['personal_details']['first_name']} {user['personal_details']['last_name']}" if user else "Unknown"
    
    return AttendanceSummary(
        employee_id=employee_id,
        employee_name=employee_name,
        total_days=total_days,
        present_days=present_days,
        absent_days=absent_days,
        half_days=half_days,
        leave_days=leave_days,
        attendance_percentage=round(attendance_percentage, 2)
    )

def _format_attendance_response(record: dict, employee_name: Optional[str] = None) -> AttendanceResponse:
    """Helper function to format attendance response"""
    return AttendanceResponse(
        id=str(record["_id"]),
        employee_id=record["employee_id"],
        employee_name=employee_name,
        date=record["date"],
        status=record["status"],
        check_in=record.get("check_in"),
        check_out=record.get("check_out"),
        working_hours=record.get("working_hours"),
        remarks=record.get("remarks")
    )
