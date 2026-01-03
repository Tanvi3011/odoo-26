from fastapi import APIRouter, HTTPException, status, Depends
from typing import List
from app.models.user import UserResponse, UserUpdate, AdminUserUpdate
from app.models.auth import TokenData
from app.utils.dependencies import get_current_active_user, require_admin, check_employee_access
from app.pymongo_database import get_database
from datetime import datetime
from bson import ObjectId

router = APIRouter(prefix="/profile", tags=["Profile Management"])

@router.get("/me", response_model=UserResponse)
async def get_my_profile(current_user: TokenData = Depends(get_current_active_user)):
    """Get current user's profile"""
    db = get_database()
    users_collection = db["users"]
    
    user = users_collection.find_one({"email": current_user.email})
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return _format_user_response(user)

@router.get("/{employee_id}", response_model=UserResponse)
async def get_employee_profile(
    employee_id: str,
    current_user: TokenData = Depends(get_current_active_user)
):
    """
    Get employee profile by employee ID
    
    - Employees can only view their own profile
    - Admin/HR can view any profile
    """
    if not check_employee_access(employee_id, current_user):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied"
        )
    
    db = get_database()
    users_collection = db["users"]
    
    user = users_collection.find_one({"job_details.employee_id": employee_id})
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee not found"
        )
    
    return _format_user_response(user)

@router.put("/me", response_model=UserResponse)
async def update_my_profile(
    update_data: UserUpdate,
    current_user: TokenData = Depends(get_current_active_user)
):
    """
    Update current user's profile
    
    Employees can update:
    - Phone number
    - Address details
    - Profile picture
    - Emergency contact
    """
    db = get_database()
    users_collection = db["users"]
    
    # Build update document
    update_doc = {}
    if update_data.phone is not None:
        update_doc["personal_details.phone"] = update_data.phone
    if update_data.address is not None:
        update_doc["personal_details.address"] = update_data.address
    if update_data.city is not None:
        update_doc["personal_details.city"] = update_data.city
    if update_data.state is not None:
        update_doc["personal_details.state"] = update_data.state
    if update_data.pincode is not None:
        update_doc["personal_details.pincode"] = update_data.pincode
    if update_data.profile_picture is not None:
        update_doc["profile_picture"] = update_data.profile_picture
    if update_data.emergency_contact is not None:
        update_doc["personal_details.emergency_contact"] = update_data.emergency_contact
    
    if not update_doc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields to update"
        )
    
    update_doc["updated_at"] = datetime.utcnow()
    
    # Update user
    result = users_collection.update_one(
        {"email": current_user.email},
        {"$set": update_doc}
    )
    
    if result.modified_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found or no changes made"
        )
    
    # Return updated profile
    user = users_collection.find_one({"email": current_user.email})
    return _format_user_response(user)

@router.put("/{employee_id}", response_model=UserResponse)
async def update_employee_profile(
    employee_id: str,
    update_data: AdminUserUpdate,
    current_user: TokenData = Depends(require_admin)
):
    """
    Update employee profile (Admin/HR only)
    
    Admin can update all fields including:
    - Personal details
    - Job details
    - Salary structure
    - Account status
    """
    db = get_database()
    users_collection = db["users"]
    
    # Build update document
    update_doc = {}
    
    # Personal details
    if update_data.phone is not None:
        update_doc["personal_details.phone"] = update_data.phone
    if update_data.address is not None:
        update_doc["personal_details.address"] = update_data.address
    if update_data.city is not None:
        update_doc["personal_details.city"] = update_data.city
    if update_data.state is not None:
        update_doc["personal_details.state"] = update_data.state
    if update_data.pincode is not None:
        update_doc["personal_details.pincode"] = update_data.pincode
    if update_data.first_name is not None:
        update_doc["personal_details.first_name"] = update_data.first_name
    if update_data.last_name is not None:
        update_doc["personal_details.last_name"] = update_data.last_name
    if update_data.emergency_contact is not None:
        update_doc["personal_details.emergency_contact"] = update_data.emergency_contact
    
    # Job details
    if update_data.designation is not None:
        update_doc["job_details.designation"] = update_data.designation
    if update_data.department is not None:
        update_doc["job_details.department"] = update_data.department
    if update_data.employment_type is not None:
        update_doc["job_details.employment_type"] = update_data.employment_type
    if update_data.reporting_manager is not None:
        update_doc["job_details.reporting_manager"] = update_data.reporting_manager
    if update_data.work_location is not None:
        update_doc["job_details.work_location"] = update_data.work_location
    
    # Salary structure
    if update_data.salary_structure is not None:
        update_data.salary_structure.calculate_net_salary()
        update_doc["salary_structure"] = update_data.salary_structure.dict()
    
    # Account status
    if update_data.is_active is not None:
        update_doc["is_active"] = update_data.is_active
    
    if update_data.profile_picture is not None:
        update_doc["profile_picture"] = update_data.profile_picture
    
    if not update_doc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields to update"
        )
    
    update_doc["updated_at"] = datetime.utcnow()
    
    # Update employee
    result = users_collection.update_one(
        {"job_details.employee_id": employee_id},
        {"$set": update_doc}
    )
    
    if result.modified_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee not found or no changes made"
        )
    
    # Return updated profile
    user = users_collection.find_one({"job_details.employee_id": employee_id})
    return _format_user_response(user)

@router.get("/", response_model=List[UserResponse])
async def get_all_employees(current_user: TokenData = Depends(require_admin)):
    """Get all employees (Admin/HR only)"""
    db = get_database()
    users_collection = db["users"]
    
    users = list(users_collection.find({}))
    return [_format_user_response(user) for user in users]

def _format_user_response(user: dict) -> UserResponse:
    """Helper function to format user response"""
    return UserResponse(
        id=str(user["_id"]),
        email=user["email"],
        role=user["role"],
        personal_details=user["personal_details"],
        job_details=user["job_details"],
        profile_picture=user.get("profile_picture"),
        is_active=user.get("is_active", True),
        is_verified=user.get("is_verified", False),
        salary_structure=user.get("salary_structure")
    )
