"""Order status transitions (contract v1 / status_transition_matrix.md)."""

from __future__ import annotations

TERMINAL_STATUSES = frozenset({"completed", "canceled", "rejected"})

LOCKED_STATUSES = frozenset(
    {"sent_to_manager", "preorder", "approved", "in_production", "shipped"}
)

WEB_BUYER_TRANSITIONS = frozenset(
    {
        ("draft", "sent_to_manager"),
        ("draft", "preorder"),
        ("draft", "canceled"),
    }
)

WEB_MANAGER_TRANSITIONS = WEB_BUYER_TRANSITIONS


def validate_web_transition(
    from_status: str,
    to_status: str,
    *,
    order_type: str,
) -> str | None:
    """Return error subcode if transition forbidden; None if allowed."""
    if from_status in TERMINAL_STATUSES:
        return "TERMINAL_STATUS_LOCKED"
    if from_status in LOCKED_STATUSES and to_status in ("draft",):
        return "ONEC_AUTHORITATIVE_AFTER_SENT"
    if from_status in LOCKED_STATUSES and to_status != from_status:
        return "ONEC_AUTHORITATIVE_AFTER_SENT"
    if from_status == "draft" and to_status == "approved":
        return "STATUS_SKIP_NOT_ALLOWED"
    if (from_status, to_status) not in WEB_BUYER_TRANSITIONS:
        if from_status == to_status:
            return None
        return "STATUS_TRANSITION_NOT_ALLOWED"
    if order_type == "regular" and to_status == "preorder":
        return "ORDER_TYPE_STATUS_MISMATCH"
    if order_type == "preorder" and to_status == "sent_to_manager":
        return "ORDER_TYPE_STATUS_MISMATCH"
    if from_status == "draft" and to_status == "approved":
        return "STATUS_SKIP_NOT_ALLOWED"
    return None
