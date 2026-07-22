"use client";

import Link from "next/link";
import { useState } from "react";
import { Plus } from "lucide-react";

import { authRequiredUrl, useClientSession } from "@/lib/auth";
import { HOME_FAQ_PREVIEW_LIMIT } from "@/lib/home/constants";
import { pickFaqPreviewItems } from "@/lib/home/faq-preview";
import { LAND_FAQ } from "@/lib/home/landing-content";
import { useFaqList } from "@/lib/faq/api";
import type { FaqList } from "@/lib/faq/types";
import { cn } from "@/lib/utils";

type HomeFaqPreviewProps = {
  initialFaq?: FaqList;
};

type FaqRow = { id: string; question: string; answer?: string };

export function HomeFaqPreview({ initialFaq }: HomeFaqPreviewProps = {}) {
  const { loggedIn } = useClientSession();
  const { data } = useFaqList(initialFaq);
  const managerHref = loggedIn
    ? "/profile?tab=manager"
    : authRequiredUrl("/profile?tab=manager", "profile");

  const fromApi = pickFaqPreviewItems(
    data?.categories ?? [],
    HOME_FAQ_PREVIEW_LIMIT,
  ).map((item) => ({
    id: item.id,
    question: item.question,
    answer: item.answer,
  }));
  const items: FaqRow[] =
    fromApi.length > 0 ? fromApi : [...LAND_FAQ.fallback];

  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section
      className="land-faq"
      aria-labelledby="home-faq-title"
      data-testid="home-faq-preview"
    >
      <div className="land-faq__grid">
        <div className="land-faq__aside">
          <p className="land-eyebrow">{LAND_FAQ.eyebrow}</p>
          <h2 id="home-faq-title" className="land-section-title">
            {LAND_FAQ.title}
          </h2>
          <p className="land-faq__intro">{LAND_FAQ.intro}</p>
          <Link href={managerHref} className="land-btn land-btn--outline">
            {LAND_FAQ.cta}
          </Link>
        </div>

        <ul className="land-faq__list">
          {items.map((item) => {
            const open = openId === item.id;
            return (
              <li key={item.id} className="land-faq__item">
                <button
                  type="button"
                  className="land-faq__q"
                  aria-expanded={open}
                  onClick={() => setOpenId(open ? null : item.id)}
                >
                  <span>{item.question}</span>
                  <Plus
                    className={cn(
                      "land-faq__icon size-4 shrink-0 transition-transform",
                      open && "rotate-45",
                    )}
                    strokeWidth={1.5}
                    aria-hidden
                  />
                </button>
                {open && item.answer ? (
                  <p className="land-faq__a">{item.answer}</p>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
