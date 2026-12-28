"""Initial PostgreSQL database foundation (core and usage ledger tables).

Revision ID: 20261228_0001
Revises:
Create Date: 2026-12-28 00:00:00+00:00
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "20261228_0001"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("email", sa.String(length=320), nullable=False),
        sa.Column("display_name", sa.String(length=120), nullable=False),
        sa.Column("password_hash", sa.String(length=255), nullable=True),
        sa.Column(
            "role",
            sa.String(length=24),
            server_default=sa.text("'member'"),
            nullable=False,
        ),
        sa.Column(
            "account_status",
            sa.String(length=24),
            server_default=sa.text("'pending_verification'"),
            nullable=False,
        ),
        sa.Column("email_verified_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint("length(trim(email)) > 3", name=op.f("ck_users_email_nonempty")),
        sa.CheckConstraint(
            "length(trim(display_name)) > 0",
            name=op.f("ck_users_display_name_nonempty"),
        ),
        sa.CheckConstraint("role IN ('member', 'admin')", name=op.f("ck_users_role_valid")),
        sa.CheckConstraint(
            "account_status IN ('pending_verification', 'active', 'suspended', 'disabled')",
            name=op.f("ck_users_account_status_valid"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_users")),
    )
    op.create_index("uq_users_email_lower", "users", [sa.text("lower(email)")], unique=True)

    op.create_table(
        "user_preferences",
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "theme",
            sa.String(length=16),
            server_default=sa.text("'dark'"),
            nullable=False,
        ),
        sa.Column("default_model", sa.String(length=100), nullable=True),
        sa.Column(
            "ui_settings",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'{}'::jsonb"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "theme IN ('dark', 'light', 'system')",
            name=op.f("ck_user_preferences_theme_valid"),
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_user_preferences_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("user_id", name=op.f("pk_user_preferences")),
    )

    op.create_table(
        "conversations",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "title",
            sa.String(length=200),
            server_default=sa.text("'New Chat'"),
            nullable=False,
        ),
        sa.Column(
            "is_archived",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "last_activity_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "length(trim(title)) > 0",
            name=op.f("ck_conversations_title_nonempty"),
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_conversations_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_conversations")),
        sa.UniqueConstraint("id", "user_id", name="uq_conversations_id_user"),
    )
    op.create_index(
        "ix_conversations_user_activity",
        "conversations",
        ["user_id", sa.literal_column("last_activity_at DESC")],
        unique=False,
        postgresql_where=sa.text("deleted_at IS NULL"),
    )

    op.create_table(
        "messages",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("conversation_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column("sequence_number", sa.Integer(), nullable=False),
        sa.Column("role", sa.String(length=20), nullable=False),
        sa.Column("content", sa.Text(), nullable=False),
        sa.Column(
            "status",
            sa.String(length=24),
            server_default=sa.text("'completed'"),
            nullable=False,
        ),
        sa.Column("model_id", sa.String(length=120), nullable=True),
        sa.Column(
            "message_metadata",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'{}'::jsonb"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "sequence_number >= 1",
            name=op.f("ck_messages_sequence_positive"),
        ),
        sa.CheckConstraint(
            "role IN ('user', 'assistant', 'system', 'tool')",
            name=op.f("ck_messages_role_valid"),
        ),
        sa.CheckConstraint(
            "status IN ('pending', 'streaming', 'completed', 'failed', 'cancelled')",
            name=op.f("ck_messages_status_valid"),
        ),
        sa.ForeignKeyConstraint(
            ["conversation_id", "user_id"],
            ["conversations.id", "conversations.user_id"],
            name="fk_messages_conversation_owner",
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_messages")),
        sa.UniqueConstraint("conversation_id", "sequence_number", name="uq_messages_conv_seq"),
    )
    op.create_index(
        "ix_messages_user_created",
        "messages",
        ["user_id", sa.literal_column("created_at DESC")],
        unique=False,
    )

    op.create_table(
        "model_pricing",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("provider", sa.String(length=64), nullable=False),
        sa.Column("model_or_service", sa.String(length=120), nullable=False),
        sa.Column("billing_unit", sa.String(length=32), nullable=False),
        sa.Column("input_unit_price", sa.Numeric(precision=14, scale=8), nullable=True),
        sa.Column("output_unit_price", sa.Numeric(precision=14, scale=8), nullable=True),
        sa.Column("cached_input_unit_price", sa.Numeric(precision=14, scale=8), nullable=True),
        sa.Column("flat_unit_price", sa.Numeric(precision=14, scale=8), nullable=True),
        sa.Column(
            "currency",
            sa.String(length=3),
            server_default=sa.text("'USD'"),
            nullable=False,
        ),
        sa.Column(
            "effective_from",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("effective_to", sa.DateTime(timezone=True), nullable=True),
        sa.Column("pricing_source", sa.String(length=120), nullable=False),
        sa.Column("pricing_version", sa.String(length=64), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "billing_unit IN ('per_1m_tokens', 'per_1k_tokens', 'per_request', 'per_unit')",
            name=op.f("ck_model_pricing_billing_unit_valid"),
        ),
        sa.CheckConstraint(
            "input_unit_price IS NULL OR ("
            "input_unit_price >= 0 "
            "AND input_unit_price <> 'NaN'::numeric "
            "AND input_unit_price <> 'Infinity'::numeric"
            ")",
            name=op.f("ck_model_pricing_input_price_nonnegative"),
        ),
        sa.CheckConstraint(
            "output_unit_price IS NULL OR ("
            "output_unit_price >= 0 "
            "AND output_unit_price <> 'NaN'::numeric "
            "AND output_unit_price <> 'Infinity'::numeric"
            ")",
            name=op.f("ck_model_pricing_output_price_nonnegative"),
        ),
        sa.CheckConstraint(
            "cached_input_unit_price IS NULL OR ("
            "cached_input_unit_price >= 0 "
            "AND cached_input_unit_price <> 'NaN'::numeric "
            "AND cached_input_unit_price <> 'Infinity'::numeric"
            ")",
            name=op.f("ck_model_pricing_cached_price_nonnegative"),
        ),
        sa.CheckConstraint(
            "flat_unit_price IS NULL OR ("
            "flat_unit_price >= 0 "
            "AND flat_unit_price <> 'NaN'::numeric "
            "AND flat_unit_price <> 'Infinity'::numeric"
            ")",
            name=op.f("ck_model_pricing_flat_price_nonnegative"),
        ),
        sa.CheckConstraint("currency ~ '^[A-Z]{3}$'", name=op.f("ck_model_pricing_currency_iso3")),
        sa.CheckConstraint(
            "effective_to IS NULL OR effective_to > effective_from",
            name=op.f("ck_model_pricing_effective_window_valid"),
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_model_pricing")),
        sa.UniqueConstraint(
            "provider",
            "model_or_service",
            "billing_unit",
            "currency",
            "pricing_version",
            name="uq_model_pricing_version",
        ),
    )
    op.create_index(
        "uq_model_pricing_active_window",
        "model_pricing",
        ["provider", "model_or_service", "billing_unit", "currency"],
        unique=True,
        postgresql_where=sa.text("effective_to IS NULL"),
    )
    op.create_index(
        "ix_model_pricing_lookup",
        "model_pricing",
        [
            "provider",
            "model_or_service",
            "billing_unit",
            "currency",
            sa.literal_column("effective_from DESC"),
        ],
        unique=False,
    )

    op.create_table(
        "usage_events",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("idempotency_key", sa.String(length=128), nullable=False),
        sa.Column("request_id", sa.String(length=64), nullable=False),
        sa.Column("operation_id", postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column(
            "attempt_number",
            sa.Integer(),
            server_default=sa.text("1"),
            nullable=False,
        ),
        sa.Column(
            "is_fallback",
            sa.Boolean(),
            server_default=sa.text("false"),
            nullable=False,
        ),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("conversation_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("pricing_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("environment", sa.String(length=24), nullable=False),
        sa.Column("module", sa.String(length=48), nullable=False),
        sa.Column("api_service", sa.String(length=48), nullable=False),
        sa.Column("provider", sa.String(length=64), nullable=False),
        sa.Column("model_or_service", sa.String(length=120), nullable=False),
        sa.Column("status", sa.String(length=24), nullable=False),
        sa.Column("input_tokens", sa.Integer(), nullable=True),
        sa.Column("output_tokens", sa.Integer(), nullable=True),
        sa.Column("cached_tokens", sa.Integer(), nullable=True),
        sa.Column("reasoning_tokens", sa.Integer(), nullable=True),
        sa.Column("billable_units", sa.Numeric(precision=14, scale=4), nullable=True),
        sa.Column("latency_ms", sa.Integer(), nullable=True),
        sa.Column("ttft_ms", sa.Integer(), nullable=True),
        sa.Column("estimated_cost", sa.Numeric(precision=14, scale=8), nullable=True),
        sa.Column("reconciled_cost", sa.Numeric(precision=14, scale=8), nullable=True),
        sa.Column(
            "currency",
            sa.String(length=3),
            server_default=sa.text("'USD'"),
            nullable=False,
        ),
        sa.Column(
            "event_metadata",
            postgresql.JSONB(astext_type=sa.Text()),
            server_default=sa.text("'{}'::jsonb"),
            nullable=False,
        ),
        sa.Column(
            "occurred_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint(
            "conversation_id IS NULL OR user_id IS NOT NULL",
            name=op.f("ck_usage_events_conv_requires_user"),
        ),
        sa.CheckConstraint(
            "attempt_number >= 1",
            name=op.f("ck_usage_events_attempt_positive"),
        ),
        sa.CheckConstraint(
            "environment IN ('development', 'test', 'staging', 'production')",
            name=op.f("ck_usage_events_environment_valid"),
        ),
        sa.CheckConstraint(
            "api_service IN ('llm_generation', 'embeddings', 'web_search', "
            "'reranking', 'agent_tool_execution')",
            name=op.f("ck_usage_events_api_service_valid"),
        ),
        sa.CheckConstraint(
            "status IN ('succeeded', 'failed', 'rate_limited', 'timeout', 'cancelled')",
            name=op.f("ck_usage_events_status_valid"),
        ),
        sa.CheckConstraint(
            "input_tokens IS NULL OR input_tokens >= 0",
            name=op.f("ck_usage_events_input_tokens_nonneg"),
        ),
        sa.CheckConstraint(
            "output_tokens IS NULL OR output_tokens >= 0",
            name=op.f("ck_usage_events_output_tokens_nonneg"),
        ),
        sa.CheckConstraint(
            "cached_tokens IS NULL OR cached_tokens >= 0",
            name=op.f("ck_usage_events_cached_tokens_nonneg"),
        ),
        sa.CheckConstraint(
            "reasoning_tokens IS NULL OR reasoning_tokens >= 0",
            name=op.f("ck_usage_events_reasoning_tokens_nonneg"),
        ),
        sa.CheckConstraint(
            "billable_units IS NULL OR ("
            "billable_units >= 0 "
            "AND billable_units <> 'NaN'::numeric "
            "AND billable_units <> 'Infinity'::numeric"
            ")",
            name=op.f("ck_usage_events_billable_units_nonneg"),
        ),
        sa.CheckConstraint(
            "latency_ms IS NULL OR latency_ms >= 0",
            name=op.f("ck_usage_events_latency_nonneg"),
        ),
        sa.CheckConstraint(
            "ttft_ms IS NULL OR ttft_ms >= 0",
            name=op.f("ck_usage_events_ttft_nonneg"),
        ),
        sa.CheckConstraint(
            "estimated_cost IS NULL OR ("
            "estimated_cost >= 0 "
            "AND estimated_cost <> 'NaN'::numeric "
            "AND estimated_cost <> 'Infinity'::numeric"
            ")",
            name=op.f("ck_usage_events_estimated_cost_nonneg"),
        ),
        sa.CheckConstraint(
            "reconciled_cost IS NULL OR ("
            "reconciled_cost >= 0 "
            "AND reconciled_cost <> 'NaN'::numeric "
            "AND reconciled_cost <> 'Infinity'::numeric"
            ")",
            name=op.f("ck_usage_events_reconciled_cost_nonneg"),
        ),
        sa.CheckConstraint("currency ~ '^[A-Z]{3}$'", name=op.f("ck_usage_events_currency_iso3")),
        sa.ForeignKeyConstraint(
            ["conversation_id", "user_id"],
            ["conversations.id", "conversations.user_id"],
            name="fk_usage_events_conversation_owner",
            ondelete="SET NULL (conversation_id)",
        ),
        sa.ForeignKeyConstraint(
            ["pricing_id"],
            ["model_pricing.id"],
            name=op.f("fk_usage_events_pricing_id_model_pricing"),
            ondelete="RESTRICT",
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_usage_events_user_id_users"),
            ondelete="SET NULL",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_usage_events")),
        sa.UniqueConstraint("idempotency_key", name="uq_usage_events_idempotency_key"),
        sa.UniqueConstraint("operation_id", "attempt_number", name="uq_usage_events_op_attempt"),
    )
    op.create_index(
        "ix_usage_events_user_occurred",
        "usage_events",
        ["user_id", sa.literal_column("occurred_at DESC")],
        unique=False,
    )
    op.create_index(
        "ix_usage_events_env_service_occurred",
        "usage_events",
        ["environment", "api_service", sa.literal_column("occurred_at DESC")],
        unique=False,
    )
    op.create_index(
        "ix_usage_events_conv_occurred",
        "usage_events",
        ["conversation_id", sa.literal_column("occurred_at DESC")],
        unique=False,
    )

    op.create_table(
        "budgets",
        sa.Column(
            "id",
            postgresql.UUID(as_uuid=True),
            server_default=sa.text("gen_random_uuid()"),
            nullable=False,
        ),
        sa.Column("scope", sa.String(length=24), nullable=False),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column("period", sa.String(length=16), nullable=False),
        sa.Column("limit_amount", sa.Numeric(precision=14, scale=4), nullable=False),
        sa.Column(
            "warning_threshold_pct",
            sa.Integer(),
            server_default=sa.text("80"),
            nullable=False,
        ),
        sa.Column(
            "currency",
            sa.String(length=3),
            server_default=sa.text("'USD'"),
            nullable=False,
        ),
        sa.Column(
            "is_enabled",
            sa.Boolean(),
            server_default=sa.text("true"),
            nullable=False,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.CheckConstraint("scope IN ('user', 'platform')", name=op.f("ck_budgets_scope_valid")),
        sa.CheckConstraint(
            "(scope = 'user' AND user_id IS NOT NULL) OR "
            "(scope = 'platform' AND user_id IS NULL)",
            name=op.f("ck_budgets_scope_user_consistency"),
        ),
        sa.CheckConstraint(
            "period IN ('daily', 'monthly')",
            name=op.f("ck_budgets_period_valid"),
        ),
        sa.CheckConstraint(
            "limit_amount > 0 "
            "AND limit_amount <> 'NaN'::numeric "
            "AND limit_amount <> 'Infinity'::numeric",
            name=op.f("ck_budgets_limit_positive"),
        ),
        sa.CheckConstraint(
            "warning_threshold_pct BETWEEN 1 AND 100",
            name=op.f("ck_budgets_warning_threshold_range"),
        ),
        sa.CheckConstraint("currency ~ '^[A-Z]{3}$'", name=op.f("ck_budgets_currency_iso3")),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_budgets_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_budgets")),
    )
    op.create_index(
        "uq_budgets_active_user",
        "budgets",
        ["user_id", "period", "currency"],
        unique=True,
        postgresql_where=sa.text("scope = 'user' AND is_enabled IS TRUE"),
    )
    op.create_index(
        "uq_budgets_active_platform",
        "budgets",
        ["period", "currency"],
        unique=True,
        postgresql_where=sa.text("scope = 'platform' AND is_enabled IS TRUE"),
    )
    op.create_index("ix_budgets_scope_enabled", "budgets", ["scope", "is_enabled"], unique=False)

    # Clear usage_events.conversation_id before user deletion nullifies user_id,
    # keeping ck_usage_events_conv_requires_user valid across user account deletions.
    op.execute(
        """
        CREATE FUNCTION neonova_clear_usage_conversation_on_user_delete()
        RETURNS TRIGGER AS $$
        BEGIN
            UPDATE usage_events
            SET conversation_id = NULL
            WHERE user_id = OLD.id AND conversation_id IS NOT NULL;
            RETURN OLD;
        END;
        $$ LANGUAGE plpgsql;
        """
    )
    op.execute(
        """
        CREATE TRIGGER trg_users_clear_usage_conversation
        BEFORE DELETE ON users
        FOR EACH ROW
        EXECUTE FUNCTION neonova_clear_usage_conversation_on_user_delete();
        """
    )


def downgrade() -> None:
    op.execute("DROP TRIGGER IF EXISTS trg_users_clear_usage_conversation ON users;")
    op.execute("DROP FUNCTION IF EXISTS neonova_clear_usage_conversation_on_user_delete();")

    op.drop_index("ix_budgets_scope_enabled", table_name="budgets")
    op.drop_index("uq_budgets_active_platform", table_name="budgets")
    op.drop_index("uq_budgets_active_user", table_name="budgets")
    op.drop_table("budgets")

    op.drop_index("ix_usage_events_conv_occurred", table_name="usage_events")
    op.drop_index("ix_usage_events_env_service_occurred", table_name="usage_events")
    op.drop_index("ix_usage_events_user_occurred", table_name="usage_events")
    op.drop_table("usage_events")

    op.drop_index("ix_model_pricing_lookup", table_name="model_pricing")
    op.drop_index("uq_model_pricing_active_window", table_name="model_pricing")
    op.drop_table("model_pricing")

    op.drop_index("ix_messages_user_created", table_name="messages")
    op.drop_table("messages")

    op.drop_index("ix_conversations_user_activity", table_name="conversations")
    op.drop_table("conversations")

    op.drop_table("user_preferences")

    op.drop_index("uq_users_email_lower", table_name="users")
    op.drop_table("users")
