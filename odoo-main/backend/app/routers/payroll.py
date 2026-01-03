from fastapi import APIRouter, HTTPException, status, Depends, Query
from typing import List, Optional
from datetime import datetime
from app.models.payroll import (
    PayrollCreate,
    PayrollResponse,
    PayrollUpdate,
    PayrollStatus
)
from app.models.auth import TokenData
from app.models.attendance import AttendanceStatus
from app.utils.dependencies import get_current_active_user, require_admin, check_employee_access
from app.pymongo_database import get_database
from bson import ObjectId

router = APIRouter(prefix="/payroll", tags=["Payroll Management"])

@router.post("/generate/{employee_id}", response_model=PayrollResponse, status_code=status.HTTP_201_CREATED)
async def generate_payroll(
    employee_id: str,
    month: int = Query(ge=1, le=12),
    year: int = Query(ge=2020),
    current_user: TokenData = Depends(require_admin)
):
    """
    Generate payroll for an employee for a specific month (Admin/HR only)
    
    Auto-calculates based on:
    - Employee's salary structure
    - Attendance records for the month
    - Leave records
    """
    db = get_database()
    payroll_collection = db["payroll"]
    users_collection = db["users"]
    attendance_collection = db["attendance"]
    
    # Check if payroll already exists for this month
    existing = payroll_collection.find_one({
        "employee_id": employee_id,
        "month": month,
        "year": year
    })
    
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Payroll already exists for this month"
        )
    
    # Get employee
    user = users_collection.find_one({"job_details.employee_id": employee_id})
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee not found"
        )
    
    # Get salary structure
    salary_structure = user.get("salary_structure")
    
    if not salary_structure:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Employee has no salary structure defined"
        )
    
    # Calculate date range for the month
    from datetime import timedelta
    start_date = datetime(year, month, 1)
    if month == 12:
        end_date = datetime(year + 1, 1, 1) - timedelta(seconds=1)
    else:
        end_date = datetime(year, month + 1, 1) - timedelta(seconds=1)
    
    # Get attendance records for the month
    attendance_records = list(attendance_collection.find({
        "employee_id": employee_id,
        "date": {"$gte": start_date, "$lte": end_date}
    }))
    
    # Calculate working days (assuming 22 working days in a month)
    working_days = 22
    present_days = len([r for r in attendance_records if r["status"] == AttendanceStatus.PRESENT])
    half_days = len([r for r in attendance_records if r["status"] == AttendanceStatus.HALF_DAY])
    leave_days = len([r for r in attendance_records if r["status"] == AttendanceStatus.LEAVE])
    absent_days = working_days - present_days - half_days - leave_days
    
    # Calculate effective days (half day = 0.5)
    effective_days = present_days + (half_days * 0.5) + leave_days
    
    # Calculate pro-rated salary based on attendance
    attendance_factor = effective_days / working_days if working_days > 0 else 1
    
    basic_salary = salary_structure.get("basic_salary", 0) * attendance_factor
    hra = salary_structure.get("hra", 0) * attendance_factor
    da = salary_structure.get("da", 0) * attendance_factor
    ta = salary_structure.get("ta", 0) * attendance_factor
    special_allowance = salary_structure.get("special_allowance", 0) * attendance_factor
    
    gross_salary = basic_salary + hra + da + ta + special_allowance
    
    # Deductions
    pf = salary_structure.get("pf", 0)
    tax = salary_structure.get("tax", 0)
    other_deductions = 0
    total_deductions = pf + tax + other_deductions
    
    net_salary = gross_salary - total_deductions
    
    # Create payroll document
    payroll_doc = {
        "employee_id": employee_id,
        "month": month,
        "year": year,
        "basic_salary": round(basic_salary, 2),
        "hra": round(hra, 2),
        "da": round(da, 2),
        "ta": round(ta, 2),
        "special_allowance": round(special_allowance, 2),
        "gross_salary": round(gross_salary, 2),
        "pf": round(pf, 2),
        "tax": round(tax, 2),
        "other_deductions": round(other_deductions, 2),
        "total_deductions": round(total_deductions, 2),
        "net_salary": round(net_salary, 2),
        "working_days": working_days,
        "present_days": present_days + half_days + leave_days,
        "leave_days": leave_days,
        "absent_days": absent_days,
        "status": PayrollStatus.DRAFT,
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow(),
        "processed_by": current_user.employee_id,
        "processed_on": None,
        "payment_date": None,
        "remarks": None
    }
    
    result = payroll_collection.insert_one(payroll_doc)
    
    payroll = payroll_collection.find_one({"_id": result.inserted_id})
    employee_name = f"{user['personal_details']['first_name']} {user['personal_details']['last_name']}"
    designation = user['job_details'].get('designation', '')
    
    return _format_payroll_response(payroll, employee_name, designation)

