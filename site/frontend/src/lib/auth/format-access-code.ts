const PREFIX = "SVFA";

export function formatAccessCodeInput(raw: string): string {
  let s = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (s.startsWith(PREFIX)) {
    s = s.slice(PREFIX.length);
  }
  s = s.slice(0, 8);
  if (s.length <= 4) {
    return s.length ? `${PREFIX}-${s}` : "";
  }
  return `${PREFIX}-${s.slice(0, 4)}-${s.slice(4)}`;
}

export function normalizeAccessCodeForApi(formatted: string): string {
  return formatted.trim().toUpperCase();
}
