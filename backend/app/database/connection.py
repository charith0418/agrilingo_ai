import logging
import os
from pathlib import Path

from dotenv import load_dotenv
from pymongo import AsyncMongoClient

logger = logging.getLogger("govi_saviya.database")

# Load backend environment variables
BACKEND_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BACKEND_DIR / ".env")

MONGODB_URL = os.getenv("MONGODB_URL")
MONGODB_DATABASE = os.getenv("MONGODB_DATABASE")

if not MONGODB_URL:
    raise RuntimeError("MONGODB_URL is not configured")

if not MONGODB_DATABASE:
    raise RuntimeError("MONGODB_DATABASE is not configured")

# Create asynchronous MongoDB client
client = AsyncMongoClient(
    MONGODB_URL,
    serverSelectionTimeoutMS=5000,
)

# Select application database
database = client[MONGODB_DATABASE]


async def connect_to_mongo():
    """Verify MongoDB connection."""
    await client.admin.command("ping")
    logger.info("Connected to MongoDB database: %s", MONGODB_DATABASE)


async def close_mongo_connection():
    """Close MongoDB connection."""
    await client.close()
    logger.info("MongoDB connection closed")

async def create_database_indexes():
    """Create indexes required by the application."""

    await database["users"].create_index(
        "email",
        unique=True,
        name="unique_user_email",
    )

    logger.info("Database indexes created successfully")