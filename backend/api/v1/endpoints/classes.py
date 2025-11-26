from typing import Any, List, Optional, Dict # Added Dict
from fastapi import APIRouter, Depends, HTTPException, status, Body
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, update, text, delete
from sqlalchemy.orm import aliased, joinedload
from db.database import get_db
from models.models import ClassManagement, Student, Teacher, TeacherClassMapping, TeacherTimetable
from schemas.auth import TokenData
from api.v1.endpoints.auth import get_current_user
import re
import logging

from schemas.class_timetable import (
    ClassDayTimetableResponse,
    ClassPeriodSlot,
    UpdateTeacherTimetableSlotRequest,
    TeacherSubjectInfoResponse,
    ClassManagementSummaryResponse,
    FullClassTimetableResponse, # For PDF
    DayTimetableForPdf
)

from schemas.class_management import (
    ClassCreateRequest,
    AssignClassTeacherRequest,
    TeacherBasicInfo,
    ClassResponse
)

logger = logging.getLogger(__name__)
router = APIRouter()

MAX_CONFIGURED_PERIODS = 6
PERIOD_SUBJECT_COLUMNS = [f"period_{i}" for i in range(1, MAX_CONFIGURED_PERIODS + 1)]
PERIOD_CLASS_COLUMNS = [f"period_{i}_class" for i in range(1, MAX_CONFIGURED_PERIODS + 1)]
DAYS_OF_WEEK_ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]


async def _unassign_class_teacher_from_class(db: AsyncSession, class_name: str, old_teacher_id: Optional[str] = None):
    if old_teacher_id:
        old_teacher_stmt = select(Teacher).where(Teacher.teacherid == old_teacher_id)
        old_teacher_res = await db.execute(old_teacher_stmt)
        old_teacher = old_teacher_res.scalar_one_or_none()
        if old_teacher and old_teacher.classteacherofsection == class_name:
            old_teacher.classteacherofsection = None
            logger.info(f"Unset classteacherofsection for old teacher {old_teacher_id} from class {class_name}")

    await db.execute(
        delete(TeacherClassMapping)
        .where(TeacherClassMapping.classname == class_name)
        .where(TeacherClassMapping.role == "class teacher")
    )
    logger.info(f"Deleted 'class teacher' mapping for class {class_name}")


