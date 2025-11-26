from pydantic import BaseModel
from datetime import date, datetime
from typing import List, Optional

class TeacherAttendanceBase(BaseModel):
    teacherid: str
    name: str
    subject: Optional[str] = None
    attendance_date: date
    attendance: str # "present", "absent", "late"

class TeacherAttendanceCreate(BaseModel):
    teacherid: str
    attendance_date: date
    attendance: str 

class TeacherAttendanceUpdate(BaseModel):
    teacherid: str
    attendance: str

class TeacherAttendanceRecord(BaseModel): # For POSTing a list of updates
    teacherid: str
    attendance: str

class TeacherAttendanceRead(TeacherAttendanceBase):
    id: int
    created_timestamp: datetime

    class Config:
        orm_mode = True

# Schema for the response when fetching teachers with their attendance
class TeacherWithAttendance(BaseModel):
    teacherid: str
    name: str
    subject: Optional[str] = None # From Teacher model
    attendance: Optional[str] = "absent" # Default to absent if no record
    # Add any other teacher fields you want to display on the attendance page
