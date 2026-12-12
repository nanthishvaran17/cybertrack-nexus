"""Industry certifications registry and verification endpoints."""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Query, Request, status
from pydantic import BaseModel, Field
from sqlalchemy import desc, select
from sqlalchemy.orm import selectinload

from app.core.dependencies import CurrentUser, DbSession, RequireStaffOrAbove
from app.models.models import (
    AuditLog,
    Certificate,
    ReviewDecision,
    Student,
    UserRole,
    VerificationReview,
    VerificationStatus,
)

router = APIRouter(prefix="/certificates", tags=["certificates"])


class CertificateOut(BaseModel):
    id: str
    student_id: str
    student_name: str
    register_number: str
    year: int
    section: str
    title: str
    issuer: str
    credential_id: str
    issue_date: str
    verification_status: str
    submitted_at: datetime


class CertificateCreateIn(BaseModel):
    register_number: str = Field(..., min_length=2, max_length=32)
    title: str = Field(..., min_length=2, max_length=512)
    issuer: str = Field(..., min_length=2, max_length=255)
    credential_id: str | None = Field(default=None, max_length=255)
    issue_date: datetime | None = None


class CertificateReviewIn(BaseModel):
    decision: ReviewDecision
    reason: str | None = None


def _to_out(cert: Certificate) -> CertificateOut:
    student = cert.student
    date_source = cert.issue_date or cert.submitted_at
    return CertificateOut(
        id=str(cert.id),
        student_id=str(cert.student_id),
        student_name=student.full_name if student else "Unknown Student",
        register_number=student.register_number if student else "—",
        year=student.academic_year if student else 3,
        section=student.section if student else "A",
        title=cert.certificate_title,
        issuer=cert.issuing_organisation,
        credential_id=cert.credential_identifier or f"NEC-CERT-{str(cert.id)[:8].upper()}",
        issue_date=date_source.date().isoformat(),
        verification_status=cert.verification_status.value,
        submitted_at=cert.submitted_at,
    )


@router.get("", response_model=list[CertificateOut])
async def list_certificates(
    current_user: CurrentUser,
    db: DbSession,
    status_filter: str = Query("all", alias="status"),
    issuer: str = Query("all"),
    search: str = Query("", max_length=120),
) -> list[CertificateOut]:
    user_roles = {r.role for r in current_user.roles if r.revoked_at is None}
    is_student_only = UserRole.STUDENT in user_roles and not user_roles.intersection(
        {UserRole.HOD, UserRole.ADMIN, UserRole.STAFF}
    )

    stmt = (
        select(Certificate)
        .options(selectinload(Certificate.student))
        .order_by(desc(Certificate.submitted_at))
    )

    if is_student_only:
        stmt = stmt.join(Student, Certificate.student_id == Student.id).where(
            Student.institutional_email == current_user.email
        )

    if status_filter and status_filter != "all":
        stmt = stmt.where(Certificate.verification_status == status_filter)
    if issuer and issuer != "all":
        stmt = stmt.where(Certificate.issuing_organisation == issuer)

    rows = (await db.execute(stmt)).scalars().all()

    q = search.strip().lower()
    out: list[CertificateOut] = []
    for cert in rows:
        item = _to_out(cert)
        if q and not (
            q in item.student_name.lower()
            or q in item.register_number.lower()
            or q in item.title.lower()
            or q in item.credential_id.lower()
            or q in item.issuer.lower()
        ):
            continue
        out.append(item)

    return out


@router.post("", response_model=CertificateOut, status_code=status.HTTP_201_CREATED)
async def create_certificate(
    body: CertificateCreateIn,
    request: Request,
    current_user: CurrentUser,
    db: DbSession,
) -> CertificateOut:
    regnum = body.register_number.strip().upper()
    student = (
        await db.execute(select(Student).where(Student.register_number == regnum))
    ).scalar_one_or_none()
    if student is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Student with register number {regnum} not found.",
        )

    user_roles = {r.role for r in current_user.roles if r.revoked_at is None}
    if UserRole.STUDENT in user_roles and not user_roles.intersection(
        {UserRole.HOD, UserRole.ADMIN, UserRole.STAFF}
    ):
        if student.institutional_email != current_user.email:
            raise HTTPException(status_code=403, detail="Students can only register their own certificates.")

    cred_id = (body.credential_id or "").strip() or f"NEC-CERT-{uuid.uuid4().hex[:6].upper()}"
    cert = Certificate(
        student_id=student.id,
        certificate_title=body.title.strip(),
        issuing_organisation=body.issuer.strip(),
        credential_identifier=cred_id,
        issue_date=body.issue_date or datetime.now(timezone.utc),
        verification_status=VerificationStatus.AWAITING,
    )
    db.add(cert)
    await db.flush()

    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="CERTIFICATE_REGISTERED",
            entity_type="Certificate",
            entity_id=f"{student.register_number} ({cert.certificate_title})",
            request_id=request.headers.get("X-Request-ID"),
            permitted_context={
                "issuer": cert.issuing_organisation,
                "credential_id": cred_id,
                "ip_address": request.client.host if request.client else "127.0.0.1",
            },
        )
    )
    await db.commit()

    loaded = (
        await db.execute(
            select(Certificate)
            .options(selectinload(Certificate.student))
            .where(Certificate.id == cert.id)
        )
    ).scalar_one()
    return _to_out(loaded)


@router.post("/{cert_id}/review", response_model=CertificateOut)
async def review_certificate(
    cert_id: uuid.UUID,
    body: CertificateReviewIn,
    request: Request,
    current_user: RequireStaffOrAbove,
    db: DbSession,
) -> CertificateOut:
    cert = (
        await db.execute(
            select(Certificate)
            .options(selectinload(Certificate.student))
            .where(Certificate.id == cert_id)
        )
    ).scalar_one_or_none()
    if cert is None:
        raise HTTPException(status_code=404, detail="Certificate not found.")

    cert.verification_status = (
        VerificationStatus.VERIFIED
        if body.decision == ReviewDecision.APPROVED
        else VerificationStatus.REJECTED
    )
    db.add(
        VerificationReview(
            certificate_id=cert.id,
            reviewer_user_id=current_user.id,
            decision=body.decision,
            reason=body.reason,
        )
    )
    db.add(
        AuditLog(
            actor_user_id=current_user.id,
            action="CERTIFICATE_APPROVED" if body.decision == ReviewDecision.APPROVED else "CERTIFICATE_REJECTED",
            entity_type="Certificate",
            entity_id=f"{cert.student.register_number if cert.student else cert.id} ({cert.certificate_title})",
            request_id=request.headers.get("X-Request-ID"),
            permitted_context={
                "issuer": cert.issuing_organisation,
                "credential_id": cert.credential_identifier,
                "decision": body.decision.value,
                "reason": body.reason,
                "ip_address": request.client.host if request.client else "127.0.0.1",
            },
        )
    )
    await db.commit()
    await db.refresh(cert)
    return _to_out(cert)
