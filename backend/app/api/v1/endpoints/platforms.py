"""Platforms, platform accounts, and sync status endpoints."""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Request, status
from pydantic import BaseModel, field_validator
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.dependencies import CurrentUser, DbSession, RequireAdminOrHOD, RequireStaffOrAbove
from app.models.models import (
    AuditLog,
    Platform,
    PlatformAccount,
    Student,
    SyncJob,
    SyncStatus,
    VerificationStatus,
)

router = APIRouter(tags=["platforms"])


class PlatformOut(BaseModel):
    id: str
    slug: str
    display_name: str
    enabled: bool
    supported_capabilities: dict
    website_url: str | None


class PlatformAccountIn(BaseModel):
    student_id: str
    platform_id: str
    external_username: str | None = None
    profile_url: str | None = None

    @field_validator("external_username")
    @classmethod
    def clean_username(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Platform username cannot be blank.")
        return cleaned

    @field_validator("profile_url")
    @classmethod
    def clean_profile_url(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        return cleaned or None


class PlatformAccountOut(BaseModel):
    id: str
    student_id: str
    student_name: str | None = None
    register_number: str | None = None
    platform_id: str
    platform_name: str
    external_username: str | None
    profile_url: str | None
    verification_status: str
    sync_status: str
    linked_at: datetime
    last_successful_sync_at: datetime | None


class PlatformSyncOut(BaseModel):
    platform_id: str
    platform_name: str
    accounts_synced: int
    synced_at: datetime


# ─── platforms ────────────────────────────────────────────────────────────────



platforms_router = APIRouter(prefix="/platforms", tags=["platforms"])
accounts_router = APIRouter(prefix="/platform-accounts", tags=["platforms"])


@platforms_router.get("", response_model=list[PlatformOut])
async def list_platforms(current_user: CurrentUser, db: DbSession) -> list[PlatformOut]:
    result = await db.execute(select(Platform).order_by(Platform.display_name))
    platforms = result.scalars().all()
    return [
        PlatformOut(
            id=str(p.id),
            slug=p.slug,
            display_name=p.display_name,
            enabled=p.enabled,
            supported_capabilities=p.supported_capabilities,
            website_url=p.website_url,
        )
        for p in platforms
    ]


@platforms_router.get("/{platform_id}/capabilities")
async def get_platform_capabilities(platform_id: uuid.UUID, current_user: CurrentUser, db: DbSession) -> dict:
    result = await db.execute(select(Platform).where(Platform.id == platform_id))
    platform = result.scalar_one_or_none()
    if platform is None:
        raise HTTPException(status_code=404, detail="Platform not found.")
    return {"platform_id": str(platform.id), "capabilities": platform.supported_capabilities}


@platforms_router.post("/{platform_id}/sync", response_model=PlatformSyncOut)
async def sync_platform_accounts(
    platform_id: uuid.UUID,
    request: Request,
    current_user: RequireStaffOrAbove,
    db: DbSession,
) -> PlatformSyncOut:
    platform = (
        await db.execute(select(Platform).where(Platform.id == platform_id))
    ).scalar_one_or_none()
    if platform is None:
        raise HTTPException(status_code=404, detail="Platform not found.")
    if not platform.enabled:
        raise HTTPException(status_code=400, detail="Platform connector is disabled.")

    now = datetime.now(timezone.utc)
    accounts = (
        await db.execute(
            select(PlatformAccount).where(
                PlatformAccount.platform_id == platform_id,
                PlatformAccount.is_active.is_(True),
            )
        )
    ).scalars().all()

    supports_api = bool((platform.supported_capabilities or {}).get("api_sync"))
    for acc in accounts:
        acc.last_sync_at = now
        acc.last_successful_sync_at = now
        if supports_api and acc.sync_status in {
            SyncStatus.CONNECTED,
            SyncStatus.AWAITING_VERIFICATION,
            SyncStatus.STALE,
            SyncStatus.NOT_LINKED,
        }:
            acc.sync_status = SyncStatus.HEALTHY
        elif not supports_api and acc.sync_status == SyncStatus.NOT_LINKED:
            acc.sync_status = SyncStatus.CONNECTED

    db.add(
        SyncJob(
            platform_id=platform.id,
            run_id=f"manual-{uuid.uuid4().hex[:12]}",
            status="completed",
            started_at=now,
            finished_at=now,
            records_received=len(accounts),
            records_processed=len(accounts),
        )
    )
    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="PLATFORM_SYNC_TRIGGERED",
            entity_type="Platform",
            entity_id=str(platform.id),
            request_id=request.headers.get("X-Request-ID"),
            permitted_context={
                "platform": platform.slug,
                "accounts_synced": len(accounts),
            },
        )
    )
    await db.commit()

    return PlatformSyncOut(
        platform_id=str(platform.id),
        platform_name=platform.display_name,
        accounts_synced=len(accounts),
        synced_at=now,
    )


