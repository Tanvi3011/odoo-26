from pydantic import BaseModel, EmailStr, Field, validator
from typing import Optional, List
from datetime import datetime
from enum import Enum
import re

class UserRole(str, Enum):
    EMPLOYEE = "employee"
    ADMIN = "admin"
    HR = "hr"

class DocumentModel(BaseModel):
    document_type: str  # e.g., "Aadhar", "PAN", "Resume", etc.
    document_url: str
    uploaded_at: datetime = Field(default_factory=datetime.utcnow)

class SalaryStructure(BaseModel):
    basic_salary: float
    hra: float = 0.0  # House Rent Allowance
    da: float = 0.0   # Dearness Allowance
    ta: float = 0.0   # Travel Allowance
    special_allowance: float = 0.0
    pf: float = 0.0   # Provident Fund (deduction)
    tax: float = 0.0  # Tax deduction
    gross_salary: float
    net_salary: float
    currency: str = "INR"
    
    def calculate_net_salary(self):
        gross = self.basic_salary + self.hra + self.da + self.ta + self.special_allowance
        net = gross - (self.pf + self.tax)
        self.gross_salary = gross
        self.net_salary = net
        return net

class JobDetails(BaseModel):
    employee_id: str
    designation: str
    department: str
    join_date: datetime
    employment_type: str = "Full-time"  # Full-time, Part-time, Contract
    reporting_manager: Optional[str] = None
    work_location: str

class PersonalDetails(BaseModel):
    first_name: str
    last_name: str
    date_of_birth: Optional[datetime] = None
    gender: Optional[str] = None
    phone: str
    emergency_contact: Optional[str] = None
    address: str
    city: str
    state: str
    pincode: str
    country: str = "India"

class UserBase(BaseModel):
    email: EmailStr
    role: UserRole = UserRole.EMPLOYEE
    personal_details: PersonalDetails
    job_details: JobDetails
    is_active: bool = True
    is_verified: bool = False
    profile_picture: Optional[str] = None
    
class UserCreate(BaseModel):
    employee_id: str
    email: EmailStr
    password: str
    role: UserRole = UserRole.EMPLOYEE
    first_name: str
    last_name: str
    phone: str
    
    @validator('password')
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters long')
        if not re.search(r'[A-Z]', v):
            raise ValueError('Password must contain at least one uppercase letter')
        if not re.search(r'[a-z]', v):
            raise ValueError('Password must contain at least one lowercase letter')
        if not re.search(r'[0-9]', v):
            raise ValueError('Password must contain at least one digit')
        if not re.search(r'[!@#$%^&*(),.?":{}|<>]', v):
            raise ValueError('Password must contain at least one special character')
        return v
    
    @validator('email')
    def validate_email(cls, v):
        if not re.match(r'^[\w\.-]+@[\w\.-]+\.\w+$', v):
            raise ValueError('Invalid email format')
        return v.lower()

class UserInDB(UserBase):
    id: str = Field(alias="_id")
    hashed_password: str
    salary_structure: Optional[SalaryStructure] = None
    documents: List[DocumentModel] = []
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    verification_token: Optional[str] = None
    reset_password_token: Optional[str] = None
    reset_password_expires: Optional[datetime] = None
    
    class Config:
        populate_by_name = True
        json_schema_extra = {
            "example": {
                "_id": "507f1f77bcf86cd799439011",
                "email": "john.doe@company.com",
                "role": "employee",
                "personal_details": {
                    "first_name": "John",
                    "last_name": "Doe",
                    "phone": "+91-9876543210",
                    "address": "123 Main St",
                    "city": "Mumbai",
                    "state": "Maharashtra",
                    "pincode": "400001",
                    "country": "India"
                },
                "job_details": {
                    "employee_id": "EMP001",
                    "designation": "Software Engineer",
                    "department": "Engineering",
                    "join_date": "2024-01-01",
                    "work_location": "Mumbai Office"
                }
            }
        }

class UserResponse(BaseModel):
    id: str
    email: EmailStr
    role: UserRole
    personal_details: PersonalDetails
    job_details: JobDetails
    profile_picture: Optional[str] = None
    is_active: bool
    is_verified: bool
    salary_structure: Optional[SalaryStructure] = None
    
class UserUpdate(BaseModel):
    phone: Optional[str] = None
    address: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    profile_picture: Optional[str] = None
    emergency_contact: Optional[str] = None

class AdminUserUpdate(UserUpdate):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    designation: Optional[str] = None
    department: Optional[str] = None
    employment_type: Optional[str] = None
    reporting_manager: Optional[str] = None
    work_location: Optional[str] = None
    salary_structure: Optional[SalaryStructure] = None
    is_active: Optional[bool] = None
