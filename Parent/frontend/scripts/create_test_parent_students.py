import asyncio
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from db.database import async_session_maker
from models.models import Parent, Student, LoginParent
from core.security import get_password_hash

async def create_test_parent_and_students():
    """Create a test parent with multiple students"""
    
    async with async_session_maker() as session:
        try:
            # Check if parent already exists
            result = await session.execute(select(Parent).where(Parent.parentid == "P00001"))
            existing_parent = result.scalar_one_or_none()
            
            if not existing_parent:
                # Create parent
                parent = Parent(
                    parentid="P00001",
                    name="John Smith",
                    phone="9876543210",
                    email="john.smith@example.com"
                )
                session.add(parent)
                
                # Create parent login
                parent_login = LoginParent(
                    parentid="P00001",
                    username="parent001",
                    password=get_password_hash("password123")
                )
                session.add(parent_login)
                print("✅ Created parent P00001 with login credentials")
            else:
                print("✅ Parent P00001 already exists")
            
            # Check if students already exist
            result = await session.execute(select(Student).where(Student.parentid == "P00001"))
            existing_students = result.scalars().all()
            
            if not existing_students:
                # Create multiple students for this parent
                students = [
                    Student(
                        studentid="S00001",
                        rollno=1,
                        name="Alice Smith",
                        gender="Female",
                        class_="5A",
                        joiningyear=2020,
                        bus=True,
                        bloodgroup="A+",
                        parentid="P00001",
                        address="123 Main Street",
                        city="Mumbai",
                        state="Maharashtra",
                        pincode="400001",
                        quarterlytotalmarks=450.0,
                        quarterlypercentage=90.0,
                        halfyearlytotalmarks=440.0,
                        halfyearlypercentage=88.0,
                        annualtotalmarks=460.0,
                        annualpercentage=92.0
                    ),
                    Student(
                        studentid="S00002",
                        rollno=15,
                        name="Bob Smith",
                        gender="Male",
                        class_="3B",
                        joiningyear=2022,
                        bus=False,
                        bloodgroup="B+",
                        parentid="P00001",
                        address="123 Main Street",
                        city="Mumbai",
                        state="Maharashtra",
                        pincode="400001",
                        quarterlytotalmarks=380.0,
                        quarterlypercentage=76.0,
                        halfyearlytotalmarks=390.0,
                        halfyearlypercentage=78.0,
                        annualtotalmarks=400.0,
                        annualpercentage=80.0
                    ),
                    Student(
                        studentid="S00003",
                        rollno=8,
                        name="Carol Smith",
                        gender="Female",
                        class_="7A",
                        joiningyear=2018,
                        bus=True,
                        bloodgroup="O+",
                        parentid="P00001",
                        address="123 Main Street",
                        city="Mumbai",
                        state="Maharashtra",
                        pincode="400001",
                        quarterlytotalmarks=470.0,
                        quarterlypercentage=94.0,
                        halfyearlytotalmarks=465.0,
                        halfyearlypercentage=93.0,
                        annualtotalmarks=480.0,
                        annualpercentage=96.0
                    )
                ]
                
                for student in students:
                    session.add(student)
                
                print("✅ Created 3 students for parent P00001")
            else:
                print(f"✅ Found {len(existing_students)} existing students for parent P00001")
            
            await session.commit()
            print("\n🎉 Test data creation completed!")
            print("\n📋 Login Credentials:")
            print("Username: parent001")
            print("Password: password123")
            print("\n👨‍👩‍👧‍👦 Students created:")
            print("1. Alice Smith (S00001) - Class 5A - Female - Bus Service")
            print("2. Bob Smith (S00002) - Class 3B - Male - No Bus")
            print("3. Carol Smith (S00003) - Class 7A - Female - Bus Service")
            
        except Exception as e:
            await session.rollback()
            print(f"❌ Error creating test data: {e}")
            raise

if __name__ == "__main__":
    asyncio.run(create_test_parent_and_students())
