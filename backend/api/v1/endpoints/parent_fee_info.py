from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from typing import Dict, Any
from datetime import datetime

from db.database import get_db
from models.models import Student, FeeAlert
from .parent_auth import get_current_parent

router = APIRouter()

@router.get("/{student_id}")
async def get_student_fee_info(
    student_id: str,
    current_parent=Depends(get_current_parent),
    db: AsyncSession = Depends(get_db)
):
    """Get fee information for a specific student"""
    
    try:
        # Get the student and verify parent ownership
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
                detail="Access denied"
            )
        
        # Get fee alerts for this student
        fee_result = await db.execute(
            select(FeeAlert).where(FeeAlert.studentid == student_id)
        )
        fee_alerts = fee_result.scalars().all()
        
        # Process fee data by term
        fee_data = {}
        total_fee = 0
        total_paid = 0
        total_pending = 0
        
        for fee in fee_alerts:
            fee_data[fee.term] = {
                "term": fee.term,
                "total_fee": float(fee.totalfee) if fee.totalfee else 0.0,
                "paid": float(fee.paid) if fee.paid else 0.0,
                "pending": float(fee.pending) if fee.pending else 0.0,
                "updated_date": fee.updateddate.strftime('%Y-%m-%d') if fee.updateddate else None
            }
            total_fee += float(fee.totalfee) if fee.totalfee else 0.0
            total_paid += float(fee.paid) if fee.paid else 0.0
            total_pending += float(fee.pending) if fee.pending else 0.0
        
        # Ensure all terms are present
        for term in ["term1", "term2", "term3"]:
            if term not in fee_data:
                fee_data[term] = {
                    "term": term,
                    "total_fee": 0.0,
                    "paid": 0.0,
                    "pending": 0.0,
                    "updated_date": None
                }
        
        # Check feealert as string - only True if value is exactly "true"
        has_fee_alert = str(student.feealert).lower() == "true" if student.feealert else False
        
        return {
            "student_id": student_id,
            "student_name": student.name,
            "has_fee_alert": has_fee_alert,
            "fee_by_term": fee_data,
            "summary": {
                "total_fee": total_fee,
                "total_paid": total_paid,
                "total_pending": total_pending,
                "payment_percentage": round((total_paid / total_fee * 100) if total_fee > 0 else 0, 2)
            }
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error fetching fee info: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to fetch fee information"
        )
