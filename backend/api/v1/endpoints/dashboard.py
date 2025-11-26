from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, case, and_
from sqlalchemy.orm import aliased, selectinload
from datetime import date, datetime, time, timedelta
from typing import List, Dict, Any, Optional
import logging
import os

from pydantic import BaseModel, EmailStr, Field # Ensure EmailStr is imported

# --- Dashboard Schemas (defined directly in this file) ---
class ManagementProfileSchema(BaseModel):
    name: str
    email: EmailStr # Pydantic will validate this field
    phone: Optional[str] = None
    role: str

class AttendanceStatsSchema(BaseModel):
    student: float
    teacher: float
    staff: float

class DashboardNotificationSchema(BaseModel):
    id: int
    text: str
    active: bool

class ClassDisruptionDetailSchema(BaseModel):
    name: str # Class name
    subject: str

class ClassDisruptionSchema(BaseModel):
    period: str
    classes: List[ClassDisruptionDetailSchema]

class AvailableTeacherDetailSchema(BaseModel):
    name: str
    subject: str

class AvailableTeacherSchema(BaseModel):
    period: str
    teachers: List[AvailableTeacherDetailSchema]

class ManagementDashboardResponse(BaseModel):
    profile: ManagementProfileSchema
    attendance: AttendanceStatsSchema
    notifications: List[DashboardNotificationSchema]
    classDisruptions: List[ClassDisruptionSchema]
    availableTeachers: List[AvailableTeacherSchema]
# --- End Dashboard Schemas ---

from db.database import get_db
from models.models import (
    Student, Teacher, TeacherAttendance, Notification, 
    TeacherTimetable, ClassPeriod, Management, LoginManagement # Ensure Management is imported
)

from api.v1.endpoints.auth import get_current_user # Assuming auth.py provides this
from schemas.auth import TokenData # Assuming auth.py uses this schema

router = APIRouter()
logger = logging.getLogger(__name__) # Changed from "api.v1.endpoints.dashboard" for consistency if preferred
# For more detailed logs from Uvicorn/FastAPI, you might need to set --log-level debug when running uvicorn
# Example: uvicorn main:app --reload --log-level debug

def get_day_name(target_date: date) -> str:
    return target_date.strftime("%A")

async def get_management_dashboard_data_internal(
    db: AsyncSession,
    current_management_user_id: str
) -> ManagementDashboardResponse:
    try:
        logger.debug(f"Fetching management user details for ID: {current_management_user_id}")
        mgmt_user_stmt = select(Management).where(Management.managementid == current_management_user_id)
        mgmt_user_result = await db.execute(mgmt_user_stmt)
        mgmt_user_db = mgmt_user_result.scalar_one_or_none()

        profile_name_str: str
        profile_email_str: str # This will be validated by EmailStr in Pydantic
        profile_phone_str: Optional[str]

        if not mgmt_user_db:
            logger.warning(f"Management user with ID {current_management_user_id} not found. Using default profile.")
            profile_name_str = "Management User (Not Found)"
            profile_email_str = "placeholder@example.com" # Must be a valid email format string
            profile_phone_str = "N/A"
        else:
            profile_name_str = str(mgmt_user_db.name) if mgmt_user_db.name is not None else "Unknown Name"
            
            db_email = mgmt_user_db.email
            if db_email and isinstance(db_email, str) and "@" in db_email: 
                profile_email_str = db_email
            else:
                logger.warning(f"Management user {current_management_user_id} has invalid or missing email ('{db_email}'), using placeholder.")
                profile_email_str = "placeholder@example.com"

            profile_phone_str = str(mgmt_user_db.phoneno) if mgmt_user_db.phoneno is not None else None

        profile = ManagementProfileSchema(
            name=profile_name_str,
            email=profile_email_str, 
            phone=profile_phone_str,
            role="management"
        )
        logger.debug(f"Profile data: {profile}")

        student_attendance_percentage = 85.0 
        teacher_attendance_percentage = 92.0
        staff_attendance_percentage = 95.0

        attendance = AttendanceStatsSchema(
            student=student_attendance_percentage,
            teacher=teacher_attendance_percentage,
            staff=staff_attendance_percentage
        )
        logger.debug(f"Attendance data: {attendance}")

        today = date.today()
        notifications_stmt = select(Notification)\
            .where(and_(Notification.senddate <= today, Notification.enddate >= today))\
            .order_by(Notification.createddate.desc())\
            .limit(7)
        notifications_result = await db.execute(notifications_stmt)
        notifications_db = notifications_result.scalars().all()
        
        notifications_list = [
            DashboardNotificationSchema(
                id=n.notificationid, 
                text=str(n.title) if n.title else "No Title", 
                active=True 
            ) 
            for n in notifications_db
        ]
        if not notifications_list:
             notifications_list.append(DashboardNotificationSchema(id=0, text="No active notifications.", active=False))
        logger.debug(f"Notifications data: {notifications_list}")

        class_disruptions: List[ClassDisruptionSchema] = []
        available_teachers: List[AvailableTeacherSchema] = []

        return ManagementDashboardResponse(
            profile=profile,
            attendance=attendance,
            notifications=notifications_list,
            classDisruptions=class_disruptions,
            availableTeachers=available_teachers
        )
    except Exception as e:
        logger.error(f"Error fetching management dashboard data for user {current_management_user_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Could not fetch management dashboard data.")

