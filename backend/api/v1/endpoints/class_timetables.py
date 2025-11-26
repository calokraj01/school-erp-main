from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete, func, and_, or_
from typing import List, Dict, Optional
import datetime

from db.database import get_db
from models.models import ClassPeriod, Teacher, ClassManagement
from schemas.class_timetable import (
    ClassPeriodRead_Old as ClassPeriodRead,
    ClassPeriodUpdate_Old as ClassPeriodUpdate, # Used by payload for ClassTimetableSave
    ClassTimetableSave, # This should now be importable
    TeacherAvailabilityInfo,
    ClassPeriodCreate_Old # Needed for the items in ClassTimetableSave.timetable_data
)
from schemas.auth import TokenData
from ..endpoints.auth import get_current_user

router = APIRouter()

async def get_teacher_name(db: AsyncSession, teacher_id: Optional[str]) -> Optional[str]:
    if not teacher_id:
        return None
    teacher = await db.get(Teacher, teacher_id)
    return teacher.name if teacher else None

@router.get("/{class_name}/timetable", response_model=List[ClassPeriodRead])
async def get_class_timetable_for_day_using_classperiod_table(
    class_name: str,
    day_of_week: str,
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    if current_user.role not in ["management", "director", "teacher"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    stmt = select(ClassPeriod).where(
        ClassPeriod.class_name == class_name,
        ClassPeriod.day_of_week == day_of_week
    ).order_by(ClassPeriod.period_number)
    
    result = await db.execute(stmt)
    periods_db = result.scalars().all()
    
    periods_read = []
    for p in periods_db:
        teacher_name_val = await get_teacher_name(db, p.teacher_id)
        periods_read.append(ClassPeriodRead.model_validate(p)) # Use model_validate for ORM
    return periods_read

@router.post("/timetable/save", response_model=List[ClassPeriodRead])
async def save_class_timetable_using_classperiod_table(
    payload: ClassTimetableSave,
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    class_name = payload.class_name
    class_managed = await db.get(ClassManagement, class_name)
    if not class_managed:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Class {class_name} not found.")

    # Delete existing periods for this class before saving new ones
    await db.execute(delete(ClassPeriod).where(ClassPeriod.class_name == class_name))
    
    newly_created_db_periods = []
    for period_data_item in payload.timetable_data: # timetable_data is List[ClassPeriodCreate_Old]
        if period_data_item.teacher_id:
            teacher = await db.get(Teacher, period_data_item.teacher_id)
            if not teacher:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Teacher with ID {period_data_item.teacher_id} not found for period {period_data_item.period_number} on {period_data_item.day_of_week}.")
        
        db_period = ClassPeriod(
            class_name=class_name, # class_name is part of payload.class_name, not period_data_item for ClassPeriodCreate_Old
            day_of_week=period_data_item.day_of_week,
            period_number=period_data_item.period_number,
            start_time=period_data_item.start_time,
            end_time=period_data_item.end_time,
            subject_name=period_data_item.subject_name,
            teacher_id=period_data_item.teacher_id
        )
        db.add(db_period)
        newly_created_db_periods.append(db_period) # Collect before commit
    
    await db.commit()

    # Refresh instances to get IDs and relationships, then convert to Read model
    created_periods_read = []
    for p_db in newly_created_db_periods:
        await db.refresh(p_db) # Ensure ID and other auto-generated fields are populated
        # teacher_name_saved = await get_teacher_name(db, p_db.teacher_id) # Already done if needed by ClassPeriodRead
        created_periods_read.append(ClassPeriodRead.model_validate(p_db))
        
    return created_periods_read


@router.get("/teachers/available", response_model=List[TeacherAvailabilityInfo])
async def get_available_teachers(
    subject: str,
    day_of_week: str,
    start_time: datetime.time,
    end_time: datetime.time,
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    # Ensure role check
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    subject_teachers_stmt = select(Teacher).where(func.lower(Teacher.subject) == func.lower(subject))
    subject_teachers_result = await db.execute(subject_teachers_stmt)
    potential_teachers = subject_teachers_result.scalars().all()
    
    if not potential_teachers:
        return []

    available_teachers_info = []
    
    for teacher in potential_teachers:
        conflict_stmt = select(ClassPeriod.id).where( # Select only ID for existence check
            ClassPeriod.teacher_id == teacher.teacherid,
            ClassPeriod.day_of_week == day_of_week,
            ClassPeriod.start_time < end_time,
            ClassPeriod.end_time > start_time
        )
        conflict_result = await db.execute(conflict_stmt)
        conflicting_period_exists = conflict_result.scalars().first() is not None

        if not conflicting_period_exists:
            available_teachers_info.append(TeacherAvailabilityInfo.model_validate(teacher))
            
    return available_teachers_info

@router.get("/subjects/all", response_model=List[str])
async def get_all_subjects(
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    # Ensure role check
    if current_user.role not in ["management", "director", "teacher"]: # Allow teachers to see subjects
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized")

    stmt_teacher_subjects = select(func.distinct(Teacher.subject)).where(Teacher.subject.isnot(None))
    result_teacher_subjects = await db.execute(stmt_teacher_subjects)
    teacher_subjects = [s for s in result_teacher_subjects.scalars().all() if s] # Filter out None/empty

    stmt_period_subjects = select(func.distinct(ClassPeriod.subject_name)).where(ClassPeriod.subject_name.isnot(None))
    result_period_subjects = await db.execute(stmt_period_subjects)
    period_subjects = [s for s in result_period_subjects.scalars().all() if s] # Filter out None/empty
    
    all_subjects = sorted(list(set(teacher_subjects + period_subjects)))
    return all_subjects
