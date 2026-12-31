from fastapi import APIRouter, HTTPException, status

from app.schemas.auth import UserRegister, UserResponse
from app.services.user_service import (
    create_user,
    get_user_by_email,
)


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)
@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
async def register_user(user_data: UserRegister):

    # Check whether email is already registered
    existing_user = await get_user_by_email(user_data.email)

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered",
        )

    # Create new user
    new_user = await create_user(
        user_data.model_dump()
    )

    if new_user is None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email already registered",
        )

    return {
        "id": str(new_user["_id"]),
        "full_name": new_user["full_name"],
        "email": new_user["email"],
        "role": new_user["role"],
        "is_active": new_user["is_active"],
        "is_verified": new_user["is_verified"],
    }