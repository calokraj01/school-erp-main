import asyncio
import sys
import os

# Add the backend directory to the Python path
sys.path.append(os.path.join(os.path.dirname(__file__), '..'))

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text
from core.config import settings

async def add_parentname_column():
    """Add parentname column to students table"""
    
    # Create async engine
    engine = create_async_engine(settings.DATABASE_URL, echo=True)
    
    try:
        async with engine.begin() as conn:
            # Check if column already exists
            check_column_query = """
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'students' AND column_name = 'parentname';
            """
            
            result = await conn.execute(text(check_column_query))
            column_exists = result.fetchone()
            
            if column_exists:
                print("✅ Column 'parentname' already exists in students table")
                return
            
            # Add the parentname column
            add_column_query = """
            ALTER TABLE students 
            ADD COLUMN parentname VARCHAR;
            """
            
            await conn.execute(text(add_column_query))
            print("✅ Successfully added 'parentname' column to students table")
            
            # Update existing records to sync parentname with parent records
            update_query = """
            UPDATE students 
            SET parentname = parents.name 
            FROM parents 
            WHERE students.parentid = parents.parentid 
            AND students.parentid IS NOT NULL;
            """
            
            result = await conn.execute(text(update_query))
            print(f"✅ Updated {result.rowcount} student records with parent names")
            
    except Exception as e:
        print(f"❌ Error adding parentname column: {e}")
        raise
    finally:
        await engine.dispose()

if __name__ == "__main__":
    asyncio.run(add_parentname_column())
