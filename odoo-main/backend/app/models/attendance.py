from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime, time
from enum import Enum

class AttendanceStatus(str, Enum):
    PRESENT = "present"
    ABSENT = "absent"
    HALF_DAY = "half_day"
    LEAVE = "leave"

class AttendanceBase(BaseModel):
    employee_id: str
    date: datetime
    status: AttendanceStatus = AttendanceStatus.ABSENT
    check_in: Optional[datetime] = None
    check_out: Optional[datetime] = None
    working_hours: Optional[float] = None
    remarks: Optional[str] = None
    
class AttendanceCreate(BaseModel):
    employee_id: str
    date: datetime = Field(default_factory=datetime.utcnow)
    
class AttendanceCheckIn(BaseModel):
    employee_id: str
    
class AttendanceCheckOut(BaseModel):
    employee_id: str

class AttendanceInDB(AttendanceBase):
    id: str = Field(alias="_id")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    
    class Config:
        populate_by_name = True
        json_schema_extra = {
            "example": {
                "_id": "507f1f77bcf86cd799439012",
                "employee_id": "EMP001",
                "date": "2024-01-15T00:00:00Z",
                "status": "present",
                "check_in": "2024-01-15T09:00:00Z",
                "check_out": "2024-01-15T18:00:00Z",
                "working_hours": 9.0,
                "remarks": "Regular day"
            }
        }

class AttendanceResponse(BaseModel):
    id: str
    employee_id: str
    employee_name: Optional[str] = None
    date: datetime
    status: AttendanceStatus
    check_in: Optional[datetime] = None
    check_out: Optional[datetime] = None
    working_hours: Optional[float] = None
    remarks: Optional[str] = None

class AttendanceSummary(BaseModel):
    employee_id: str
    employee_name: str
    total_days: int
    present_days: int
    absent_days: int
    half_days: int
    leave_days: int
    attendance_percentage: float
