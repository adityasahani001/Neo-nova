"""Usage ledger, versioned pricing catalog, and budget schema models."""

from __future__ import annotations

import uuid
from datetime import datetime
from decimal import Decimal
from typing import Any

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Integer,
    Numeric,
    String,
    UniqueConstraint,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, validates

from neonova_api.db.base import Base, TimestampMixin, utcnow
from neonova_api.db.monetary import COST_QUANTUM, LIMIT_QUANTUM, validate_decimal_value


class ModelPricing(Base):
    """Immutable versioned pricing catalog for LLM and non-token AI services."""

    __tablename__ = "model_pricing"

    id: Mapped[uuid.UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    provider: Mapped[str] = mapped_column(String(64), nullable=False)
    model_or_service: Mapped[str] = mapped_column(String(120), nullable=False)
    billing_unit: Mapped[str] = mapped_column(String(32), nullable=False)
    input_unit_price: Mapped[Decimal | None] = mapped_column(Numeric(14, 8), nullable=True)
    output_unit_price: Mapped[Decimal | None] = mapped_column(Numeric(14, 8), nullable=True)
    cached_input_unit_price: Mapped[Decimal | None] = mapped_column(Numeric(14, 8), nullable=True)
    flat_unit_price: Mapped[Decimal | None] = mapped_column(Numeric(14, 8), nullable=True)
    currency: Mapped[str] = mapped_column(
        String(3),
        nullable=False,
        default="USD",
        server_default=text("'USD'"),
    )
    effective_from: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utcnow,
        server_default=func.now(),
    )
    effective_to: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    pricing_source: Mapped[str] = mapped_column(String(120), nullable=False)
    pricing_version: Mapped[str] = mapped_column(String(64), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utcnow,
        server_default=func.now(),
    )

    __table_args__ = (
        CheckConstraint(
            "billing_unit IN ('per_1m_tokens', 'per_1k_tokens', 'per_request', 'per_unit')",
            name="billing_unit_valid",
        ),
        CheckConstraint(
            "input_unit_price IS NULL OR ("
            "input_unit_price >= 0 "
            "AND input_unit_price <> 'NaN'::numeric "
            "AND input_unit_price <> 'Infinity'::numeric"
            ")",
            name="input_price_nonnegative",
        ),
        CheckConstraint(
            "output_unit_price IS NULL OR ("
            "output_unit_price >= 0 "
            "AND output_unit_price <> 'NaN'::numeric "
            "AND output_unit_price <> 'Infinity'::numeric"
            ")",
            name="output_price_nonnegative",
        ),
        CheckConstraint(
            "cached_input_unit_price IS NULL OR ("
            "cached_input_unit_price >= 0 "
            "AND cached_input_unit_price <> 'NaN'::numeric "
            "AND cached_input_unit_price <> 'Infinity'::numeric"
            ")",
            name="cached_price_nonnegative",
        ),
        CheckConstraint(
            "flat_unit_price IS NULL OR ("
            "flat_unit_price >= 0 "
            "AND flat_unit_price <> 'NaN'::numeric "
            "AND flat_unit_price <> 'Infinity'::numeric"
            ")",
            name="flat_price_nonnegative",
        ),
        CheckConstraint("currency ~ '^[A-Z]{3}$'", name="currency_iso3"),
        CheckConstraint(
            "effective_to IS NULL OR effective_to > effective_from",
            name="effective_window_valid",
        ),
        UniqueConstraint(
            "provider",
            "model_or_service",
            "billing_unit",
            "currency",
            "pricing_version",
            name="uq_model_pricing_version",
        ),
        Index(
            "uq_model_pricing_active_window",
            "provider",
            "model_or_service",
            "billing_unit",
            "currency",
            unique=True,
            postgresql_where=text("effective_to IS NULL"),
        ),
        Index(
            "ix_model_pricing_lookup",
            "provider",
            "model_or_service",
            "billing_unit",
            "currency",
            effective_from.desc(),
        ),
    )

    @validates(
        "input_unit_price",
        "output_unit_price",
        "cached_input_unit_price",
        "flat_unit_price",
    )
    def _validate_price_fields(
        self,
        key: str,
        value: Decimal | int | str | None,
    ) -> Decimal | None:
        return validate_decimal_value(
            value,
            field_name=key,
            allow_zero=True,
            quantum=COST_QUANTUM,
        )


