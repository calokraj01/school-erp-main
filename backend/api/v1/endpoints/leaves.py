from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, func
from typing import List, Optional
from datetime import date, datetime, timedelta

from db.database import get_db
from models.models import TeacherLeaveManagement, Teacher, TeacherAttendance
from schemas.leave import LeaveApplicationCreate, LeaveApplicationRead
from api.v1.endpoints.auth import get_current_user, TokenData

router = APIRouter()

@router.post("/apply", response_model=LeaveApplicationRead, status_code=status.HTTP_201_CREATED)
async def apply_for_leave(
    leave_data: LeaveApplicationCreate,
    db: AsyncSession = Depends(get_db),
    current_user_token: TokenData = Depends(get_current_user)
):
    """
    Apply for a leave.
    - teacherid is taken from the authenticated teacher's token.
    - applieddate defaults to current date.
    - status defaults to "applied".
    - response is initially empty.
    """
    if not current_user_token or current_user_token.role != "teacher":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="Not authenticated as a teacher or invalid token"
        )
    
    teacher_id = current_user_token.user_id

    db_leave_application = TeacherLeaveManagement(
        teacherid=teacher_id,
        numberofdays=leave_data.numberofdays,
        detaileddescription=leave_data.detaileddescription,
        fromdate=leave_data.fromdate,
        todate=leave_data.todate,
        applieddate=date.today(),
        status="applied",
        response=None
    )
    db.add(db_leave_application)
    await db.commit()
    await db.refresh(db_leave_application)
    return db_leave_application

@router.get("/teacher", response_model=List[LeaveApplicationRead])
async def get_teacher_leave_applications(
    db: AsyncSession = Depends(get_db),
    current_user_token: TokenData = Depends(get_current_user)
):
    """
    Get all leave applications for the currently logged-in teacher.
    """
    if not current_user_token or current_user_token.role != "teacher":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, 
            detail="Not authenticated as a teacher or invalid token"
        )

    teacher_id = current_user_token.user_id

    stmt = (
        select(TeacherLeaveManagement)
        .where(TeacherLeaveManagement.teacherid == teacher_id)
        .order_by(TeacherLeaveManagement.applieddate.desc())
    )
    result = await db.execute(stmt)
    applications = result.scalars().all()
    return applications

@router.get("/all")
async def get_all_leave_applications_with_teacher_details(
    db: AsyncSession = Depends(get_db)
):
    """
    Get all leave applications with teacher details for management/director.
    """
    # Join leave applications with teacher details
    stmt = (
        select(
            TeacherLeaveManagement.id,
            TeacherLeaveManagement.teacherid,
            TeacherLeaveManagement.numberofdays,
            TeacherLeaveManagement.detaileddescription,
            TeacherLeaveManagement.fromdate,
            TeacherLeaveManagement.todate,
            TeacherLeaveManagement.applieddate,
            TeacherLeaveManagement.status,
            TeacherLeaveManagement.response,
            TeacherLeaveManagement.created_timestamp,
            Teacher.name.label("teacher_name"),
            Teacher.email.label("teacher_email"),
            Teacher.subject.label("teacher_subject"),
            Teacher.phone.label("teacher_phone"),
            Teacher.joiningyear.label("teacher_joiningyear")
        )
        .join(Teacher, TeacherLeaveManagement.teacherid == Teacher.teacherid)
        .order_by(TeacherLeaveManagement.applieddate.desc())
    )
    
    result = await db.execute(stmt)
    applications = result.fetchall()
    
    # Convert to list of dictionaries
    applications_list = []
    for app in applications:
        applications_list.append({
            "id": app.id,
            "teacherid": app.teacherid,
            "teacher_name": app.teacher_name,
            "teacher_email": app.teacher_email,
            "teacher_subject": app.teacher_subject,
            "teacher_phone": app.teacher_phone,
            "teacher_joiningyear": app.teacher_joiningyear,
            "numberofdays": app.numberofdays,
            "detaileddescription": app.detaileddescription,
            "fromdate": app.fromdate.isoformat() if app.fromdate else None,
            "todate": app.todate.isoformat() if app.todate else None,
            "applieddate": app.applieddate.isoformat() if app.applieddate else None,
            "status": app.status,
            "response": app.response,
            "created_timestamp": app.created_timestamp.isoformat() if app.created_timestamp else None
        })
    
    return applications_list

