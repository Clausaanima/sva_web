"""Unit tests for order status policy (status_transition_matrix.md §3–4)."""
from __future__ import annotations

import pytest

from app.domain.order_status import validate_web_transition

# Allowed web transitions (§3.1–3.2)
_ALLOWED = [
    ("draft", "sent_to_manager", "regular", None),
    ("draft", "preorder", "preorder", None),
    ("draft", "canceled", "regular", None),
    ("draft", "canceled", "preorder", None),
    ("draft", "draft", "regular", None),  # no-op
]

# Forbidden transitions (§4)
_FORBIDDEN = [
    ("sent_to_manager", "draft", "regular", "ONEC_AUTHORITATIVE_AFTER_SENT"),
    ("preorder", "draft", "preorder", "ONEC_AUTHORITATIVE_AFTER_SENT"),
    ("approved", "draft", "regular", "ONEC_AUTHORITATIVE_AFTER_SENT"),
    ("sent_to_manager", "approved", "regular", "ONEC_AUTHORITATIVE_AFTER_SENT"),
    ("completed", "canceled", "regular", "TERMINAL_STATUS_LOCKED"),
    ("canceled", "approved", "regular", "TERMINAL_STATUS_LOCKED"),
    ("rejected", "approved", "regular", "TERMINAL_STATUS_LOCKED"),
    ("draft", "approved", "regular", "STATUS_SKIP_NOT_ALLOWED"),
    ("draft", "preorder", "regular", "ORDER_TYPE_STATUS_MISMATCH"),
    ("draft", "sent_to_manager", "preorder", "ORDER_TYPE_STATUS_MISMATCH"),
    ("draft", "shipped", "regular", "STATUS_TRANSITION_NOT_ALLOWED"),
]


@pytest.mark.parametrize(
    ("from_status", "to_status", "order_type", "expected"),
    _ALLOWED,
)
def test_allowed_web_transitions(from_status, to_status, order_type, expected):
    assert (
        validate_web_transition(from_status, to_status, order_type=order_type)
        == expected
    )


@pytest.mark.parametrize(
    ("from_status", "to_status", "order_type", "expected_subcode"),
    _FORBIDDEN,
)
def test_forbidden_web_transitions(
    from_status, to_status, order_type, expected_subcode
):
    assert (
        validate_web_transition(from_status, to_status, order_type=order_type)
        == expected_subcode
    )