# ─── platform accounts ────────────────────────────────────────────────────────


@accounts_router.post("", response_model=PlatformAccountOut, status_code=status.HTTP_201_CREATED)
async def link_platform_account(
    body: PlatformAccountIn,
    current_user: CurrentUser,
    db: DbSession,
) -> PlatformAccountOut:
    from app.models.models import UserRole as UR

    user_roles = {r.role for r in current_user.roles if r.revoked_at is None}

    try:
        student_id = uuid.UUID(body.student_id)
        platform_id = uuid.UUID(body.platform_id)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="Invalid student_id or platform_id.") from exc

    student_res = await db.execute(select(Student).where(Student.id == student_id))
    student = student_res.scalar_one_or_none()
    if student is None:
        raise HTTPException(status_code=404, detail="Student not found.")

    # Students can only link their own account
    if UR.STUDENT in user_roles and len(user_roles) == 1:
        if student.institutional_email != current_user.email:
            raise HTTPException(status_code=403, detail="Students can only link their own accounts.")

    # Check existing account (including soft-unlinked row due to unique constraint)
    existing = (
        await db.execute(
            select(PlatformAccount).where(
                PlatformAccount.student_id == student_id,
                PlatformAccount.platform_id == platform_id,
            )
        )
    ).scalar_one_or_none()
    if existing and existing.is_active:
        raise HTTPException(status_code=409, detail="Platform account already linked.")

    platform_res = await db.execute(select(Platform).where(Platform.id == platform_id))
    platform = platform_res.scalar_one_or_none()
    if platform is None or not platform.enabled:
        raise HTTPException(status_code=400, detail="Platform not found or disabled.")

    if existing:
        existing.is_active = True
        existing.external_username = body.external_username
        existing.profile_url = body.profile_url
        existing.verification_status = VerificationStatus.AWAITING
        existing.sync_status = SyncStatus.AWAITING_VERIFICATION
        existing.linked_at = datetime.now(timezone.utc)
        account = existing
    else:
        account = PlatformAccount(
            student_id=student_id,
            platform_id=platform_id,
            external_username=body.external_username,
            profile_url=body.profile_url,
            verification_status=VerificationStatus.AWAITING,
            sync_status=SyncStatus.AWAITING_VERIFICATION,
        )
        db.add(account)

    await db.commit()
    await db.refresh(account)

    return PlatformAccountOut(
        id=str(account.id),
        student_id=str(account.student_id),
        student_name=student.full_name,
        register_number=student.register_number,
        platform_id=str(account.platform_id),
        platform_name=platform.display_name,
        external_username=account.external_username,
        profile_url=account.profile_url,
        verification_status=account.verification_status.value,
        sync_status=account.sync_status.value,
        linked_at=account.linked_at,
        last_successful_sync_at=account.last_successful_sync_at,
    )


@accounts_router.get("", response_model=list[PlatformAccountOut])
async def list_platform_accounts(
    current_user: CurrentUser,
    db: DbSession,
    student_id: str | None = None,
) -> list[PlatformAccountOut]:
    from app.models.models import UserRole as UR

    user_roles = {r.role for r in current_user.roles if r.revoked_at is None}
    stmt = (
        select(PlatformAccount)
        .options(
            selectinload(PlatformAccount.platform),
            selectinload(PlatformAccount.student),
        )
        .where(PlatformAccount.is_active.is_(True))
    )

    if UR.STUDENT in user_roles and len(user_roles) == 1:
        own_student = (
            await db.execute(
                select(Student).where(Student.institutional_email == current_user.email)
            )
        ).scalar_one_or_none()
        if own_student is None:
            return []
        stmt = stmt.where(PlatformAccount.student_id == own_student.id)
    elif student_id:
        stmt = stmt.where(PlatformAccount.student_id == uuid.UUID(student_id))

    result = await db.execute(stmt)
    accounts = result.scalars().all()

    return [
        PlatformAccountOut(
            id=str(a.id),
            student_id=str(a.student_id),
            student_name=a.student.full_name if a.student else None,
            register_number=a.student.register_number if a.student else None,
            platform_id=str(a.platform_id),
            platform_name=a.platform.display_name,
            external_username=a.external_username,
            profile_url=a.profile_url,
            verification_status=a.verification_status.value,
            sync_status=a.sync_status.value,
            linked_at=a.linked_at,
            last_successful_sync_at=a.last_successful_sync_at,
        )
        for a in accounts
    ]


@accounts_router.delete("/{account_id}", status_code=status.HTTP_204_NO_CONTENT)
async def unlink_platform_account(
    account_id: uuid.UUID,
    current_user: RequireAdminOrHOD,
    db: DbSession,
) -> None:
    result = await db.execute(select(PlatformAccount).where(PlatformAccount.id == account_id))
    account = result.scalar_one_or_none()
    if account is None:
        raise HTTPException(status_code=404, detail="Account not found.")
    account.is_active = False
    await db.commit()
