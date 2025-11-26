from datetime import datetime, timedelta
from typing import Any, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, update
from sqlalchemy.orm import selectinload
from jose import JWTError, jwt # <--- ENSURE THIS IMPORT IS PRESENT AND CORRECT
import secrets
import string
import logging

from pydantic import ValidationError

from core import security
from core.config import settings
from db.database import get_db
from models.models import LoginTeacher, LoginManagement, LoginDirector, Teacher, Management
from schemas.auth import (
  Token,
  TokenData,
  LoginRequest,
  UserInfo,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  ChangePasswordRequest
)

logger = logging.getLogger(__name__)

router = APIRouter()
oauth2_scheme = OAuth2PasswordBearer(tokenUrl=f"{settings.API_V1_STR}/auth/login")

reset_tokens = {}

def generate_reset_token():
  alphabet = string.ascii_letters + string.digits
  return ''.join(secrets.choice(alphabet) for _ in range(32))

async def get_current_user(
  token: str = Depends(oauth2_scheme)
) -> TokenData:
  credentials_exception = HTTPException(
      status_code=status.HTTP_401_UNAUTHORIZED,
      detail="Could not validate credentials (token issue)",
      headers={"WWW-Authenticate": "Bearer"},
  )
  try:
      payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]) # jwt.decode used here
      username: Optional[str] = payload.get("sub")
      role: Optional[str] = payload.get("role")
      user_id: Optional[str] = payload.get("user_id")

      if username is None or role is None or user_id is None:
          logger.warning(f"Token payload missing essential fields: sub={username}, role={role}, user_id={user_id}")
          raise credentials_exception
      
      token_data_obj = TokenData(username=username, role=role, user_id=str(user_id))
  
  except JWTError as e: # JWTError is also from jose
      logger.error(f"JWTError during token decoding: {e}")
      raise credentials_exception
  except ValidationError as e:
      logger.error(f"TokenData validation error: {e}. Decoded payload was: sub='{username}', role='{role}', user_id='{user_id}'")
      detail = f"Invalid token data. Role: '{role}' may be invalid or other data missing."
      raise HTTPException(
          status_code=status.HTTP_401_UNAUTHORIZED,
          detail=detail,
          headers={"WWW-Authenticate": "Bearer"},
      )
  
  return token_data_obj

@router.post("/login", response_model=Token)
async def login(
  login_data: LoginRequest,
  db: AsyncSession = Depends(get_db)
) -> Any:
  logger.info(f"Login attempt: username='{login_data.username}', role='{login_data.role}'")
  
  user_login_record = None
  actual_user_id = None
  user_full_name = None
  
  if login_data.role == "teacher":
      stmt = (
          select(LoginTeacher)
          .options(selectinload(LoginTeacher.teacher))
          .where(LoginTeacher.username == login_data.username)
      )
      result = await db.execute(stmt)
      user_login_record = result.scalar_one_or_none()
      if user_login_record and user_login_record.teacher:
          actual_user_id = user_login_record.teacher.teacherid
          user_full_name = user_login_record.teacher.name
      else:
          logger.warning(f"Teacher login record or teacher details not found for username='{login_data.username}'")
          
  elif login_data.role == "management":
      stmt = (
          select(LoginManagement)
          .options(selectinload(LoginManagement.management_user_details))
          .where(LoginManagement.username == login_data.username)
      )
      result = await db.execute(stmt)
      user_login_record = result.scalar_one_or_none()
      if user_login_record and user_login_record.management_user_details:
          actual_user_id = user_login_record.management_user_details.managementid
          user_full_name = user_login_record.management_user_details.name
      elif user_login_record:
           actual_user_id = user_login_record.managementid
           user_full_name = "Management User (Details Incomplete)"
           logger.warning(f"Management login record found for '{login_data.username}' but full details via relationship are missing.")
      else:
          logger.warning(f"Management login record not found for username='{login_data.username}'")

  elif login_data.role == "director":
      result = await db.execute(select(LoginDirector).where(LoginDirector.username == login_data.username))
      user_login_record = result.scalar_one_or_none()
      if user_login_record:
          actual_user_id = user_login_record.directorid
          user_full_name = "Director"
      else:
          logger.warning(f"Director login record not found for username='{login_data.username}'")
  
  if not user_login_record:
      logger.warning(f"User login record not found for login attempt: username='{login_data.username}', role='{login_data.role}'")
      raise HTTPException(
          status_code=status.HTTP_401_UNAUTHORIZED,
          detail="Incorrect username or password (user not found)",
      )

  if not security.verify_password(login_data.password, user_login_record.password):
      logger.warning(f"Password verification failed for username='{login_data.username}'")
      raise HTTPException(
          status_code=status.HTTP_401_UNAUTHORIZED,
          detail="Incorrect username or password (password mismatch)",
      )
  
  current_time = datetime.utcnow()
  user_login_record.login_time = current_time
  await db.commit()
  
  access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
  
  if not actual_user_id:
      logger.error(f"Critical error: actual_user_id is None for user {login_data.username} after successful password verification.")
      raise HTTPException(status_code=500, detail="Internal server error: User ID missing.")

  effective_name_for_token = user_full_name if user_full_name is not None else login_data.username

  token_payload = {
      "sub": login_data.username,
      "role": login_data.role,
      "user_id": str(actual_user_id),
      "exp": datetime.utcnow() + access_token_expires
  }
  
  access_token = jwt.encode(token_payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM) # jwt.encode used here
  
  return Token(
      access_token=access_token,
      token_type="bearer",
      role=login_data.role,
      user_id=str(actual_user_id),
      name=effective_name_for_token
  )

