import sqlite3
import os

def add_createdby_column():
    # Path to your database file
    db_path = "school_management.db"
    
    if not os.path.exists(db_path):
        print(f"Database file {db_path} not found!")
        return
    
    try:
        # Connect to the database
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        # Check if the column already exists
        cursor.execute("PRAGMA table_info(expenditures)")
        columns = [column[1] for column in cursor.fetchall()]
        
        if 'createdby' not in columns:
            # Add the createdby column
            cursor.execute("ALTER TABLE expenditures ADD COLUMN createdby TEXT")
            print("Successfully added 'createdby' column to expenditures table")
        else:
            print("'createdby' column already exists in expenditures table")
        
        # Commit the changes
        conn.commit()
        conn.close()
        
        print("Database update completed!")
        
    except Exception as e:
        print(f"Error updating database: {e}")

if __name__ == "__main__":
    add_createdby_column()
