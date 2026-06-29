import type { FaqCategory, FaqItem } from "@/lib/faq/api";

export function pickFaqPreviewItems(
  categories: FaqCategory[],
  limit = 4,
): FaqItem[] {
  const out: FaqItem[] = [];
  for (const cat of categories) {
    for (const item of cat.items) {
      out.push(item);
      if (out.length >= limit) {
        return out;
      }
    }
  }
  return out;
}
