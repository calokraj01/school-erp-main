import asyncio
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from db.database import async_session_maker
from models.models import Parent, Student, LoginParent

async def check_parent_students():
    """Check what students exist for parents"""
    
    async with async_session_maker() as session:
        try:
            # Get all parents
            result = await session.execute(select(Parent))
            parents = result.scalars().all()
            
            print("📋 PARENT-STUDENT MAPPING:")
            print("=" * 50)
            
            for parent in parents:
                print(f"\n👨‍👩‍👧‍👦 Parent: {parent.name} (ID: {parent.parentid})")
                print(f"   Email: {parent.email}")
                print(f"   Phone: {parent.phone}")
                
                # Check login credentials
                login_result = await session.execute(
                    select(LoginParent).where(LoginParent.parentid == parent.parentid)
                )
                login = login_result.scalar_one_or_none()
                if login:
                    print(f"   Username: {login.username}")
                else:
                    print("   ❌ No login credentials found")
                
                # Get students for this parent
                student_result = await session.execute(
                    select(Student).where(Student.parentid == parent.parentid)
                )
                students = student_result.scalars().all()
                
                if students:
                    print(f"   📚 Students ({len(students)}):")
                    for student in students:
                        bus_status = "🚌 Bus" if student.bus else "🚶 No Bus"
                        print(f"      • {student.name} (ID: {student.studentid})")
                        print(f"        Class: {student.class_} | Roll: {student.rollno} | {bus_status}")
                        print(f"        Gender: {student.gender} | Blood: {student.bloodgroup}")
                else:
                    print("   ❌ No students found for this parent")
            
            print("\n" + "=" * 50)
            
        except Exception as e:
            print(f"❌ Error checking data: {e}")

if __name__ == "__main__":
    asyncio.run(check_parent_students())
