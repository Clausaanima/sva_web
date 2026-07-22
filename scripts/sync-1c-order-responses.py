#!/usr/bin/env python3
"""Send 1C order response files from incoming/ to backend sync API.

Deprecated: prefer scripts/sync-1c-file-watcher.py (master data + orders, direct DB).
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from uuid import uuid4


def read_env_file(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    if not path.exists():
        return values
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        values[key.strip()] = value.strip()
    return values


def resolve_config(args: argparse.Namespace) -> tuple[Path, str, str]:
    repo_root = Path(__file__).resolve().parents[1]
    backend_env = repo_root / "site" / "backend" / ".env"
    env_file_values = read_env_file(backend_env)

    exchange_root = (
        args.exchange_root
        or os.getenv("ONEC_EXCHANGE_ROOT")
        or env_file_values.get("ONEC_EXCHANGE_ROOT")
        or str(repo_root / "integration" / "1c" / "exchange")
    )
    api_url = args.api_url or os.getenv("SVA_SYNC_API_URL") or "http://127.0.0.1:8000/api/v1/sync/orders/response"
    api_password = (
        args.api_password
        or os.getenv("SVA_API_PASSWORD")
        or env_file_values.get("SVA_API_PASSWORD")
        or "SvaApi_Dev_2026!"
    )
    return Path(exchange_root), api_url, api_password


def _read_json_bytes(file_path: Path) -> bytes:
    raw = file_path.read_bytes()
    if raw.startswith(b"\xef\xbb\xbf"):
        return raw[3:]
    return raw


def post_file(file_path: Path, api_url: str, api_password: str, timeout_sec: float) -> tuple[bool, str]:
    body = _read_json_bytes(file_path)
    req = urllib.request.Request(
        api_url,
        data=body,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "X-SVA-API-Password": api_password,
            "X-Request-ID": str(uuid4()),
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
            raw = resp.read().decode("utf-8", errors="replace")
            if 200 <= resp.status < 300:
                return True, raw
            return False, f"HTTP {resp.status}: {raw}"
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode("utf-8", errors="replace")
        return False, f"HTTP {exc.code}: {raw}"
    except urllib.error.URLError as exc:
        return False, f"NETWORK: {exc}"


def move_file(src: Path, dst_dir: Path) -> Path:
    dst_dir.mkdir(parents=True, exist_ok=True)
    dst = dst_dir / src.name
    if dst.exists():
        suffix = time.strftime("%Y%m%d%H%M%S")
        dst = dst_dir / f"{src.stem}_{suffix}{src.suffix}"
    shutil.move(str(src), str(dst))
    return dst


def write_sidecar(error_dir: Path, src_name: str, message: str) -> None:
    sidecar = error_dir / f"{src_name}.sidecar.json"
    payload = {
        "request_id": str(uuid4()),
        "error_code": "SYNC_RESPONSE_SEND_FAILED",
        "message": message,
        "timestamp": time.strftime("%Y-%m-%dT%H:%M:%S"),
        "source_file": src_name,
        "recovery_hint": "Check API auth/password and payload schema, then replay file.",
    }
    sidecar.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def process_batch(
    incoming: Path,
    processed: Path,
    error: Path,
    api_url: str,
    api_password: str,
    timeout_sec: float,
) -> tuple[int, int]:
    files = sorted(incoming.glob("response_*.json"), key=lambda p: p.stat().st_mtime)
    ok_count = 0
    err_count = 0
    for file_path in files:
        ok, info = post_file(file_path, api_url, api_password, timeout_sec)
        if ok:
            dst = move_file(file_path, processed)
            print(f"[OK] {file_path.name} -> {dst}")
            ok_count += 1
            continue
        dst = move_file(file_path, error)
        write_sidecar(error, file_path.name, info)
        print(f"[ERR] {file_path.name} -> {dst}\n      {info}")
        err_count += 1
    return ok_count, err_count


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--exchange-root", help="Path to exchange root containing incoming/processed/error")
    parser.add_argument("--api-url", help="Sync API URL")
    parser.add_argument("--api-password", help="Value for X-SVA-API-Password")
    parser.add_argument("--timeout-sec", type=float, default=15.0, help="HTTP timeout per file")
    parser.add_argument("--poll-interval-sec", type=float, default=3.0, help="Polling interval in watch mode")
    parser.add_argument("--watch", action="store_true", help="Continuously poll incoming directory")
    parser.add_argument("--once", action="store_true", help="Process current files and exit")
    args = parser.parse_args()

    if args.watch and args.once:
        print("Use either --watch or --once", file=sys.stderr)
        return 2

    try:
        exchange_root, api_url, api_password = resolve_config(args)
    except RuntimeError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 2

    incoming = exchange_root / "incoming"
    processed = exchange_root / "processed"
    error = exchange_root / "error"
    incoming.mkdir(parents=True, exist_ok=True)
    processed.mkdir(parents=True, exist_ok=True)
    error.mkdir(parents=True, exist_ok=True)

    print(f"Exchange root: {exchange_root}")
    print(f"Incoming:      {incoming}")
    print(f"Processed:     {processed}")
    print(f"Error:         {error}")
    print(f"API:           {api_url}")

    if args.watch:
        print("Mode: watch")
        try:
            while True:
                ok_count, err_count = process_batch(
                    incoming, processed, error, api_url, api_password, args.timeout_sec
                )
                if ok_count or err_count:
                    print(f"Batch done: ok={ok_count}, err={err_count}")
                time.sleep(args.poll_interval_sec)
        except KeyboardInterrupt:
            print("Stopped by user.")
            return 0

    print("Mode: once")
    ok_count, err_count = process_batch(
        incoming, processed, error, api_url, api_password, args.timeout_sec
    )
    print(f"Done: ok={ok_count}, err={err_count}")
    return 0 if err_count == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
