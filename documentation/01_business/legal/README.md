# Юридические тексты для публикации на сайте

**Статус:** черновики v2026-05-20 опубликованы на сайте (`status: draft` в frontmatter).  
**Чек-лист:** [`../04_legal_compliance_checklist_rf.md`](../04_legal_compliance_checklist_rf.md)

## Файлы → страницы

| Файл | URL | Проверка на сайте |
|------|-----|-------------------|
| `privacy_policy.md` | `/privacy` | `data-testid="legal-privacy"` |
| `cookie_policy.md` | `/cookie` | `legal-cookie` |
| `terms_of_use.md` | `/terms` | `legal-terms` |
| `b2b_offer.md` | `/offer` | `legal-offer` |
| `company_requisites.md` | `/rekvizity` | `legal-rekvizity` |

Редактирование MD → перезапуск dev-сервера (страницы читают файлы при рендере).

## Обязательно до prod

1. Заполнить `[УКАЗАТЬ]` в `company_requisites.md` и email для ПДн в `privacy_policy.md`.
2. Юрист: утвердить тексты, сменить `status: approved` в frontmatter.
3. Настроить согласия в **Яндекс.Формах** (регистрация + опрос).
4. Закрыть шаги **5.11** 👤 и **5.13** 👤 в [`development-plan/PROGRESS.md`](../../development-plan/PROGRESS.md).

## План разработки

- **5.12** — реализован (футер, страницы, баннер).
- **5.11 / 5.13** — ожидают проверки владельца.
