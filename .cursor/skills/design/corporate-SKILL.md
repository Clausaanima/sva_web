---
name: corporate
description: SVA Flora B2B UI — строгий минимализм, бренд-токены из style-guide, русский интерфейс.
---

# SVA Flora — Design Skill

## Source of truth

- `documentation/07_style_guide/style-guide.md`
- `documentation/06_page_descriptions/01_site_pages_structure.md`
- Brand SVG: `site/resources/brand/sva-2.svg` … `sva-11.svg`

## Brand tokens (обязательно)

- **Background:** `#000000`, surfaces `#111111`, `#b3b3b3`
- **Text:** `#ffffff` on dark, `#000000` on light; secondary `#808080`, `#999999`
- **Accent:** `#8cc63f` (primary positive), `#8c1e62`, `#edabd1`, `#3f2204`
- **Typography:** UI — Geist / Segoe UI; accent headings — Circe; self-host in prod (без Google Fonts)
- **Shape:** `--radius-lg: 18px`, `--radius-md: 12px`; stroke `0.75px`
- **Language:** все пользовательские тексты на русском

## Layout

- Desktop: header-nav; каталог — фильтры ~30% слева (sticky), карточки ~70%
- Mobile: bottom-nav (Главная, Каталог, Корзина, Профиль); фильтры в bottom-sheet
- Не использовать generic blue `#3B82F6` или чужие design-system палитры

## Stack (frontend)

- Next.js 15 + TypeScript + Tailwind CSS 4
- Целевой UI kit: shadcn/ui; server state: TanStack Query; cart/UI: Zustand
- Референс-вёрстка: `documentation/07_style_guide/catalog-page.html`

## Rules

- Следовать токенам из `style-guide.md`, не подменять палитру «корпоративным синим»
- Пустые/loading/error состояния для всех экранов
- WCAG AA, focus-visible, `aria-label` на swatch и иконках
- Не дублировать устаревшие Flutter-паттерны из `project/archive/docs-flutter/`
