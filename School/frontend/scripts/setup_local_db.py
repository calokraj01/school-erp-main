import sqlite3
import asyncio
from sqlalchemy.ext.asyncio import create_async_engine
from sqlalchemy import text
import os

async def setup_local_database():
    """Set up local SQLite database with sample management data"""
    
    # Create the database file if it doesn't exist
    db_path = "./school_management.db"
    
    # Create async engine for SQLite
    engine = create_async_engine(f"sqlite+aiosqlite:///{db_path}")
    
    async with engine.begin() as conn:
        # Create MANAGEMENT table
        await conn.execute(text("""
            CREATE TABLE IF NOT EXISTS management (
                managementid TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                phoneno TEXT NOT NULL
            )
        """))
        
        # Create LOGIN_MANAGEMENT table
        await conn.execute(text("""
            CREATE TABLE IF NOT EXISTS login_management (
                managementid TEXT PRIMARY KEY,
                username TEXT UNIQUE NOT NULL,
                password TEXT NOT NULL,
                login_time TIMESTAMP,
                logout_time TIMESTAMP,
                FOREIGN KEY (managementid) REFERENCES management (managementid)
            )
        """))
        
        # Insert sample management data
        management_data = [
            ("M00001", "John Smith", "john.smith@school.com", "9876543210"),
            ("M00002", "Sarah Johnson", "sarah.johnson@school.com", "9876543211"),
            ("M00003", "Michael Brown", "michael.brown@school.com", "9876543212"),
            ("M00004", "Emily Davis", "emily.davis@school.com", "9876543213"),
            ("M00005", "David Wilson", "david.wilson@school.com", "9876543214"),
            ("M00006", "Lisa Anderson", "lisa.anderson@school.com", "9876543215"),
            ("M00007", "Robert Taylor", "robert.taylor@school.com", "9876543216"),
            ("M00008", "Jennifer Martinez", "jennifer.martinez@school.com", "9876543217"),
            ("M00009", "William Garcia", "william.garcia@school.com", "9876543218"),
            ("M00010", "Amanda Rodriguez", "amanda.rodriguez@school.com", "9876543219")
        ]
        
        # Insert management records
        for mgmt in management_data:
            await conn.execute(text("""
                INSERT OR REPLACE INTO management (managementid, name, email, phoneno)
                VALUES (?, ?, ?, ?)
            """), mgmt)
        
        # Insert login management data
        login_data = [
            ("M00001", "john.smith", "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VcSAg9S6O"),  # password: password123
            ("M00002", "sarah.johnson", "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VcSAg9S6O"),
            ("M00003", "michael.brown", "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VcSAg9S6O"),
            ("M00004", "emily.davis", "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VcSAg9S6O"),
            ("M00005", "david.wilson", "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VcSAg9S6O"),
            ("M00006", "lisa.anderson", "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VcSAg9S6O"),
            ("M00007", "robert.taylor", "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VcSAg9S6O"),
            ("M00008", "jennifer.martinez", "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VcSAg9S6O"),
            ("M00009", "william.garcia", "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VcSAg9S6O"),
            ("M00010", "amanda.rodriguez", "$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VcSAg9S6O")
        ]
        
        # Insert login records
        for login in login_data:
            await conn.execute(text("""
                INSERT OR REPLACE INTO login_management (managementid, username, password)
                VALUES (?, ?, ?)
            """), login)
        
        await conn.commit()
    
    await engine.dispose()
    print("✅ Local SQLite database setup complete!")
    print(f"📁 Database file created at: {os.path.abspath(db_path)}")
    print("👥 10 management users created with default password: password123")

# Run the setup
if __name__ == "__main__":
    asyncio.run(setup_local_database())
