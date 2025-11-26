from fastapi import APIRouter, Depends, HTTPException, status, Header
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from pydantic import BaseModel
from typing import List, Optional
from jose import jwt, JWTError
import logging
import os
import psycopg2
from psycopg2.extras import DictCursor

from core.config import settings
from core.security import verify_password, get_password_hash
from db.database import get_db

# Set up logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

router = APIRouter()

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

# Extract database connection parameters from DATABASE_URL
def get_db_params():
    db_url = settings.DATABASE_URL
    # Remove 'postgresql+asyncpg://' prefix
    if db_url.startswith('postgresql+asyncpg://'):
        db_url = db_url[len('postgresql+asyncpg://'):]
    elif db_url.startswith('postgresql://'):
        db_url = db_url[len('postgresql://'):]
    
    # Parse username:password@host:port/dbname
    auth, rest = db_url.split('@', 1)
    username, password = auth.split(':', 1)
    host_port, dbname = rest.split('/', 1)
    
    if ':' in host_port:
        host, port = host_port.split(':', 1)
        port = int(port)
    else:
        host = host_port
        port = 5432
    
    return {
        'dbname': dbname,
        'user': username,
        'password': password,
        'host': host,
        'port': port
    }

@router.post("/change-password")
async def change_password(
    request: ChangePasswordRequest,
    authorization: str = Header(None),
    db: AsyncSession = Depends(get_db)
):
    """Change parent password"""
    try:
        if not authorization or not authorization.startswith("Bearer "):
            raise HTTPException(status_code=401, detail="Invalid token format")
        
        token = authorization.replace("Bearer ", "")
        
        # Decode JWT token
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        
        # Try different possible field names for the parent ID
        parent_id = payload.get("sub") or payload.get("id") or payload.get("user_id")
        
        logger.info(f"Token payload: {payload}")
        logger.info(f"Extracted parent ID: {parent_id}")
        
        if parent_id is None:
            raise HTTPException(status_code=401, detail="Invalid token: no parent ID found")
        
        # First try with SQLAlchemy
        try:
            # Get login record for this parent
            query = text("SELECT password FROM login_parents WHERE parentid = :parent_id")
            result = await db.execute(query, {"parent_id": parent_id})
            login_parent = result.fetchone()
            
            if not login_parent:
                logger.error(f"No login record found for parent ID: {parent_id}")
                raise HTTPException(status_code=404, detail="Login record not found")
            
            logger.info("Found login record, verifying password")
            
            # Verify current password
            if not verify_password(request.current_password, login_parent.password):
                logger.warning("Current password verification failed")
                raise HTTPException(status_code=400, detail="Current password is incorrect")
            
            logger.info("Password verified, updating to new password")
            
            # Update password
            hashed_password = get_password_hash(request.new_password)
            update_query = text("UPDATE login_parents SET password = :password WHERE parentid = :parent_id")
            await db.execute(update_query, {"password": hashed_password, "parent_id": parent_id})
            await db.commit()
            
            logger.info("Password updated successfully with SQLAlchemy")
            return {"message": "Password changed successfully"}
            
        except Exception as sqlalchemy_error:
            logger.error(f"SQLAlchemy error: {sqlalchemy_error}")
            await db.rollback()
            
            # If SQLAlchemy fails, try with direct psycopg2 connection
            logger.info("Trying direct psycopg2 connection")
            
            try:
                # Get database connection parameters
                db_params = get_db_params()
                
                # Connect to the database directly
                with psycopg2.connect(**db_params) as conn:
                    with conn.cursor(cursor_factory=DictCursor) as cur:
                        # Get the current password
                        cur.execute("SELECT password FROM login_parents WHERE parentid = %s", (parent_id,))
                        db_parent = cur.fetchone()
                        
                        if not db_parent:
                            logger.error(f"No login record found for parent ID: {parent_id}")
                            raise HTTPException(status_code=404, detail="Login record not found")
                        
                        # Verify current password
                        if not verify_password(request.current_password, db_parent['password']):
                            logger.warning("Current password verification failed")
                            raise HTTPException(status_code=400, detail="Current password is incorrect")
                        
                        # Update password
                        hashed_password = get_password_hash(request.new_password)
                        cur.execute(
                            "UPDATE login_parents SET password = %s WHERE parentid = %s",
                            (hashed_password, parent_id)
                        )
                        
                        # Check if any rows were affected
                        if cur.rowcount == 0:
                            logger.error("No rows updated")
                            raise HTTPException(status_code=500, detail="Failed to update password: no rows affected")
                        
                        # Commit the transaction
                        conn.commit()
                        
                        # Verify the update
                        cur.execute("SELECT password FROM login_parents WHERE parentid = %s", (parent_id,))
                        updated_record = cur.fetchone()
                        
                        if updated_record and updated_record['password'] == hashed_password:
                            logger.info("Password update verified with psycopg2")
                            return {"message": "Password changed successfully with direct database connection"}
                        else:
                            logger.warning("Password update could not be verified")
                            raise HTTPException(status_code=500, detail="Password update could not be verified")
                
            except psycopg2.Error as pg_error:
                logger.error(f"PostgreSQL error: {pg_error}")
                raise HTTPException(status_code=500, detail=f"Database error: {str(pg_error)}")
            
    except HTTPException:
        raise
    except JWTError as jwt_error:
        logger.error(f"JWT error: {jwt_error}")
        raise HTTPException(status_code=401, detail="Invalid token")
    except Exception as e:
        logger.error(f"Error changing password: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to change password: {str(e)}")
