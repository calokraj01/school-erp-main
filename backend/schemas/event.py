from pydantic import BaseModel, constr, computed_field, Field
from typing import Optional
from datetime import date, time as datetime_time, datetime

# --- Schemas for Request Bodies (Input to API) ---
class EventCreate(BaseModel):
    eventdate: date
    # For creating events, FastAPI/Pydantic will parse incoming time strings 
    # (e.g., "10:30" from a form) into datetime_time objects.
    time: Optional[datetime_time] = None
    eventtitle: constr(max_length=200)
    description: Optional[str] = None

class EventUpdate(BaseModel):
    eventdate: Optional[date] = None
    time: Optional[datetime_time] = None # Similarly, for updates.
    eventtitle: Optional[constr(max_length=200)] = None
    description: Optional[str] = None

# --- Schema for API Responses (Output from API) ---
class Event(BaseModel): # This will be our main response model
    id: int
    eventdate: date
    eventtitle: constr(max_length=200)
    description: Optional[str] = None
    createddate: date
    created_timestamp: datetime

    # This internal field will be populated from the ORM model's 'time' attribute (which is a datetime.time object)
    # It's named without a leading underscore to avoid Pydantic's private attribute naming error.
    # 'alias="time"' ensures it reads from the 'time' attribute of your SQLAlchemy Event model.
    # 'exclude=True' ensures this 'orm_time_data' field itself doesn't appear in the final JSON.
    orm_time_data: Optional[datetime_time] = Field(default=None, alias='time', exclude=True)

    # This @computed_field will generate the 'time' field (string) for the JSON response.
    @computed_field(return_type=Optional[str])
    @property
    def time(self) -> Optional[str]:
        if self.orm_time_data is not None:
            return self.orm_time_data.isoformat()
        return None

    class Config:
        from_attributes = True
