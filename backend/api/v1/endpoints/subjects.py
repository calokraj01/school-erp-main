from typing import Any, List
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, distinct
from db.database import get_db
from models.models import ExamResult
from schemas.auth import TokenData
from api.v1.endpoints.auth import get_current_user

router = APIRouter()

@router.get("/", response_model=List[str])
async def get_all_subjects(
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """Get all unique subjects from the exam results."""
    result = await db.execute(
        select(distinct(ExamResult.subject)).order_by(ExamResult.subject)
    )
    subjects = [row[0] for row in result.fetchall() if row[0]]
    
    # If no subjects found, return default list
    if not subjects:
        subjects = [
            "Maths", "Physics", "Chemistry", "Biology", 
            "English", "History", "Geography", "Computer Science",
            "Hindi", "Social Science"
        ]
    
    return subjects
