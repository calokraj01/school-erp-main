from typing import Any, List
from datetime import date
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_
from db.database import get_db
from models.models import Notification
from schemas.notification import (
    Notification as NotificationSchema,
    NotificationCreate,
    NotificationUpdate,
    NotificationResponse
)
from schemas.auth import TokenData
from api.v1.endpoints.auth import get_current_user

router = APIRouter()

@router.get("/", response_model=List[NotificationSchema])
async def read_notifications(
    skip: int = 0,
    limit: int = 100,
    active_only: bool = True,
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Retrieve notifications.
    """
    query = select(Notification)
    
    if active_only:
        today = date.today()
        # Only show notifications that are active (not expired) and either already sent or scheduled for today/past
        query = query.where(
            and_(
                Notification.enddate >= today,
                Notification.senddate <= today
            )
        )
    
    # Filter notifications based on user role
    if current_user.role == "teacher":
        query = query.where(
            or_(
                Notification.to == "all",
                Notification.to == "teacher"
            )
        )
    elif current_user.role == "parent":
        query = query.where(
            or_(
                Notification.to == "all",
                Notification.to == "parent"
            )
        )
    elif current_user.role == "director":
        query = query.where(
            or_(
                Notification.to == "all",
                Notification.to == "director"
            )
        )
    
    query = query.order_by(Notification.createddate.desc()).offset(skip).limit(limit)
    result = await db.execute(query)
    notifications = result.scalars().all()
    
    return notifications

@router.get("/upcoming", response_model=List[NotificationSchema])
async def read_upcoming_notifications(
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Retrieve upcoming notifications (not yet sent or active but not expired).
    """
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    today = date.today()
    
    # Get notifications that are either:
    # 1. Not yet sent (senddate > today)
    # 2. Active but not expired (senddate <= today AND enddate >= today)
    query = select(Notification).where(
        or_(
            Notification.senddate > today,
            and_(
                Notification.senddate <= today,
                Notification.enddate >= today
            )
        )
    ).order_by(Notification.senddate.asc())
    
    result = await db.execute(query)
    notifications = result.scalars().all()
    
    return notifications

@router.get("/history", response_model=List[NotificationSchema])
async def read_notification_history(
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Retrieve all notifications ever created.
    """
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    query = select(Notification).order_by(Notification.createddate.desc())
    result = await db.execute(query)
    notifications = result.scalars().all()
    
    return notifications

@router.get("/{notification_id}", response_model=NotificationSchema)
async def read_notification(
    notification_id: int,
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Get notification by ID.
    """
    result = await db.execute(
        select(Notification).where(Notification.notificationid == notification_id)
    )
    notification = result.scalar_one_or_none()
    
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    
    return notification

@router.post("/", response_model=NotificationResponse)
async def create_notification(
    notification: NotificationCreate,
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Create new notification.
    """
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    db_notification = Notification(
        **notification.dict(),
        createddate=date.today()
    )
    db.add(db_notification)
    await db.commit()
    await db.refresh(db_notification)
    
    return NotificationResponse(
        success=True,
        message="Notification created successfully",
        data={"notificationid": db_notification.notificationid},
        notification_type="success"
    )

@router.put("/{notification_id}", response_model=NotificationResponse)
async def update_notification(
    notification_id: int,
    notification_in: NotificationUpdate,
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Update a notification.
    """
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    result = await db.execute(
        select(Notification).where(Notification.notificationid == notification_id)
    )
    notification = result.scalar_one_or_none()
    
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    
    update_data = notification_in.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(notification, field, value)
    
    await db.commit()
    await db.refresh(notification)
    
    return NotificationResponse(
        success=True,
        message="Notification updated successfully",
        notification_type="success"
    )

@router.delete("/{notification_id}", response_model=NotificationResponse)
async def delete_notification(
    notification_id: int,
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Delete a notification.
    """
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=403, detail="Not enough permissions")
    
    result = await db.execute(
        select(Notification).where(Notification.notificationid == notification_id)
    )
    notification = result.scalar_one_or_none()
    
    if not notification:
        raise HTTPException(status_code=404, detail="Notification not found")
    
    await db.delete(notification)
    await db.commit()
    
    return NotificationResponse(
        success=True,
        message="Notification deleted successfully",
        notification_type="success"
    )
