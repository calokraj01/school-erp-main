from pydantic import BaseModel, ConfigDict, field_validator
from typing import Optional, List
from datetime import date, datetime # Ensure date is imported

class FeeAlertBase(BaseModel):
  studentid: str
  term: str
  totalfee: float
  paid: float
  pending: float

class FeeAlertCreate(FeeAlertBase):
  pass

class FeeAlertUpdate(BaseModel):
  totalfee: Optional[float] = None
  paid: Optional[float] = None
  pending: Optional[float] = None
  # updatedDate will be set by the server

class FeeAlertRead(FeeAlertBase):
  id: int
  updatedDate: Optional[date] = None # Changed to Optional[date] to match model

  model_config = ConfigDict(from_attributes=True)

  @field_validator('updatedDate', mode='before')
  @classmethod
  def format_date(cls, value):
      if isinstance(value, datetime):
          return value.date()
      if isinstance(value, str):
          try:
              return datetime.fromisoformat(value.replace('Z', '+00:00')).date()
          except ValueError:
              return None # Or raise error, or parse differently
      return value


class StudentFeeDetails(BaseModel):
  student_id: str
  student_name: str
  class_name: str # This should match the attribute from Student model (e.g. class_)
  fees: List[FeeAlertRead]
  total_fee_amount: float
  total_paid_amount: float
  total_pending_amount: float
  overall_status: str

class FeeStatistics(BaseModel):
  total_students: int
  total_fee_amount: float
  total_collected: float
  total_pending: float
  collection_percentage: float
  pending_students: int
  paid_students: int
  partially_paid_students: int

class PaymentRequest(BaseModel):
  student_id: str
  term: str # Payment is per term for a student
  amount: float

class PaymentResponse(BaseModel):
  success: bool
  message: str
  updated_fee: Optional[FeeAlertRead] = None

class FeeFilterRequest(BaseModel): # This schema is for request body, not query params
  class_name: Optional[str] = None
  term: Optional[str] = None
  status: Optional[str] = None
  search: Optional[str] = None
  page: int = 1
  limit: int = 50
