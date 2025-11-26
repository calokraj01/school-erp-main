from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from typing import Any, List, Dict, Optional
from datetime import datetime, timedelta, date

from db.database import get_db
from models.models import Parent, Event
from api.v1.endpoints.parent_auth import get_current_parent

router = APIRouter()

@router.get("/")
async def get_events(
    skip: int = 0,
    limit: int = 10,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
    current_parent: Parent = Depends(get_current_parent),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Get school events with optional date filtering
    """
    # Build the query
    query = select(Event)
    
    # Apply date filters if provided
    if start_date:
        query = query.where(Event.eventdate >= start_date)
    if end_date:
        query = query.where(Event.eventdate <= end_date)
    
    # Apply pagination and ordering
    query = query.order_by(Event.eventdate.desc()).offset(skip).limit(limit)
    
    # Execute the query
    result = await db.execute(query)
    events = result.scalars().all()
    
    # Count total events (with filters but without pagination)
    count_query = select(Event)
    if start_date:
        count_query = count_query.where(Event.eventdate >= start_date)
    if end_date:
        count_query = count_query.where(Event.eventdate <= end_date)
    
    count_result = await db.execute(count_query)
    total_count = len(count_result.scalars().all())
    
    return {
        "total": total_count,
        "skip": skip,
        "limit": limit,
        "events": [
            {
                "id": event.id,
                "title": event.eventtitle,
                "description": event.description,
                "date": event.eventdate.isoformat() if event.eventdate else None,
                "time": event.time.isoformat() if event.time else None,
                "created_date": event.createddate.isoformat() if event.createddate else None
            }
            for event in events
        ]
    }

@router.get("/{event_id}")
async def get_event_detail(
    event_id: int,
    current_parent: Parent = Depends(get_current_parent),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Get detailed information about a specific event
    """
    # Query the event
    event_query = select(Event).where(Event.id == event_id)
    event_result = await db.execute(event_query)
    event = event_result.scalars().first()
    
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )
    
    return {
        "id": event.id,
        "title": event.eventtitle,
        "description": event.description,
        "date": event.eventdate.isoformat() if event.eventdate else None,
        "time": event.time.isoformat() if event.time else None,
        "created_date": event.createddate.isoformat() if event.createddate else None
    }

@router.get("/upcoming")
async def get_upcoming_events(
    days: int = 30,
    current_parent: Parent = Depends(get_current_parent),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Get upcoming events for the next X days
    """
    # Calculate the date range
    today = datetime.now().date()
    future_date = today + timedelta(days=days)
    
    # Query upcoming events
    event_query = select(Event).where(
        Event.eventdate >= today,
        Event.eventdate <= future_date
    ).order_by(Event.eventdate)
    
    event_result = await db.execute(event_query)
    events = event_result.scalars().all()
    
    # Group events by month
    events_by_month = {}
    for event in events:
        if not event.eventdate:
            continue
            
        month_key = event.eventdate.strftime("%B %Y")
        if month_key not in events_by_month:
            events_by_month[month_key] = []
            
        events_by_month[month_key].append({
            "id": event.id,
            "title": event.eventtitle,
            "description": event.description,
            "date": event.eventdate.isoformat(),
            "time": event.time.isoformat() if event.time else None,
            "day_of_week": event.eventdate.strftime("%A"),
            "day": event.eventdate.day
        })
    
    return {
        "days_range": days,
        "start_date": today.isoformat(),
        "end_date": future_date.isoformat(),
        "total_events": len(events),
        "events_by_month": [
            {
                "month": month,
                "events": month_events
            }
            for month, month_events in events_by_month.items()
        ]
    }

@router.get("/calendar")
async def get_events_calendar(
    year: int = Query(..., description="Year for the calendar"),
    month: int = Query(..., description="Month for the calendar (1-12)"),
    current_parent: Parent = Depends(get_current_parent),
    db: AsyncSession = Depends(get_db)
) -> Any:
    """
    Get events for a specific month in calendar format
    """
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
    
    # Query events for the month
    event_query = select(Event).where(
        Event.eventdate >= start_date,
        Event.eventdate <= end_date
    ).order_by(Event.eventdate)
    
    event_result = await db.execute(event_query)
    events = event_result.scalars().all()
    
    # Create a calendar structure
    cal = calendar.monthcalendar(year, month)
    
    # Group events by day
    events_by_day = {}
    for event in events:
        if not event.eventdate:
            continue
            
        day = event.eventdate.day
        if day not in events_by_day:
            events_by_day[day] = []
            
        events_by_day[day].append({
            "id": event.id,
            "title": event.eventtitle,
            "time": event.time.isoformat() if event.time else None
        })
    
    # Build the calendar with events
    calendar_data = []
    for week in cal:
        week_data = []
        for day in week:
            if day == 0:
                # Day outside the month
                week_data.append(None)
            else:
                day_events = events_by_day.get(day, [])
                week_data.append({
                    "day": day,
                    "date": date(year, month, day).isoformat(),
                    "events": day_events,
                    "has_events": len(day_events) > 0
                })
        calendar_data.append(week_data)
    
    return {
        "year": year,
        "month": month,
        "month_name": calendar.month_name[month],
        "calendar": calendar_data,
        "total_events": len(events)
    }
