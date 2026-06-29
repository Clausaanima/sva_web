"""Redis cache hit/miss counters for /metrics."""
from __future__ import annotations

from collections import defaultdict
from threading import Lock

_LOCK = Lock()
_hits: dict[str, int] = defaultdict(int)
_misses: dict[str, int] = defaultdict(int)
_bypasses: dict[str, int] = defaultdict(int)


def record_cache_access(key: str, status: str) -> None:
    prefix = key.split(":", 1)[0]
    with _LOCK:
        if status == "HIT":
            _hits[prefix] += 1
        elif status == "MISS":
            _misses[prefix] += 1
        else:
            _bypasses[prefix] += 1


def reset_cache_metrics() -> None:
    with _LOCK:
        _hits.clear()
        _misses.clear()
        _bypasses.clear()


def render_cache_metrics() -> list[str]:
    lines: list[str] = []
    with _LOCK:
        lines.append("# HELP sva_cache_reads_total Redis cache reads by outcome")
        lines.append("# TYPE sva_cache_reads_total counter")
        for prefix, count in sorted(_hits.items()):
            lines.append(
                f'sva_cache_reads_total{{prefix="{prefix}",result="hit"}} {count}',
            )
        for prefix, count in sorted(_misses.items()):
            lines.append(
                f'sva_cache_reads_total{{prefix="{prefix}",result="miss"}} {count}',
            )
        for prefix, count in sorted(_bypasses.items()):
            lines.append(
                f'sva_cache_reads_total{{prefix="{prefix}",result="bypass"}} {count}',
            )
    return lines
