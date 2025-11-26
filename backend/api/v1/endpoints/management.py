from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status, Request
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from datetime import datetime
import bcrypt
import logging

from db.database import get_db
from schemas.management import (
    ManagementCreate,
    ManagementUpdate,
    ManagementRead,
    ManagementPasswordReset,
    ManagementResponse
)
from schemas.auth import TokenData
from api.v1.endpoints.auth import get_current_user

logger = logging.getLogger(__name__)
router = APIRouter()

def generate_management_id(existing_ids: List[str]) -> str:
    """Generate next management ID in format M00001, M00002, etc."""
    if not existing_ids:
        return "M00001"
    
    # Extract numbers and find the highest
    numbers = []
    for id_str in existing_ids:
        if id_str.startswith('M') and len(id_str) == 6:
            try:
                numbers.append(int(id_str[1:]))
            except ValueError:
                continue
    
    next_num = max(numbers) + 1 if numbers else 1
    return f"M{next_num:05d}"

@router.get("/all")
async def get_all_managers(
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    """Get all management users"""
    logger.info(f"User {current_user.username} requesting all managers")
    
    if current_user.role not in ["director", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to view managers"
        )
    
    try:
        # Query both tables with a LEFT JOIN
        query = text("""
            SELECT 
                m.managementid,
                m.name,
                m.email,
                m.phoneno,
                lm.username,
                lm.login_time,
                lm.logout_time
            FROM management m
            LEFT JOIN login_management lm ON m.managementid = lm.managementid
            ORDER BY m.managementid
        """)
        
        result = await db.execute(query)
        rows = result.fetchall()
        
        logger.info(f"Found {len(rows)} management records")
        
        managers = []
        for row in rows:
            manager_data = {
                "managementid": row.managementid,
                "name": row.name,
                "email": row.email,
                "phoneno": row.phoneno,
                "username": row.username or "",
                "login_time": row.login_time,
                "logout_time": row.logout_time
            }
            managers.append(manager_data)
            logger.info(f"Processed manager: {manager_data['managementid']} - {manager_data['name']}")
        
        logger.info(f"Returning {len(managers)} managers")
        return managers
        
    except Exception as e:
        logger.error(f"Error fetching managers: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching managers: {str(e)}"
        )

@router.get("/next-id")
async def get_next_manager_id(
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    """Get the next available manager ID"""
    logger.info(f"User {current_user.username} requesting next manager ID")
    
    if current_user.role not in ["director", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to get next manager ID"
        )
    
    try:
        # Get existing management IDs
        query = text("SELECT managementid FROM management ORDER BY managementid DESC LIMIT 1")
        result = await db.execute(query)
        last_row = result.fetchone()
        
        if last_row:
            last_id = last_row.managementid
            # Extract number from M00001 format
            number = int(last_id[1:]) + 1
            next_id = f"M{number:05d}"
        else:
            next_id = "M00001"
        
        username = f"mgmt_{next_id.lower()}"
        
        logger.info(f"Generated next ID: {next_id}, username: {username}")
        
        return {
            "next_id": next_id,
            "username": username
        }
        
    except Exception as e:
        logger.error(f"Error getting next manager ID: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error getting next manager ID: {str(e)}"
        )

# Add a new endpoint to get current user profile
@router.get("/profile")
async def get_current_user_profile(
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    """Get current user's profile"""
    logger.info(f"User {current_user.username} requesting their profile")
    
    try:
        # Check if the user is a management user
        if current_user.role != "management":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not a management user"
            )
        
        # Query the management table to get the user's profile
        query = text("""
            SELECT 
                m.managementid,
                m.name,
                m.email,
                m.phoneno
            FROM management m
            JOIN login_management lm ON m.managementid = lm.managementid
            WHERE lm.username = :username
        """)
        
        result = await db.execute(query, {"username": current_user.username})
        row = result.fetchone()
        
        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Management profile not found"
            )
        
        logger.info(f"Found profile for {current_user.username}")
        
        return {
            "managementid": row.managementid,
            "name": row.name,
            "email": row.email,
            "phoneno": row.phoneno
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching profile: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error fetching profile: {str(e)}"
        )

@router.post("/create")
async def create_manager(
    manager_data: ManagementCreate,
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    """Create a new management user"""
    logger.info(f"User {current_user.username} creating new manager")
    
    if current_user.role not in ["director", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to create managers"
        )
    
    try:
        # Get existing management IDs to generate new one
        id_query = text("SELECT managementid FROM management ORDER BY managementid")
        id_result = await db.execute(id_query)
        existing_ids = [row.managementid for row in id_result.fetchall()]
        
        # Generate new ID
        new_id = generate_management_id(existing_ids)
        
        # Check if email already exists
        email_check = text("SELECT managementid FROM management WHERE email = :email")
        email_result = await db.execute(email_check, {"email": manager_data.email})
        if email_result.fetchone():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already exists"
            )
        
        # Check if username already exists
        username_check = text("SELECT managementid FROM login_management WHERE username = :username")
        username_result = await db.execute(username_check, {"username": manager_data.username})
        if username_result.fetchone():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already exists"
            )
        
        # Hash password
        hashed_password = bcrypt.hashpw(manager_data.password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        
        # Insert into management table
        management_insert = text("""
            INSERT INTO management (managementid, name, email, phoneno)
            VALUES (:managementid, :name, :email, :phoneno)
        """)
        await db.execute(management_insert, {
            "managementid": new_id,  # Use the auto-generated ID
            "name": manager_data.name,
            "email": manager_data.email,
            "phoneno": manager_data.phoneno
        })
        
        # Insert into login_management table
        login_insert = text("""
            INSERT INTO login_management (managementid, username, password)
            VALUES (:managementid, :username, :password)
        """)
        await db.execute(login_insert, {
            "managementid": new_id,  # Use the auto-generated ID
            "username": manager_data.username,
            "password": hashed_password
        })
        
        await db.commit()
        
        logger.info(f"Successfully created manager: {new_id}")
        return {
            "success": True,
            "message": "Manager created successfully",
            "managementid": new_id
        }
        
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger.error(f"Error creating manager: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating manager: {str(e)}"
        )

@router.put("/{manager_id}")
async def update_manager(
    manager_id: str,
    manager_data: ManagementUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    """Update a management user"""
    logger.info(f"User {current_user.username} updating manager {manager_id}")
    
    if current_user.role not in ["director", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to update managers"
        )
    
    try:
        # Check if manager exists
        check_query = text("SELECT managementid FROM management WHERE managementid = :id")
        check_result = await db.execute(check_query, {"id": manager_id})
        if not check_result.fetchone():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Manager not found"
            )
        
        # Build update query dynamically
        update_fields = []
        params = {"id": manager_id}
        
        if manager_data.name is not None:
            update_fields.append("name = :name")
            params["name"] = manager_data.name
        
        if manager_data.email is not None:
            # Check if email already exists for another manager
            email_check = text("SELECT managementid FROM management WHERE email = :email AND managementid != :id")
            email_result = await db.execute(email_check, {"email": manager_data.email, "id": manager_id})
            if email_result.fetchone():
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Email already exists"
                )
            update_fields.append("email = :email")
            params["email"] = manager_data.email
        
        if manager_data.phoneno is not None:
            update_fields.append("phoneno = :phoneno")
            params["phoneno"] = manager_data.phoneno
        
        if update_fields:
            update_query = text(f"UPDATE management SET {', '.join(update_fields)} WHERE managementid = :id")
            await db.execute(update_query, params)
            await db.commit()
        
        logger.info(f"Successfully updated manager: {manager_id}")
        return {
            "success": True,
            "message": "Manager updated successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger.error(f"Error updating manager: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error updating manager: {str(e)}"
        )