class UsageEvent(Base):
    """Provider-independent ledger distinguishing logical operations and attempts.

    Note: `ON DELETE SET NULL` removes user/conversation foreign-key links upon deletion
    while keeping cost accounting intact; this is not complete anonymization if
    identifying metadata were ever stored in `event_metadata`.
    """

    __tablename__ = "usage_events"

    id: Mapped[uuid.UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    idempotency_key: Mapped[str] = mapped_column(String(128), nullable=False)
    request_id: Mapped[str] = mapped_column(String(64), nullable=False)
    operation_id: Mapped[uuid.UUID] = mapped_column(PG_UUID(as_uuid=True), nullable=False)
    attempt_number: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=1,
        server_default=text("1"),
    )
    is_fallback: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=False,
        server_default=text("false"),
    )
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    conversation_id: Mapped[uuid.UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        nullable=True,
    )
    pricing_id: Mapped[uuid.UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("model_pricing.id", ondelete="RESTRICT"),
        nullable=True,
    )
    environment: Mapped[str] = mapped_column(String(24), nullable=False)
    module: Mapped[str] = mapped_column(String(48), nullable=False)
    api_service: Mapped[str] = mapped_column(String(48), nullable=False)
    provider: Mapped[str] = mapped_column(String(64), nullable=False)
    model_or_service: Mapped[str] = mapped_column(String(120), nullable=False)
    status: Mapped[str] = mapped_column(String(24), nullable=False)
    input_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    output_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    cached_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    reasoning_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    billable_units: Mapped[Decimal | None] = mapped_column(Numeric(14, 4), nullable=True)
    latency_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)
    ttft_ms: Mapped[int | None] = mapped_column(Integer, nullable=True)
    estimated_cost: Mapped[Decimal | None] = mapped_column(Numeric(14, 8), nullable=True)
    reconciled_cost: Mapped[Decimal | None] = mapped_column(Numeric(14, 8), nullable=True)
    currency: Mapped[str] = mapped_column(
        String(3),
        nullable=False,
        default="USD",
        server_default=text("'USD'"),
    )
    event_metadata: Mapped[dict[str, Any]] = mapped_column(
        JSONB,
        nullable=False,
        default=dict,
        server_default=text("'{}'::jsonb"),
    )
    occurred_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utcnow,
        server_default=func.now(),
    )

    __table_args__ = (
        ForeignKeyConstraint(
            ["conversation_id", "user_id"],
            ["conversations.id", "conversations.user_id"],
            ondelete="SET NULL (conversation_id)",
            name="fk_usage_events_conversation_owner",
        ),
        UniqueConstraint("idempotency_key", name="uq_usage_events_idempotency_key"),
        UniqueConstraint("operation_id", "attempt_number", name="uq_usage_events_op_attempt"),
        CheckConstraint(
            "conversation_id IS NULL OR user_id IS NOT NULL",
            name="conv_requires_user",
        ),
        CheckConstraint("attempt_number >= 1", name="attempt_positive"),
        CheckConstraint(
            "environment IN ('development', 'test', 'staging', 'production')",
            name="environment_valid",
        ),
        CheckConstraint(
            "api_service IN ('llm_generation', 'embeddings', 'web_search', "
            "'reranking', 'agent_tool_execution')",
            name="api_service_valid",
        ),
        CheckConstraint(
            "status IN ('succeeded', 'failed', 'rate_limited', 'timeout', 'cancelled')",
            name="status_valid",
        ),
        CheckConstraint("input_tokens IS NULL OR input_tokens >= 0", name="input_tokens_nonneg"),
        CheckConstraint("output_tokens IS NULL OR output_tokens >= 0", name="output_tokens_nonneg"),
        CheckConstraint("cached_tokens IS NULL OR cached_tokens >= 0", name="cached_tokens_nonneg"),
        CheckConstraint(
            "reasoning_tokens IS NULL OR reasoning_tokens >= 0",
            name="reasoning_tokens_nonneg",
        ),
        CheckConstraint(
            "billable_units IS NULL OR ("
            "billable_units >= 0 "
            "AND billable_units <> 'NaN'::numeric "
            "AND billable_units <> 'Infinity'::numeric"
            ")",
            name="billable_units_nonneg",
        ),
        CheckConstraint("latency_ms IS NULL OR latency_ms >= 0", name="latency_nonneg"),
        CheckConstraint("ttft_ms IS NULL OR ttft_ms >= 0", name="ttft_nonneg"),
        CheckConstraint(
            "estimated_cost IS NULL OR ("
            "estimated_cost >= 0 "
            "AND estimated_cost <> 'NaN'::numeric "
            "AND estimated_cost <> 'Infinity'::numeric"
            ")",
            name="estimated_cost_nonneg",
        ),
        CheckConstraint(
            "reconciled_cost IS NULL OR ("
            "reconciled_cost >= 0 "
            "AND reconciled_cost <> 'NaN'::numeric "
            "AND reconciled_cost <> 'Infinity'::numeric"
            ")",
            name="reconciled_cost_nonneg",
        ),
        CheckConstraint("currency ~ '^[A-Z]{3}$'", name="currency_iso3"),
        Index("ix_usage_events_user_occurred", "user_id", occurred_at.desc()),
        Index(
            "ix_usage_events_env_service_occurred",
            "environment",
            "api_service",
            occurred_at.desc(),
        ),
        Index("ix_usage_events_conv_occurred", "conversation_id", occurred_at.desc()),
    )

    @validates("estimated_cost", "reconciled_cost")
    def _validate_costs(self, key: str, value: Decimal | int | str | None) -> Decimal | None:
        return validate_decimal_value(
            value,
            field_name=key,
            allow_zero=True,
            quantum=COST_QUANTUM,
        )

    @validates("billable_units")
    def _validate_billable_units(
        self,
        key: str,
        value: Decimal | int | str | None,
    ) -> Decimal | None:
        return validate_decimal_value(
            value,
            field_name=key,
            allow_zero=True,
            quantum=LIMIT_QUANTUM,
        )


