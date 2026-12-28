"""User identity core and non-sensitive user preferences models."""

from __future__ import annotations

import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, String, func, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship, validates

from neonova_api.db.base import Base, TimestampMixin

if TYPE_CHECKING:
    from neonova_api.models.conversation import Conversation


class User(TimestampMixin, Base):
    """Core user account record (authentication credentials populated in Phase 2.6)."""

    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    email: Mapped[str] = mapped_column(String(320), nullable=False)
    display_name: Mapped[str] = mapped_column(String(120), nullable=False)
    password_hash: Mapped[str | None] = mapped_column(String(255), nullable=True)
    role: Mapped[str] = mapped_column(
        String(24),
        nullable=False,
        default="member",
        server_default=text("'member'"),
    )
    account_status: Mapped[str] = mapped_column(
        String(24),
        nullable=False,
        default="pending_verification",
        server_default=text("'pending_verification'"),
    )
    email_verified_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    preference: Mapped[UserPreference | None] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
        passive_deletes=True,
        uselist=False,
    )
    conversations: Mapped[list[Conversation]] = relationship(
        back_populates="user",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

    __table_args__ = (
        CheckConstraint("length(trim(email)) > 3", name="email_nonempty"),
        CheckConstraint("length(trim(display_name)) > 0", name="display_name_nonempty"),
        CheckConstraint("role IN ('member', 'admin')", name="role_valid"),
        CheckConstraint(
            "account_status IN ('pending_verification', 'active', 'suspended', 'disabled')",
            name="account_status_valid",
        ),
        Index("uq_users_email_lower", func.lower(email), unique=True),
    )

    @validates("email")
    def _normalize_email(self, _key: str, value: str) -> str:
        normalized = value.strip().lower()
        if len(normalized) <= 3 or "@" not in normalized:
            raise ValueError("Email must be a valid non-empty email address.")
        return normalized


class UserPreference(TimestampMixin, Base):
    """Non-sensitive workspace preferences owned 1:1 by a user."""

    __tablename__ = "user_preferences"

    user_id: Mapped[uuid.UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        primary_key=True,
    )
    theme: Mapped[str] = mapped_column(
        String(16),
        nullable=False,
        default="dark",
        server_default=text("'dark'"),
    )
    default_model: Mapped[str | None] = mapped_column(String(100), nullable=True)
    ui_settings: Mapped[dict[str, Any]] = mapped_column(
        JSONB,
        nullable=False,
        default=dict,
        server_default=text("'{}'::jsonb"),
    )

    user: Mapped[User] = relationship(back_populates="preference")

    __table_args__ = (
        CheckConstraint("theme IN ('dark', 'light', 'system')", name="theme_valid"),
    )