@router.post("/forgot-password")
async def forgot_password(
  request: ForgotPasswordRequest,
  db: AsyncSession = Depends(get_db)
) -> Any:
  user_login_model = None
  if request.role == "teacher":
      result = await db.execute(select(LoginTeacher).where(LoginTeacher.username == request.username))
      user_login_model = result.scalar_one_or_none()
  elif request.role == "management":
      result = await db.execute(select(LoginManagement).where(LoginManagement.username == request.username))
      user_login_model = result.scalar_one_or_none()
  elif request.role == "director":
      result = await db.execute(select(LoginDirector).where(LoginDirector.username == request.username))
      user_login_model = result.scalar_one_or_none()
  
  if not user_login_model:
      return {"message": "If the username and role exist, a reset token has been generated. Please check your email (if configured)."}
  
  reset_token = generate_reset_token()
  reset_tokens[reset_token] = {
      "username": request.username,
      "role": request.role,
      "expires": datetime.utcnow() + timedelta(hours=1)
  }
  
  logger.info(f"Generated reset token for {request.username} ({request.role}): {reset_token}")
  return {
      "message": "Reset token generated. In a real app, this would be emailed.",
      "reset_token": reset_token
  }

@router.post("/reset-password")
async def reset_password(
  request: ResetPasswordRequest,
  db: AsyncSession = Depends(get_db)
) -> Any:
  token_data = reset_tokens.get(request.reset_token)
  if not token_data or token_data["expires"] < datetime.utcnow():
      logger.warning(f"Invalid or expired reset token used: {request.reset_token}")
      raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid or expired reset token")
  
  hashed_password = security.get_password_hash(request.new_password)
  
  if token_data["role"] == "teacher":
      stmt = update(LoginTeacher).where(LoginTeacher.username == token_data["username"]).values(password=hashed_password)
  elif token_data["role"] == "management":
      stmt = update(LoginManagement).where(LoginManagement.username == token_data["username"]).values(password=hashed_password)
  elif token_data["role"] == "director":
      stmt = update(LoginDirector).where(LoginDirector.username == token_data["username"]).values(password=hashed_password)
  else:
      logger.error(f"Invalid role in reset token data: {token_data['role']}")
      raise HTTPException(status_code=500, detail="Internal server error during password reset.")

  await db.execute(stmt)
  await db.commit()
  if request.reset_token in reset_tokens:
      del reset_tokens[request.reset_token]
  logger.info(f"Password reset successfully for user: {token_data['username']}")
  return {"message": "Password reset successfully"}

