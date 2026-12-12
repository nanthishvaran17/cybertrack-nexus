"""Department settings, telemetry config, webhook token, and access role endpoints."""
from __future__ import annotations

import secrets
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Request, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.core.dependencies import CurrentUser, DbSession, RequireAdminOrHOD
from app.models.models import (
    AuditLog,
    Department,
    DepartmentSettings,
    User,
    UserRole,
    UserRole_,
)

router = APIRouter(prefix="/settings", tags=["settings"])

ALLOWED_SYNC_FREQUENCIES = {1, 6, 12, 24}

ROLE_CATALOG: list[dict[str, str]] = [
    {
        "role": UserRole.HOD.value,
        "title": "Head of Department (HOD)",
        "description": "Full cryptographic audit access, role delegation, accreditation exports.",
    },
    {
        "role": UserRole.ADMIN.value,
        "title": "System Administrator",
        "description": "Department configuration, telemetry connector setup, user provisioning.",
    },
    {
        "role": UserRole.STAFF.value,
        "title": "Faculty Mentor / Staff",
        "description": "Cohort supervision, evidence verification, intervention logging.",
    },
    {
        "role": UserRole.STUDENT.value,
        "title": "Enrolled Student",
        "description": "Platform linking, evidence submission, personal progress dashboard.",
    },
]


# ─── schemas ──────────────────────────────────────────────────────────────────


class DepartmentSettingsOut(BaseModel):
    department_id: str
    dept_code: str
    dept_name: str
    academic_year: str
    min_thm_rooms: int
    min_leetcode: int
    min_certificates: int
    auto_flag_days: int
    sync_frequency_hours: int
    webhook_ingestion_token: str | None = None
    updated_at: datetime


