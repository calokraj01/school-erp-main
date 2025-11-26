from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime

class ParentLogin(BaseModel):
    username: str
    password: str

class ParentToken(BaseModel):
    access_token: str
    token_type: str
    user_info: dict

class ParentProfile(BaseModel):
    parentid: str
    name: str
    phone: Optional[str] = None
    email: Optional[EmailStr] = None

class ChangePasswordRequest(BaseModel):
    old_password: str
    new_password: str
