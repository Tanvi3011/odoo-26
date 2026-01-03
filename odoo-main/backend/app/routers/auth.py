from fastapi import APIRouter, HTTPException, status, Depends
from app.models.user import UserCreate, UserResponse, PersonalDetails, JobDetails
from app.models.auth import Token, SignInRequest, PasswordResetRequest, PasswordReset, EmailVerification
from app.utils.security import (
    get_password_hash, 
    verify_password, 
    create_access_token,
    generate_verification_token,
    generate_password_reset_token
)
from app.utils.email import send_verification_email, send_password_reset_email
from app.pymongo_database import get_database
from datetime import datetime, timedelta
from bson import ObjectId

router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/signup", response_model=dict, status_code=status.HTTP_201_CREATED)
async def signup(user_data: UserCreate):
    """
    Register a new user with email verification
    
    - **employee_id**: Unique employee identifier
    - **email**: Valid email address
    - **password**: Strong password (min 8 chars, uppercase, lowercase, digit, special char)
    - **role**: employee or admin/hr
    """
    db = get_database()
    users_collection = db["users"]
    
    # Check if email already exists
    existing_user = users_collection.find_one({"email": user_data.email.lower()})
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Check if employee_id already exists
    existing_employee = users_collection.find_one({"job_details.employee_id": user_data.employee_id})
    if existing_employee:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Employee ID already exists"
        )
    
    # Generate verification token
    verification_token = generate_verification_token()
    
    # Create user document
    user_doc = {
        "email": user_data.email.lower(),
        "hashed_password": get_password_hash(user_data.password),
        "role": user_data.role,
        "personal_details": {
            "first_name": user_data.first_name,
            "last_name": user_data.last_name,
            "phone": user_data.phone,
            "address": "",
            "city": "",
            "state": "",
            "pincode": "",
            "country": "India"
        },
        "job_details": {
            "employee_id": user_data.employee_id,
            "designation": "",
            "department": "",
            "join_date": datetime.utcnow(),
            "employment_type": "Full-time",
            "work_location": ""
        },
        "is_active": True,
        "is_verified": True,  # Auto-verify for development (set to False in production)
        "verification_token": verification_token,
        "profile_picture": None,
        "documents": [],
        "created_at": datetime.utcnow(),
        "updated_at": datetime.utcnow()
    }
    
    # Insert user
    result = users_collection.insert_one(user_doc)
    
    # Send verification email
    try:
        send_verification_email(user_data.email, verification_token)
    except Exception as e:
        print(f"Failed to send verification email: {str(e)}")
    
    return {
        "message": "User registered successfully. Please check your email to verify your account.",
        "user_id": str(result.inserted_id),
        "email": user_data.email
    }

@router.post("/signin", response_model=Token)
async def signin(credentials: SignInRequest):
    """
    Sign in with email and password
    
    Returns JWT access token and user information
    """
    db = get_database()
    users_collection = db["users"]
    
    # Find user by email
    user = users_collection.find_one({"email": credentials.email.lower()})
    
    if not user or not verify_password(credentials.password, user["hashed_password"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Check if user is verified
    if not user.get("is_verified", False):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Email not verified. Please check your email for verification link."
        )
    
    # Check if user is active
    if not user.get("is_active", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated. Please contact HR."
        )
    
    # Create access token
    access_token = create_access_token(
        data={
            "sub": user["email"],
            "role": user["role"],
            "employee_id": user["job_details"]["employee_id"]
        }
    )
    
    # Prepare user response
    user_response = {
        "id": str(user["_id"]),
        "email": user["email"],
        "role": user["role"],
        "employee_id": user["job_details"]["employee_id"],
        "name": f"{user['personal_details']['first_name']} {user['personal_details']['last_name']}"
    }
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user": user_response
    }

@router.post("/verify-email", response_model=dict)
async def verify_email(verification: EmailVerification):
    """Verify user email with token"""
    db = get_database()
    users_collection = db["users"]
    
    # Find user with verification token
    user = users_collection.find_one({"verification_token": verification.token})
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired verification token"
        )
    
    # Update user as verified
    users_collection.update_one(
        {"_id": user["_id"]},
        {
            "$set": {
                "is_verified": True,
                "verification_token": None,
                "updated_at": datetime.utcnow()
            }
        }
    )
    
    return {"message": "Email verified successfully. You can now sign in."}

@router.post("/request-password-reset", response_model=dict)
async def request_password_reset(request: PasswordResetRequest):
    """Request password reset link"""
    db = get_database()
    users_collection = db["users"]
    
    user = users_collection.find_one({"email": request.email.lower()})
    
    if not user:
        # Don't reveal if email exists
        return {"message": "If the email exists, a password reset link has been sent."}
    
    # Generate reset token
    reset_token = generate_password_reset_token()
    reset_expires = datetime.utcnow() + timedelta(hours=1)
    
    # Update user with reset token
    users_collection.update_one(
        {"_id": user["_id"]},
        {
            "$set": {
                "reset_password_token": reset_token,
                "reset_password_expires": reset_expires,
                "updated_at": datetime.utcnow()
            }
        }
    )
    
    # Send reset email
    try:
        send_password_reset_email(request.email, reset_token)
    except Exception as e:
        print(f"Failed to send password reset email: {str(e)}")
    
    return {"message": "If the email exists, a password reset link has been sent."}

@router.post("/reset-password", response_model=dict)
async def reset_password(reset: PasswordReset):
    """Reset password with token"""
    db = get_database()
    users_collection = db["users"]
    
    # Find user with valid reset token
    user = users_collection.find_one({
        "reset_password_token": reset.token,
        "reset_password_expires": {"$gt": datetime.utcnow()}
    })
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token"
        )
    
    # Update password
    users_collection.update_one(
        {"_id": user["_id"]},
        {
            "$set": {
                "hashed_password": get_password_hash(reset.new_password),
                "reset_password_token": None,
                "reset_password_expires": None,
                "updated_at": datetime.utcnow()
            }
        }
    )
    
    return {"message": "Password reset successfully. You can now sign in with your new password."}