@router.get("/management", response_model=ManagementDashboardResponse)
async def get_management_dashboard_endpoint(
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    if current_user.role != "management":
        logger.warning(f"User {current_user.user_id} with role {current_user.role} attempted to access management dashboard.")
        raise HTTPException(status_code=403, detail="Not authorized for this dashboard")
    
    logger.info(f"Management user {current_user.user_id} accessing dashboard (/management).")
    return await get_management_dashboard_data_internal(db, current_user.user_id)


async def get_timetable_data_for_dashboard_internal(db: AsyncSession, target_date: date):
    logger.info(f"Fetching timetable data for dashboard for date: {target_date}")
    day_name = get_day_name(target_date)
    logger.debug(f"Target day name: {day_name}")
    
    try:
        # Fixed: Remove the .where() from selectinload - filter in Python instead
        teachers_stmt = select(Teacher).options(
            selectinload(Teacher.timetables) 
        )
        teachers_result = await db.execute(teachers_stmt)
        all_teachers_with_timetables = teachers_result.scalars().unique().all()
        logger.debug(f"Fetched {len(all_teachers_with_timetables)} teachers. Timetables will be filtered in Python.")

        absent_teacher_ids_stmt = select(TeacherAttendance.teacherid).where(
            TeacherAttendance.datetime == target_date,
            TeacherAttendance.attendance.notin_(['Present', 'PRESENT', 'present', 'Late', 'LATE', 'late'])
        )
        absent_teacher_ids_result = await db.execute(absent_teacher_ids_stmt)
        absent_teacher_ids = {row[0] for row in absent_teacher_ids_result}
        logger.debug(f"Absent teacher IDs for {target_date}: {absent_teacher_ids}")

        MAX_PERIODS = 6 
        class_disruptions_by_period_dict: Dict[str, List[ClassDisruptionDetailSchema]] = {f"Period {i}": [] for i in range(1, MAX_PERIODS + 1)}
        available_teachers_by_period_dict: Dict[str, List[AvailableTeacherDetailSchema]] = {f"Period {i}": [] for i in range(1, MAX_PERIODS + 1)}

        for teacher_obj in all_teachers_with_timetables:
            if not teacher_obj or not hasattr(teacher_obj, 'teacherid') or not hasattr(teacher_obj, 'name'):
                logger.warning("Encountered an invalid teacher_obj in loop, skipping.")
                continue
            
            logger.debug(f"Processing teacher: {teacher_obj.teacherid} - {teacher_obj.name}")
            
            # Filter timetables for the specific day_name in Python
            teacher_timetable_today = next((tt for tt in teacher_obj.timetables if tt.day_of_week == day_name), None)

            is_teacher_absent = teacher_obj.teacherid in absent_teacher_ids
            logger.debug(f"Teacher {teacher_obj.teacherid} absent: {is_teacher_absent}")

            teacher_name_str = str(teacher_obj.name) if teacher_obj.name is not None else "Unknown Teacher"
            teacher_subject_str = str(teacher_obj.subject) if teacher_obj.subject is not None else "N/A" # Main subject of teacher

            if not teacher_timetable_today: 
                logger.debug(f"Teacher {teacher_obj.teacherid} has no timetable for {day_name}.")
                if not is_teacher_absent: 
                    logger.debug(f"Teacher {teacher_obj.teacherid} is present and has no timetable, marking as available for all periods.")
                    for i in range(1, MAX_PERIODS + 1):
                        period_label = f"Period {i}"
                        try:
                            available_teachers_by_period_dict[period_label].append(
                                AvailableTeacherDetailSchema(
                                    name=teacher_name_str,
                                    subject=teacher_subject_str # Uses teacher's main subject
                                )
                            )
                        except Exception as e_detail_schema:
                            logger.error(f"Error creating AvailableTeacherDetailSchema for {teacher_name_str} (no timetable): {e_detail_schema}", exc_info=True)
                continue # Move to next teacher if no timetable for today

            logger.debug(f"Teacher {teacher_obj.teacherid} has a timetable for {day_name}.")
            for i in range(1, MAX_PERIODS + 1):
                period_label = f"Period {i}"
                
                subject_assigned_from_db = getattr(teacher_timetable_today, f"period_{i}", None)
                class_assigned_from_db = getattr(teacher_timetable_today, f"period_{i}_class", None)

                # Refined logic: Treat None from DB as empty string for logical checks
                # This means a NULL period subject/class in DB will be treated as "unassigned"
                current_period_subject = str(subject_assigned_from_db).strip() if subject_assigned_from_db is not None else ""
                current_period_class = str(class_assigned_from_db).strip() if class_assigned_from_db is not None else ""
                
                logger.debug(f"Period {i}: DB Subject='{subject_assigned_from_db}' (processed as '{current_period_subject}'), DB Class='{class_assigned_from_db}' (processed as '{current_period_class}') for teacher {teacher_obj.teacherid}")
                
                try:
                    if is_teacher_absent:
                        # If teacher is absent and had a scheduled class (not FREE and has a class assigned)
                        if current_period_subject and current_period_subject.upper() != "FREE" and current_period_class:
                            logger.debug(f"Disruption: Teacher {teacher_obj.teacherid} absent. Period {i}, Class '{current_period_class}', Subject '{current_period_subject}'")
                            class_disruptions_by_period_dict[period_label].append(
                                ClassDisruptionDetailSchema(name=current_period_class, subject=current_period_subject)
                            )
                    else: # Teacher is present
                        # Available if period is marked "FREE" or if period subject is unassigned (None/empty)
                        if current_period_subject and current_period_subject.upper() == "FREE":
                            logger.debug(f"Available: Teacher {teacher_obj.teacherid} has FREE period at Period {i}.")
                            available_teachers_by_period_dict[period_label].append(
                                AvailableTeacherDetailSchema(name=teacher_name_str, subject=teacher_subject_str) # Uses teacher's main subject
                            )
                        elif not current_period_subject: # Subject is None or empty string in timetable for this period
                            logger.debug(f"Available: Teacher {teacher_obj.teacherid} has unassigned subject at Period {i}.")
                            available_teachers_by_period_dict[period_label].append(
                                AvailableTeacherDetailSchema(name=teacher_name_str, subject=teacher_subject_str) # Uses teacher's main subject
                            )
                except Exception as e_schema:
                    logger.error(f"Error processing Period {i} for teacher {teacher_obj.teacherid} ({teacher_name_str}): {e_schema}", exc_info=True)

        final_class_disruptions = [
            ClassDisruptionSchema(period=p, classes=c_list) for p, c_list in class_disruptions_by_period_dict.items() if c_list
        ]
        final_available_teachers = [
            AvailableTeacherSchema(period=p, teachers=t_list) for p, t_list in available_teachers_by_period_dict.items() if t_list
        ]
        
        logger.info(f"Final class disruptions for {target_date}: {len(final_class_disruptions)} periods affected.")
        logger.info(f"Final available teachers for {target_date}: {len(final_available_teachers)} periods with availability.")

        return final_class_disruptions, final_available_teachers
    except Exception as e:
        logger.error(f"Unhandled error in get_timetable_data_for_dashboard_internal for date {target_date}: {e}", exc_info=True)
        # Re-raise to be caught by endpoint handler or FastAPI, which will result in a 500
        # The endpoint handlers also have try-except blocks to log and raise HTTPException(500)
        raise


@router.get("/class-disruptions", response_model=List[ClassDisruptionSchema])
async def get_class_disruptions_endpoint(
    date_str: str = Query(..., alias="date", description="Date in YYYY-MM-DD format"),
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    if current_user.role != "management":
        raise HTTPException(status_code=403, detail="Not authorized")
    try:
        target_date = date.fromisoformat(date_str)
        logger.info(f"Class disruptions request for date: {target_date} by user {current_user.user_id}")
        class_disruptions, _ = await get_timetable_data_for_dashboard_internal(db, target_date)
        return class_disruptions
    except ValueError: # Catches date.fromisoformat errors
        logger.error(f"Invalid date format for class disruptions: {date_str}", exc_info=True)
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD.")
    except HTTPException: # Re-raise HTTPExceptions explicitly
        raise
    except Exception as e: # Catch any other exceptions from internal function or here
        logger.error(f"Error in /class-disruptions endpoint for date {date_str}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error processing class disruptions.")


@router.get("/available-teachers", response_model=List[AvailableTeacherSchema])
async def get_available_teachers_endpoint(
    date_str: str = Query(..., alias="date", description="Date in YYYY-MM-DD format"),
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    if current_user.role != "management":
        raise HTTPException(status_code=403, detail="Not authorized")
    try:
        target_date = date.fromisoformat(date_str)
        logger.info(f"Available teachers request for date: {target_date} by user {current_user.user_id}")
        _, available_teachers = await get_timetable_data_for_dashboard_internal(db, target_date)
        return available_teachers
    except ValueError:
        logger.error(f"Invalid date format for available teachers: {date_str}", exc_info=True)
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD.")
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in /available-teachers endpoint for date {date_str}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Internal server error processing available teachers.")
