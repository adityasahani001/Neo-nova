"""Integration tests for usage_events, historical model_pricing, and budgets."""

from __future__ import annotations

import asyncio
import uuid
from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest
from sqlalchemy import select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession

from neonova_api.db.pricing import create_pricing_version, select_pricing_version
from neonova_api.db.session import create_session_factory
from neonova_api.models.conversation import Conversation
from neonova_api.models.usage import Budget, UsageEvent
from neonova_api.models.user import User

pytestmark = pytest.mark.integration


async def test_usage_idempotency_nullable_metrics_and_cross_user_fk(
    db_session: AsyncSession,
) -> None:
    """Verify idempotency, NULL vs 0 costs, ownership constraints, and cascade deletions."""
    user_a = User(email="ledger_a@example.com", display_name="Ledger A")
    user_b = User(email="ledger_b@example.com", display_name="Ledger B")
    db_session.add_all([user_a, user_b])
    await db_session.flush()

    conv_a = Conversation(user_id=user_a.id, title="Cost Thread")
    db_session.add(conv_a)
    await db_session.flush()

    op_id = uuid.uuid4()
    pricing = await create_pricing_version(
        db_session,
        provider="synthetic_provider",
        model_or_service="synthetic-model",
        billing_unit="per_1m_tokens",
        pricing_source="synthetic-test",
        pricing_version="2026-12-v1",
        effective_from=datetime(2026, 12, 1, tzinfo=UTC),
        input_unit_price=Decimal("0.15000000"),
        output_unit_price=Decimal("0.60000000"),
    )

    event_unknown_cost = UsageEvent(
        idempotency_key="idem-op-1-attempt-1",
        request_id="req-123",
        operation_id=op_id,
        attempt_number=1,
        user_id=user_a.id,
        conversation_id=conv_a.id,
        pricing_id=pricing.id,
        environment="test",
        module="chat",
        api_service="llm_generation",
        provider="synthetic_provider",
        model_or_service="synthetic-model",
        status="succeeded",
        input_tokens=100,
        output_tokens=50,
        estimated_cost=None,
    )
    event_zero_cost = UsageEvent(
        idempotency_key="idem-op-zero-cost",
        request_id="req-123b",
        operation_id=uuid.uuid4(),
        attempt_number=1,
        user_id=user_a.id,
        conversation_id=None,
        environment="test",
        module="chat",
        api_service="llm_generation",
        provider="synthetic_provider",
        model_or_service="synthetic-model",
        status="succeeded",
        estimated_cost=Decimal("0"),
    )
    db_session.add_all([event_unknown_cost, event_zero_cost])
    await db_session.commit()
    assert event_unknown_cost.estimated_cost is None
    assert event_zero_cost.estimated_cost == Decimal("0.00000000")

    # Duplicate idempotency_key must fail.
    dup = UsageEvent(
        idempotency_key="idem-op-1-attempt-1",
        request_id="req-124",
        operation_id=uuid.uuid4(),
        attempt_number=1,
        environment="test",
        module="chat",
        api_service="web_search",
        provider="synthetic_search",
        model_or_service="search-basic",
        status="succeeded",
        billable_units=Decimal("1.0000"),
        estimated_cost=Decimal("0.00500000"),
    )
    db_session.add(dup)
    with pytest.raises(IntegrityError):
        await db_session.commit()
    await db_session.rollback()

    # Cross-user conversation attribution must fail at DB level.
    cross = UsageEvent(
        idempotency_key="idem-cross-user",
        request_id="req-125",
        operation_id=uuid.uuid4(),
        attempt_number=1,
        user_id=user_b.id,
        conversation_id=conv_a.id,
        environment="test",
        module="chat",
        api_service="llm_generation",
        provider="synthetic_provider",
        model_or_service="synthetic-model",
        status="succeeded",
    )
    db_session.add(cross)
    with pytest.raises(IntegrityError):
        await db_session.commit()
    await db_session.rollback()

    # Referencing a conversation with NULL user_id must fail ck_usage_events_conv_requires_user.
    await db_session.execute(
        text(
            "INSERT INTO usage_events "
            "(idempotency_key, request_id, operation_id, attempt_number, user_id, "
            "conversation_id, environment, module, api_service, provider, model_or_service, "
            "status) "
            "VALUES (:idem, 'req-null-user', :op, 1, NULL, :conv, 'test', 'chat', "
            "'llm_generation', 'p', 'm', 'succeeded')"
        ),
        {"idem": "idem-missing-user", "op": uuid.uuid4(), "conv": conv_a.id},
    )
    with pytest.raises(IntegrityError):
        await db_session.commit()
    await db_session.rollback()

    # Referenced pricing record cannot be deleted (ON DELETE RESTRICT).
    await db_session.delete(pricing)
    with pytest.raises(IntegrityError):
        await db_session.commit()
    await db_session.rollback()

    # Deleting conversation sets conversation_id=NULL while preserving user_id.
    conv_target = await db_session.get(Conversation, conv_a.id)
    assert conv_target is not None
    await db_session.delete(conv_target)
    await db_session.commit()
    await db_session.refresh(event_unknown_cost)
    assert event_unknown_cost.conversation_id is None
    assert event_unknown_cost.user_id == user_a.id

    # Deleting user clears user_id=NULL cleanly while preserving usage ledger rows.
    user_target = await db_session.get(User, user_a.id)
    assert user_target is not None
    await db_session.delete(user_target)
    await db_session.commit()
    persisted = await db_session.scalar(
        select(UsageEvent).where(UsageEvent.idempotency_key == "idem-op-1-attempt-1")
    )
    assert persisted is not None
    assert persisted.user_id is None
    assert persisted.conversation_id is None


