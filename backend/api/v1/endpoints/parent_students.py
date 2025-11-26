from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import List

from db.database import get_db
from models.models import Student
from schemas.student import StudentResponse
from .parent_auth import get_current_parent

router = APIRouter()

@router.get("/{parent_id}", response_model=List[StudentResponse])
async def get_students_by_parent_id(
    parent_id: str,
    current_parent=Depends(get_current_parent),
    db: AsyncSession = Depends(get_db)
):
    """Get all students for a specific parent"""
    
    # Security check: ensure parent can only access their own children
    if str(current_parent.parentid) != parent_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. You can only view your own children."
        )
    
    try:
        # Query students by parent ID
        result = await db.execute(
            select(Student).where(Student.parentid == parent_id)
        )
        students = result.scalars().all()
        
        # Convert to response format with proper date handling
        student_responses = []
        for student in students:
            student_dict = {
                'studentid': student.studentid,
                'name': student.name,
                'rollno': student.rollno,
                'gender': student.gender,
                'class_': student.class_,  # Note: using class_ for the alias
                'joiningyear': student.joiningyear,
                'bus': student.bus,
                'bloodgroup': student.bloodgroup,
                'dob': student.dob.strftime('%Y-%m-%d') if student.dob else None,
                'parentname': student.parentname,
                'address': student.address,
                'city': student.city,
                'state': student.state,
                'pincode': student.pincode,
                'quarterlytotalmarks': student.quarterlytotalmarks,
                'quarterlypercentage': student.quarterlypercentage,
                'halfyearlytotalmarks': student.halfyearlytotalmarks,
                'halfyearlypercentage': student.halfyearlypercentage,
                'annualtotalmarks': student.annualtotalmarks,
                'annualpercentage': student.annualpercentage,
            }
            student_responses.append(StudentResponse(**student_dict))
        
        return student_responses
        
    except Exception as e:
        print(f"Error fetching students for parent {parent_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to fetch students"
        )

@router.get("/student/{student_id}", response_model=StudentResponse)
async def get_student_by_id(
    student_id: str,
    current_parent=Depends(get_current_parent),
    db: AsyncSession = Depends(get_db)
):
    """Get a specific student by ID (only if parent owns the student)"""
    
    try:
        # Query student by ID
        result = await db.execute(
            select(Student).where(Student.studentid == student_id)
        )
        student = result.scalar_one_or_none()
        
        if not student:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Student not found"
            )
        
        # Security check: ensure parent can only access their own children
        if str(student.parentid) != str(current_parent.parentid):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied. You can only view your own children."
            )
        
        # Convert to response format with proper date handling
        student_dict = {
            'studentid': student.studentid,
            'name': student.name,
            'rollno': student.rollno,
            'gender': student.gender,
            'class_': student.class_,
            'joiningyear': student.joiningyear,
            'bus': student.bus,
            'bloodgroup': student.bloodgroup,
            'dob': student.dob.strftime('%Y-%m-%d') if student.dob else None,
            'parentname': student.parentname,
            'address': student.address,
            'city': student.city,
            'state': student.state,
            'pincode': student.pincode,
            'quarterlytotalmarks': student.quarterlytotalmarks,
            'quarterlypercentage': student.quarterlypercentage,
            'halfyearlytotalmarks': student.halfyearlytotalmarks,
            'halfyearlypercentage': student.halfyearlypercentage,
            'annualtotalmarks': student.annualtotalmarks,
            'annualpercentage': student.annualpercentage,
        }
        
        return StudentResponse(**student_dict)
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error fetching student {student_id}: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to fetch student"
        )
