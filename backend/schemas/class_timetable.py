from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator
from typing import List, Optional, Dict
import datetime

# --- Schemas for the new approach (period_1, period_1_class, etc.) ---

class ClassPeriodSlot(BaseModel):
    period_number: int
    subject_activity: Optional[str] = None
    assigned_class_for_period: Optional[str] = None
    teacher_id: Optional[str] = None
    teacher_name: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

class ClassDayTimetableResponse(BaseModel): # Used for single day display in UI
    class_name: str
    day_of_week: str
    periods: List[ClassPeriodSlot]
    model_config = ConfigDict(from_attributes=True)

class UpdateTeacherTimetableSlotRequest(BaseModel):
    teacher_id: str
    day_of_week: str
    period_number: int
    new_subject_activity: Optional[str] = None
    new_assigned_class: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

class TeacherSubjectInfoResponse(BaseModel):
    teacherid: str
    name: str
    subject: str
    model_config = ConfigDict(from_attributes=True)

class ClassManagementSummaryResponse(BaseModel):
    class_name: str
    student_count_recorded: Optional[int] = None
    class_teacher_name: Optional[str] = None
    class_teacher_id: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

# --- Schemas for Full Timetable PDF Export ---
class DayTimetableForPdf(BaseModel):
    day_of_week: str
    periods: List[ClassPeriodSlot] # Each slot contains subject and teacher for that class
    model_config = ConfigDict(from_attributes=True)

class FullClassTimetableResponse(BaseModel):
    class_name: str
    class_teacher_name: Optional[str] = None
    timetable_by_day: List[DayTimetableForPdf] # List of timetables, one for each day of the week
    model_config = ConfigDict(from_attributes=True)


# --- Schemas from the previous approach (using ClassPeriod model with start/end times) ---
# These are likely deprecated or significantly adapted if not used by active endpoints.

class ClassPeriodBase_Old(BaseModel):
    day_of_week: str
    period_number: int
    start_time: Optional[datetime.time] = None
    end_time: Optional[datetime.time] = None
    subject_name: Optional[str] = None
    teacher_id: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)

    @field_validator('day_of_week')
    @classmethod
    def day_must_be_valid(cls, v: str) -> str:
        valid_days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
        if v not in valid_days:
            raise ValueError(f"day_of_week must be one of {valid_days}")
        return v

    @field_validator('start_time', 'end_time', mode='before')
    @classmethod
    def parse_time(cls, v: any) -> Optional[datetime.time]:
        if v is None:
            return None
        if isinstance(v, datetime.time):
            return v
        if isinstance(v, str):
            try:
                return datetime.time.fromisoformat(v)
            except ValueError:
                raise ValueError("Invalid time format, expected HH:MM:SS or HH:MM")
        raise ValueError("Invalid time type")

    @model_validator(mode='after')
    def check_end_time_after_start_time(self) -> 'ClassPeriodBase_Old':
        if self.start_time and self.end_time:
            if self.end_time <= self.start_time:
                raise ValueError('end_time must be after start_time')
        return self

class ClassPeriodCreate_Old(ClassPeriodBase_Old):
    class_name: str

class ClassPeriodUpdate_Old(BaseModel):
    id: Optional[int] = None
    day_of_week: Optional[str] = None
    period_number: Optional[int] = None
    start_time: Optional[datetime.time] = None
    end_time: Optional[datetime.time] = None
    subject_name: Optional[str] = None
    teacher_id: Optional[str] = None
    model_config = ConfigDict(extra='ignore', from_attributes=True)

    @field_validator('day_of_week', mode='before')
    @classmethod
    def day_must_be_valid_optional(cls, v: Optional[str]) -> Optional[str]:
        if v is None: return None
        valid_days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
        if v not in valid_days:
            raise ValueError(f"day_of_week must be one of {valid_days}")
        return v

    @field_validator('start_time', 'end_time', mode='before')
    @classmethod
    def parse_time_optional(cls, v: any) -> Optional[datetime.time]:
        if v is None: return None
        if isinstance(v, datetime.time): return v
        if isinstance(v, str):
            try: return datetime.time.fromisoformat(v)
            except ValueError: raise ValueError("Invalid time format")
        raise ValueError("Invalid time type")

    @model_validator(mode='after')
    def check_end_time_after_start_time_optional(self) -> 'ClassPeriodUpdate_Old':
        if self.start_time and self.end_time and self.end_time <= self.start_time:
            raise ValueError('end_time must be after start_time')
        return self

class ClassPeriodRead_Old(ClassPeriodBase_Old):
    id: int
    class_name: str
    teacher_name: Optional[str] = None

class ClassTimetableSave(BaseModel):
    class_name: str
    timetable_data: List[ClassPeriodCreate_Old]
    model_config = ConfigDict(from_attributes=True)

class ClassManagementInfo_Old(BaseModel):
    class_name: str
    student_count_recorded: Optional[int] = None
    student_count_actual: Optional[int] = None
    periods_count: int
    subjects_count: int
    teachers_count: int
    model_config = ConfigDict(from_attributes=True)

class TeacherAvailabilityInfo(BaseModel):
    teacherid: str
    name: str
    subject: Optional[str] = None
    model_config = ConfigDict(from_attributes=True)
