import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select
from models.models import Parent, LoginParent
from core.security import get_password_hash
from core.config import settings

# Create async engine
engine = create_async_engine(settings.DATABASE_URL)
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

async def create_parent_login():
    async with AsyncSessionLocal() as db:
        # Create a parent first
        parent = Parent(
            parentid="P00001",
            name="John Doe",
            email="john.doe@email.com",
            phone="9876543210"
        )
        
        # Check if parent already exists
        result = await db.execute(select(Parent).filter(Parent.parentid == "P00001"))
        existing_parent = result.scalar_one_or_none()
        
        if not existing_parent:
            db.add(parent)
            await db.commit()
            print("✅ Created parent: P00001 - John Doe")
        else:
            print("ℹ️ Parent P00001 already exists")
        
        # Create login credentials
        login_parent = LoginParent(
            parentid="P00001",
            username="johndoe",
            password=get_password_hash("parent123")
        )
        
        # Check if login already exists
        result = await db.execute(select(LoginParent).filter(LoginParent.username == "johndoe"))
        existing_login = result.scalar_one_or_none()
        
        if not existing_login:
            db.add(login_parent)
            await db.commit()
            print("✅ Created login credentials:")
            print("   Username: johndoe")
            print("   Password: parent123")
        else:
            print("ℹ️ Login credentials already exist for johndoe")

if __name__ == "__main__":
    asyncio.run(create_parent_login())
