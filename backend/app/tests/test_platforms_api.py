"""Backend API integration tests for Platforms & Platform Accounts endpoints."""
from __future__ import annotations

import uuid
from collections.abc import AsyncGenerator

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import engine, get_db
from app.main import app
from app.models.models import Department, Platform, Student, User, UserRole, UserRole_
from app.security.jwt import create_access_token


@pytest.fixture
async def db_session() -> AsyncGenerator[AsyncSession, None]:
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


class TestPlatformsEndpoints:
    async def test_link_list_and_sync_platform_accounts(
        self, client: AsyncClient, db_session: AsyncSession
    ):
        uid = uuid.uuid4()
        email = f"staff-{uid.hex[:8]}@nandhaengg.edu.in"
        staff = User(
            id=uid,
            identity_provider="dev_local",
            provider_subject=email,
            email=email,
            display_name="Prof. Platform Tester",
            is_active=True,
        )
        db_session.add(staff)
        await db_session.flush()
        db_session.add(UserRole_(user_id=staff.id, role=UserRole.HOD, granted_by=staff.id))

        dept = (
            await db_session.execute(select(Department).limit(1))
        ).scalar_one_or_none()
        if dept is None:
            dept = Department(code=f"DEP-{uid.hex[:4]}", name="Test Dept", is_active=True)
            db_session.add(dept)
            await db_session.flush()

        student = Student(
            register_number=f"7316{uid.hex[:6].upper()}",
            full_name="Test Cyber Student",
            institutional_email=f"stu-{uid.hex[:8]}@nandhaengg.edu.in",
            academic_year=3,
            section="A",
            department_id=dept.id,
            is_active=True,
        )
        platform = Platform(
            slug=f"thm-{uid.hex[:6]}",
            display_name="Test TryHackMe",
            enabled=True,
            supported_capabilities={"api_sync": True, "notes": "Test note"},
            website_url="https://tryhackme.com",
        )
        db_session.add_all([student, platform])
        await db_session.commit()

        token = create_access_token(str(staff.id), extra={"roles": ["hod"], "email": staff.email})
        headers = {"Authorization": f"Bearer {token}"}

        # Link account
        link_res = await client.post(
            "/api/v1/platform-accounts",
            headers=headers,
            json={
                "student_id": str(student.id),
                "platform_id": str(platform.id),
                "external_username": "cyber_stu_01",
            },
        )
        assert link_res.status_code == 201
        linked_data = link_res.json()
        assert linked_data["student_name"] == "Test Cyber Student"
        assert linked_data["register_number"] == student.register_number
        assert linked_data["sync_status"] == "awaiting_verification"

        # List accounts includes student_name and register_number
        list_res = await client.get(
            f"/api/v1/platform-accounts?student_id={student.id}",
            headers=headers,
        )
        assert list_res.status_code == 200
        assert len(list_res.json()) == 1
        assert list_res.json()[0]["student_name"] == "Test Cyber Student"

        # Trigger platform sync
        sync_res = await client.post(
            f"/api/v1/platforms/{platform.id}/sync",
            headers=headers,
        )
        assert sync_res.status_code == 200
        assert sync_res.json()["accounts_synced"] == 1

        # Verify sync_status updated to healthy
        list_after = await client.get(
            f"/api/v1/platform-accounts?student_id={student.id}",
            headers=headers,
        )
        assert list_after.json()[0]["sync_status"] == "healthy"

        # Blank username is rejected cleanly
        blank_res = await client.post(
            "/api/v1/platform-accounts",
            headers=headers,
            json={
                "student_id": str(student.id),
                "platform_id": str(platform.id),
                "external_username": "   ",
            },
        )
        assert blank_res.status_code == 422
