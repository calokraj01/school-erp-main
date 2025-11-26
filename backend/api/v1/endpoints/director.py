from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update, text
from pydantic import BaseModel, EmailStr, validator
from typing import Optional
import logging

from core import security
from db.database import get_db
from models.models import LoginDirector
from api.v1.endpoints.auth import get_current_user
from schemas.auth import TokenData

logger = logging.getLogger(__name__)

router = APIRouter()

class DirectorProfileRead(BaseModel):
    directorid: str
    username: str
    name: Optional[str] = None
    email: Optional[str] = None
    phoneno: Optional[str] = None

    class Config:
        from_attributes = True

class DirectorProfileUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phoneno: Optional[str] = None

    @validator('phoneno')
    def validate_phone(cls, v):
        if v and (len(v) != 10 or not v.isdigit()):
            raise ValueError('Phone number must be exactly 10 digits')
        return v

class DirectorPasswordChange(BaseModel):
    current_password: str
    new_password: str

@router.get("/profile", response_model=DirectorProfileRead)
async def get_director_profile(
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Get director profile information"""
    if current_user.role != "director":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only directors can access this endpoint"
        )
    
    logger.info(f"Fetching director profile for: {current_user.user_id}")
    
    # Use raw SQL to get the exact data from the table
    try:
        stmt = text("""
            SELECT directorid, username, name, email, phoneno 
            FROM login_director 
            WHERE directorid = :director_id
        """)
        result = await db.execute(stmt, {"director_id": current_user.user_id})
        row = result.fetchone()
        
        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Director profile not found"
            )
        
        logger.info(f"Raw database row: {dict(row._mapping)}")
        
        return DirectorProfileRead(
            directorid=row.directorid,
            username=row.username,
            name=row.name,
            email=row.email,
            phoneno=row.phoneno
        )
        
    except Exception as e:
        logger.error(f"Error fetching director profile: {str(e)}")
        # Fallback to ORM method
        stmt = select(LoginDirector).where(LoginDirector.directorid == current_user.user_id)
        result = await db.execute(stmt)
        director = result.scalar_one_or_none()
        
        if not director:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Director profile not found"
            )
        
        # Log all attributes of the director object
        director_attrs = {}
        for attr in dir(director):
            if not attr.startswith('_') and not callable(getattr(director, attr)):
                try:
                    value = getattr(director, attr)
                    director_attrs[attr] = value
                except:
                    pass
        
        logger.info(f"Director object attributes: {director_attrs}")
        
        return DirectorProfileRead(
            directorid=director.directorid,
            username=director.username,
            name=getattr(director, 'name', None),
            email=getattr(director, 'email', None),
            phoneno=getattr(director, 'phoneno', None)
        )

@router.put("/profile", response_model=DirectorProfileRead)
async def update_director_profile(
    profile_update: DirectorProfileUpdate,
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update director profile information"""
    if current_user.role != "director":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only directors can access this endpoint"
        )
    
    # Use raw SQL for update to ensure we're using the correct column names
    try:
        update_fields = []
        params = {"director_id": current_user.user_id}
        
        if profile_update.name is not None:
            update_fields.append("name = :name")
            params["name"] = profile_update.name
        
        if profile_update.email is not None:
            update_fields.append("email = :email")
            params["email"] = profile_update.email
        
        if profile_update.phoneno is not None:
            update_fields.append("phoneno = :phoneno")
            params["phoneno"] = profile_update.phoneno
        
        if update_fields:
            stmt = text(f"""
                UPDATE login_director 
                SET {', '.join(update_fields)}
                WHERE directorid = :director_id
            """)
            await db.execute(stmt, params)
            await db.commit()
        
        # Fetch updated data
        stmt = text("""
            SELECT directorid, username, name, email, phoneno 
            FROM login_director 
            WHERE directorid = :director_id
        """)
        result = await db.execute(stmt, {"director_id": current_user.user_id})
        row = result.fetchone()
        
        logger.info(f"Director profile updated: {current_user.user_id}")
        
        return DirectorProfileRead(
            directorid=row.directorid,
            username=row.username,
            name=row.name,
            email=row.email,
            phoneno=row.phoneno
        )
        
    except Exception as e:
        logger.error(f"Error updating director profile: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to update profile"
        )

@router.post("/change-password")
async def change_director_password(
    password_change: DirectorPasswordChange,
    current_user: TokenData = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Change director password"""
    if current_user.role != "director":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only directors can access this endpoint"
        )
    
    # Use raw SQL to get current password
    try:
        stmt = text("""
            SELECT password FROM login_director 
            WHERE directorid = :director_id
        """)
        result = await db.execute(stmt, {"director_id": current_user.user_id})
        row = result.fetchone()
        
        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Director not found"
            )
        
        # Verify current password
        if not security.verify_password(password_change.current_password, row.password):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect"
            )
        
        # Update password
        hashed_password = security.get_password_hash(password_change.new_password)
        stmt = text("""
            UPDATE login_director 
            SET password = :password 
            WHERE directorid = :director_id
        """)
        await db.execute(stmt, {
            "password": hashed_password,
            "director_id": current_user.user_id
        })
        await db.commit()
        
        logger.info(f"Director password changed: {current_user.user_id}")
        
        return {"message": "Password changed successfully"}
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error changing director password: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to change password"
        )