class DepartmentSettingsPatch(BaseModel):
    dept_code: str | None = Field(default=None, min_length=2, max_length=32)
    dept_name: str | None = Field(default=None, min_length=2, max_length=255)
    academic_year: str | None = Field(default=None, min_length=4, max_length=32)
    min_thm_rooms: int | None = Field(default=None, ge=0, le=10000)
    min_leetcode: int | None = Field(default=None, ge=0, le=10000)
    min_certificates: int | None = Field(default=None, ge=0, le=100)
    auto_flag_days: int | None = Field(default=None, ge=1, le=365)
    sync_frequency_hours: int | None = None

    @field_validator("dept_code", "dept_name", "academic_year", mode="before")
    @classmethod
    def strip_text(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Value cannot be blank.")
        return cleaned

    @field_validator("sync_frequency_hours")
    @classmethod
    def validate_sync_frequency(cls, v: int | None) -> int | None:
        if v is not None and v not in ALLOWED_SYNC_FREQUENCIES:
            raise ValueError(f"sync_frequency_hours must be one of {sorted(ALLOWED_SYNC_FREQUENCIES)}.")
        return v


class WebhookRotateOut(BaseModel):
    webhook_ingestion_token: str
    updated_at: datetime


class RoleDefinitionOut(BaseModel):
    role: str
    title: str
    description: str
    active_user_count: int
    status: str


class RoleUserOut(BaseModel):
    id: str
    email: str
    display_name: str
    is_active: bool
    roles: list[str]


class RolesOverviewOut(BaseModel):
    role_definitions: list[RoleDefinitionOut]
    users: list[RoleUserOut]


class UserRolesPatch(BaseModel):
    roles: list[UserRole] | None = None
    is_active: bool | None = None

    @field_validator("roles")
    @classmethod
    def require_at_least_one_role(cls, v: list[UserRole] | None) -> list[UserRole] | None:
        if v is not None and len(v) == 0:
            raise ValueError("A user must retain at least one assigned role.")
        return v


# ─── helpers ──────────────────────────────────────────────────────────────────


def _generate_webhook_token() -> str:
    return f"ctn_live_sec_{secrets.token_hex(12)}"


async def _get_or_create_department_and_settings(
    db: DbSession,
) -> tuple[Department, DepartmentSettings]:
    dept_res = await db.execute(
        select(Department)
        .options(selectinload(Department.settings))
        .where(Department.is_active.is_(True))
        .order_by(Department.created_at.asc())
        .limit(1)
    )
    dept = dept_res.scalar_one_or_none()

    if dept is None:
        dept = Department(
            code="CSE-CS",
            name="Computer Science and Engineering (Cyber Security)",
            is_active=True,
        )
        db.add(dept)
        await db.flush()

    settings_row = dept.settings
    if settings_row is None:
        settings_row = DepartmentSettings(
            department_id=dept.id,
            academic_year="2026-2027",
            min_thm_rooms=25,
            min_leetcode=100,
            min_certificates=2,
            auto_flag_days=14,
            sync_frequency_hours=6,
            webhook_ingestion_token=_generate_webhook_token(),
        )
        db.add(settings_row)
        await db.commit()
        await db.refresh(dept)
        await db.refresh(settings_row)

    return dept, settings_row


def _serialize_settings(
    dept: Department,
    cfg: DepartmentSettings,
    include_secret: bool,
) -> DepartmentSettingsOut:
    return DepartmentSettingsOut(
        department_id=str(dept.id),
        dept_code=dept.code,
        dept_name=dept.name,
        academic_year=cfg.academic_year,
        min_thm_rooms=cfg.min_thm_rooms,
        min_leetcode=cfg.min_leetcode,
        min_certificates=cfg.min_certificates,
        auto_flag_days=cfg.auto_flag_days,
        sync_frequency_hours=cfg.sync_frequency_hours,
        webhook_ingestion_token=cfg.webhook_ingestion_token if include_secret else None,
        updated_at=cfg.updated_at,
    )


# ─── endpoints ───────────────────────────────────────────────────────────────


@router.get("/department", response_model=DepartmentSettingsOut)
async def get_department_settings(
    current_user: CurrentUser,
    db: DbSession,
) -> DepartmentSettingsOut:
    dept, cfg = await _get_or_create_department_and_settings(db)
    user_roles = {r.role for r in current_user.roles if r.revoked_at is None}
    is_privileged = bool(user_roles.intersection({UserRole.HOD, UserRole.ADMIN}))
    return _serialize_settings(dept, cfg, include_secret=is_privileged)


@router.patch("/department", response_model=DepartmentSettingsOut)
async def update_department_settings(
    body: DepartmentSettingsPatch,
    request: Request,
    current_user: RequireAdminOrHOD,
    db: DbSession,
) -> DepartmentSettingsOut:
    dept, cfg = await _get_or_create_department_and_settings(db)
    updated_fields: list[str] = []

    if body.dept_code is not None and body.dept_code != dept.code:
        dup = (
            await db.execute(
                select(Department).where(
                    Department.code == body.dept_code,
                    Department.id != dept.id,
                )
            )
        ).scalar_one_or_none()
        if dup is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Department code '{body.dept_code}' is already in use.",
            )
        dept.code = body.dept_code
        updated_fields.append("dept_code")

    if body.dept_name is not None and body.dept_name != dept.name:
        dept.name = body.dept_name
        updated_fields.append("dept_name")

    field_map = [
        ("academic_year", body.academic_year),
        ("min_thm_rooms", body.min_thm_rooms),
        ("min_leetcode", body.min_leetcode),
        ("min_certificates", body.min_certificates),
        ("auto_flag_days", body.auto_flag_days),
        ("sync_frequency_hours", body.sync_frequency_hours),
    ]
    for attr, new_val in field_map:
        if new_val is not None and getattr(cfg, attr) != new_val:
            setattr(cfg, attr, new_val)
            updated_fields.append(attr)

    if updated_fields:
        cfg.updated_by = current_user.id
        db.add(
            AuditLog(
                actor_user_id=current_user.id,
                action="SETTINGS_MODIFIED",
                entity_type="DepartmentConfig",
                entity_id=str(dept.id),
                request_id=request.headers.get("X-Request-ID"),
                permitted_context={"updated_fields": updated_fields},
            )
        )
        await db.commit()
        await db.refresh(dept)
        await db.refresh(cfg)

    return _serialize_settings(dept, cfg, include_secret=True)


@router.post("/webhook-token/rotate", response_model=WebhookRotateOut)
async def rotate_webhook_token(
    request: Request,
    current_user: RequireAdminOrHOD,
    db: DbSession,
) -> WebhookRotateOut:
    dept, cfg = await _get_or_create_department_and_settings(db)
    cfg.webhook_ingestion_token = _generate_webhook_token()
    cfg.updated_by = current_user.id
    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="WEBHOOK_TOKEN_ROTATED",
            entity_type="DepartmentConfig",
            entity_id=str(dept.id),
            request_id=request.headers.get("X-Request-ID"),
            permitted_context={"department_code": dept.code},
        )
    )
    await db.commit()
    await db.refresh(cfg)
    return WebhookRotateOut(
        webhook_ingestion_token=cfg.webhook_ingestion_token,
        updated_at=cfg.updated_at,
    )


