from datetime import datetime, timedelta
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel

from db.database import get_db
from models.models import Parent, Student, Attendance, FeeAlert, Notification, Event
from api.v1.endpoints.parent_auth import get_current_parent

router = APIRouter()

# Schemas
class DashboardSummary(BaseModel):
    total_children: int
    pending_fees: float
    recent_notifications: int
    upcoming_events: int

class ChildInfo(BaseModel):
    id: int
    name: str
    class_name: str
    attendance_percentage: float
    pending_fees: float

@router.get("/summary", response_model=DashboardSummary)
async def get_dashboard_summary(
    db: Session = Depends(get_db),
    parent: Parent = Depends(get_current_parent)
):
    """Get dashboard summary for parent"""
    try:
        # Count children (students linked to this parent)
        children = db.query(Student).filter(Student.parentid == parent.parentid).all()
        total_children = len(children)
        
        # Calculate pending fees
        pending_fees = 0.0
        for child in children:
            fee_alerts = db.query(FeeAlert).filter(FeeAlert.studentid == child.studentid).all()
            for fee in fee_alerts:
                pending_fees += getattr(fee, 'pending', 0) or 0
        
        # Count recent notifications (last 30 days)
        thirty_days_ago = datetime.now() - timedelta(days=30)
        recent_notifications = db.query(Notification).filter(
            Notification.created_at >= thirty_days_ago
        ).count()
        
        # Count upcoming events (next 30 days)
        thirty_days_later = datetime.now() + timedelta(days=30)
        upcoming_events = db.query(Event).filter(
            Event.event_date >= datetime.now(),
            Event.event_date <= thirty_days_later
        ).count()
        
        return DashboardSummary(
            total_children=total_children,
            pending_fees=pending_fees,
            recent_notifications=recent_notifications,
            upcoming_events=upcoming_events
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching dashboard summary: {str(e)}")

@router.get("/children", response_model=List[ChildInfo])
async def get_children(
    db: Session = Depends(get_db),
    parent: Parent = Depends(get_current_parent)
):
    """Get all children for the current parent"""
    try:
        children = db.query(Student).filter(Student.parentid == parent.parentid).all()
        
        result = []
        for child in children:
            # Calculate attendance percentage
            total_attendance = db.query(Attendance).filter(Attendance.studentid == child.studentid).count()
            present_attendance = db.query(Attendance).filter(
                Attendance.studentid == child.studentid,
                Attendance.status == "Present"
            ).count()
            
            attendance_percentage = (present_attendance / total_attendance * 100) if total_attendance > 0 else 0
            
            # Calculate pending fees
            fee_alerts = db.query(FeeAlert).filter(FeeAlert.studentid == child.studentid).all()
            pending_fees = sum(getattr(fee, 'pending', 0) or 0 for fee in fee_alerts)
            
            result.append(ChildInfo(
                id=child.studentid,
                name=child.name,
                class_name=getattr(child, 'class_name', 'N/A'),
                attendance_percentage=round(attendance_percentage, 2),
                pending_fees=pending_fees
            ))
        
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching children: {str(e)}")
