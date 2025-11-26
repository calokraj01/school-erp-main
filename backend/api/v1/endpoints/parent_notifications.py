from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import Any, List
from datetime import date

from db.database import get_db
from models.models import Parent, Notification
from api.v1.endpoints.parent_auth import get_current_parent

router = APIRouter()

@router.get("/")
async def get_notifications(
    current_parent: Parent = Depends(get_current_parent),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Get active notifications for parents
    """
    today = date.today()
    
    # Query notifications that are currently active for parents
    notification_query = select(Notification).where(
        # Show to parents or all
        ((Notification.to == 'all') | (Notification.to == 'parent')),
        # Current date is >= senddate
        Notification.senddate <= today,
        # Current date is < enddate (not expired)
        Notification.enddate > today
    ).order_by(Notification.createddate.desc())
    
    notification_result = await db.execute(notification_query)
    notifications = notification_result.scalars().all()
    
    return {
        "success": True,
        "total": len(notifications),
        "notifications": [
            {
                "id": notification.notificationid,
                "type": notification.type,
                "title": notification.title,
                "description": notification.description or "",
                "created_date": notification.createddate.strftime("%Y-%m-%d") if notification.createddate else "",
                "end_date": notification.enddate.strftime("%Y-%m-%d") if notification.enddate else "",
                "send_date": notification.senddate.strftime("%Y-%m-%d") if notification.senddate else "",
                "banner_type": notification.bannertype,
                "category": notification.type.title() if notification.type else "General"
            }
            for notification in notifications
        ]
    }
