"""Typed Pydantic schemas for standardized API errors."""

from __future__ import annotations

from pydantic import BaseModel


class ValidationIssue(BaseModel):
    """Sanitized representation of a single request validation failure."""

    loc: str
    msg: str
    type: str


class ErrorDetail(BaseModel):
    """Structured error payload shared across all API error responses."""

    code: str
    message: str
    request_id: str
    details: list[ValidationIssue] | None = None


class ErrorResponse(BaseModel):
    """Standardized error envelope."""

    error: ErrorDetail
