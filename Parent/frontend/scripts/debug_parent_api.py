import asyncio
import sys
import os

# Add the backend directory to Python path
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from sqlalchemy.ext.asyncio import AsyncSession
from db.database import get_db_session
from models.models import Parent, Student
from sqlalchemy import select

async def debug_parent_students():
    """Debug parent and student data"""
    
    async with get_db_session() as db:
        try:
            # Check if parent exists
            parent_result = await db.execute(
                select(Parent).where(Parent.parentid == "P00001")
            )
            parent = parent_result.scalar_one_or_none()
            
            if parent:
                print(f"✅ Parent found: {parent.parentid} - {parent.name}")
                print(f"   Username: {parent.username}")
            else:
                print("❌ Parent P00001 not found!")
                return
            
            # Check students for this parent
            students_result = await db.execute(
                select(Student).where(Student.parentid == "P00001")
            )
            students = students_result.scalars().all()
            
            if students:
                print(f"✅ Found {len(students)} students for parent P00001:")
                for student in students:
                    print(f"   - {student.studentid}: {student.name} (Class {student.class_})")
            else:
                print("❌ No students found for parent P00001!")
                
                # Check all students to see what parent IDs exist
                all_students_result = await db.execute(select(Student))
                all_students = all_students_result.scalars().all()
                
                print(f"\n📋 All students in database ({len(all_students)}):")
                for student in all_students[:10]:  # Show first 10
                    print(f"   - {student.studentid}: {student.name} (Parent: {student.parentid})")
                    
        except Exception as e:
            print(f"❌ Error: {e}")

if __name__ == "__main__":
    asyncio.run(debug_parent_students())
