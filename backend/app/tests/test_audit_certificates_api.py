"""Backend API integration tests for Audit, Certificates, Student Enroll, and Platform Telemetry."""
from __future__ import annotations

import uuid
from collections.abc import AsyncGenerator

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import engine, get_db
from app.main import app
from app.models.models import Department, Platform, User, UserRole, UserRole_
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


async def _seed_user(db: AsyncSession, role: UserRole) -> tuple[User, dict[str, str]]:
    uid = uuid.uuid4()
    email = f"{role.value}-{uid.hex[:8]}@nandhaengg.edu.in"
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
    await db.flush()
    token = create_access_token(str(user.id), extra={"roles": [role.value], "email": user.email})
    return user, {"Authorization": f"Bearer {token}"}


class TestAuditCertificatesStudentsTelemetry:
    async def test_audit_endpoints_and_role_guard(
        self, client: AsyncClient, db_session: AsyncSession
    ):
        # Unauthenticated rejected
        unauth = await client.get("/api/v1/audit")
        assert unauth.status_code == 401

        _, student_headers = await _seed_user(db_session, UserRole.STUDENT)
        _, hod_headers = await _seed_user(db_session, UserRole.HOD)
        await db_session.commit()

        # Student forbidden from viewing HOD audit log
        forbid = await client.get("/api/v1/audit", headers=student_headers)
        assert forbid.status_code == 403

        # HOD can verify chain then read audit logs
        verify_res = await client.post("/api/v1/audit/verify-chain", headers=hod_headers)
        assert verify_res.status_code == 200
        verify_data = verify_res.json()
        assert verify_data["verified"] is True
        assert verify_data["checked_blocks"] >= 0
        assert verify_data["root_digest"].startswith("SHA256:")
        assert len(verify_data["root_digest"]) == 71

        list_res = await client.get("/api/v1/audit?limit=50", headers=hod_headers)
        assert list_res.status_code == 200
        list_data = list_res.json()
        assert list_data["total_events"] >= 1
        assert list_data["unique_actors"] >= 1
        assert list_data["integrity_pct"] == 100.0
        assert any(item["action"] == "AUDIT_CHAIN_VERIFIED" for item in list_data["items"])

    async def test_enroll_student_and_certificate_lifecycle(
        self, client: AsyncClient, db_session: AsyncSession
    ):
        _, hod_headers = await _seed_user(db_session, UserRole.HOD)
        dept = (await db_session.execute(select(Department).limit(1))).scalar_one_or_none()
        if dept is None:
            dept = Department(code=f"DEP-{uuid.uuid4().hex[:4]}", name="CSE Cyber", is_active=True)
            db_session.add(dept)
        await db_session.commit()

        reg = f"731622CSR{uuid.uuid4().hex[:3].upper()}"
        email = f"enroll-{uuid.uuid4().hex[:6]}@nandhaengg.edu.in"

        create_stu = await client.post(
            "/api/v1/students",
            json={
                "register_number": reg,
                "full_name": "Kavya Cyber Test",
                "institutional_email": email,
                "academic_year": 3,
                "section": "A",
            },
            headers=hod_headers,
        )
        assert create_stu.status_code == 201
        stu_data = create_stu.json()
        assert stu_data["register_number"] == reg

        # Duplicate register number returns 409
        dup_stu = await client.post(
            "/api/v1/students",
            json={
                "register_number": reg,
                "full_name": "Duplicate Student",
                "institutional_email": f"other-{uuid.uuid4().hex[:6]}@nandhaengg.edu.in",
                "academic_year": 3,
                "section": "A",
            },
            headers=hod_headers,
        )
        assert dup_stu.status_code == 409

        # Register a certificate for that student
        cred_id = f"THM-{uuid.uuid4().hex[:8].upper()}"
        create_cert = await client.post(
            "/api/v1/certificates",
            json={
                "register_number": reg,
                "title": "Pre-Security Path",
                "issuer": "TryHackMe",
                "credential_id": cred_id,
            },
            headers=hod_headers,
        )
        assert create_cert.status_code == 201
        cert = create_cert.json()
        assert cert["verification_status"] == "awaiting"
        assert cert["credential_id"] == cred_id

        # List certificates includes newly created certificate
        list_certs = await client.get("/api/v1/certificates", headers=hod_headers)
        assert list_certs.status_code == 200
        assert any(c["id"] == cert["id"] for c in list_certs.json())

        # Approve certificate
        review_res = await client.post(
            f"/api/v1/certificates/{cert['id']}/review",
            json={"decision": "approved", "reason": "Verified credential URL"},
            headers=hod_headers,
        )
        assert review_res.status_code == 200
        assert review_res.json()["verification_status"] == "verified"

    async def test_platforms_telemetry_and_sync_all(
        self, client: AsyncClient, db_session: AsyncSession
    ):
        _, hod_headers = await _seed_user(db_session, UserRole.HOD)
        plat = Platform(
            slug=f"tel-{uuid.uuid4().hex[:6]}",
            display_name="Telemetry Check Platform",
            enabled=True,
            supported_capabilities={"api_sync": True, "protocol": "REST JSON"},
            website_url="https://example.org",
        )
        db_session.add(plat)
        await db_session.commit()

        sync_all_res = await client.post("/api/v1/platforms/sync-all", headers=hod_headers)
        assert sync_all_res.status_code == 200
        assert sync_all_res.json()["platforms_synced"] >= 1

        tel_res = await client.get("/api/v1/platforms/telemetry", headers=hod_headers)
        assert tel_res.status_code == 200
        tel_data = tel_res.json()
        assert any(c["slug"] == plat.slug for c in tel_data["connectors"])
        assert any(log["platform"] == "Telemetry Check Platform" for log in tel_data["sync_logs"])