async def test_direct_sql_rejects_negative_and_nonfinite_monetary_values(
    db_session: AsyncSession,
) -> None:
    """Verify PostgreSQL CHECK constraints reject negative, NaN, and Infinity values."""
    bad_costs = ("-0.01", "NaN", "Infinity")
    for idx, bad_val in enumerate(bad_costs):
        await db_session.execute(
            text(
                "INSERT INTO usage_events "
                "(idempotency_key, request_id, operation_id, attempt_number, environment, "
                "module, api_service, provider, model_or_service, status, estimated_cost) "
                "VALUES (:idem, 'req-bad-cost', :op, 1, 'test', 'chat', 'llm_generation', "
                "'p', 'm', 'succeeded', CAST(:val AS numeric))"
            ),
            {"idem": f"idem-bad-cost-{idx}", "op": uuid.uuid4(), "val": bad_val},
        )
        with pytest.raises(IntegrityError):
            await db_session.commit()
        await db_session.rollback()

    for idx, bad_rate in enumerate(("-1.0", "NaN", "Infinity")):
        await db_session.execute(
            text(
                "INSERT INTO model_pricing "
                "(provider, model_or_service, billing_unit, input_unit_price, currency, "
                "pricing_source, pricing_version) "
                "VALUES ('p', 'm', 'per_1m_tokens', CAST(:val AS numeric), 'USD', "
                "'synthetic', :ver)"
            ),
            {"val": bad_rate, "ver": f"bad-rate-{idx}"},
        )
        with pytest.raises(IntegrityError):
            await db_session.commit()
        await db_session.rollback()


