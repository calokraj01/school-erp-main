from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, delete, update, func, cast, Integer # Added cast and Integer
from typing import List, Optional, Dict
from datetime import date, time

from db.database import get_db
from models.models import Event as EventModel
from schemas.event import Event, EventCreate, EventUpdate
from schemas.auth import TokenData
from api.v1.endpoints.auth import get_current_user

router = APIRouter()

@router.post("/", response_model=Event, status_code=status.HTTP_201_CREATED)
async def create_event(
    event_in: EventCreate,
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    description = event_in.description if event_in.description is not None else ""
    db_event = EventModel(
        eventdate=event_in.eventdate,
        time=event_in.time,
        eventtitle=event_in.eventtitle,
        description=description,
        createddate=date.today()
    )
    db.add(db_event)
    await db.commit()
    await db.refresh(db_event)
    return db_event

@router.get("/", response_model=List[Event])
async def read_events(
    start_date: Optional[date] = Query(None, description="Filter events from this date (inclusive)"),
    end_date: Optional[date] = Query(None, description="Filter events up to this date (inclusive)"),
    upcoming_limit: Optional[int] = Query(None, description="Limit for upcoming events from today"),
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    query = select(EventModel)
    if start_date:
        query = query.where(EventModel.eventdate >= start_date)
    if end_date:
        query = query.where(EventModel.eventdate <= end_date)

    if upcoming_limit is not None:
        today_date = date.today()
        query = query.where(EventModel.eventdate >= today_date).order_by(EventModel.eventdate.asc(), EventModel.time.asc()).limit(upcoming_limit)
    else:
        query = query.order_by(EventModel.eventdate.asc(), EventModel.time.asc())

    result = await db.execute(query)
    events = result.scalars().all()
    return events

@router.get("/{event_id}", response_model=Event)
async def read_event(
    event_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    result = await db.execute(select(EventModel).where(EventModel.id == event_id))
    db_event = result.scalar_one_or_none()
    if db_event is None:
        raise HTTPException(status_code=404, detail="Event not found")
    return db_event

@router.put("/{event_id}", response_model=Event)
async def update_event_details(
    event_id: int,
    event_in: EventUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    result = await db.execute(select(EventModel).where(EventModel.id == event_id))
    db_event = result.scalar_one_or_none()
    if db_event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    update_data = event_in.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_event, key, value)

    await db.commit()
    await db.refresh(db_event)
    return db_event

@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_event_entry(
    event_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    result = await db.execute(select(EventModel).where(EventModel.id == event_id))
    db_event = result.scalar_one_or_none()
    if db_event is None:
        raise HTTPException(status_code=404, detail="Event not found")

    await db.delete(db_event)
    await db.commit()
    return None