@router.post("/change-password")
async def change_password(
  request: ChangePasswordRequest,
  current_user: TokenData = Depends(get_current_user),
  db: AsyncSession = Depends(get_db)
) -> Any:
  user_login_model = None
  logger.info(f"Password change attempt for user: {current_user.username}, role: {current_user.role}")
  
  if current_user.role == "teacher":
      result = await db.execute(select(LoginTeacher).where(LoginTeacher.username == current_user.username))
      user_login_model = result.scalar_one_or_none()
  elif current_user.role == "management":
      result = await db.execute(select(LoginManagement).where(LoginManagement.username == current_user.username))
      user_login_model = result.scalar_one_or_none()
  elif current_user.role == "director":
      result = await db.execute(select(LoginDirector).where(LoginDirector.username == current_user.username))
      user_login_model = result.scalar_one_or_none()
  
  if not user_login_model:
      logger.warning(f"User not found for password change: {current_user.username}")
      raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
  
  if not security.verify_password(request.current_password, user_login_model.password):
      logger.warning(f"Incorrect current password for user: {current_user.username}")
      raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect")
  
  hashed_password = security.get_password_hash(request.new_password)
  
  user_login_model.password = hashed_password
  await db.commit()
  logger.info(f"Password changed successfully for user: {current_user.username}")
  return {"message": "Password changed successfully"}

@router.post("/logout")
async def logout(
  current_user: TokenData = Depends(get_current_user),
  db: AsyncSession = Depends(get_db)
) -> Any:
  logout_time_update = datetime.utcnow()
  logger.info(f"Logout attempt for user: {current_user.username}, role: {current_user.role}")
  
  user_login_model = None
  if current_user.role == "teacher":
      result = await db.execute(select(LoginTeacher).where(LoginTeacher.username == current_user.username))
      user_login_model = result.scalar_one_or_none()
  elif current_user.role == "management":
      result = await db.execute(select(LoginManagement).where(LoginManagement.username == current_user.username))
      user_login_model = result.scalar_one_or_none()
  elif current_user.role == "director":
      result = await db.execute(select(LoginDirector).where(LoginDirector.username == current_user.username))
      user_login_model = result.scalar_one_or_none()

  if user_login_model:
      user_login_model.logout_time = logout_time_update
      await db.commit()
      logger.info(f"User logged out: {current_user.username}")
      return {"message": "Successfully logged out"}
  else:
      logger.warning(f"User login record not found during logout for {current_user.username}")
      return {"message": "Successfully logged out (user record not found for update)"}


@router.get("/me", response_model=UserInfo)
async def read_users_me(
  current_user: TokenData = Depends(get_current_user),
  db: AsyncSession = Depends(get_db)
) -> Any:
  logger.info(f"/me endpoint called by user: {current_user.username}, role: {current_user.role}, user_id: {current_user.user_id}")
  
  user_info = UserInfo(
      user_id=current_user.user_id,
      username=current_user.username,
      role=current_user.role
  )
  
  if current_user.role == "teacher":
      stmt = (
          select(Teacher.name, Teacher.email, Teacher.phone, LoginTeacher.login_time)
          .join(LoginTeacher, Teacher.teacherid == LoginTeacher.teacherid)
          .where(Teacher.teacherid == current_user.user_id)
      )
      result = await db.execute(stmt)
      details = result.first()
      if details:
          user_info.name = details.name
          user_info.email = details.email
          user_info.phone = details.phone
          user_info.last_login = details.login_time
      else:
          logger.warning(f"Could not find teacher details for teacherid: {current_user.user_id} in /me endpoint.")
          user_info.name = current_user.username
  
  elif current_user.role == "management":
      stmt = (
          select(Management.name, Management.email, Management.phoneno, LoginManagement.login_time)
          .join(LoginManagement, Management.managementid == LoginManagement.managementid)
          .where(Management.managementid == current_user.user_id)
      )
      result = await db.execute(stmt)
      details = result.first()
      if details:
          user_info.name = details.name
          user_info.email = details.email
          user_info.phone = details.phoneno
          user_info.last_login = details.login_time
      else:
          logger.warning(f"Could not find management details for managementid: {current_user.user_id} in /me endpoint.")
          user_info.name = "Management User (Details Missing)"
  
  elif current_user.role == "director":
      result = await db.execute(select(LoginDirector.login_time).where(LoginDirector.directorid == current_user.user_id))
      login_time = result.scalar_one_or_none()
      user_info.name = "Director"
      user_info.last_login = login_time

  if user_info.name is None:
      user_info.name = current_user.username
      logger.warning(f"Name for user {current_user.username} was None after role-specific fetch, defaulted to username in /me.")

  return user_info
