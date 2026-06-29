# 03. Flutter Design System Specification (DEPRECATED)

> Superseded: [`03_web_design_system.md`](03_web_design_system.md) + [`documentation/07_style_guide/style-guide.md`](../07_style_guide/style-guide.md).

## SourceOfTruth

- `documentation/02_architecture/SVA_web_master_documentation.md` (раздел 10)

## Theme Foundations

- Color tokens: `primary`, `secondary`, `surface`, `error`, `success`.
- Typography scale: `headline`, `title`, `body`, `caption`.
- Spacing scale: 4/8/12/16/24/32.
- Border radius: 8 (default), 12 (cards), 16 (modals).

## Components

- Buttons: primary, secondary, text, icon.
- Inputs: text, select, numeric, date.
- Cards: product card, order summary card.
- Chips/Tags: category and promo tags.
- Table/list items for desktop and mobile variants.

## Responsive Rules

- Desktop >= 1280: two-column catalog with persistent filters.
- Tablet 768-1279: adaptive grid and collapsible filters.
- Mobile < 768: single column, bottom CTA, modal filters.

## Accessibility

- WCAG AA contrast.
- Keyboard navigation for web.
- Focus states for all interactive controls.

## Implementation Tokens (minimum)

| Token Group | Example | Usage |
|---|---|---|
| Color | `color.primary.500` | primary CTA |
| Typography | `text.body.md` | default text |
| Spacing | `space.16` | vertical section spacing |
| Radius | `radius.card` | product cards |

## UI Test Hooks

- Every interactive component should expose stable semantic identifier for widget tests.
- Critical controls (submit, retry, status filter) must have deterministic keys.

## AsIs

- В master зафиксированы базовые UI стандарты и адаптивные принципы.
- Отдельный Flutter Theme standard в текущем репозитории отсутствует.

## ToBe

- Реализовать централизованный `ThemeData` и token-driven styling.
- Добавить snapshot tests для ключевых UI states.

## SyncWithMaster

- Соответствует разделу 10 из `documentation/02_architecture/SVA_web_master_documentation.md`.
