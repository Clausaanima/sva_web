# Вспомогательные материалы проекта

Не входят в runtime сайта, но полезны при разработке и миграциях.

## `database/scripts/`

Черновые SQL (`Script-1.sql` … `Script-4.sql`) — **не** источник истины для миграций.  
Канон: [`05_database_erd_and_schema.md`](../documentation/02_architecture/05_database_erd_and_schema.md), [`dbdiagram_schema.dbml`](../documentation/05_appendix/dbdiagram_schema.dbml).

## `archive/`

| Подпапка | Содержимое |
|----------|------------|
| `docs-flutter/` | Архив устаревшей документации Flutter Web (после ADR-005) |
| `design-source/` | Исходники дизайна (`sva.ai`, `sva.pdf`) — тяжёлые файлы, не для CI |
| `notes/` | Рабочие `.docx`-заметки |
