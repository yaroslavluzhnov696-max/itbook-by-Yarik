# Клиент ITBook

React, Vite, React Router и Zustand.

## Запуск через Docker

Из корня репозитория создай `.env` из `.env.example`, если файла ещё нет, и запусти:

```bash
docker compose up --build -d
```

Открой http://localhost:5173. Nginx отдаёт сборку React и проксирует `/api/` и `/uploads/` в контейнер API. После изменений фронтенда пересобери его командой `docker compose up -d --build client`.

## Локальная разработка

Если нужен Vite с горячей перезагрузкой, запусти только API и БД (`docker compose up -d server` из корня), затем выполни `npm ci` и `npm run dev` в `client` на Node.js 24. Если контейнер `client` уже запущен, сначала останови его (`docker compose stop client`), чтобы освободить порт 5173.

Проверки клиента: `npm run lint` и `npm run build`.