@router.delete("/{manager_id}")
async def delete_manager(
    manager_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    """Delete a management user"""
    logger.info(f"User {current_user.username} deleting manager {manager_id}")
    
    if current_user.role not in ["director", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to delete managers"
        )
    
    try:
        # Check if manager exists
        check_query = text("SELECT managementid FROM management WHERE managementid = :id")
        check_result = await db.execute(check_query, {"id": manager_id})
        if not check_result.fetchone():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Manager not found"
            )
        
        # Delete from login_management first (foreign key constraint)
        login_delete = text("DELETE FROM login_management WHERE managementid = :id")
        await db.execute(login_delete, {"id": manager_id})
        
        # Delete from management
        management_delete = text("DELETE FROM management WHERE managementid = :id")
        await db.execute(management_delete, {"id": manager_id})
        
        await db.commit()
        
        logger.info(f"Successfully deleted manager: {manager_id}")
        return {
            "success": True,
            "message": "Manager deleted successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger.error(f"Error deleting manager: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error deleting manager: {str(e)}"
        )

@router.post("/{manager_id}/reset-password")
async def reset_manager_password(
    manager_id: str,
    password_data: ManagementPasswordReset,
    db: AsyncSession = Depends(get_db),
    current_user: TokenData = Depends(get_current_user)
):
    """Reset a management user's password"""
    logger.info(f"User {current_user.username} resetting password for manager {manager_id}")
    
    if current_user.role not in ["director", "admin"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to reset passwords"
        )
    
    try:
        # Check if manager exists
        check_query = text("SELECT managementid FROM login_management WHERE managementid = :id")
        check_result = await db.execute(check_query, {"id": manager_id})
        if not check_result.fetchone():
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Manager login not found"
            )
        
        # Hash new password
        hashed_password = bcrypt.hashpw(password_data.new_password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')
        
        # Update password
        password_update = text("UPDATE login_management SET password = :password WHERE managementid = :id")
        await db.execute(password_update, {"password": hashed_password, "id": manager_id})
        
        await db.commit()
        
        logger.info(f"Successfully reset password for manager: {manager_id}")
        return {
            "success": True,
            "message": "Password reset successfully"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger.error(f"Error resetting password: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error resetting password: {str(e)}"
        )
