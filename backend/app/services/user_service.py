
from datetime import datetime, timezone

from bson import ObjectId
from pymongo.errors import DuplicateKeyError

from app.database.connection import database
from app.core.security import hash_password


users_collection = database["users"]


async def create_user(user_data: dict) -> dict:
    """Create a new user account."""

    email = user_data["email"].strip().lower()

    user_document = {
        "full_name": user_data["full_name"].strip(),
        "email": email,
        "password_hash": hash_password(user_data["password"]),
        "role": user_data.get("role", "farmer"),
        "is_active": True,
        "is_verified": False,
        "created_at": datetime.now(timezone.utc),
        "updated_at": datetime.now(timezone.utc),
    }

    try:
        result = await users_collection.insert_one(user_document)
    except DuplicateKeyError:
        return None

    user_document["_id"] = result.inserted_id
    return user_document


async def get_user_by_email(email: str) -> dict | None:
    """Find a user by email address."""

    return await users_collection.find_one({
        "email": email.strip().lower()
    })


async def get_user_by_id(user_id: str) -> dict | None:
    """Find a user by MongoDB ObjectId."""

    if not ObjectId.is_valid(user_id):
        return None

    return await users_collection.find_one({
        "_id": ObjectId(user_id)
    })
