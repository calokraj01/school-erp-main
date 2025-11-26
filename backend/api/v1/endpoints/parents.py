from typing import Any, List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, or_

from db.database import get_db
from models.models import Parent, LoginParent, Student # Import Student if needed for future logic
from schemas.parent import ParentSchema, ParentCreateInternal
from schemas.auth import TokenData 
from api.v1.endpoints.auth import get_current_user 
from core.security import get_password_hash 
import logging
from datetime import datetime

logger = logging.getLogger(__name__)
router = APIRouter()

async def get_next_parent_id(db: AsyncSession) -> str:
    last_parent_result = await db.execute(
        select(Parent.parentid).order_by(Parent.parentid.desc()).limit(1)
    )
    last_parent_id = last_parent_result.scalar_one_or_none()

    if last_parent_id is None:
        return "P00001"
    
    try:
        prefix = last_parent_id[0]
        current_number = int(last_parent_id[1:])
        new_number = current_number + 1
        return f"{prefix}{new_number:05d}"
    except (ValueError, IndexError):
        all_ids_result = await db.execute(select(Parent.parentid))
        max_num = 0
        default_prefix = "P"
        for pid_tuple in all_ids_result.fetchall():
            pid_str = pid_tuple[0]
            if pid_str and pid_str[0].isalpha():
                default_prefix = pid_str[0]
            numeric_part = ''.join(filter(str.isdigit, pid_str))
            if numeric_part:
                max_num = max(max_num, int(numeric_part))
        return f"{default_prefix}{max_num + 1:05d}"

@router.get("/next-id/", response_model=dict)
async def get_next_parent_id_endpoint(
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")
    next_id = await get_next_parent_id(db)
    return {"next_parent_id": next_id}

@router.post("/", response_model=ParentSchema, status_code=status.HTTP_201_CREATED)
async def create_parent_with_login(
    parent_in: ParentCreateInternal,
    # student_id: Optional[str] = Query(None, description="Optional Student ID to associate with this parent"), # Example if you want to link student during parent creation
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")

    generated_parent_id = await get_next_parent_id(db)

    new_parent_data = {
        "parentid": generated_parent_id,
        "name": parent_in.name,
        "phone": parent_in.phone,
        "email": parent_in.email,
    }
    # Since Parent model no longer has studentid, we don't set it here.
    # If you need to associate a student, it would typically be done by setting
    # student.parentid = generated_parent_id when creating/updating the student.

    new_parent = Parent(**new_parent_data)
    db.add(new_parent)

    parent_username = f"parent_{generated_parent_id.lower()}"
    hashed_password = get_password_hash(parent_in.password)
    
    if not hasattr(LoginParent, '__tablename__'):
        logger.error("LoginParent model is not correctly defined or imported.")
        raise HTTPException(status_code=500, detail="Server configuration error regarding parent login.")

    new_login_parent = LoginParent(
        parentid=generated_parent_id,
        username=parent_username,
        password=hashed_password,
        login_time=datetime.utcnow(), 
        logout_time=datetime.utcnow() 
    )
    db.add(new_login_parent)

    try:
        await db.commit()
        await db.refresh(new_parent)
        logger.info(f"Parent {generated_parent_id} and login for {parent_username} created successfully.")
        return new_parent
    except Exception as e:
        await db.rollback()
        logger.error(f"Error creating parent or login: {e}")
        # Check if the error is due to unique constraint violation on email
        if "unique constraint" in str(e).lower() and "parents_email_key" in str(e).lower(): # Adjust key name if different
             raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=f"Parent with email '{parent_in.email}' already exists.")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to create parent: {str(e)}")


@router.get("/search/", response_model=List[ParentSchema])
async def search_existing_parents(
    query: str = Query(..., min_length=1, description="Search by Parent ID or Name"),
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    if current_user.role not in ["management", "director"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not enough permissions")

    search_term = f"%{query.lower()}%"
    
    # The select(Parent) will now work because Parent model no longer defines studentid
    # so SQLAlchemy won't try to select a non-existent column.
    result = await db.execute(
        select(Parent).where(
            or_(
                func.lower(Parent.parentid).like(search_term),
                func.lower(Parent.name).like(search_term)
            )
        ).order_by(Parent.name).limit(10) 
    )
    parents = result.scalars().all()
    if not parents:
        return [] # Return empty list, not an error, if no parents found
    return parents
