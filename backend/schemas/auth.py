from pydantic import BaseModel, validator, EmailStr
from typing import Optional, List, Union
from datetime import datetime

class Token(BaseModel):
    access_token: str
    token_type: str
    role: str
    user_id: str # This will be managementid for management users
    name: Optional[str] = None

class TokenData(BaseModel):
    username: str # The login username
    role: str
    user_id: str # The actual ID of the user (teacherid, managementid, directorid)

    @validator('role')
    def role_must_be_valid(cls, v):
        if v not in ["teacher", "management", "director"]:
            raise ValueError(f"Invalid role in token: {v}")
        return v

class LoginRequest(BaseModel):
    username: str
    password: str
    role: str

class UserInfo(BaseModel): # This is for /auth/me endpoint
    user_id: str # Actual ID (teacherid, managementid, directorid)
    username: str # Login username
    role: str
    name: Optional[str] = None # Full name from Teacher or Management table
    email: Optional[EmailStr] = None # Email from Teacher or Management table
    phone: Optional[str] = None # Phone from Teacher or Management table
    last_login: Optional[datetime] = None

class ForgotPasswordRequest(BaseModel):
    username: str
    role: str

class ResetPasswordRequest(BaseModel):
    reset_token: str
    new_password: str

class ChangePasswordRequest(BaseModel): # Used for /auth/change-password endpoint
    current_password: str
    new_password: str
