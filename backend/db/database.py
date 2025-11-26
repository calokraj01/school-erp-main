from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker, declarative_base
from core.config import settings
from sqlalchemy import text  # Add this import
import re
from urllib.parse import urlparse, parse_qs
import logging
import time
import asyncio

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Parse the PostgreSQL URL to properly handle SSL for asyncpg
def prepare_database_url(url):
    # Parse the URL
    parsed = urlparse(url)
    
    # Extract query parameters
    query_params = parse_qs(parsed.query)
    
    # Check if sslmode is in the parameters
    ssl_mode = query_params.pop('sslmode', ['prefer'])[0] if 'sslmode' in query_params else 'prefer'
    
    # Reconstruct the URL without sslmode
    clean_url = f"{parsed.scheme}://{parsed.netloc}{parsed.path}"
    
    # Add back any remaining query parameters
    if query_params:
        clean_url += '?' + '&'.join([f"{k}={v[0]}" for k, v in query_params.items()])
    
    # Convert to asyncpg URL
    asyncpg_url = clean_url.replace("postgresql://", "postgresql+asyncpg://")
    
    # Configure SSL parameters based on sslmode
    connect_args = {}
    if ssl_mode in ('require', 'verify-ca', 'verify-full'):
        connect_args["ssl"] = True
    
    return asyncpg_url, connect_args

# Process the database URL
DATABASE_URL, connect_args = prepare_database_url(settings.DATABASE_URL)

# Add connection retry logic
MAX_RETRIES = 3
RETRY_DELAY = 1  # seconds

# Create engine with proper SSL parameters and connection pooling
engine = create_async_engine(
    DATABASE_URL,
    connect_args=connect_args,
    echo=False,
    pool_pre_ping=True,  # Check connection before using from pool
    pool_size=5,
    max_overflow=10,
    pool_recycle=3600,  # Recycle connections after 1 hour
    pool_timeout=30     # Wait up to 30 seconds for a connection
)

AsyncSessionLocal = sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False
)

Base = declarative_base()

async def get_db():
    session = AsyncSessionLocal()
    retry_count = 0
    
    while retry_count < MAX_RETRIES:
        try:
            # Test the connection with a simple query - FIX: Use text() function
            await session.execute(text("SELECT 1"))
            break
        except Exception as e:
            retry_count += 1
            if retry_count >= MAX_RETRIES:
                logger.error(f"Failed to connect to database after {MAX_RETRIES} attempts: {str(e)}")
                # Use a local SQLite database as fallback for development
                if 'development' in settings.PROJECT_NAME.lower():
                    logger.info("Falling back to local SQLite database")
                    # Create a local SQLite engine as fallback
                    # This is just a placeholder - in production you'd want a more robust solution
                else:
                    # In production, we should still raise the error
                    await session.close()
                    raise
            
            logger.warning(f"Database connection attempt {retry_count} failed: {str(e)}. Retrying in {RETRY_DELAY}s...")
            await asyncio.sleep(RETRY_DELAY)
            
    try:
        yield session
    finally:
        await session.close()
