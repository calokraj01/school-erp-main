from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List

class TeacherBasicInfo(BaseModel):
    teacherid: str
    name: str
    model_config = ConfigDict(from_attributes=True)

class ClassCreateRequest(BaseModel):
    class_name: str = Field(..., min_length=1, description="Name of the class, e.g., '6A', '10C'")
    student_count: Optional[int] = Field(None, ge=0, description="Number of students in the class")
    class_teacher_id: Optional[str] = Field(None, description="ID of the teacher to be assigned as class teacher")

class AssignClassTeacherRequest(BaseModel):
    teacher_id: str = Field(..., description="ID of the teacher to be assigned")

# Response for creating a class (can be more detailed if needed)
class ClassResponse(BaseModel):
    class_name: str
    student_count: Optional[int] = None
    class_teacher_id: Optional[str] = None
    class_teacher_name: Optional[str] = None
    message: Optional[str] = None # For success/error messages
    model_config = ConfigDict(from_attributes=True)
