"""Transactional helpers for immutable versioned model pricing selection and updates."""

from __future__ import annotations

import hashlib
from datetime import datetime
from decimal import Decimal

from sqlalchemy import or_, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from neonova_api.db.base import utcnow
from neonova_api.models.usage import ModelPricing


def _pricing_advisory_lock_key(
    *,
    provider: str,
    model_or_service: str,
    billing_unit: str,
    currency: str,
) -> int:
    """Derive a deterministic signed 64-bit PostgreSQL advisory lock key."""
    payload = "\0".join((provider, model_or_service, billing_unit, currency)).encode("utf-8")
    digest = hashlib.blake2b(payload, digest_size=8).digest()
    return int.from_bytes(digest, byteorder="big", signed=True)


async def select_pricing_version(
    session: AsyncSession,
    *,
    provider: str,
    model_or_service: str,
    billing_unit: str,
    currency: str = "USD",
    effective_at: datetime | None = None,
) -> ModelPricing | None:
    """Select the effective pricing version for a provider/model at a given UTC timestamp."""
    target_time = effective_at or utcnow()
    stmt = (
        select(ModelPricing)
        .where(
            ModelPricing.provider == provider,
            ModelPricing.model_or_service == model_or_service,
            ModelPricing.billing_unit == billing_unit,
            ModelPricing.currency == currency,
            ModelPricing.effective_from <= target_time,
            or_(
                ModelPricing.effective_to.is_(None),
                ModelPricing.effective_to > target_time,
            ),
        )
        .order_by(ModelPricing.effective_from.desc())
        .limit(1)
    )
    result = await session.execute(stmt)
    return result.scalar_one_or_none()


async def create_pricing_version(
    session: AsyncSession,
    *,
    provider: str,
    model_or_service: str,
    billing_unit: str,
    pricing_source: str,
    pricing_version: str,
    effective_from: datetime,
    effective_to: datetime | None = None,
    currency: str = "USD",
    input_unit_price: Decimal | None = None,
    output_unit_price: Decimal | None = None,
    cached_input_unit_price: Decimal | None = None,
    flat_unit_price: Decimal | None = None,
    close_previous_active: bool = True,
) -> ModelPricing:
    """Insert a new immutable pricing version serialized by a transaction advisory lock."""
    if effective_to is not None and effective_to <= effective_from:
        raise ValueError("effective_to must be strictly greater than effective_from.")

    lock_key = _pricing_advisory_lock_key(
        provider=provider,
        model_or_service=model_or_service,
        billing_unit=billing_unit,
        currency=currency,
    )
    await session.execute(text("SELECT pg_advisory_xact_lock(:key)"), {"key": lock_key})

    lock_stmt = (
        select(ModelPricing)
        .where(
            ModelPricing.provider == provider,
            ModelPricing.model_or_service == model_or_service,
            ModelPricing.billing_unit == billing_unit,
            ModelPricing.currency == currency,
        )
        .order_by(ModelPricing.effective_from.asc())
        .with_for_update()
    )
    existing_rows = list((await session.execute(lock_stmt)).scalars().all())

    for existing in existing_rows:
        if (
            close_previous_active
            and existing.effective_to is None
            and existing.effective_from < effective_from
        ):
            existing.effective_to = effective_from
            continue

        existing_end = existing.effective_to
        overlaps_start = existing_end is None or existing_end > effective_from
        overlaps_end = effective_to is None or existing.effective_from < effective_to
        if overlaps_start and overlaps_end:
            raise ValueError(
                "Effective pricing window overlaps an existing pricing version."
            )

    record = ModelPricing(
        provider=provider,
        model_or_service=model_or_service,
        billing_unit=billing_unit,
        input_unit_price=input_unit_price,
        output_unit_price=output_unit_price,
        cached_input_unit_price=cached_input_unit_price,
        flat_unit_price=flat_unit_price,
        currency=currency,
        effective_from=effective_from,
        effective_to=effective_to,
        pricing_source=pricing_source,
        pricing_version=pricing_version,
    )
    session.add(record)
    await session.flush()
    return record