@router.get("/roles", response_model=RolesOverviewOut)
async def get_roles_overview(
    current_user: RequireAdminOrHOD,
    db: DbSession,
) -> RolesOverviewOut:
    users = (
        await db.execute(
            select(User)
            .options(selectinload(User.roles))
            .order_by(User.display_name.asc())
        )
    ).scalars().all()

    counts: dict[str, int] = {r.value: 0 for r in UserRole}
    user_items: list[RoleUserOut] = []

    for u in users:
        active_roles = sorted(r.role.value for r in u.roles if r.revoked_at is None)
        if u.is_active:
            for role_val in active_roles:
                counts[role_val] = counts.get(role_val, 0) + 1
        user_items.append(
            RoleUserOut(
                id=str(u.id),
                email=u.email,
                display_name=u.display_name,
                is_active=u.is_active,
                roles=active_roles,
            )
        )

    role_defs = [
        RoleDefinitionOut(
            role=item["role"],
            title=item["title"],
            description=item["description"],
            active_user_count=counts.get(item["role"], 0),
            status="Active",
        )
        for item in ROLE_CATALOG
    ]

    return RolesOverviewOut(role_definitions=role_defs, users=user_items)


@router.patch("/roles/{user_id}", response_model=RoleUserOut)
async def update_user_roles(
    user_id: uuid.UUID,
    body: UserRolesPatch,
    request: Request,
    current_user: RequireAdminOrHOD,
    db: DbSession,
) -> RoleUserOut:
    target = (
        await db.execute(
            select(User)
            .options(selectinload(User.roles))
            .where(User.id == user_id)
        )
    ).scalar_one_or_none()
    if target is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    caller_roles = {r.role for r in current_user.roles if r.revoked_at is None}
    current_active_roles = {r.role for r in target.roles if r.revoked_at is None}
    now = datetime.now(timezone.utc)

    if body.is_active is False and target.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot deactivate your own account.",
        )

    if body.roles is not None:
        desired_roles = set(body.roles)

        # Only HOD may grant or revoke HOD privileges
        if (UserRole.HOD in desired_roles) != (UserRole.HOD in current_active_roles):
            if UserRole.HOD not in caller_roles:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Only an HOD can grant or revoke HOD clearance.",
                )

        # Ensure at least one active HOD remains in the institution
        if UserRole.HOD in current_active_roles and UserRole.HOD not in desired_roles:
            other_hods = (
                await db.execute(
                    select(UserRole_)
                    .join(User, User.id == UserRole_.user_id)
                    .where(
                        UserRole_.role == UserRole.HOD,
                        UserRole_.revoked_at.is_(None),
                        User.is_active.is_(True),
                        User.id != target.id,
                    )
                )
            ).scalars().all()
            if not other_hods:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Cannot remove HOD role from the last active HOD.",
                )

        existing_by_role = {r.role: r for r in target.roles}
        for role_enum in desired_roles:
            row = existing_by_role.get(role_enum)
            if row is None:
                db.add(
                    UserRole_(
                        user_id=target.id,
                        role=role_enum,
                        granted_by=current_user.id,
                        granted_at=now,
                        revoked_at=None,
                    )
                )
            elif row.revoked_at is not None:
                row.revoked_at = None
                row.granted_by = current_user.id
                row.granted_at = now

        for role_enum, row in existing_by_role.items():
            if role_enum not in desired_roles and row.revoked_at is None:
                row.revoked_at = now

    if body.is_active is not None:
        if body.is_active is False and UserRole.HOD in current_active_roles:
            other_hods = (
                await db.execute(
                    select(UserRole_)
                    .join(User, User.id == UserRole_.user_id)
                    .where(
                        UserRole_.role == UserRole.HOD,
                        UserRole_.revoked_at.is_(None),
                        User.is_active.is_(True),
                        User.id != target.id,
                    )
                )
            ).scalars().all()
            if not other_hods:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Cannot deactivate the last active HOD.",
                )
        target.is_active = body.is_active

    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="USER_ROLE_UPDATED",
            entity_type="User",
            entity_id=str(target.id),
            request_id=request.headers.get("X-Request-ID"),
            permitted_context={
                "email": target.email,
                "roles": [r.value for r in body.roles] if body.roles is not None else None,
                "is_active": body.is_active,
            },
        )
    )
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
    return RoleUserOut(
        id=str(refreshed.id),
        email=refreshed.email,
        display_name=refreshed.display_name,
        is_active=refreshed.is_active,
        roles=sorted(r.role.value for r in refreshed.roles if r.revoked_at is None),
    )
