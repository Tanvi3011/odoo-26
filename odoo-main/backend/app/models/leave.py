from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum

class LeaveType(str, Enum):
    PAID = "paid"
    SICK = "sick"
    UNPAID = "unpaid"
    CASUAL = "casual"
    MATERNITY = "maternity"
    PATERNITY = "paternity"

class LeaveStatus(str, Enum):
    PENDING = "pending"
    APPROVED = "approved"
    REJECTED = "rejected"
    CANCELLED = "cancelled"

class LeaveBase(BaseModel):
    employee_id: str
    leave_type: LeaveType
    start_date: datetime
    end_date: datetime
    reason: str
    remarks: Optional[str] = None
    
class LeaveCreate(LeaveBase):
    pass

class LeaveInDB(LeaveBase):
    id: str = Field(alias="_id")
    status: LeaveStatus = LeaveStatus.PENDING
    applied_on: datetime = Field(default_factory=datetime.utcnow)
    approved_by: Optional[str] = None
    approved_on: Optional[datetime] = None
    admin_comments: Optional[str] = None
    total_days: int = 1
    
    class Config:
        populate_by_name = True
        json_schema_extra = {
            "example": {
                "_id": "507f1f77bcf86cd799439013",
                "employee_id": "EMP001",
                "leave_type": "paid",
                "start_date": "2024-01-20T00:00:00Z",
                "end_date": "2024-01-22T00:00:00Z",
                "reason": "Family function",
                "status": "pending",
                "total_days": 3
            }
        }

class LeaveResponse(BaseModel):
    id: str
    employee_id: str
    employee_name: Optional[str] = None
    leave_type: LeaveType
    start_date: datetime
    end_date: datetime
    reason: str
    remarks: Optional[str] = None
    status: LeaveStatus
    applied_on: datetime
    approved_by: Optional[str] = None
    approved_on: Optional[datetime] = None
    admin_comments: Optional[str] = None
    total_days: int

class LeaveApproval(BaseModel):
    status: LeaveStatus
    admin_comments: Optional[str] = None

class LeaveBalance(BaseModel):
    employee_id: str
    employee_name: str
    paid_leave_balance: int
    sick_leave_balance: int
    casual_leave_balance: int
    total_leaves_taken: int
    leaves_pending: int