@router.get("/", response_model=List[ClassManagementSummaryResponse])
async def get_all_managed_classes_summary(
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    ClassTeacher = aliased(Teacher, name="class_teacher_alias")
    class_teacher_mapping_subquery = (
        select(
            TeacherClassMapping.classname,
            ClassTeacher.teacherid.label("class_teacher_id"),
            ClassTeacher.name.label("class_teacher_name")
        )
        .join(ClassTeacher, ClassTeacher.teacherid == TeacherClassMapping.teacherid)
        .where(TeacherClassMapping.role == "class teacher")
        .distinct(TeacherClassMapping.classname)
        .alias("class_teacher_details")
    )
    stmt = (
        select(
            ClassManagement.class_,
            ClassManagement.studentcount,
            class_teacher_mapping_subquery.c.class_teacher_id,
            class_teacher_mapping_subquery.c.class_teacher_name
        )
        .outerjoin(class_teacher_mapping_subquery, ClassManagement.class_ == class_teacher_mapping_subquery.c.classname)
        .order_by(ClassManagement.class_)
    )
    result = await db.execute(stmt)
    classes_summary = []
    for row in result.all():
        classes_summary.append(ClassManagementSummaryResponse(
            class_name=row.class_,
            student_count_recorded=row.studentcount,
            class_teacher_id=row.class_teacher_id,
            class_teacher_name=row.class_teacher_name
        ))
    return classes_summary


@router.post("/", response_model=ClassResponse, status_code=status.HTTP_201_CREATED)
async def create_new_class(
    payload: ClassCreateRequest,
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")

    existing_class_stmt = select(ClassManagement).where(func.lower(ClassManagement.class_) == func.lower(payload.class_name))
    existing_class_res = await db.execute(existing_class_stmt)
    if existing_class_res.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Class '{payload.class_name}' already exists.")

    new_class = ClassManagement(
        class_=payload.class_name,
        studentcount=payload.student_count
    )
    db.add(new_class)
    assigned_teacher_name: Optional[str] = None

    if payload.class_teacher_id:
        teacher_stmt = select(Teacher).where(Teacher.teacherid == payload.class_teacher_id)
        teacher_res = await db.execute(teacher_stmt)
        teacher_to_assign = teacher_res.scalar_one_or_none()
        if not teacher_to_assign:
            await db.rollback()
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Teacher with ID '{payload.class_teacher_id}' not found.")
        if teacher_to_assign.classteacherofsection and teacher_to_assign.classteacherofsection != payload.class_name:
            await db.rollback()
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Teacher {teacher_to_assign.name} is already a class teacher of {teacher_to_assign.classteacherofsection}.")
        teacher_to_assign.classteacherofsection = payload.class_name
        assigned_teacher_name = teacher_to_assign.name
        new_mapping = TeacherClassMapping(
            teacherid=payload.class_teacher_id,
            classname=payload.class_name,
            role="class teacher"
        )
        db.add(new_mapping)
        logger.info(f"Assigned {teacher_to_assign.name} as class teacher for new class {payload.class_name}")
    try:
        await db.commit()
        await db.refresh(new_class)
        return ClassResponse(
            class_name=new_class.class_,
            student_count=new_class.studentcount,
            class_teacher_id=payload.class_teacher_id,
            class_teacher_name=assigned_teacher_name,
            message=f"Class '{new_class.class_}' created successfully."
        )
    except Exception as e:
        await db.rollback()
        logger.error(f"Error creating class {payload.class_name}: {e}", exc_info=True)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to create class.")


@router.put("/{class_name_param}/assign-class-teacher", response_model=ClassResponse)
async def assign_or_change_class_teacher(
    class_name_param: str,
    payload: AssignClassTeacherRequest,
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")

    class_stmt = select(ClassManagement).where(ClassManagement.class_ == class_name_param)
    class_res = await db.execute(class_stmt)
    target_class = class_res.scalar_one_or_none()
    if not target_class:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Class '{class_name_param}' not found.")

    new_teacher_stmt = select(Teacher).where(Teacher.teacherid == payload.teacher_id)
    new_teacher_res = await db.execute(new_teacher_stmt)
    new_class_teacher = new_teacher_res.scalar_one_or_none()
    if not new_class_teacher:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Teacher with ID '{payload.teacher_id}' not found.")

    if new_class_teacher.classteacherofsection and new_class_teacher.classteacherofsection != class_name_param:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Teacher {new_class_teacher.name} is already class teacher of {new_class_teacher.classteacherofsection}.")

    current_mapping_stmt = select(TeacherClassMapping).where(
        TeacherClassMapping.classname == class_name_param,
        TeacherClassMapping.role == "class teacher"
    )
    current_mapping_res = await db.execute(current_mapping_stmt)
    current_mapping = current_mapping_res.scalar_one_or_none()
    old_teacher_id_for_class: Optional[str] = None
    if current_mapping:
        old_teacher_id_for_class = current_mapping.teacherid
        if old_teacher_id_for_class == new_class_teacher.teacherid:
             return ClassResponse(
                class_name=target_class.class_,
                student_count=target_class.studentcount,
                class_teacher_id=new_class_teacher.teacherid,
                class_teacher_name=new_class_teacher.name,
                message=f"Teacher {new_class_teacher.name} is already the class teacher of {class_name_param}."
            )
        await _unassign_class_teacher_from_class(db, class_name_param, old_teacher_id_for_class)

    new_class_teacher.classteacherofsection = class_name_param
    new_map_entry = TeacherClassMapping(
        teacherid=new_class_teacher.teacherid,
        classname=class_name_param,
        role="class teacher"
    )
    db.add(new_map_entry)
    try:
        await db.commit()
        return ClassResponse(
            class_name=target_class.class_,
            student_count=target_class.studentcount,
            class_teacher_id=new_class_teacher.teacherid,
            class_teacher_name=new_class_teacher.name,
            message=f"Teacher {new_class_teacher.name} assigned as class teacher for {class_name_param}."
        )
    except Exception as e:
        await db.rollback()
        logger.error(f"Error assigning teacher {payload.teacher_id} to class {class_name_param}: {e}", exc_info=True)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to assign class teacher.")


@router.delete("/{class_name_param}", status_code=status.HTTP_200_OK)
async def delete_class_endpoint(
    class_name_param: str,
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")

    target_class_stmt = select(ClassManagement).where(ClassManagement.class_ == class_name_param)
    target_class_res = await db.execute(target_class_stmt)
    target_class = target_class_res.scalar_one_or_none()

    if not target_class:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Class '{class_name_param}' not found.")

    # Unassign class teacher if any
    current_mapping_stmt = select(TeacherClassMapping).where(
        TeacherClassMapping.classname == class_name_param,
        TeacherClassMapping.role == "class teacher"
    )
    current_mapping_res = await db.execute(current_mapping_stmt)
    current_mapping = current_mapping_res.scalar_one_or_none()
    if current_mapping and current_mapping.teacherid:
        await _unassign_class_teacher_from_class(db, class_name_param, current_mapping.teacherid)

    # Delete TeacherClassMapping entries for this class (subject teachers too)
    await db.execute(delete(TeacherClassMapping).where(TeacherClassMapping.classname == class_name_param))
    
    # Delete class periods (if any, from the old system)
    # await db.execute(delete(ClassPeriod).where(ClassPeriod.class_name == class_name_param))

    # Delete the class itself
    await db.delete(target_class)
    
    try:
        await db.commit()
        return {"message": f"Class '{class_name_param}' and its associated mappings deleted successfully."}
    except Exception as e:
        await db.rollback()
        logger.error(f"Error deleting class {class_name_param}: {e}", exc_info=True)
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to delete class.")


@router.get("/teachers/available-as-class-teacher", response_model=List[TeacherBasicInfo])
async def get_teachers_available_for_class_teacher_role(
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Teacher).where(
        (Teacher.classteacherofsection == None) | (Teacher.classteacherofsection == "")
    ).order_by(Teacher.name)
    result = await db.execute(stmt)
    teachers = result.scalars().all()
    return [TeacherBasicInfo.model_validate(t) for t in teachers]


@router.get("/{target_class_name}/timetable/{day_of_week}", response_model=ClassDayTimetableResponse)
async def get_class_timetable_for_day_revised(
    target_class_name: str,
    day_of_week: str,
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    teacher_schedules_stmt = (
        select(TeacherTimetable, Teacher.name.label("teacher_name"))
        .join(Teacher, TeacherTimetable.teacherid == Teacher.teacherid)
        .where(TeacherTimetable.day_of_week == day_of_week)
    )
    result = await db.execute(teacher_schedules_stmt)
    schedules_for_day = result.mappings().all()
    class_period_slots: List[ClassPeriodSlot] = []
    for i in range(1, MAX_CONFIGURED_PERIODS + 1):
        period_subject_col_name = f"period_{i}"
        period_class_col_name = f"period_{i}_class"
        current_slot_info = ClassPeriodSlot(period_number=i)
        for schedule_row in schedules_for_day:
            db_schedule_entry = schedule_row.TeacherTimetable
            teacher_name_for_slot = schedule_row.teacher_name
            subject_activity = getattr(db_schedule_entry, period_subject_col_name, None)
            assigned_class_for_this_period = getattr(db_schedule_entry, period_class_col_name, None)
            if assigned_class_for_this_period and assigned_class_for_this_period.upper() == target_class_name.upper():
                current_slot_info.subject_activity = subject_activity
                current_slot_info.assigned_class_for_period = assigned_class_for_this_period
                current_slot_info.teacher_id = db_schedule_entry.teacherid
                current_slot_info.teacher_name = teacher_name_for_slot
                break
        class_period_slots.append(current_slot_info)
    return ClassDayTimetableResponse(
        class_name=target_class_name,
        day_of_week=day_of_week,
        periods=class_period_slots
    )

@router.get("/{target_class_name}/full-timetable", response_model=FullClassTimetableResponse)
async def get_full_class_timetable_for_pdf(
    target_class_name: str,
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    # Get class teacher name
    class_teacher_name: Optional[str] = None
    ct_mapping_stmt = (
        select(Teacher.name)
        .join(TeacherClassMapping, Teacher.teacherid == TeacherClassMapping.teacherid)
        .where(TeacherClassMapping.classname == target_class_name)
        .where(TeacherClassMapping.role == "class teacher")
    )
    ct_res = await db.execute(ct_mapping_stmt)
    class_teacher_name = ct_res.scalar_one_or_none()

    all_days_data: Dict[str, DayTimetableForPdf] = {}

    for day_of_week_val in DAYS_OF_WEEK_ORDER:
        day_timetable_stmt = (
            select(TeacherTimetable, Teacher.name.label("teacher_name"))
            .join(Teacher, TeacherTimetable.teacherid == Teacher.teacherid)
            .where(TeacherTimetable.day_of_week == day_of_week_val)
        )
        result = await db.execute(day_timetable_stmt)
        schedules_for_day = result.mappings().all()
        
        period_slots_for_day: List[ClassPeriodSlot] = []
        for i in range(1, MAX_CONFIGURED_PERIODS + 1):
            period_subject_col = f"period_{i}"
            period_class_col = f"period_{i}_class"
            current_slot = ClassPeriodSlot(period_number=i)

            for schedule_row in schedules_for_day:
                db_schedule = schedule_row.TeacherTimetable
                teacher_name = schedule_row.teacher_name
                subject = getattr(db_schedule, period_subject_col, None)
                assigned_class = getattr(db_schedule, period_class_col, None)

                if assigned_class and assigned_class.upper() == target_class_name.upper():
                    current_slot.subject_activity = subject
                    current_slot.teacher_name = teacher_name
                    current_slot.teacher_id = db_schedule.teacherid
                    current_slot.assigned_class_for_period = assigned_class
                    break 
            period_slots_for_day.append(current_slot)
        
        all_days_data[day_of_week_val] = DayTimetableForPdf(
            day_of_week=day_of_week_val, 
            periods=period_slots_for_day
        )
    
    # Ensure all days are present in the output, even if empty
    final_ordered_days_data: List[DayTimetableForPdf] = []
    for day_name in DAYS_OF_WEEK_ORDER:
        if day_name in all_days_data:
            final_ordered_days_data.append(all_days_data[day_name])
        else: # Should not happen if logic above is correct, but as a fallback
            empty_periods = [ClassPeriodSlot(period_number=i+1) for i in range(MAX_CONFIGURED_PERIODS)]
            final_ordered_days_data.append(DayTimetableForPdf(day_of_week=day_name, periods=empty_periods))


    return FullClassTimetableResponse(
        class_name=target_class_name,
        class_teacher_name=class_teacher_name,
        timetable_by_day=final_ordered_days_data
    )


@router.put("/teacher-timetable-slot", status_code=status.HTTP_200_OK)
async def update_teacher_timetable_slot_revised(
    payload: UpdateTeacherTimetableSlotRequest,
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")
    if not (1 <= payload.period_number <= MAX_CONFIGURED_PERIODS):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid period number.")
    period_subject_col_to_update = f"period_{payload.period_number}"
    period_class_col_to_update = f"period_{payload.period_number}_class"
    values_to_update = {
        period_subject_col_to_update: payload.new_subject_activity,
        period_class_col_to_update: payload.new_assigned_class
    }
    stmt = (
        update(TeacherTimetable)
        .where(
            TeacherTimetable.teacherid == payload.teacher_id,
            TeacherTimetable.day_of_week == payload.day_of_week
        )
        .values(values_to_update)
        .returning(TeacherTimetable.id)
    )
    result = await db.execute(stmt)
    updated_id = result.scalar_one_or_none()
    if updated_id is None:
        try:
            new_entry_values = {
                "teacherid": payload.teacher_id,
                "day_of_week": payload.day_of_week,
                period_subject_col_to_update: payload.new_subject_activity,
                period_class_col_to_update: payload.new_assigned_class
            }
            for i in range(1, MAX_CONFIGURED_PERIODS + 1):
                if i != payload.period_number:
                    if f"period_{i}" not in new_entry_values:
                         new_entry_values[f"period_{i}"] = None
                         new_entry_values[f"period_{i}_class"] = None
            new_timetable_entry = TeacherTimetable(**new_entry_values)
            db.add(new_timetable_entry)
            await db.flush()
            logger.info(f"Created new timetable entry for teacher {payload.teacher_id} on {payload.day_of_week}")
        except Exception as e_insert:
            await db.rollback()
            logger.error(f"Failed to create new timetable entry: {e_insert}")
            raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Failed to update or create timetable slot.")
    await db.commit()
    return {"message": "Timetable slot updated successfully."}


@router.get("/teachers-by-subject", response_model=List[TeacherSubjectInfoResponse])
async def get_teachers_by_subject_route(
    subject_name: str,
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(Teacher).where(func.lower(Teacher.subject) == func.lower(subject_name))
    result = await db.execute(stmt)
    teachers = result.scalars().all()
    return [TeacherSubjectInfoResponse.model_validate(t) for t in teachers]


@router.get("/all-subjects", response_model=List[str])
async def get_all_subjects_from_teachers_route(
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    stmt = select(func.distinct(Teacher.subject)).where(Teacher.subject.isnot(None)).order_by(Teacher.subject)
    result = await db.execute(stmt)
    subjects = result.scalars().all()
    return [s for s in subjects if s]


@router.get("/list-names/", response_model=List[str])
async def get_all_class_names_from_management(
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(ClassManagement.class_).order_by(ClassManagement.class_)
    )
    class_names = result.scalars().all()
    return class_names if class_names else []
