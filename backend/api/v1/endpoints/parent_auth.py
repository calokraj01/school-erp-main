from datetime import datetime, timedelta
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from jose import JWTError, jwt
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel

from core.config import settings
from core.security import verify_password, get_password_hash
from db.database import get_db
from models.models import Parent, LoginParent

router = APIRouter()

# Schema for token response
class Token(BaseModel):
    access_token: str
    token_type: str
    user_id: str  # Changed from int to str to handle parent IDs like P00001
    username: str

# Schema for login request
class LoginRequest(BaseModel):
    username: str
    password: str

# Schema for parent profile
class ParentProfile(BaseModel):
    id: str  # Changed from int to str
    name: str
    email: str
    phone: str
    address: Optional[str] = None
    children_count: int

# Schema for change password request
class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str

# Create OAuth2 scheme for token authentication
oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.API_V1_STR}/parent/auth/token")

# Function to create access token
def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(days=7)  # Default to 7 days
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt

# Function to get current parent from token
async def get_current_parent(token: str = Depends(oauth2_scheme), db: AsyncSession = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception
    
    # Use async query
    result = await db.execute(select(LoginParent).filter(LoginParent.username == username))
    login_parent = result.scalar_one_or_none()
    if login_parent is None:
        raise credentials_exception
    
    # Get parent info
    result = await db.execute(select(Parent).filter(Parent.parentid == login_parent.parentid))
    parent = result.scalar_one_or_none()
    if parent is None:
        raise credentials_exception
    
    return parent

# Login endpoint
@router.post("/login", response_model=Token)
async def login_for_access_token(form_data: LoginRequest, db: AsyncSession = Depends(get_db)):
    # Find the parent login record using async query
    result = await db.execute(select(LoginParent).filter(LoginParent.username == form_data.username))
    login_parent = result.scalar_one_or_none()
    
    if not login_parent:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Verify password
    if not verify_password(form_data.password, login_parent.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Update login time
    login_parent.login_time = datetime.now()
    await db.commit()
    
    # Create access token
    access_token_expires = timedelta(days=7)
    access_token = create_access_token(
        data={"sub": login_parent.username, "id": str(login_parent.parentid)},
        expires_delta=access_token_expires
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user_id": str(login_parent.parentid),  # Convert to string
        "username": login_parent.username
    }

# Logout endpoint
@router.post("/logout")
async def logout(db: AsyncSession = Depends(get_db), parent: Parent = Depends(get_current_parent)):
    # Find the parent login record
    result = await db.execute(select(LoginParent).filter(LoginParent.parentid == parent.parentid))
    login_parent = result.scalar_one_or_none()
    
    if login_parent:
        # Update logout time
        login_parent.logout_time = datetime.now()
        await db.commit()
    
    return {"message": "Successfully logged out"}

# Get current parent profile
@router.get("/me", response_model=ParentProfile)
async def get_current_parent_profile(db: AsyncSession = Depends(get_db), parent: Parent = Depends(get_current_parent)):
    # Count children - you'll need to implement this based on your Student-Parent relationship
    children_count = 0  # TODO: Implement actual count based on your database schema
    
    return {
        "id": str(parent.parentid),  # Convert to string
        "name": parent.name,
        "email": parent.email,
        "phone": parent.phone,
        "address": getattr(parent, 'address', None),
        "children_count": children_count
    }

# Change password endpoint
@router.post("/change-password")
async def change_password(
    request: ChangePasswordRequest,
    db: AsyncSession = Depends(get_db),
    parent: Parent = Depends(get_current_parent)
):
    # Find the parent login record
    result = await db.execute(select(LoginParent).filter(LoginParent.parentid == parent.parentid))
    login_parent = result.scalar_one_or_none()
    
    if not login_parent:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Login record not found",
        )
    
    # Verify current password
    if not verify_password(request.current_password, login_parent.password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect current password",
        )
    
    # Update password
    login_parent.password = get_password_hash(request.new_password)
    await db.commit()
    
    return {"message": "Password changed successfully"}

# Token endpoint for OAuth2 compatibility
@router.post("/token", response_model=Token)
async def login_for_access_token_oauth(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: AsyncSession = Depends(get_db)
):
    # Find the parent login record using async query
    result = await db.execute(select(LoginParent).filter(LoginParent.username == form_data.username))
    login_parent = result.scalar_one_or_none()
    
    if not login_parent:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Verify password
    if not verify_password(form_data.password, login_parent.password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Update login time
    login_parent.login_time = datetime.now()
    await db.commit()
    
    # Create access token
    access_token_expires = timedelta(days=7)
    access_token = create_access_token(
        data={"sub": login_parent.username, "id": str(login_parent.parentid)},
        expires_delta=access_token_expires
    )
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "user_id": str(login_parent.parentid),  # Convert to string
        "username": login_parent.username
    }