@router.get("/my-payroll", response_model=List[PayrollResponse])
async def get_my_payroll(
    year: Optional[int] = None,
    current_user: TokenData = Depends(get_current_active_user)
):
    """
    Get current user's payroll records (Read-only for employees)
    
    - **year**: Filter by year (defaults to current year)
    """
    db = get_database()
    payroll_collection = db["payroll"]
    users_collection = db["users"]
    
    if not year:
        year = datetime.utcnow().year
    
    query = {
        "employee_id": current_user.employee_id,
        "year": year
    }
    
    payrolls = list(payroll_collection.find(query).sort([("year", -1), ("month", -1)]))
    
    # Get employee details
    user = users_collection.find_one({"job_details.employee_id": current_user.employee_id})
    employee_name = f"{user['personal_details']['first_name']} {user['personal_details']['last_name']}" if user else None
    designation = user['job_details'].get('designation', '') if user else None
    
    return [_format_payroll_response(p, employee_name, designation) for p in payrolls]

@router.get("/employee/{employee_id}", response_model=List[PayrollResponse])
async def get_employee_payroll(
    employee_id: str,
    year: Optional[int] = None,
    current_user: TokenData = Depends(get_current_active_user)
):
    """
    Get employee payroll records
    
    - Employees can only view their own payroll
    - Admin/HR can view any employee's payroll
    """
    if not check_employee_access(employee_id, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    db = get_database()
    payroll_collection = db["payroll"]
    users_collection = db["users"]
    
    if not year:
        year = datetime.utcnow().year
    
    query = {
        "employee_id": employee_id,
        "year": year
    }
    
    payrolls = list(payroll_collection.find(query).sort([("year", -1), ("month", -1)]))
    
    # Get employee details
    user = users_collection.find_one({"job_details.employee_id": employee_id})
    employee_name = f"{user['personal_details']['first_name']} {user['personal_details']['last_name']}" if user else None
    designation = user['job_details'].get('designation', '') if user else None
    
    return [_format_payroll_response(p, employee_name, designation) for p in payrolls]

@router.get("/all", response_model=List[PayrollResponse])
async def get_all_payroll(
    month: Optional[int] = Query(default=None, ge=1, le=12),
    year: Optional[int] = Query(default=None, ge=2020),
    current_user: TokenData = Depends(require_admin)
):
    """Get all payroll records (Admin/HR only)"""
    db = get_database()
    payroll_collection = db["payroll"]
    users_collection = db["users"]
    
    if not year:
        year = datetime.utcnow().year
    if not month:
        month = datetime.utcnow().month
    
    query = {
        "month": month,
        "year": year
    }
    
    payrolls = list(payroll_collection.find(query).sort("employee_id", 1))
    
    # Enrich with employee details
    result = []
    for payroll in payrolls:
        user = users_collection.find_one({"job_details.employee_id": payroll["employee_id"]})
        employee_name = f"{user['personal_details']['first_name']} {user['personal_details']['last_name']}" if user else None
        designation = user['job_details'].get('designation', '') if user else None
        result.append(_format_payroll_response(payroll, employee_name, designation))
    
    return result

@router.put("/{payroll_id}", response_model=PayrollResponse)
async def update_payroll(
    payroll_id: str,
    update_data: PayrollUpdate,
    current_user: TokenData = Depends(require_admin)
):
    """
    Update payroll record (Admin/HR only)
    
    Can update salary components, deductions, and status
    """
    db = get_database()
    payroll_collection = db["payroll"]
    users_collection = db["users"]
    
    try:
        payroll_obj_id = ObjectId(payroll_id)
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid payroll ID"
        )
    
    payroll = payroll_collection.find_one({"_id": payroll_obj_id})
    
    if not payroll:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payroll record not found"
        )
    
    # Build update document
    update_doc = {}
    
    if update_data.basic_salary is not None:
        update_doc["basic_salary"] = update_data.basic_salary
    if update_data.hra is not None:
        update_doc["hra"] = update_data.hra
    if update_data.da is not None:
        update_doc["da"] = update_data.da
    if update_data.ta is not None:
        update_doc["ta"] = update_data.ta
    if update_data.special_allowance is not None:
        update_doc["special_allowance"] = update_data.special_allowance
    if update_data.pf is not None:
        update_doc["pf"] = update_data.pf
    if update_data.tax is not None:
        update_doc["tax"] = update_data.tax
    if update_data.other_deductions is not None:
        update_doc["other_deductions"] = update_data.other_deductions
    
    # Recalculate totals if any component changed
    if any(key in update_doc for key in ["basic_salary", "hra", "da", "ta", "special_allowance"]):
        gross = (
            update_doc.get("basic_salary", payroll["basic_salary"]) +
            update_doc.get("hra", payroll["hra"]) +
            update_doc.get("da", payroll["da"]) +
            update_doc.get("ta", payroll["ta"]) +
            update_doc.get("special_allowance", payroll["special_allowance"])
        )
        update_doc["gross_salary"] = round(gross, 2)
    
    if any(key in update_doc for key in ["pf", "tax", "other_deductions", "gross_salary"]):
        gross_salary = update_doc.get("gross_salary", payroll["gross_salary"])
        total_deductions = (
            update_doc.get("pf", payroll["pf"]) +
            update_doc.get("tax", payroll["tax"]) +
            update_doc.get("other_deductions", payroll["other_deductions"])
        )
        update_doc["total_deductions"] = round(total_deductions, 2)
        update_doc["net_salary"] = round(gross_salary - total_deductions, 2)
    
    if update_data.status is not None:
        update_doc["status"] = update_data.status
        if update_data.status == PayrollStatus.PROCESSED:
            update_doc["processed_by"] = current_user.employee_id
            update_doc["processed_on"] = datetime.utcnow()
        elif update_data.status == PayrollStatus.PAID:
            update_doc["payment_date"] = datetime.utcnow()
    
    if update_data.remarks is not None:
        update_doc["remarks"] = update_data.remarks
    
    if not update_doc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields to update"
        )
    
    update_doc["updated_at"] = datetime.utcnow()
    
    # Update payroll
    payroll_collection.update_one(
        {"_id": payroll_obj_id},
        {"$set": update_doc}
    )
    
    # Get updated payroll
    updated_payroll = payroll_collection.find_one({"_id": payroll_obj_id})
    
    # Get employee details
    user = users_collection.find_one({"job_details.employee_id": updated_payroll["employee_id"]})
    employee_name = f"{user['personal_details']['first_name']} {user['personal_details']['last_name']}" if user else None
    designation = user['job_details'].get('designation', '') if user else None
    
    return _format_payroll_response(updated_payroll, employee_name, designation)

