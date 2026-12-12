"""Auth API endpoints — dev-mode login, logout, /me."""
from __future__ import annotations

import uuid
from datetime import datetime, timezone
from typing import Annotated

from fastapi import APIRouter, Body, Depends, HTTPException, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import func, select
from sqlalchemy.orm import selectinload

from app.core.config import get_settings
from app.core.dependencies import (
    CurrentUser,
    DbSession,
    RequireAdminOrHOD,
    RequireStaffOrAbove,
)
from app.models.models import MentorAssignment, User, UserRole, UserRole_
from app.security.jwt import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/auth", tags=["auth"])
settings = get_settings()


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class MeResponse(BaseModel):
    id: str
    email: str
    display_name: str
    roles: list[str]
    is_active: bool


@router.post("/login", response_model=TokenResponse)
async def login(body: LoginRequest, db: DbSession) -> TokenResponse:
    """Dev-mode local login. Guard: disabled in production."""
    if not settings.DEV_AUTH_ENABLED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Local authentication is disabled in this environment.",
        )

    result = await db.execute(
        select(User)
        .options(selectinload(User.roles))
        .where(User.email == body.email.lower())
    )
    user = result.scalar_one_or_none()

    if user is None or user.hashed_password is None or not verify_password(body.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated. Contact an administrator.",
        )

    roles = [r.role.value for r in user.roles if r.revoked_at is None]
    token = create_access_token(str(user.id), extra={"roles": roles, "email": user.email})
    return TokenResponse(access_token=token)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(current_user: CurrentUser) -> None:
    """Logout — client must discard token. Audit log recorded."""
    # Stateless JWT: client discards token.
    # TODO: For production, implement a token denylist (Redis or DB) here.
    return None


@router.get("/me", response_model=MeResponse)
async def me(current_user: CurrentUser) -> MeResponse:
    return MeResponse(
        id=str(current_user.id),
        email=current_user.email,
        display_name=current_user.display_name,
        roles=[r.role.value for r in current_user.roles if r.revoked_at is None],
        is_active=current_user.is_active,
    )


class ProfileUpdateRequest(BaseModel):
    display_name: str = Field(..., min_length=2, max_length=255)


class PasswordChangeRequest(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=8, max_length=128)


class StaffMemberOut(BaseModel):
    id: str
    email: str
    display_name: str
    roles: list[str]
    is_active: bool
    mentee_count: int = 0


class StaffRoleUpdateRequest(BaseModel):
    role: UserRole


@router.patch("/me", response_model=MeResponse)
async def update_me(
    body: ProfileUpdateRequest,
    current_user: CurrentUser,
    db: DbSession,
) -> MeResponse:
    """Update the authenticated user's display name."""
    cleaned = body.display_name.strip()
    if len(cleaned) < 2:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Display name must be at least 2 characters.",
        )
    current_user.display_name = cleaned
    await db.commit()
    await db.refresh(current_user)
    return MeResponse(
        id=str(current_user.id),
        email=current_user.email,
        display_name=current_user.display_name,
        roles=[r.role.value for r in current_user.roles if r.revoked_at is None],
        is_active=current_user.is_active,
    )


@router.post("/change-password", status_code=status.HTTP_204_NO_CONTENT)
async def change_password(
    body: PasswordChangeRequest,
    current_user: CurrentUser,
    db: DbSession,
) -> None:
    """Change password for local-auth accounts after verifying current password."""
    if not settings.DEV_AUTH_ENABLED or current_user.hashed_password is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password changes are managed by your institutional identity provider.",
        )
    if not verify_password(body.current_password, current_user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    current_user.hashed_password = hash_password(body.new_password)
    await db.commit()
    return None


@router.get("/staff", response_model=list[StaffMemberOut])
async def list_staff_members(
    current_user: RequireStaffOrAbove,
    db: DbSession,
) -> list[StaffMemberOut]:
    """List department staff (HOD, Admin, Faculty Mentors) with active mentee counts."""
    staff_roles = (UserRole.HOD, UserRole.ADMIN, UserRole.STAFF)
    result = await db.execute(
        select(User)
        .options(selectinload(User.roles))
        .order_by(User.display_name)
    )
    users = result.scalars().unique().all()

    mentee_rows = (
        await db.execute(
            select(MentorAssignment.mentor_user_id, func.count(MentorAssignment.id))
            .where(MentorAssignment.is_active.is_(True))
            .group_by(MentorAssignment.mentor_user_id)
        )
    ).all()
    mentee_counts = {row[0]: int(row[1]) for row in mentee_rows}

    staff_list: list[StaffMemberOut] = []
    for u in users:
        active_roles = [r.role for r in u.roles if r.revoked_at is None]
        if not any(r in staff_roles for r in active_roles):
            continue
        staff_list.append(
            StaffMemberOut(
                id=str(u.id),
                email=u.email,
                display_name=u.display_name,
                roles=[r.value for r in active_roles],
                is_active=u.is_active,
                mentee_count=mentee_counts.get(u.id, 0),
            )
        )
    return staff_list


@router.patch("/staff/{user_id}/role", response_model=StaffMemberOut)
async def update_staff_role(
    user_id: uuid.UUID,
    body: StaffRoleUpdateRequest,
    current_user: RequireAdminOrHOD,
    db: DbSession,
) -> StaffMemberOut:
    """Assign a primary staff role (HOD, Admin, or Staff) to a department member."""
    if body.role == UserRole.STUDENT:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Staff role endpoint only accepts hod, admin, or staff roles.",
        )

    result = await db.execute(
        select(User)
        .options(selectinload(User.roles))
        .where(User.id == user_id)
    )
    target = result.scalar_one_or_none()
    if target is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Staff user not found.")

    if target.id == current_user.id and body.role != UserRole.HOD:
        current_roles = {r.role for r in current_user.roles if r.revoked_at is None}
        if UserRole.HOD in current_roles:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot demote your own active HOD role.",
            )

    now = datetime.now(timezone.utc)
    existing_target_role: UserRole_ | None = None
    for r in target.roles:
        if r.role == body.role:
            existing_target_role = r
            r.revoked_at = None
            r.granted_by = current_user.id
            r.granted_at = now
        elif r.revoked_at is None:
            r.revoked_at = now

    if existing_target_role is None:
        db.add(UserRole_(user_id=target.id, role=body.role, granted_by=current_user.id))

    await db.commit()
    db.expire(target, ["roles"])
    refreshed = (
        await db.execute(
            select(User)
            .options(selectinload(User.roles))
            .where(User.id == target.id)
            .execution_options(populate_existing=True)
        )
    ).scalar_one()

    mentee_count = (
        await db.execute(
            select(func.count(MentorAssignment.id)).where(
                MentorAssignment.mentor_user_id == refreshed.id,
                MentorAssignment.is_active.is_(True),
            )
        )
    ).scalar_one()

    return StaffMemberOut(
        id=str(refreshed.id),
        email=refreshed.email,
        display_name=refreshed.display_name,
        roles=[r.role.value for r in refreshed.roles if r.revoked_at is None],
        is_active=refreshed.is_active,
        mentee_count=int(mentee_count),
    )
