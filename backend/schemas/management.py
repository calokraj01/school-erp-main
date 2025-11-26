from pydantic import BaseModel, EmailStr, Field
from typing import Optional
from datetime import datetime

class ManagementBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    email: EmailStr
    phoneno: str = Field(..., pattern=r'^\d{10}$')

class ManagementCreate(ManagementBase):
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=6)
    # Don't include managementid here - it will be auto-generated

class ManagementUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    email: Optional[EmailStr] = None
    phoneno: Optional[str] = Field(None, pattern=r'^\d{10}$')

class ManagementRead(ManagementBase):
    managementid: str
    username: str
    login_time: Optional[datetime] = None
    logout_time: Optional[datetime] = None

    class Config:
        from_attributes = True

class ManagementPasswordReset(BaseModel):
    new_password: str = Field(..., min_length=6)

class ManagementResponse(BaseModel):
    success: bool
    message: str
    data: Optional[ManagementRead] = None
