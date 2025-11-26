import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import asyncio
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import select
from models.models import Parent, LoginParent
from core.security import get_password_hash, verify_password
from core.config import settings

# Create async engine
engine = create_async_engine(settings.DATABASE_URL)
AsyncSessionLocal = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

async def check_and_create_parent_credentials():
    async with AsyncSessionLocal() as db:
        print("🔍 Checking existing parent credentials...")
        
        # Check existing parents
        result = await db.execute(select(Parent))
        parents = result.scalars().all()
        print(f"Found {len(parents)} parents in database:")
        for parent in parents:
            print(f"  - Parent ID: {parent.parentid}, Name: {parent.name}, Email: {parent.email}")
        
        # Check existing login credentials
        result = await db.execute(select(LoginParent))
        login_parents = result.scalars().all()
        print(f"\nFound {len(login_parents)} parent login credentials:")
        for login in login_parents:
            print(f"  - Parent ID: {login.parentid}, Username: {login.username}")
        
        # If no credentials exist, create a test parent and login
        if len(login_parents) == 0:
            print("\n🔧 No parent login credentials found. Creating test credentials...")
            
            # Create a test parent if none exists
            if len(parents) == 0:
                test_parent = Parent(
                    parentid="P00001",
                    name="Test Parent",
                    email="testparent@school.com",
                    phone="1234567890"
                )
                db.add(test_parent)
                await db.commit()
                print(f"✅ Created test parent: {test_parent.parentid}")
            else:
                test_parent = parents[0]  # Use first existing parent
            
            # Create login credentials
            test_login = LoginParent(
                parentid=test_parent.parentid,
                username="testparent",
                password=get_password_hash("password123")
            )
            db.add(test_login)
            await db.commit()
            
            print(f"✅ Created login credentials:")
            print(f"   Username: testparent")
            print(f"   Password: password123")
            print(f"   Parent ID: {test_parent.parentid}")
        
        # Test password verification
        print("\n🧪 Testing password verification...")
        result = await db.execute(select(LoginParent).limit(1))
        test_login = result.scalar_one_or_none()
        
        if test_login:
            # Test with correct password
            is_valid = verify_password("password123", test_login.password)
            print(f"Password verification test: {'✅ PASSED' if is_valid else '❌ FAILED'}")
            
            print(f"\n🎯 Use these credentials to login:")
            print(f"   Username: {test_login.username}")
            print(f"   Password: password123")
        else:
            print("❌ No login credentials found to test")

if __name__ == "__main__":
    asyncio.run(check_and_create_parent_credentials())
