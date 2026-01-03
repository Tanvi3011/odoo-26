from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from typing import Optional
from app.utils.security import decode_access_token
from app.models.user import UserRole
from app.models.auth import TokenData

security = HTTPBearer()

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> TokenData:
    """Get current user from JWT token"""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    token = credentials.credentials
    payload = decode_access_token(token)
    
    if payload is None:
        raise credentials_exception
    
    email: str = payload.get("sub")
    role: str = payload.get("role")
    employee_id: str = payload.get("employee_id")
    
    if email is None:
        raise credentials_exception
    
    token_data = TokenData(email=email, role=role, employee_id=employee_id)
    return token_data

async def get_current_active_user(current_user: TokenData = Depends(get_current_user)) -> TokenData:
    """Ensure user is active"""
    # Additional check can be added here to verify user is active in database
    return current_user

async def require_admin(current_user: TokenData = Depends(get_current_active_user)) -> TokenData:
    """Require admin or HR role"""
    if current_user.role not in [UserRole.ADMIN, UserRole.HR]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin or HR privileges required"
        )
    return current_user

async def require_employee(current_user: TokenData = Depends(get_current_active_user)) -> TokenData:
    """Require employee role (includes all roles)"""
    return current_user

def check_employee_access(requested_employee_id: str, current_user: TokenData) -> bool:
    """Check if user can access employee data"""
    # Admin/HR can access all employees
    if current_user.role in [UserRole.ADMIN, UserRole.HR]:
        return True
    
    # Employee can only access their own data
    if current_user.employee_id == requested_employee_id:
        return True
    
    return False
