"""Exact decimal validation and rounding helpers for monetary and unit fields."""

from __future__ import annotations

from decimal import ROUND_HALF_UP, Decimal, InvalidOperation

COST_QUANTUM = Decimal("0.00000001")  # NUMERIC(14, 8)
LIMIT_QUANTUM = Decimal("0.0001")     # NUMERIC(14, 4)


def validate_decimal_value(
    value: Decimal | int | str | None,
    *,
    field_name: str,
    allow_zero: bool = True,
    quantum: Decimal | None = None,
) -> Decimal | None:
    """Validate and optionally quantize a finite non-negative Decimal value.

    Rejects floats and booleans to guarantee exact financial arithmetic.
    """
    if value is None:
        return None
    if isinstance(value, (bool, float)):
        raise ValueError(f"{field_name} must use Decimal, integer, or string values, not float.")

    try:
        dec = value if isinstance(value, Decimal) else Decimal(str(value).strip())
    except (InvalidOperation, ValueError) as exc:
        raise ValueError(f"{field_name} must be a valid decimal number.") from exc

    if not dec.is_finite():
        raise ValueError(f"{field_name} must be a finite decimal number.")
    if allow_zero and dec < Decimal("0"):
        raise ValueError(f"{field_name} cannot be negative.")
    if not allow_zero and dec <= Decimal("0"):
        raise ValueError(f"{field_name} must be greater than zero.")

    if quantum is not None:
        return dec.quantize(quantum, rounding=ROUND_HALF_UP)
    return dec
