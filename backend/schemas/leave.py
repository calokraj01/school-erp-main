from pydantic import BaseModel, validator
from datetime import date, datetime
from typing import Optional

class LeaveApplicationBase(BaseModel):
    numberofdays: int
    detaileddescription: str
    fromdate: date
    todate: date

    @validator('numberofdays')
    def number_of_days_must_be_positive(cls, v):
        if v <= 0:
            raise ValueError('Number of days must be positive')
        return v

    @validator('todate')
    def todate_must_be_after_or_same_as_fromdate(cls, v, values):
        if 'fromdate' in values and v < values['fromdate']:
            raise ValueError('To date must be after or the same as from date')
        return v

class LeaveApplicationCreate(LeaveApplicationBase):
    pass

class LeaveApplicationRead(LeaveApplicationBase):
    id: int
    teacherid: str
    applieddate: date
    status: str
    response: Optional[str] = None
    created_timestamp: datetime

    class Config:
        from_attributes = True  # Updated from orm_mode to from_attributes
