import fs from "node:fs";
import path from "node:path";

import type { LegalDocumentId } from "./paths";
import { LEGAL_DOCUMENTS } from "./paths";
import { sanitizeLegalHtml } from "./sanitize-legal-html";

export type LegalDocumentMeta = {
  id: LegalDocumentId;
  title: string;
  version: string;
  status: "draft" | "approved" | string;
};

export type LegalDocument = LegalDocumentMeta & {
  html: string;
};

function legalDir(): string {
  return path.join(process.cwd(), "..", "..", "documentation", "01_business", "legal");
}

function parseFrontmatter(raw: string): {
  meta: Record<string, string>;
  body: string;
} {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) {
    return { meta: {}, body: raw.trim() };
  }
  const meta: Record<string, string> = {};
  for (const line of match[1].split("\n")) {
    const idx = line.indexOf(":");
    if (idx === -1) {
      continue;
    }
    const key = line.slice(0, idx).trim();
    let value = line.slice(idx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    meta[key] = value;
  }
  return { meta, body: match[2].trim() };
}

/** Минимальный markdown → HTML для legal-страниц (без внешних зависимостей). */
export function markdownToHtml(md: string): string {
  const lines = md.split("\n");
  const out: string[] = [];
  let inTable = false;
  let tableRows: string[][] = [];
  let inList = false;

  const flushTable = () => {
    if (tableRows.length === 0) {
      return;
    }
    out.push('<div class="legal-table-wrap"><table class="legal-table">');
    tableRows.forEach((row, i) => {
      const tag = i === 0 ? "th" : "td";
      out.push("<tr>");
      row.forEach((cell) => {
        out.push(`<${tag}>${inlineFormat(cell.trim())}</${tag}>`);
      });
      out.push("</tr>");
    });
    out.push("</table></div>");
    tableRows = [];
    inTable = false;
  };

  const flushList = () => {
    if (inList) {
      out.push("</ul>");
      inList = false;
    }
  };

  const inlineFormat = (text: string): string => {
    return text
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" class="underline hover:text-foreground">$1</a>')
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/`([^`]+)`/g, "<code>$1</code>");
  };

  for (const line of lines) {
    if (line.startsWith("|") && line.endsWith("|")) {
      flushList();
      if (!inTable) {
        inTable = true;
      }
      const cells = line
        .slice(1, -1)
        .split("|")
        .map((c) => c.trim());
      if (cells.every((c) => /^[-:]+$/.test(c))) {
        continue;
      }
      tableRows.push(cells);
      continue;
    }
    flushTable();

    if (line.startsWith("> ")) {
      flushList();
      out.push(`<p class="legal-callout">${inlineFormat(line.slice(2))}</p>`);
      continue;
    }

    const h = line.match(/^(#{1,4})\s+(.+)$/);
    if (h) {
      flushList();
      const level = h[1].length;
      out.push(`<h${level} class="legal-h${level}">${inlineFormat(h[2])}</h${level}>`);
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      if (!inList) {
        out.push('<ul class="legal-list">');
        inList = true;
      }
      out.push(`<li>${inlineFormat(line.replace(/^[-*]\s+/, ""))}</li>`);
      continue;
    }

    if (line.trim() === "") {
      flushList();
      continue;
    }

    flushList();
    out.push(`<p>${inlineFormat(line)}</p>`);
  }

  flushTable();
  flushList();
  return out.join("\n");
}

export function loadLegalDocument(id: LegalDocumentId): LegalDocument {
  const spec = LEGAL_DOCUMENTS[id];
  const filePath = path.join(legalDir(), spec.file);
  const raw = fs.readFileSync(filePath, "utf8");
  const { meta, body } = parseFrontmatter(raw);

  return {
    id,
    title: meta.title ?? spec.navLabel,
    version: meta.version ?? "",
    status: meta.status ?? "draft",
    html: sanitizeLegalHtml(markdownToHtml(body)),
  };
}
