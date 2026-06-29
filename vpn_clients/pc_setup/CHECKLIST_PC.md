# Чеклист: VPN на компьютере (Windows)

Сервер: `109.196.110.199:39743` (Минск) · Протокол: **AmneziaWG** · Клиент: только **[AmneziaVPN](https://amnezia.org/)**.

## Где лежат файлы

- Профили VPN (`user01.conf`...`user15.conf`, `desktop.conf`) — в папке `vpn_clients`.
- Скрипты для ПК — в папке `vpn_clients/pc_setup`.

## Быстрый запуск на ПК

1. Скопировать папку `vpn_clients` целиком на ПК.
2. Открыть `vpn_clients/pc_setup`.
3. Запустить `run_setup_vpn_pc.vbs` (или `setup_vpn_pc.bat` от администратора).
4. Выбрать `desktop` (рекомендуется для ПК) или `01-15` (split-режим).
5. В AmneziaVPN удалить старые профили и подключить только выбранный.

## Проверка

- В выводе скрипта должно быть:
  - `Tunnel IP: ...`
  - `Route to Telegram -> AmneziaVPN`
  - `Telegram: ... OK` или `Cloudflare: ... OK`
- Если не работает: закрыть HitVPN/Radmin/Hamachi и повторить `setup_vpn_pc.bat desktop`.