@router.get("/{payroll_id}", response_model=PayrollResponse)
async def get_payroll(
    payroll_id: str,
    current_user: TokenData = Depends(get_current_active_user)
):
    """Get specific payroll record"""
    db = get_database()
    payroll_collection = db["payroll"]
    users_collection = db["users"]
    
    try:
        payroll_obj_id = ObjectId(payroll_id)
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid payroll ID"
        )
    
    payroll = payroll_collection.find_one({"_id": payroll_obj_id})
    
    if not payroll:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payroll record not found"
        )
    
    # Check access
    if not check_employee_access(payroll["employee_id"], current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    # Get employee details
    user = users_collection.find_one({"job_details.employee_id": payroll["employee_id"]})
    employee_name = f"{user['personal_details']['first_name']} {user['personal_details']['last_name']}" if user else None
    designation = user['job_details'].get('designation', '') if user else None
    
    return _format_payroll_response(payroll, employee_name, designation)

def _format_payroll_response(payroll: dict, employee_name: Optional[str] = None, designation: Optional[str] = None) -> PayrollResponse:
    """Helper function to format payroll response"""
    return PayrollResponse(
        id=str(payroll["_id"]),
        employee_id=payroll["employee_id"],
        employee_name=employee_name,
        designation=designation,
        month=payroll["month"],
        year=payroll["year"],
        basic_salary=payroll["basic_salary"],
        hra=payroll["hra"],
        da=payroll["da"],
        ta=payroll["ta"],
        special_allowance=payroll["special_allowance"],
        gross_salary=payroll["gross_salary"],
        pf=payroll["pf"],
        tax=payroll["tax"],
        other_deductions=payroll["other_deductions"],
        total_deductions=payroll["total_deductions"],
        net_salary=payroll["net_salary"],
        working_days=payroll["working_days"],
        present_days=payroll["present_days"],
        leave_days=payroll["leave_days"],
        absent_days=payroll["absent_days"],
        status=payroll["status"],
        payment_date=payroll.get("payment_date")
    )
