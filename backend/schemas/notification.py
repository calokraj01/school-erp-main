from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import date, datetime # Ensure datetime is imported

class NotificationBase(BaseModel):
    type: str
    title: str
    description: Optional[str] = None
    bannertype: str
    enddate: date
    to: str = Field(default='all') # Expect 'to', default to 'all' if not provided
    senddate: date = Field(default_factory=date.today) # Expect 'senddate', default to today

class NotificationCreate(NotificationBase):
    pass

class NotificationUpdate(BaseModel):
    type: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None
    bannertype: Optional[str] = None
    enddate: Optional[date] = None
    to: Optional[str] = None
    senddate: Optional[date] = None

class Notification(NotificationBase): # This is the schema used for API responses
    notificationid: int
    createddate: date
    # 'to' and 'senddate' are inherited from NotificationBase with their defaults

    class Config:
        from_attributes = True

class NotificationResponse(BaseModel):
    success: bool
    message: str
    data: Optional[dict] = None
    notification_type: str = "info"  # success, error, warning, info
