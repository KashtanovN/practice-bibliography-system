# Practice Bibliography System

Клиент-серверное веб-приложение для оформления и хранения библиографических ссылок.

## Стек

- Frontend: Angular, TypeScript, Bootstrap.
- Backend: Node.js, Express, TypeScript.
- API: REST API, JSON.
- База данных: PostgreSQL.
- Контейнеризация: Docker, Docker Compose.
- Авторизация: JWT.
- Хранение паролей: хеширование.

## Возможности прототипа

- регистрация и авторизация пользователей;
- ручное создание библиографической ссылки;
- сохранение ссылки в PostgreSQL;
- просмотр сохраненных ссылок;
- поиск и фильтрация ссылок;
- удаление ссылок;
- автоматическое применение SQL-миграции при запуске backend.

## Запуск через Docker

Перед запуском убедитесь, что Docker Desktop запущен.

```bash
docker compose up --build
```

После запуска сервисы будут доступны по адресам:

```text
Frontend: http://localhost:4200
Backend API: http://localhost:3000
Health-check: http://localhost:3000/api/health
PostgreSQL: localhost:5433
```

Параметры подключения к PostgreSQL с компьютера:

```text
host: localhost
port: 5433
database: practice_bibliography_system
user: postgres
password: postgres
```

Внутри Docker backend подключается к PostgreSQL по адресу:

```text
postgres://postgres:postgres@postgres:5432/practice_bibliography_system
```

## Остановка Docker

Остановить контейнеры:

```bash
docker compose down
```

Остановить контейнеры и удалить данные PostgreSQL:

```bash
docker compose down -v
```

## Локальный запуск без Docker

Backend:

```bash
npm run backend:dev
```

Frontend:

```bash
npm start -- --host 127.0.0.1
```

## Проверка сборки

```bash
npm run backend:build
npm run build
```

## Структура проекта

```text
backend/
  migrations/      SQL-схема PostgreSQL
  src/             Express API

src/app/
  auth/            страницы входа и регистрации
  references/      список сохраненных ссылок
  manual-source/   генератор библиографических ссылок
  services/        Angular-сервисы для REST API

Dockerfile.backend     контейнер backend
Dockerfile.frontend    контейнер frontend
docker-compose.yml     запуск frontend, backend и PostgreSQL
nginx.conf             конфигурация nginx для frontend
```
