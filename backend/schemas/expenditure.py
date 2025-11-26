from pydantic import BaseModel, Field
from datetime import date, datetime
from typing import Optional

class ExpenditureSchemaBase(BaseModel):
    reason: str
    amount: float
    date: date

class ExpenditureSchemaCreate(ExpenditureSchemaBase):
    createdby: Optional[str] = None

class ExpenditureSchemaUpdate(BaseModel):
    reason: Optional[str] = None
    amount: Optional[float] = None
    date: Optional[date] = None

class ExpenditureSchema(ExpenditureSchemaBase):
    id: int
    created_timestamp: datetime
    createdby: Optional[str] = None

    class Config:
        from_attributes = True

class ExpenditureSummarySchema(BaseModel):
    month: str
    total_amount: float
