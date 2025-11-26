from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from datetime import datetime

from db.database import get_db
from models.models import Parent, Student, FeeAlert
from api.v1.endpoints.parent_auth import get_current_parent

router = APIRouter()

@router.get("/summary")
async def get_fee_summary(
    db: Session = Depends(get_db),
    current_parent: Parent = Depends(get_current_parent)
) -> Dict[str, Any]:
    """
    Get fee summary for parent's children
    """
    # Get all fee alerts
    fee_alerts = db.query(FeeAlert).all()
    
    total_pending = sum(alert.pending for alert in fee_alerts if alert.pending > 0)
    total_paid = sum(alert.paid for alert in fee_alerts if alert.paid > 0)
    
    return {
        "total_pending": total_pending,
        "total_paid": total_paid,
        "pending_count": len([alert for alert in fee_alerts if alert.pending > 0]),
        "last_updated": datetime.now()
    }

@router.get("/details")
async def get_fee_details(
    db: Session = Depends(get_db),
    current_parent: Parent = Depends(get_current_parent)
) -> List[Dict[str, Any]]:
    """
    Get detailed fee information for parent's children
    """
    fee_alerts = db.query(FeeAlert).all()
    
    fee_details = []
    for alert in fee_alerts:
        fee_details.append({
            "id": alert.feealertid,
            "student_id": alert.studentid,
            "pending_amount": alert.pending,
            "paid_amount": alert.paid,
            "due_date": alert.duedate,
            "status": "pending" if alert.pending > 0 else "paid"
        })
    
    return fee_details

@router.get("/pending")
async def get_pending_fees(
    db: Session = Depends(get_db),
    current_parent: Parent = Depends(get_current_parent)
) -> List[Dict[str, Any]]:
    """
    Get only pending fees for parent's children
    """
    pending_fees = db.query(FeeAlert).filter(FeeAlert.pending > 0).all()
    
    result = []
    for fee in pending_fees:
        result.append({
            "id": fee.feealertid,
            "student_id": fee.studentid,
            "amount": fee.pending,
            "due_date": fee.duedate,
            "description": f"Pending fee for student {fee.studentid}"
        })
    
    return result