class Budget(TimestampMixin, Base):
    """User-level and platform-level UTC budget definitions (enforcement deferred to Phase 5)."""

    __tablename__ = "budgets"

    id: Mapped[uuid.UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    scope: Mapped[str] = mapped_column(String(24), nullable=False)
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=True,
    )
    period: Mapped[str] = mapped_column(String(16), nullable=False)
    limit_amount: Mapped[Decimal] = mapped_column(Numeric(14, 4), nullable=False)
    warning_threshold_pct: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
        default=80,
        server_default=text("80"),
    )
    currency: Mapped[str] = mapped_column(
        String(3),
        nullable=False,
        default="USD",
        server_default=text("'USD'"),
    )
    is_enabled: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        default=True,
        server_default=text("true"),
    )

    __table_args__ = (
        CheckConstraint("scope IN ('user', 'platform')", name="scope_valid"),
        CheckConstraint(
            "(scope = 'user' AND user_id IS NOT NULL) OR "
            "(scope = 'platform' AND user_id IS NULL)",
            name="scope_user_consistency",
        ),
        CheckConstraint("period IN ('daily', 'monthly')", name="period_valid"),
        CheckConstraint(
            "limit_amount > 0 "
            "AND limit_amount <> 'NaN'::numeric "
            "AND limit_amount <> 'Infinity'::numeric",
            name="limit_positive",
        ),
        CheckConstraint(
            "warning_threshold_pct BETWEEN 1 AND 100",
            name="warning_threshold_range",
        ),
        CheckConstraint("currency ~ '^[A-Z]{3}$'", name="currency_iso3"),
        Index(
            "uq_budgets_active_user",
            "user_id",
            "period",
            "currency",
            unique=True,
            postgresql_where=text("scope = 'user' AND is_enabled IS TRUE"),
        ),
        Index(
            "uq_budgets_active_platform",
            "period",
            "currency",
            unique=True,
            postgresql_where=text("scope = 'platform' AND is_enabled IS TRUE"),
        ),
        Index("ix_budgets_scope_enabled", "scope", "is_enabled"),
    )

    @validates("limit_amount")
    def _validate_limit(self, key: str, value: Decimal | int | str) -> Decimal:
        validated = validate_decimal_value(
            value,
            field_name=key,
            allow_zero=False,
            quantum=LIMIT_QUANTUM,
        )
        if validated is None:
            raise ValueError(f"{key} is required.")
        return validated
