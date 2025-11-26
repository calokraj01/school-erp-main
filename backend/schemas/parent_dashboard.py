from pydantic import BaseModel
from typing import List, Optional
from datetime import date, datetime

class AttendanceSummary(BaseModel):
    student_id: str
    student_name: str
    class_name: str
    present_days: int
    half_days: int
    absent_days: int
    total_records: int

class FeeSummary(BaseModel):
    student_id: str
    student_name: str
    class_name: str
    total_fee: float
    paid_amount: float
    pending_amount: float
    status: str

class NotificationSummary(BaseModel):
    id: int
    title: str
    type: str
    date: Optional[date]
    description: Optional[str]

class EventSummary(BaseModel):
    id: int
    title: str
    date: Optional[date]
    time: Optional[datetime]
    description: Optional[str]

class DashboardSummary(BaseModel):
    children_count: int
    attendance_summary: List[AttendanceSummary]
    fee_summary: List[FeeSummary]
    recent_notifications: List[NotificationSummary]
    upcoming_events: List[EventSummary]