@router.put("/{application_id}/status")
async def update_leave_application_status(
    application_id: int,
    status_data: dict,
    db: AsyncSession = Depends(get_db)
):
    """
    Update leave application status (approve/decline) by management/director.
    """
    # Validate status
    new_status = status_data.get("status")
    if new_status not in ["approved", "declined"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Status must be either 'approved' or 'declined'"
        )

    # Check if application exists
    stmt = select(TeacherLeaveManagement).where(TeacherLeaveManagement.id == application_id)
    result = await db.execute(stmt)
    application = result.scalar_one_or_none()
    
    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave application not found"
        )

    # Update the application
    update_stmt = (
        update(TeacherLeaveManagement)
        .where(TeacherLeaveManagement.id == application_id)
        .values(
            status=new_status,
            response=status_data.get("response", "")
        )
    )
    
    await db.execute(update_stmt)
    await db.commit()

    return {
        "message": f"Leave application {new_status} successfully",
        "application_id": application_id,
        "status": new_status
    }

@router.get("/teacher/{teacher_id}/details")
async def get_teacher_details_with_stats(
    teacher_id: str,
    db: AsyncSession = Depends(get_db)
):
    """
    Get teacher details with attendance and leave statistics.
    """
    # Get teacher details
    teacher_stmt = select(Teacher).where(Teacher.teacherid == teacher_id)
    teacher_result = await db.execute(teacher_stmt)
    teacher = teacher_result.scalar_one_or_none()
    
    if not teacher:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Teacher with ID {teacher_id} not found"
        )

    # Get leave statistics - count approved leaves this year
    current_year = datetime.now().year
    leave_stmt = (
        select(func.coalesce(func.sum(TeacherLeaveManagement.numberofdays), 0))
        .where(TeacherLeaveManagement.teacherid == teacher_id)
        .where(TeacherLeaveManagement.status == "approved")
        .where(func.extract('year', TeacherLeaveManagement.fromdate) == current_year)
    )
    leave_result = await db.execute(leave_stmt)
    total_leaves_taken = leave_result.scalar_one() or 0

    # Get attendance statistics (last 30 days)
    thirty_days_ago = date.today() - timedelta(days=30)
    
    # Present days
    present_stmt = (
        select(func.count(TeacherAttendance.id))
        .where(TeacherAttendance.teacherid == teacher_id)
        .where(TeacherAttendance.attendance == "present")
        .where(TeacherAttendance.datetime >= thirty_days_ago)
    )
    present_result = await db.execute(present_stmt)
    present_days = present_result.scalar_one() or 0
    
    # Absent days
    absent_stmt = (
        select(func.count(TeacherAttendance.id))
        .where(TeacherAttendance.teacherid == teacher_id)
        .where(TeacherAttendance.attendance == "absent")
        .where(TeacherAttendance.datetime >= thirty_days_ago)
    )
    absent_result = await db.execute(absent_stmt)
    absent_days = absent_result.scalar_one() or 0

    # Calculate attendance percentage
    total_days = present_days + absent_days
    attendance_percentage = round((present_days / max(total_days, 1)) * 100, 2) if total_days > 0 else 100

    return {
        "teacherid": teacher.teacherid,
        "name": teacher.name,
        "email": teacher.email,
        "subject": teacher.subject,
        "phone": teacher.phone,
        "joiningyear": teacher.joiningyear,
        "gender": teacher.gender,
        "classteacherofsection": teacher.classteacherofsection,
        "address": teacher.address,
        "city": teacher.city,
        "state": teacher.state,
        "pincode": teacher.pincode,
        "bloodgroup": teacher.bloodgroup,
        "attendance_percentage": attendance_percentage,
        "total_leaves_taken": total_leaves_taken,
        "present_days": present_days,
        "absent_days": absent_days
    }
