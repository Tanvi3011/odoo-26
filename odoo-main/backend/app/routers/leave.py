from fastapi import APIRouter, HTTPException, status, Depends
from typing import List, Optional
from datetime import datetime, timedelta
from app.models.leave import (
    LeaveCreate,
    LeaveResponse,
    LeaveApproval,
    LeaveBalance,
    LeaveStatus,
    LeaveType
)
from app.models.auth import TokenData
from app.utils.dependencies import get_current_active_user, require_admin, check_employee_access
from app.utils.email import send_leave_status_email
from app.pymongo_database import get_database
from bson import ObjectId

router = APIRouter(prefix="/leave", tags=["Leave Management"])

@router.post("/apply", response_model=LeaveResponse, status_code=status.HTTP_201_CREATED)
async def apply_leave(
    leave_data: LeaveCreate,
    current_user: TokenData = Depends(get_current_active_user)
):
    """
    Apply for leave
    
    - **leave_type**: paid, sick, unpaid, casual, maternity, paternity
    - **start_date**: Leave start date
    - **end_date**: Leave end date
    - **reason**: Reason for leave
    """
    db = get_database()
    leaves_collection = db["leaves"]
    users_collection = db["users"]
    
    # Ensure employee is applying for themselves
    if leave_data.employee_id != current_user.employee_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Can only apply leave for yourself"
        )
    
    # Validate dates
    if leave_data.end_date < leave_data.start_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="End date must be after start date"
        )
    
    # Calculate total days
    total_days = (leave_data.end_date - leave_data.start_date).days + 1
    
    # Create leave document
    leave_doc = {
        "employee_id": leave_data.employee_id,
        "leave_type": leave_data.leave_type,
        "start_date": leave_data.start_date,
        "end_date": leave_data.end_date,
        "reason": leave_data.reason,
        "remarks": leave_data.remarks,
        "status": LeaveStatus.PENDING,
        "applied_on": datetime.utcnow(),
        "approved_by": None,
        "approved_on": None,
        "admin_comments": None,
        "total_days": total_days
    }
    
    result = leaves_collection.insert_one(leave_doc)
    
    # Get employee name
    user = users_collection.find_one({"job_details.employee_id": leave_data.employee_id})
    employee_name = f"{user['personal_details']['first_name']} {user['personal_details']['last_name']}" if user else None
    
    leave = leaves_collection.find_one({"_id": result.inserted_id})
    return _format_leave_response(leave, employee_name)

@router.get("/my-leaves", response_model=List[LeaveResponse])
async def get_my_leaves(
    status: Optional[LeaveStatus] = None,
    current_user: TokenData = Depends(get_current_active_user)
):
    """
    Get current user's leave requests
    
    - **status**: Filter by status (pending, approved, rejected, cancelled)
    """
    db = get_database()
    leaves_collection = db["leaves"]
    users_collection = db["users"]
    
    query = {"employee_id": current_user.employee_id}
    if status:
        query["status"] = status
    
    leaves = list(leaves_collection.find(query).sort("applied_on", -1))
    
    # Get employee name
    user = users_collection.find_one({"job_details.employee_id": current_user.employee_id})
    employee_name = f"{user['personal_details']['first_name']} {user['personal_details']['last_name']}" if user else None
    
    return [_format_leave_response(leave, employee_name) for leave in leaves]

