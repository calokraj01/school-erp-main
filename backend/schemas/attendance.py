from typing import List, Optional
from pydantic import BaseModel
from datetime import datetime

class AttendanceBase(BaseModel):
    class_: str
    studentid: str
    rollno: int
    name: str
    morningatt: str
    noonatt: str

class AttendanceCreate(AttendanceBase):
    pass

class AttendanceUpdate(BaseModel):
    morningatt: Optional[str] = None
    noonatt: Optional[str] = None

class Attendance(AttendanceBase):
    id: int
    datetime: datetime

    class Config:
        orm_mode = True

class AttendanceRecord(BaseModel):
    studentid: str
    rollno: int
    name: str
    morningatt: str
    noonatt: str

class AttendanceBulkCreate(BaseModel):
    class_: str
    date: str
    attendance_records: List[AttendanceRecord]
