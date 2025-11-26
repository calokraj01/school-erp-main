from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import Any, List, Dict, Optional
from datetime import datetime, timedelta, date

from db.database import get_db
from models.models import Parent, Student, Attendance
from api.v1.endpoints.parent_auth import get_current_parent

router = APIRouter()

@router.get("/{student_id}")
async def get_student_attendance(
    student_id: str,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    current_parent: Parent = Depends(get_current_parent),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Get attendance records for a specific student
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
    
    # Set default date range if not provided
    if not end_date:
        end_date = datetime.now().date()
    if not start_date:
        start_date = end_date - timedelta(days=30)  # Default to last 30 days
    
    # Query attendance records
    attendance_query = select(Attendance).where(
        Attendance.studentid == student_id,
        Attendance.datetime >= start_date,
        Attendance.datetime <= end_date + timedelta(days=1)  # Include end_date
    ).order_by(Attendance.datetime.desc())
    
    attendance_result = await db.execute(attendance_query)
    attendance_records = attendance_result.scalars().all()
    
    # Calculate attendance statistics
    total_days = len(attendance_records)
    present_days = sum(1 for a in attendance_records if a.morningatt == 'Present' and a.noonatt == 'Present')
    half_days = sum(1 for a in attendance_records if 
                   (a.morningatt == 'Present' and a.noonatt == 'Absent') or 
                   (a.morningatt == 'Absent' and a.noonatt == 'Present'))
    absent_days = sum(1 for a in attendance_records if a.morningatt == 'Absent' and a.noonatt == 'Absent')
    
    attendance_percentage = (present_days + (half_days * 0.5)) / total_days * 100 if total_days > 0 else 0
    
    return {
        "student_id": student_id,
        "student_name": student.name,
        "class": student.class_,
        "roll_no": student.rollno,
        "date_range": {
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat()
        },
        "statistics": {
            "total_days": total_days,
            "present_days": present_days,
            "half_days": half_days,
            "absent_days": absent_days,
            "attendance_percentage": round(attendance_percentage, 2)
        },
        "records": [
            {
                "date": record.datetime.date().isoformat() if record.datetime else None,
                "morning_attendance": record.morningatt,
                "noon_attendance": record.noonatt,
                "status": "Present" if record.morningatt == "Present" and record.noonatt == "Present" 
                         else "Half Day" if record.morningatt == "Present" or record.noonatt == "Present"
                         else "Absent"
            }
            for record in attendance_records
        ]
    }

@router.get("/monthly-summary/{student_id}")
async def get_monthly_attendance_summary(
    student_id: str,
    year: int = Query(..., description="Year for the attendance summary"),
    month: int = Query(..., description="Month for the attendance summary (1-12)"),
    current_parent: Parent = Depends(get_current_parent),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Get monthly attendance summary for a specific student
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
    
    # Validate month
    if month < 1 or month > 12:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Month must be between 1 and 12"
        )
    
    # Calculate start and end dates for the month
    import calendar
    _, last_day = calendar.monthrange(year, month)
    start_date = date(year, month, 1)
    end_date = date(year, month, last_day)
    
    # Query attendance records
    attendance_query = select(Attendance).where(
        Attendance.studentid == student_id,
        Attendance.datetime >= start_date,
        Attendance.datetime <= end_date + timedelta(days=1)  # Include end_date
    ).order_by(Attendance.datetime)
    
    attendance_result = await db.execute(attendance_query)
    attendance_records = attendance_result.scalars().all()
    
    # Create a daily attendance map
    daily_attendance = {}
    for day in range(1, last_day + 1):
        current_date = date(year, month, day)
        daily_attendance[current_date.isoformat()] = {
            "date": current_date.isoformat(),
            "day": current_date.day,
            "status": "No Record",
            "morning": "No Record",
            "noon": "No Record"
        }
    
    # Fill in the attendance records
    for record in attendance_records:
        if not record.datetime:
            continue
            
        record_date = record.datetime.date()
        date_key = record_date.isoformat()
        
        if date_key in daily_attendance:
            status = "Present" if record.morningatt == "Present" and record.noonatt == "Present" \
                    else "Half Day" if record.morningatt == "Present" or record.noonatt == "Present" \
                    else "Absent"
            
            daily_attendance[date_key] = {
                "date": date_key,
                "day": record_date.day,
                "status": status,
                "morning": record.morningatt,
                "noon": record.noonatt
            }
    
    # Calculate monthly statistics
    total_days = len(attendance_records)
    present_days = sum(1 for a in attendance_records if a.morningatt == 'Present' and a.noonatt == 'Present')
    half_days = sum(1 for a in attendance_records if 
                   (a.morningatt == 'Present' and a.noonatt == 'Absent') or 
                   (a.morningatt == 'Absent' and a.noonatt == 'Present'))
    absent_days = sum(1 for a in attendance_records if a.morningatt == 'Absent' and a.noonatt == 'Absent')
    
    attendance_percentage = (present_days + (half_days * 0.5)) / total_days * 100 if total_days > 0 else 0
    
    return {
        "student_id": student_id,
        "student_name": student.name,
        "class": student.class_,
        "year": year,
        "month": month,
        "month_name": calendar.month_name[month],
        "statistics": {
            "total_school_days": total_days,
            "present_days": present_days,
            "half_days": half_days,
            "absent_days": absent_days,
            "attendance_percentage": round(attendance_percentage, 2)
        },
        "daily_attendance": list(daily_attendance.values())
    }
