"""In-process HTTP metrics (Prometheus text exposition, MVP)."""
from __future__ import annotations

import re
import time
from collections import defaultdict
from dataclasses import dataclass, field
from threading import Lock

_LOCK = Lock()

# method, normalized_path, status_class -> count
_request_total: dict[tuple[str, str, str], int] = defaultdict(int)

# method, normalized_path -> [duration_ms...] capped per key
_duration_samples: dict[tuple[str, str], list[float]] = defaultdict(list)
_MAX_SAMPLES = 200


def _normalize_path(path: str) -> str:
    """Свести UUID и числовые id к плейсхолдерам для стабильных метрик."""
    p = re.sub(
        r"[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}",
        "{id}",
        path,
        flags=re.I,
    )
    return re.sub(r"/\d+(?=/|$)", "/{id}", p)


def _status_class(status_code: int) -> str:
    if status_code < 400:
        return "2xx"
    if status_code < 500:
        return "4xx"
    return "5xx"


@dataclass
class _Timer:
    method: str
    path: str
    started: float = field(default_factory=time.perf_counter)

    def observe(self, status_code: int) -> None:
        duration_ms = (time.perf_counter() - self.started) * 1000
        norm = _normalize_path(self.path)
        status = _status_class(status_code)
        key_count = (self.method, norm, status)
        key_dur = (self.method, norm)
        with _LOCK:
            _request_total[key_count] += 1
            samples = _duration_samples[key_dur]
            samples.append(duration_ms)
            if len(samples) > _MAX_SAMPLES:
                del samples[: len(samples) - _MAX_SAMPLES]


def start_timer(method: str, path: str) -> _Timer:
    return _Timer(method=method.upper(), path=path)


def reset_metrics() -> None:
    """Только для тестов."""
    with _LOCK:
        _request_total.clear()
        _duration_samples.clear()


def render_prometheus() -> str:
    from app.observability.cache_metrics import render_cache_metrics

    lines: list[str] = []
    lines.extend(render_cache_metrics())
    with _LOCK:
        lines.append("# HELP sva_http_requests_total Total HTTP requests")
        lines.append("# TYPE sva_http_requests_total counter")
        for (method, path, status), count in sorted(_request_total.items()):
            metric = (
                f'sva_http_requests_total{{method="{method}",'
                f'path="{path}",status_class="{status}"}} {count}'
            )
            lines.append(metric)

        lines.append("# HELP sva_http_request_duration_ms_last Last sampled durations (gauge)")
        lines.append("# TYPE sva_http_request_duration_ms_last gauge")
        for (method, path), samples in sorted(_duration_samples.items()):
            if samples:
                dur = (
                    f'sva_http_request_duration_ms_last{{method="{method}",'
                    f'path="{path}"}} {samples[-1]:.2f}'
                )
                lines.append(dur)

    return "\n".join(lines) + "\n"
