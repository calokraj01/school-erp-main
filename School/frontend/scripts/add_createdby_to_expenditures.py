"""
Migration script to add 'createdby' column to expenditures table
"""
import asyncio
import sys
import os

# Add the backend directory to the Python path
sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'backend'))

from sqlalchemy import text
from db.database import get_async_engine

async def add_createdby_column():
    """Add createdby column to expenditures table"""
    engine = get_async_engine()
    
    try:
        async with engine.begin() as conn:
            # Check if column already exists
            check_column_query = """
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'expenditures' 
            AND column_name = 'createdby';
            """
            
            result = await conn.execute(text(check_column_query))
            column_exists = result.fetchone()
            
            if not column_exists:
                # Add the createdby column
                alter_query = """
                ALTER TABLE expenditures 
                ADD COLUMN createdby TEXT;
                """
                
                await conn.execute(text(alter_query))
                print("✅ Successfully added 'createdby' column to expenditures table")
            else:
                print("ℹ️ Column 'createdby' already exists in expenditures table")
                
    except Exception as e:
        print(f"❌ Error adding createdby column: {e}")
        raise
    finally:
        await engine.dispose()

if __name__ == "__main__":
    asyncio.run(add_createdby_column())
