from pydantic import BaseModel, Field
from typing import Optional, Dict
from datetime import datetime
from enum import Enum

class PayrollStatus(str, Enum):
    DRAFT = "draft"
    PROCESSED = "processed"
    PAID = "paid"

class PayrollBase(BaseModel):
    employee_id: str
    month: int  # 1-12
    year: int
    basic_salary: float
    hra: float = 0.0
    da: float = 0.0
    ta: float = 0.0
    special_allowance: float = 0.0
    gross_salary: float
    
    # Deductions
    pf: float = 0.0
    tax: float = 0.0
    other_deductions: float = 0.0
    total_deductions: float
    
    # Final
    net_salary: float
    
    # Attendance impact
    working_days: int
    present_days: int
    leave_days: int
    absent_days: int
    
class PayrollCreate(PayrollBase):
    pass

class PayrollInDB(PayrollBase):
    id: str = Field(alias="_id")
    status: PayrollStatus = PayrollStatus.DRAFT
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    processed_by: Optional[str] = None
    processed_on: Optional[datetime] = None
    payment_date: Optional[datetime] = None
    remarks: Optional[str] = None
    
    class Config:
        populate_by_name = True
        json_schema_extra = {
            "example": {
                "_id": "507f1f77bcf86cd799439014",
                "employee_id": "EMP001",
                "month": 1,
                "year": 2024,
                "basic_salary": 50000.0,
                "hra": 15000.0,
                "gross_salary": 65000.0,
                "pf": 6000.0,
                "tax": 5000.0,
                "total_deductions": 11000.0,
                "net_salary": 54000.0,
                "working_days": 22,
                "present_days": 20,
                "status": "processed"
            }
        }

class PayrollResponse(BaseModel):
    id: str
    employee_id: str
    employee_name: Optional[str] = None
    designation: Optional[str] = None
    month: int
    year: int
    basic_salary: float
    hra: float
    da: float
    ta: float
    special_allowance: float
    gross_salary: float
    pf: float
    tax: float
    other_deductions: float
    total_deductions: float
    net_salary: float
    working_days: int
    present_days: int
    leave_days: int
    absent_days: int
    status: PayrollStatus
    payment_date: Optional[datetime] = None
    
class PayrollUpdate(BaseModel):
    basic_salary: Optional[float] = None
    hra: Optional[float] = None
    da: Optional[float] = None
    ta: Optional[float] = None
    special_allowance: Optional[float] = None
    pf: Optional[float] = None
    tax: Optional[float] = None
    other_deductions: Optional[float] = None
    status: Optional[PayrollStatus] = None
    remarks: Optional[str] = None
