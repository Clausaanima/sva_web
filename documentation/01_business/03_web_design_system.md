# 03. Web Design System (Next.js)

## SourceOfTruth

- `documentation/07_style_guide/style-guide.md` (канон визуала SVA)
- `documentation/02_architecture/ADR-005_nextjs_frontend.md`
- `documentation/02_architecture/SVA_web_master_documentation.md` (раздел 10)

## Implementation stack

| Layer | AsIs | ToBe (ADR-005) |
|-------|------|----------------|
| Styling | Tailwind CSS 4 + токены в `globals.css` | — |
| Components | нативная разметка | shadcn/ui |
| Fonts | CSS vars Geist/Circe (fallback) | self-host в `public/fonts/` |

## Theme foundations

| Token | Value (from style guide) | Tailwind / CSS var |
|-------|--------------------------|---------------------|
| `--bg` | `#000000` | `background` |
| `--surface` | `#111111` | `card`, `muted` |
| `--text` | `#ffffff` | `foreground` |
| `--text-muted` | `#808080` | `muted-foreground` |
| Radius lg | 18px | `rounded-lg` |
| Grid step | 8px | spacing scale |

## Components (minimum set)

- Button: primary (outline white), secondary (muted border)
- Input, Select, Checkbox — формы фильтров каталога
- Product card, order summary card
- Data table / list — desktop catalog
- Bottom sheet — mobile filters

## Responsive rules

- Desktop `>=1280`: two-column catalog, persistent filters (`--filters-area: 30%`)
- Tablet `768–1279`: collapsible filters
- Mobile `<768`: single column, bottom CTA, modal filters

## Accessibility

- WCAG AA contrast (dark theme)
- Focus rings on all interactives
- Semantic landmarks (`header`, `main`, `nav`)

## Test hooks

- `data-testid` на submit, filter apply, order status steps (Playwright)

## AsIs

- Токены SVA в `site/frontend/src/app/globals.css`; UI-kit не подключён.

## ToBe

- shadcn/ui + self-hosted шрифты по `style-guide.md`.

## SyncWithMaster

- Соответствует разделу 10 master-документа и ADR-005.