@router.get("/employee/{employee_id}", response_model=List[LeaveResponse])
async def get_employee_leaves(
    employee_id: str,
    status: Optional[LeaveStatus] = None,
    current_user: TokenData = Depends(get_current_active_user)
):
    """
    Get employee leave requests
    
    - Employees can only view their own leaves
    - Admin/HR can view any employee's leaves
    """
    if not check_employee_access(employee_id, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    db = get_database()
    leaves_collection = db["leaves"]
    users_collection = db["users"]
    
    query = {"employee_id": employee_id}
    if status:
        query["status"] = status
    
    leaves = list(leaves_collection.find(query).sort("applied_on", -1))
    
    # Get employee name
    user = users_collection.find_one({"job_details.employee_id": employee_id})
    employee_name = f"{user['personal_details']['first_name']} {user['personal_details']['last_name']}" if user else None
    
    return [_format_leave_response(leave, employee_name) for leave in leaves]

@router.get("/pending", response_model=List[LeaveResponse])
async def get_pending_leaves(current_user: TokenData = Depends(require_admin)):
    """Get all pending leave requests (Admin/HR only)"""
    db = get_database()
    leaves_collection = db["leaves"]
    users_collection = db["users"]
    
    leaves = list(leaves_collection.find({"status": LeaveStatus.PENDING}).sort("applied_on", 1))
    
    # Enrich with employee names
    result = []
    for leave in leaves:
        user = users_collection.find_one({"job_details.employee_id": leave["employee_id"]})
        employee_name = f"{user['personal_details']['first_name']} {user['personal_details']['last_name']}" if user else None
        result.append(_format_leave_response(leave, employee_name))
    
    return result

@router.get("/all", response_model=List[LeaveResponse])
async def get_all_leaves(
    status: Optional[LeaveStatus] = None,
    current_user: TokenData = Depends(require_admin)
):
    """Get all leave requests (Admin/HR only)"""
    db = get_database()
    leaves_collection = db["leaves"]
    users_collection = db["users"]
    
    query = {}
    if status:
        query["status"] = status
    
    leaves = list(leaves_collection.find(query).sort("applied_on", -1))
    
    # Enrich with employee names
    result = []
    for leave in leaves:
        user = users_collection.find_one({"job_details.employee_id": leave["employee_id"]})
        employee_name = f"{user['personal_details']['first_name']} {user['personal_details']['last_name']}" if user else None
        result.append(_format_leave_response(leave, employee_name))
    
    return result

@router.put("/{leave_id}/approve", response_model=LeaveResponse)
async def approve_or_reject_leave(
    leave_id: str,
    approval_data: LeaveApproval,
    current_user: TokenData = Depends(require_admin)
):
    """
    Approve or reject leave request (Admin/HR only)
    
    - **status**: approved or rejected
    - **admin_comments**: Optional comments
    """
    db = get_database()
    leaves_collection = db["leaves"]
    users_collection = db["users"]
    attendance_collection = db["attendance"]
    
    # Validate leave_id
    try:
        leave_obj_id = ObjectId(leave_id)
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid leave ID"
        )
    
    # Find leave request
    leave = leaves_collection.find_one({"_id": leave_obj_id})
    
    if not leave:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave request not found"
        )
    
    if leave["status"] != LeaveStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Leave request is not pending"
        )
    
    # Validate status
    if approval_data.status not in [LeaveStatus.APPROVED, LeaveStatus.REJECTED]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Status must be 'approved' or 'rejected'"
        )
    
    # Update leave request
    update_doc = {
        "status": approval_data.status,
        "approved_by": current_user.employee_id,
        "approved_on": datetime.utcnow(),
        "admin_comments": approval_data.admin_comments
    }
    
    leaves_collection.update_one(
        {"_id": leave_obj_id},
        {"$set": update_doc}
    )
    
    # If approved, mark attendance as leave for those dates
    if approval_data.status == LeaveStatus.APPROVED:
        current_date = leave["start_date"]
        while current_date <= leave["end_date"]:
            attendance_collection.update_one(
                {
                    "employee_id": leave["employee_id"],
                    "date": current_date.replace(hour=0, minute=0, second=0, microsecond=0)
                },
                {
                    "$set": {
                        "status": "leave",
                        "updated_at": datetime.utcnow()
                    }
                },
                upsert=True
            )
            current_date += timedelta(days=1)
    
    # Send notification email
    user = users_collection.find_one({"job_details.employee_id": leave["employee_id"]})
    if user:
        try:
            send_leave_status_email(
                user["email"],
                leave["leave_type"],
                approval_data.status,
                approval_data.admin_comments
            )
        except Exception as e:
            print(f"Failed to send leave status email: {str(e)}")
    
    # Get employee name
    employee_name = f"{user['personal_details']['first_name']} {user['personal_details']['last_name']}" if user else None
    
    updated_leave = leaves_collection.find_one({"_id": leave_obj_id})
    return _format_leave_response(updated_leave, employee_name)

