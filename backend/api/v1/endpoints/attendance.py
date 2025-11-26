from typing import Any, List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, Body
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_, text, delete
from db.database import get_db
from models.models import Attendance, Student
from schemas.attendance import AttendanceCreate, AttendanceUpdate, AttendanceBulkCreate
from schemas.auth import TokenData
from api.v1.endpoints.auth import get_current_user

router = APIRouter()

@router.get("/{class_name}/{date}")
async def get_attendance_by_class_and_date(
    class_name: str,
    date: str,
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Get attendance records for a specific class and date.
    """
    try:
        # Parse date string to datetime
        attendance_date = datetime.strptime(date, "%Y-%m-%d").date()
        
        # Query for attendance records
        query = select(Attendance).where(
            and_(
                Attendance.class_ == class_name,
                func.date(Attendance.datetime) == attendance_date
            )
        )
        
        result = await db.execute(query)
        attendance_records = result.scalars().all()
        
        return attendance_records
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching attendance: {str(e)}")

@router.post("/{class_name}/{date}")
async def mark_attendance(
    class_name: str,
    date: str,
    attendance_records: List[dict] = Body(...),
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Mark attendance for a class on a specific date.
    """
    if current_user.role not in ["teacher", "management", "director"]:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    try:
        # Parse date string to datetime
        attendance_date = datetime.strptime(date, "%Y-%m-%d")
        
        # Delete existing attendance records for this class and date
        delete_query = delete(Attendance).where(
            and_(
                Attendance.class_ == class_name,
                func.date(Attendance.datetime) == attendance_date.date()
            )
        )
        await db.execute(delete_query)
        
        # Create new attendance records
        for record in attendance_records:
            new_attendance = Attendance(
                datetime=attendance_date,
                class_=class_name,
                studentid=record["studentID"],
                rollno=record.get("rollno", 0),
                name=record.get("name", ""),
                morningatt=record["morningatt"],
                noonatt=record["noonatt"]
            )
            db.add(new_attendance)
        
        await db.commit()
        
        return {"success": True, "message": "Attendance marked successfully"}
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=f"Error marking attendance: {str(e)}")

@router.post("/bulk")
async def create_bulk_attendance(
    data: AttendanceBulkCreate,
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Create bulk attendance records for a class on a specific date.
    """
    if current_user.role not in ["teacher", "management", "director"]:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    try:
        # Parse date string to datetime
        attendance_date = datetime.strptime(data.date, "%Y-%m-%d")
        
        # Delete existing attendance records for this class and date
        delete_query = delete(Attendance).where(
            and_(
                Attendance.class_ == data.class_,
                func.date(Attendance.datetime) == attendance_date.date()
            )
        )
        await db.execute(delete_query)
        
        # Create new attendance records
        for record in data.attendance_records:
            new_attendance = Attendance(
                datetime=attendance_date,
                class_=data.class_,
                studentid=record.studentid,
                rollno=record.rollno,
                name=record.name,
                morningatt=record.morningatt,
                noonatt=record.noonatt
            )
            db.add(new_attendance)
        
        await db.commit()
        
        return {
            "success": True,
            "message": "Attendance records created successfully",
            "data": {
                "created": len(data.attendance_records)
            }
        }
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
    except Exception as e:
        await db.rollback()
        raise HTTPException(status_code=500, detail=f"Error creating attendance records: {str(e)}")

@router.get("/stats")
async def get_attendance_stats(
    class_: str = Query(..., alias="class"),
    date: str = Query(...),
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Get attendance statistics for a class on a specific date.
    """
    try:
        # Parse date string to datetime
        attendance_date = datetime.strptime(date, "%Y-%m-%d").date()
        
        # Get total students in class
        student_count_query = select(func.count(Student.studentid)).where(Student.class_ == class_)
        student_count_result = await db.execute(student_count_query)
        total_students = student_count_result.scalar() or 0
        
        # Get attendance stats
        attendance_query = select(
            func.count(Attendance.id).label("total_records"),
            func.sum(func.cast(Attendance.morningatt == "present", Integer)).label("morning_present"),
            func.sum(func.cast(Attendance.noonatt == "present", Integer)).label("noon_present")
        ).where(
            and_(
                Attendance.class_ == class_,
                func.date(Attendance.datetime) == attendance_date
            )
        )
        
        attendance_result = await db.execute(attendance_query)
        stats = attendance_result.first()
        
        morning_present = stats.morning_present or 0
        noon_present = stats.noon_present or 0
        
        return {
            "total_students": total_students,
            "morning_present": morning_present,
            "morning_absent": total_students - morning_present,
            "noon_present": noon_present,
            "noon_absent": total_students - noon_present,
            "date": date
        }
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid date format. Use YYYY-MM-DD")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching attendance stats: {str(e)}")
