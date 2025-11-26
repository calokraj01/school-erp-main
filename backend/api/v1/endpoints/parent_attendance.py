from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import and_, func, extract
from typing import Any, List, Dict, Optional
from datetime import datetime, timedelta, date
import calendar

from db.database import get_db
from models.models import Parent, Student, Attendance
from api.v1.endpoints.parent_auth import get_current_parent

router = APIRouter()

@router.get("/student/{student_id}")
async def get_student_attendance_summary(
    student_id: str,
    current_parent: Parent = Depends(get_current_parent),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Get attendance summary for a specific student (for dashboard display)
    """
    # Verify the student belongs to the parent
    student_query = select(Student).where(
        Student.studentid == student_id,
        Student.parentid == current_parent.parentid
    )
    student_result = await db.execute(student_query)
    student = student_result.scalars().first()
    
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found or does not belong to the parent"
        )
    
    # Get current month's attendance
    current_date = datetime.now()
    start_of_month = current_date.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    # Query attendance records for current month
    attendance_query = select(Attendance).where(
        and_(
            Attendance.studentid == student_id,
            Attendance.datetime >= start_of_month,
            Attendance.datetime <= current_date
        )
    ).order_by(Attendance.datetime.desc())
    
    attendance_result = await db.execute(attendance_query)
    attendance_records = attendance_result.scalars().all()
    
    # Calculate attendance statistics
    total_days = len(attendance_records)
    present_days = 0
    half_days = 0
    absent_days = 0
    
    # Recent attendance for dashboard display (last 5 days)
    recent_attendance = []
    
    for i, record in enumerate(attendance_records[:5]):  # Last 5 records
        morning_present = record.morningatt and record.morningatt.lower() == 'present'
        noon_present = record.noonatt and record.noonatt.lower() == 'present'
        
        if morning_present and noon_present:
            status = "Present"
            present_days += 1
        elif morning_present or noon_present:
            status = "Half Day"
            half_days += 1
        else:
            status = "Absent"
            absent_days += 1
        
        # Format date for display
        record_date = record.datetime
        day_name = record_date.strftime("%a").upper()
        date_str = record_date.strftime("%d %b %Y")
        
        recent_attendance.append({
            "day": day_name,
            "date": date_str,
            "morning": morning_present,
            "noon": noon_present,
            "status": status,
            "is_holiday": False  # You can add holiday logic here
        })
    
    # Calculate overall attendance percentage
    attendance_percentage = 0
    if total_days > 0:
        attendance_percentage = ((present_days + (half_days * 0.5)) / total_days) * 100
    
    return {
        "student_id": student_id,
        "student_name": student.name,
        "class": student.class_,
        "roll_no": student.rollno,
        "current_month": current_date.strftime("%B %Y"),
        "attendance_percentage": round(attendance_percentage, 0),
        "statistics": {
            "total_days": total_days,
            "present_days": present_days,
            "half_days": half_days,
            "absent_days": absent_days
        },
        "recent_attendance": recent_attendance,
        "today_status": recent_attendance[0]["status"] if recent_attendance else "No Record"
    }

@router.get("/student/{student_id}/detailed")
async def get_detailed_attendance(
    student_id: str,
    month: Optional[int] = Query(None, description="Month (1-12)"),
    year: Optional[int] = Query(None, description="Year"),
    current_parent: Parent = Depends(get_current_parent),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Get detailed attendance for attendance page with month/year filtering
    """
    # Verify the student belongs to the parent
    student_query = select(Student).where(
        Student.studentid == student_id,
        Student.parentid == current_parent.parentid
    )
    student_result = await db.execute(student_query)
    student = student_result.scalars().first()
    
    if not student:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Student not found or does not belong to the parent"
        )
    
    # Set default month/year if not provided
    current_date = datetime.now()
    if not month:
        month = current_date.month
    if not year:
        year = current_date.year
    
    # Validate month
    if month < 1 or month > 12:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Month must be between 1 and 12"
        )
    
    # Calculate start and end dates for the month
    _, last_day = calendar.monthrange(year, month)
    start_date = datetime(year, month, 1)
    end_date = datetime(year, month, last_day, 23, 59, 59)
    
    # Query attendance records for the specified month
    attendance_query = select(Attendance).where(
        and_(
            Attendance.studentid == student_id,
            Attendance.datetime >= start_date,
            Attendance.datetime <= end_date
        )
    ).order_by(Attendance.datetime.desc())
    
    attendance_result = await db.execute(attendance_query)
    attendance_records = attendance_result.scalars().all()
    
    # Process attendance data for detailed view
    daily_attendance = []
    present_count = 0
    absent_count = 0
    half_day_count = 0
    
    for record in attendance_records:
        morning_present = record.morningatt and record.morningatt.lower() == 'present'
        noon_present = record.noonatt and record.noonatt.lower() == 'present'
        
        if morning_present and noon_present:
            status = "Present"
            present_count += 1
        elif morning_present or noon_present:
            status = "Half Day"
            half_day_count += 1
        else:
            status = "Absent"
            absent_count += 1
        
        daily_attendance.append({
            "date": record.datetime.strftime("%d %b %Y"),
            "day": record.datetime.strftime("%A").upper()[:3],
            "morning": "Present" if morning_present else "Absent",
            "noon": "Present" if noon_present else "Absent",
            "status": status,
            "is_holiday": False  # Add holiday logic if needed
        })
    
    # Calculate monthly statistics
    total_days = len(attendance_records)
    attendance_percentage = 0
    if total_days > 0:
        attendance_percentage = ((present_count + (half_day_count * 0.5)) / total_days) * 100
    
    return {
        "student_id": student_id,
        "student_name": student.name,
        "class": student.class_,
        "month": month,
        "year": year,
        "month_name": calendar.month_name[month],
        "statistics": {
            "total_days": total_days,
            "present_days": present_count,
            "half_days": half_day_count,
            "absent_days": absent_count,
            "attendance_percentage": round(attendance_percentage, 2)
        },
        "daily_attendance": daily_attendance,
        "today_status": {
            "status": daily_attendance[0]["status"] if daily_attendance else "No Record"
        }
    }