@router.get("/balance/{employee_id}", response_model=LeaveBalance)
async def get_leave_balance(
    employee_id: str,
    current_user: TokenData = Depends(get_current_active_user)
):
    """
    Get leave balance for an employee
    
    - Employees can only view their own balance
    - Admin/HR can view any employee's balance
    """
    if not check_employee_access(employee_id, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    db = get_database()
    leaves_collection = db["leaves"]
    users_collection = db["users"]
    
    # Get current year's leaves
    year_start = datetime(datetime.utcnow().year, 1, 1)
    year_end = datetime(datetime.utcnow().year, 12, 31, 23, 59, 59)
    
    leaves = list(leaves_collection.find({
        "employee_id": employee_id,
        "applied_on": {"$gte": year_start, "$lte": year_end}
    }))
    
    # Calculate balances (default annual limits)
    total_paid_leave = 15
    total_sick_leave = 10
    total_casual_leave = 7
    
    # Count approved leaves
    approved_leaves = [l for l in leaves if l["status"] == LeaveStatus.APPROVED]
    paid_taken = sum(l["total_days"] for l in approved_leaves if l["leave_type"] == LeaveType.PAID)
    sick_taken = sum(l["total_days"] for l in approved_leaves if l["leave_type"] == LeaveType.SICK)
    casual_taken = sum(l["total_days"] for l in approved_leaves if l["leave_type"] == LeaveType.CASUAL)
    
    total_taken = len(approved_leaves)
    pending_leaves = len([l for l in leaves if l["status"] == LeaveStatus.PENDING])
    
    # Get employee name
    user = users_collection.find_one({"job_details.employee_id": employee_id})
    employee_name = f"{user['personal_details']['first_name']} {user['personal_details']['last_name']}" if user else "Unknown"
    
    return LeaveBalance(
        employee_id=employee_id,
        employee_name=employee_name,
        paid_leave_balance=total_paid_leave - paid_taken,
        sick_leave_balance=total_sick_leave - sick_taken,
        casual_leave_balance=total_casual_leave - casual_taken,
        total_leaves_taken=total_taken,
        leaves_pending=pending_leaves
    )

@router.delete("/{leave_id}", response_model=dict)
async def cancel_leave(
    leave_id: str,
    current_user: TokenData = Depends(get_current_active_user)
):
    """Cancel a pending leave request"""
    db = get_database()
    leaves_collection = db["leaves"]
    
    try:
        leave_obj_id = ObjectId(leave_id)
    except:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid leave ID"
        )
    
    leave = leaves_collection.find_one({"_id": leave_obj_id})
    
    if not leave:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave request not found"
        )
    
    # Check if user owns this leave request
    if leave["employee_id"] != current_user.employee_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Can only cancel your own leave requests"
        )
    
    if leave["status"] != LeaveStatus.PENDING:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Can only cancel pending leave requests"
        )
    
    # Update status to cancelled
    leaves_collection.update_one(
        {"_id": leave_obj_id},
        {"$set": {"status": LeaveStatus.CANCELLED}}
    )
    
    return {"message": "Leave request cancelled successfully"}

def _format_leave_response(leave: dict, employee_name: Optional[str] = None) -> LeaveResponse:
    """Helper function to format leave response"""
    return LeaveResponse(
        id=str(leave["_id"]),
        employee_id=leave["employee_id"],
        employee_name=employee_name,
        leave_type=leave["leave_type"],
        start_date=leave["start_date"],
        end_date=leave["end_date"],
        reason=leave["reason"],
        remarks=leave.get("remarks"),
        status=leave["status"],
        applied_on=leave["applied_on"],
        approved_by=leave.get("approved_by"),
        approved_on=leave.get("approved_on"),
        admin_comments=leave.get("admin_comments"),
        total_days=leave["total_days"]
    )
