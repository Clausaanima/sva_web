#!/usr/bin/env python3
"""Validate EPF sync_events.jsonl format (phase 6.3).

Each line must be JSON with at least: ts, level, scenario, message.
Optional trace fields: request_id, order_id, file, error_code, operator_action.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

REQUIRED_FIELDS = ("ts", "level", "scenario", "message")
ALLOWED_LEVELS = {"INFO", "WARNING", "ERROR", "CRITICAL"}


def load_events(path: Path) -> list[dict]:
    if not path.is_file():
        print(f"file not found: {path}", file=sys.stderr)
        sys.exit(2)

    events: list[dict] = []
    raw = path.read_text(encoding="utf-8-sig")
    for line_no, line in enumerate(raw.splitlines(), start=1):
        text = line.strip()
        if not text:
            continue
        try:
            row = json.loads(text)
        except json.JSONDecodeError as exc:
            print(f"line {line_no}: invalid JSON: {exc}", file=sys.stderr)
            sys.exit(1)
        if not isinstance(row, dict):
            print(f"line {line_no}: expected JSON object", file=sys.stderr)
            sys.exit(1)
        events.append(row)
    return events


def validate_events(events: list[dict]) -> int:
    errors = 0
    for idx, row in enumerate(events, start=1):
        for field in REQUIRED_FIELDS:
            if not str(row.get(field, "")).strip():
                print(f"event {idx}: missing or empty '{field}'", file=sys.stderr)
                errors += 1
        level = str(row.get("level", "")).upper()
        if level and level not in ALLOWED_LEVELS:
            print(f"event {idx}: unknown level '{level}'", file=sys.stderr)
            errors += 1
    return errors


def print_trace(events: list[dict], request_id: str) -> None:
    matched = [e for e in events if str(e.get("request_id", "")) == request_id]
    if not matched:
        print(f"no events for request_id={request_id}")
        return
    print(f"trace request_id={request_id} ({len(matched)} events):")
    for row in matched:
        parts = [
            row.get("ts", ""),
            row.get("level", ""),
            row.get("scenario", ""),
            row.get("message", ""),
        ]
        if row.get("order_id"):
            parts.append(f"order_id={row['order_id']}")
        if row.get("file"):
            parts.append(f"file={row['file']}")
        if row.get("error_code"):
            parts.append(f"error_code={row['error_code']}")
        if row.get("operator_action"):
            parts.append(f"action={row['operator_action']}")
        print(" | ".join(str(p) for p in parts if p))


def main() -> None:
    parser = argparse.ArgumentParser(description="Validate sync_events.jsonl from EPF")
    parser.add_argument(
        "path",
        nargs="?",
        default="integration/1c/exchange/to_postgresql/state/sync_events.jsonl",
        help="Path to sync_events.jsonl",
    )
    parser.add_argument("--request-id", help="Print trace chain for request_id")
    args = parser.parse_args()

    path = Path(args.path)
    events = load_events(path)
    print(f"events: {len(events)}")

    error_count = validate_events(events)
    if error_count:
        print(f"validation errors: {error_count}", file=sys.stderr)
        sys.exit(1)

    print("validation: OK")
    if args.request_id:
        print_trace(events, args.request_id)


if __name__ == "__main__":
    main()
