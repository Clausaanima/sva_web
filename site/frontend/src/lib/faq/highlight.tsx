import { Fragment } from "react";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function highlightText(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q) {
    return text;
  }
  const re = new RegExp(`(${escapeRegExp(q)})`, "gi");
  const parts = text.split(re);
  const needle = q.toLowerCase();
  return parts.map((part, i) =>
    part.toLowerCase() === needle ? (
      <mark
        key={`${i}-${part}`}
        className="rounded bg-[var(--accent-green)]/25 px-0.5 text-foreground"
      >
        {part}
      </mark>
    ) : (
      <Fragment key={`${i}-${part}`}>{part}</Fragment>
    ),
  );
}

export function matchesFaqQuery(
  item: { question: string; answer: string },
  query: string,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) {
    return true;
  }
  return (
    item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q)
  );
}
