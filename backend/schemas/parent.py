from pydantic import BaseModel, EmailStr, Field
from typing import Optional

class ParentBase(BaseModel):
    name: str = Field(..., example="Jane Doe")
    phone: str = Field(..., example="9876543210")
    email: EmailStr = Field(..., example="parent@example.com")

class ParentCreateInternal(ParentBase):
    password: str = Field(..., min_length=6, example="securepassword123")

class ParentSchema(ParentBase):
    parentid: str = Field(..., example="P00001")

    class Config:
        from_attributes = True
