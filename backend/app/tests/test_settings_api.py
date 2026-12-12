"""Backend API integration tests for Department Settings & Roles endpoints."""
from __future__ import annotations

import uuid
from collections.abc import AsyncGenerator

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import engine, get_db
from app.main import app
from app.models.models import AuditLog, Department, DepartmentSettings, User, UserRole, UserRole_
from app.security.jwt import create_access_token


@pytest.fixture
async def db_session() -> AsyncGenerator[AsyncSession, None]:
    """Run each test inside a rolled-back transaction against PostgreSQL."""
    async with engine.connect() as conn:
        trans = await conn.begin()
        session = AsyncSession(
            bind=conn,
            join_transaction_mode="create_savepoint",
            expire_on_commit=False,
        )
        try:
            yield session
        finally:
            await session.close()
            await trans.rollback()


@pytest.fixture
async def client(db_session: AsyncSession) -> AsyncGenerator[AsyncClient, None]:
    async def _override_get_db() -> AsyncGenerator[AsyncSession, None]:
        yield db_session

    app.dependency_overrides[get_db] = _override_get_db
    try:
        async with AsyncClient(
            transport=ASGITransport(app=app),
            base_url="http://test",
        ) as ac:
            yield ac
    finally:
        app.dependency_overrides.clear()


async def _create_user_with_role(
    db: AsyncSession, role: UserRole, email_prefix: str = "testuser"
) -> tuple[User, str]:
    uid = uuid.uuid4()
    email = f"{email_prefix}-{uid.hex[:8]}@nandhaengg.edu.in"
    user = User(
        id=uid,
        identity_provider="dev_local",
        provider_subject=email,
        email=email,
        display_name=f"Test {role.value.upper()}",
        is_active=True,
    )
    db.add(user)
    await db.flush()
    db.add(UserRole_(user_id=user.id, role=role, granted_by=user.id))
    await db.commit()
    token = create_access_token(str(user.id), extra={"roles": [role.value], "email": user.email})
    return user, token


class TestSettingsAuthGuards:
    async def test_settings_endpoints_require_auth(self, client: AsyncClient):
        assert (await client.get("/api/v1/settings/department")).status_code == 401
        assert (await client.patch("/api/v1/settings/department", json={"dept_code": "X1"})).status_code == 401
        assert (await client.post("/api/v1/settings/webhook-token/rotate")).status_code == 401
        assert (await client.get("/api/v1/settings/roles")).status_code == 401
        fake_id = str(uuid.uuid4())
        assert (await client.patch(f"/api/v1/settings/roles/{fake_id}", json={"roles": ["staff"]})).status_code == 401

    async def test_staff_cannot_modify_settings_or_view_secret(
        self, client: AsyncClient, db_session: AsyncSession
    ):
        _, staff_token = await _create_user_with_role(db_session, UserRole.STAFF, "staff")
        headers = {"Authorization": f"Bearer {staff_token}"}

        get_res = await client.get("/api/v1/settings/department", headers=headers)
        assert get_res.status_code == 200
        assert get_res.json()["webhook_ingestion_token"] is None

        patch_res = await client.patch(
            "/api/v1/settings/department",
            headers=headers,
            json={"min_thm_rooms": 50},
        )
        assert patch_res.status_code == 403

        roles_res = await client.get("/api/v1/settings/roles", headers=headers)
        assert roles_res.status_code == 403


class TestSettingsPersistenceAndRoles:
    async def test_get_patch_and_rotate_department_settings(
        self, client: AsyncClient, db_session: AsyncSession
    ):
        hod_user, hod_token = await _create_user_with_role(db_session, UserRole.HOD, "hod")
        headers = {"Authorization": f"Bearer {hod_token}"}

        initial = await client.get("/api/v1/settings/department", headers=headers)
        assert initial.status_code == 200
        data = initial.json()
        assert data["webhook_ingestion_token"].startswith("ctn_live_sec_")

        update_payload = {
            "dept_code": "CSE-CYBER",
            "dept_name": "B.E. CSE (Cyber Security)",
            "academic_year": "2027-2028",
            "min_thm_rooms": 40,
            "min_leetcode": 150,
            "min_certificates": 3,
            "auto_flag_days": 10,
            "sync_frequency_hours": 12,
        }
        updated = await client.patch("/api/v1/settings/department", headers=headers, json=update_payload)
        assert updated.status_code == 200
        body = updated.json()
        for k, v in update_payload.items():
            assert body[k] == v

        # Verify persisted on subsequent GET
        refetched = await client.get("/api/v1/settings/department", headers=headers)
        assert refetched.status_code == 200
        assert refetched.json()["dept_code"] == "CSE-CYBER"
        assert refetched.json()["sync_frequency_hours"] == 12

        # Verify validation rejects invalid sync interval
        bad_res = await client.patch(
            "/api/v1/settings/department",
            headers=headers,
            json={"sync_frequency_hours": 5},
        )
        assert bad_res.status_code == 422

        # Rotate webhook token
        old_token = body["webhook_ingestion_token"]
        rot_res = await client.post("/api/v1/settings/webhook-token/rotate", headers=headers)
        assert rot_res.status_code == 200
        new_token = rot_res.json()["webhook_ingestion_token"]
        assert new_token.startswith("ctn_live_sec_")
        assert new_token != old_token

        # Verify audit logs recorded
        logs = (
            await db_session.execute(
                select(AuditLog).where(AuditLog.actor_user_id == hod_user.id)
            )
        ).scalars().all()
        actions = {log.action for log in logs}
        assert "SETTINGS_MODIFIED" in actions
        assert "WEBHOOK_TOKEN_ROTATED" in actions

    async def test_roles_overview_and_role_grant_revoke(
        self, client: AsyncClient, db_session: AsyncSession
    ):
        hod_user, hod_token = await _create_user_with_role(db_session, UserRole.HOD, "hod2")
        target_user, _ = await _create_user_with_role(db_session, UserRole.STAFF, "faculty")
        headers = {"Authorization": f"Bearer {hod_token}"}

        overview = await client.get("/api/v1/settings/roles", headers=headers)
        assert overview.status_code == 200
        ov_data = overview.json()
        role_keys = {r["role"] for r in ov_data["role_definitions"]}
        assert role_keys == {"hod", "admin", "staff", "student"}
        assert any(u["id"] == str(target_user.id) for u in ov_data["users"])

        # Grant admin + staff, then revoke admin (verifies unique constraint handling on re-grant)
        grant_res = await client.patch(
            f"/api/v1/settings/roles/{target_user.id}",
            headers=headers,
            json={"roles": ["staff", "admin"]},
        )
        assert grant_res.status_code == 200
        assert set(grant_res.json()["roles"]) == {"staff", "admin"}

        revoke_res = await client.patch(
            f"/api/v1/settings/roles/{target_user.id}",
            headers=headers,
            json={"roles": ["staff"]},
        )
        assert revoke_res.status_code == 200
        assert revoke_res.json()["roles"] == ["staff"]

        regrant_res = await client.patch(
            f"/api/v1/settings/roles/{target_user.id}",
            headers=headers,
            json={"roles": ["staff", "admin"]},
        )
        assert regrant_res.status_code == 200
        assert set(regrant_res.json()["roles"]) == {"staff", "admin"}

        # Cannot deactivate self
        self_deactivate = await client.patch(
            f"/api/v1/settings/roles/{hod_user.id}",
            headers=headers,
            json={"is_active": False},
        )
        assert self_deactivate.status_code == 400
