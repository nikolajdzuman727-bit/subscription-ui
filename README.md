# Интерфейс для сервера учёта посещений по абонементам

Веб-интерфейс на Vite + TypeScript для сервера из курсовой работы.

## Сервер

Docker-образ сервера: `ghcr.io/nikolajdzuman727-bit/subscription-server:latest`

Запуск сервера:

```
docker run --rm -p 3000:3000 ghcr.io/nikolajdzuman727-bit/subscription-server:latest
```

## Как пользоваться

1. Запустите сервер командой выше.
2. Откройте сайт репозитория (GitHub Pages) и введите адрес сервера, например `localhost:3000`. Адрес сохраняется в localStorage.
3. Добавьте клиента и тип абонемента, оформите абонемент и отмечайте посещения.

## Разработка

```
npm install
npm run dev
npm test
npm run lint
npm run format:check
npm run build
```