async def test_pricing_version_overlap_prevention_and_historical_lookup(
    db_session: AsyncSession,
) -> None:
    """Verify historical pricing immutability, overlap rejection, and point-in-time lookup."""
    t1 = datetime(2026, 12, 1, tzinfo=UTC)
    t2 = t1 + timedelta(days=10)

    v1 = await create_pricing_version(
        db_session,
        provider="synthetic_llm",
        model_or_service="model-x",
        billing_unit="per_1m_tokens",
        pricing_source="synthetic",
        pricing_version="v1",
        effective_from=t1,
        input_unit_price=Decimal("0.10000000"),
    )
    v2 = await create_pricing_version(
        db_session,
        provider="synthetic_llm",
        model_or_service="model-x",
        billing_unit="per_1m_tokens",
        pricing_source="synthetic",
        pricing_version="v2",
        effective_from=t2,
        input_unit_price=Decimal("0.20000000"),
        close_previous_active=True,
    )
    await db_session.commit()
    await db_session.refresh(v1)
    assert v1.effective_to == t2
    assert v2.effective_to is None

    selected_old = await select_pricing_version(
        db_session,
        provider="synthetic_llm",
        model_or_service="model-x",
        billing_unit="per_1m_tokens",
        effective_at=t1 + timedelta(days=2),
    )
    assert selected_old is not None and selected_old.id == v1.id

    with pytest.raises(ValueError, match="overlaps"):
        await create_pricing_version(
            db_session,
            provider="synthetic_llm",
            model_or_service="model-x",
            billing_unit="per_1m_tokens",
            pricing_source="synthetic",
            pricing_version="v-overlap",
            effective_from=t1 + timedelta(days=1),
            effective_to=t1 + timedelta(days=3),
            close_previous_active=False,
        )


async def test_concurrent_pricing_inserts_prevent_overlapping_windows(
    pg_engine: AsyncEngine,
) -> None:
    """Verify concurrent pricing creation from empty state blocks overlapping windows."""
    factory = create_session_factory(pg_engine)
    t1 = datetime(2026, 12, 1, tzinfo=UTC)
    t2 = t1 + timedelta(days=2)
    t3 = t1 + timedelta(days=5)
    t4 = t1 + timedelta(days=7)

    async def _attempt(version: str, start: datetime, end: datetime) -> str:
        async with factory() as session:
            try:
                await create_pricing_version(
                    session,
                    provider="concurrent_provider",
                    model_or_service="concurrent-model",
                    billing_unit="per_1m_tokens",
                    pricing_source="synthetic-concurrency",
                    pricing_version=version,
                    effective_from=start,
                    effective_to=end,
                    input_unit_price=Decimal("0.25000000"),
                    close_previous_active=False,
                )
                await session.commit()
                return "committed"
            except (ValueError, IntegrityError):
                await session.rollback()
                return "rejected"

    outcomes = await asyncio.gather(
        _attempt("conc-v1", t1, t3),
        _attempt("conc-v2", t2, t4),
    )
    assert sorted(outcomes) == ["rejected", "committed"]

    async with pg_engine.connect() as conn:
        row_count = (
            await conn.execute(
                text(
                    "SELECT count(*) FROM model_pricing "
                    "WHERE provider = 'concurrent_provider'"
                )
            )
        ).scalar_one()
    assert row_count == 1


async def test_budget_scope_and_unique_active_constraints(db_session: AsyncSession) -> None:
    """Verify user/platform consistency checks and unique active budget constraints."""
    user = User(email="budget_user@example.com", display_name="Budget User")
    db_session.add(user)
    await db_session.flush()

    db_session.add(
        Budget(
            scope="platform",
            user_id=None,
            period="monthly",
            limit_amount=Decimal("25.0000"),
            currency="USD",
        )
    )
    db_session.add(
        Budget(
            scope="user",
            user_id=user.id,
            period="daily",
            limit_amount=Decimal("2.5000"),
            currency="USD",
        )
    )
    await db_session.commit()

    # Duplicate active platform monthly USD budget must fail.
    db_session.add(
        Budget(
            scope="platform",
            user_id=None,
            period="monthly",
            limit_amount=Decimal("50.0000"),
            currency="USD",
        )
    )
    with pytest.raises(IntegrityError):
        await db_session.commit()
    await db_session.rollback()

    # Platform scope with user_id set must fail check constraint.
    db_session.add(
        Budget(
            scope="platform",
            user_id=user.id,
            period="daily",
            limit_amount=Decimal("10.0000"),
            currency="USD",
        )
    )
    with pytest.raises(IntegrityError):
        await db_session.commit()
    await db_session.rollback()
