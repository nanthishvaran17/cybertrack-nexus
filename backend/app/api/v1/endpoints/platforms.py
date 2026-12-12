"""Platforms, platform accounts, and sync status endpoints."""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Request, status
from pydantic import BaseModel, field_validator
from sqlalchemy import desc, select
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


class PlatformCreateIn(BaseModel):
    display_name: str
    slug: str | None = None
    website_url: str | None = None
    protocol: str = "REST JSON"


class ConnectorTelemetryOut(BaseModel):
    id: str
    name: str
    slug: str
    endpoint: str
    protocol: str
    status: str
    last_sync_at: datetime | None
    records_synced: int
    linked_accounts: int
    success_rate: str
    rate_limit_used: int
    rate_limit_max: int


class SyncLogOut(BaseModel):
    run_id: str
    platform: str
    started_at: datetime
    duration_seconds: float
    records: int
    status: str


class TelemetryOut(BaseModel):
    connectors: list[ConnectorTelemetryOut]
    sync_logs: list[SyncLogOut]


class SyncAllOut(BaseModel):
    platforms_synced: int
    accounts_synced: int
    synced_at: datetime


async def _run_platform_sync(
    platform: Platform,
    now: datetime,
    actor_user_id: uuid.UUID,
    request_id: str | None,
    db: DbSession,
) -> int:
    accounts = (
        await db.execute(
            select(PlatformAccount).where(
                PlatformAccount.platform_id == platform.id,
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
            actor_user_id=actor_user_id,
            action="PLATFORM_SYNC_TRIGGERED",
            entity_type="Platform",
            entity_id=str(platform.id),
            request_id=request_id,
            permitted_context={
                "platform": platform.slug,
                "accounts_synced": len(accounts),
            },
        )
    )
    return len(accounts)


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


@platforms_router.get("/telemetry", response_model=TelemetryOut)
async def get_platforms_telemetry(current_user: CurrentUser, db: DbSession) -> TelemetryOut:
    platforms = (
        await db.execute(select(Platform).order_by(Platform.display_name))
    ).scalars().all()

    acct_rows = (
        await db.execute(
            select(PlatformAccount).where(PlatformAccount.is_active.is_(True))
        )
    ).scalars().all()

    jobs = (
        await db.execute(
            select(SyncJob, Platform.display_name)
            .join(Platform, SyncJob.platform_id == Platform.id)
            .order_by(desc(SyncJob.started_at))
            .limit(30)
        )
    ).all()

    accounts_by_platform: dict[uuid.UUID, list[PlatformAccount]] = {}
    for acc in acct_rows:
        accounts_by_platform.setdefault(acc.platform_id, []).append(acc)

    jobs_by_platform: dict[uuid.UUID, list[SyncJob]] = {}
    for job, _ in jobs:
        jobs_by_platform.setdefault(job.platform_id, []).append(job)

    connectors: list[ConnectorTelemetryOut] = []
    for p in platforms:
        p_accts = accounts_by_platform.get(p.id, [])
        p_jobs = jobs_by_platform.get(p.id, [])
        caps = p.supported_capabilities or {}

        failed_jobs = sum(1 for j in p_jobs if j.status == "failed")
        stale_accts = sum(1 for a in p_accts if a.sync_status == SyncStatus.STALE)
        latest_job = p_jobs[0] if p_jobs else None
        latest_acct_sync = max(
            (a.last_successful_sync_at for a in p_accts if a.last_successful_sync_at is not None),
            default=None,
        )
        last_sync_at = (latest_job.finished_at or latest_job.started_at) if latest_job else latest_acct_sync

        if not p.enabled or (latest_job and latest_job.status == "failed"):
            status_val = "failed"
        elif stale_accts > 0 or len(p_accts) == 0:
            status_val = "stale"
        else:
            status_val = "healthy"

        total_records = sum(j.records_processed for j in p_jobs) or len(p_accts)
        success_pct = 100.0 if not p_jobs else max(0.0, round(100.0 * (len(p_jobs) - failed_jobs) / len(p_jobs), 1))

        connectors.append(
            ConnectorTelemetryOut(
                id=str(p.id),
                name=p.display_name,
                slug=p.slug,
                endpoint=p.website_url or f"https://api.{p.slug}.internal/v1",
                protocol=str(caps.get("protocol") or ("API Sync v2" if caps.get("api_sync") else "Profile Adapter")),
                status=status_val,
                last_sync_at=last_sync_at,
                records_synced=total_records,
                linked_accounts=len(p_accts),
                success_rate=f"{success_pct:.1f}%",
                rate_limit_used=min(2000, total_records + len(p_accts) * 10),
                rate_limit_max=2000,
            )
        )

    sync_logs = [
        SyncLogOut(
            run_id=job.run_id or str(job.id)[:12],
            platform=plat_name,
            started_at=job.started_at,
            duration_seconds=round(
                max(0.2, (job.finished_at - job.started_at).total_seconds())
                if job.finished_at
                else 0.8,
                1,
            ),
            records=job.records_processed,
            status=job.status,
        )
        for job, plat_name in jobs[:15]
    ]

    return TelemetryOut(connectors=connectors, sync_logs=sync_logs)


@platforms_router.post("", response_model=PlatformOut, status_code=status.HTTP_201_CREATED)
async def create_platform(
    body: PlatformCreateIn,
    request: Request,
    current_user: RequireAdminOrHOD,
    db: DbSession,
) -> PlatformOut:
    name = body.display_name.strip()
    if len(name) < 2:
        raise HTTPException(status_code=422, detail="Platform display name is required.")

    slug = (body.slug or name.lower().replace(" ", "-")).strip().lower()
    existing = (await db.execute(select(Platform).where(Platform.slug == slug))).scalar_one_or_none()
    if existing is not None:
        raise HTTPException(status_code=409, detail=f"Connector slug '{slug}' already exists.")

    platform = Platform(
        slug=slug,
        display_name=name,
        enabled=True,
        website_url=(body.website_url or "").strip() or None,
        supported_capabilities={"api_sync": True, "protocol": body.protocol.strip() or "REST JSON"},
    )
    db.add(platform)
    await db.flush()
    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="PLATFORM_CONNECTOR_CREATED",
            entity_type="Platform",
            entity_id=str(platform.id),
            request_id=request.headers.get("X-Request-ID"),
            permitted_context={"slug": platform.slug, "display_name": platform.display_name},
        )
    )
    await db.commit()
    await db.refresh(platform)

    return PlatformOut(
        id=str(platform.id),
        slug=platform.slug,
        display_name=platform.display_name,
        enabled=platform.enabled,
        supported_capabilities=platform.supported_capabilities,
        website_url=platform.website_url,
    )


@platforms_router.post("/sync-all", response_model=SyncAllOut)
async def sync_all_platforms(
    request: Request,
    current_user: RequireStaffOrAbove,
    db: DbSession,
) -> SyncAllOut:
    platforms = (
        await db.execute(select(Platform).where(Platform.enabled.is_(True)))
    ).scalars().all()
    now = datetime.now(timezone.utc)
    total_accounts = 0
    for platform in platforms:
        total_accounts += await _run_platform_sync(
            platform,
            now,
            current_user.id,
            request.headers.get("X-Request-ID"),
            db,
        )
    await db.commit()
    return SyncAllOut(
        platforms_synced=len(platforms),
        accounts_synced=total_accounts,
        synced_at=now,
    )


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
    accounts_synced = await _run_platform_sync(
        platform,
        now,
        current_user.id,
        request.headers.get("X-Request-ID"),
        db,
    )
    await db.commit()

    return PlatformSyncOut(
        platform_id=str(platform.id),
        platform_name=platform.display_name,
        accounts_synced=accounts_synced,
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
