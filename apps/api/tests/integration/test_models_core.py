"""Integration tests for core user, preference, conversation, and message constraints."""

from __future__ import annotations

import asyncio

import pytest
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from neonova_api.models.conversation import Conversation, Message
from neonova_api.models.user import User, UserPreference

pytestmark = pytest.mark.integration


async def test_user_email_uniqueness_and_updated_at_behavior(db_session: AsyncSession) -> None:
    """Verify functional lowercase email uniqueness and explicit updated_at increments."""
    user = User(email="Alice.Example@Domain.COM", display_name="Alice")
    pref = UserPreference(user=user, theme="dark", default_model="nova-auto")
    db_session.add_all([user, pref])
    await db_session.commit()

    assert user.email == "alice.example@domain.com"
    assert user.password_hash is None
    initial_updated = user.updated_at

    await asyncio.sleep(0.02)
    user.display_name = "Alice Updated"
    await db_session.commit()
    await db_session.refresh(user)
    assert user.updated_at > initial_updated

    duplicate = User(email="alice.example@domain.com", display_name="Alice Two")
    db_session.add(duplicate)
    with pytest.raises(IntegrityError):
        await db_session.commit()
    await db_session.rollback()


async def test_composite_ownership_and_deterministic_message_ordering(
    db_session: AsyncSession,
) -> None:
    """Verify composite FK rejects cross-user messages and enforces sequence_number."""
    user_a = User(email="owner_a@example.com", display_name="Owner A")
    user_b = User(email="owner_b@example.com", display_name="Owner B")
    db_session.add_all([user_a, user_b])
    await db_session.flush()

    conv_a = Conversation(user_id=user_a.id, title="Owner A Thread")
    db_session.add(conv_a)
    await db_session.flush()

    db_session.add_all(
        [
            Message(
                conversation_id=conv_a.id,
                user_id=user_a.id,
                sequence_number=1,
                role="user",
                content="First message",
            ),
            Message(
                conversation_id=conv_a.id,
                user_id=user_a.id,
                sequence_number=2,
                role="assistant",
                content="Second message",
            ),
        ]
    )
    await db_session.commit()

    rows = list(
        (
            await db_session.execute(
                select(Message)
                .where(Message.conversation_id == conv_a.id)
                .order_by(Message.sequence_number.asc())
            )
        ).scalars()
    )
    assert [m.sequence_number for m in rows] == [1, 2]

    # Cross-user attribution must fail at the database composite FK boundary.
    cross_user_msg = Message(
        conversation_id=conv_a.id,
        user_id=user_b.id,
        sequence_number=3,
        role="user",
        content="Intruder message",
    )
    db_session.add(cross_user_msg)
    with pytest.raises(IntegrityError):
        await db_session.commit()
    await db_session.rollback()
