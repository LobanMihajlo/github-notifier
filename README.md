# GitHub Release Notifier

Монолітний сервіс для підписки на email-сповіщення про нові релізи GitHub-репозиторіїв.

## Що робить сервіс

- Приймає підписку на репозиторій у форматі `owner/repo`.
- Перевіряє існування репозиторію через GitHub API.
- Надсилає email з токеном підтвердження.
- Після підтвердження регулярно сканує релізи.
- Якщо з'явився новий тег, надсилає email-нотифікацію.
- Підтримує відписку за токеном.

## API документація

- Swagger UI: `http://localhost:3000/docs`
- API base path: `http://localhost:3000/api`

Контракт побудований відповідно до наданого Swagger опису:

- `POST /subscribe`
- `GET /confirm/{token}`
- `GET /unsubscribe/{token}`
- `GET /subscriptions?email=...`

## Авторизація (API Key)

Сервіс підтримує API key автентифікацію через заголовок:

- `X-API-KEY: <your_key>`

За поточною реалізацією:

- захищені ендпоїнти `/api/*`
- відкриті без API key:
  - `/docs*`
  - `/api/confirm/:token`
  - `/api/unsubscribe/:token`

Це зроблено, щоб користувач міг підтвердити підписку або відписатися напряму з email-посилання.

## Архітектура (моноліт)

Весь функціонал реалізовано в одному сервісі:

- API: Fastify роутинг і валідація схем
- Business logic:
  - `SubscriptionService`
  - `GitHubService`
  - `EmailService`
  - `ScannerService`
- Storage: PostgreSQL + Prisma
- Background task: cron-сканер (`node-cron`) раз на хвилину

## Технології

- Node.js 22
- Fastify
- Prisma ORM
- PostgreSQL
- Nodemailer
- MailHog (локальний SMTP для перевірки email)
- Vitest
- Docker / Docker Compose

## Запуск у Docker

```bash
docker compose up --build -d
```

Сервіси:

- `db` (PostgreSQL)
- `app` (API + Scanner + Notifier)
- `mailhog` (SMTP + web UI для перегляду листів)

Після запуску:

- API: `http://localhost:3000`
- Swagger UI: `http://localhost:3000/docs`
- MailHog UI (inbox): `http://localhost:8025`

## Email через MailHog

У Docker середовищі сервіс відправляє листи через MailHog:

- `EMAIL_HOST=mailhog`
- `EMAIL_PORT=1025`

Це дозволяє перевірити повний email-флоу без реального SMTP-провайдера (Mailtrap/Gmail тощо).

### Як перевірити, що email працює

1. Підійми сервіси:

```bash
docker compose up --build -d
```

2. Створи підписку через Swagger або `curl`.
3. Відкрий `http://localhost:8025` і перевір, що з'явився лист підтвердження.
4. Перейди по лінку `/api/confirm/{token}` з листа.
5. Після наступного скану (cron раз на хвилину) нові листи про релізи також з'являтимуться в MailHog UI.

## Тестування

Через Docker Compose для тестів:

```bash
npm run test:docker
```

## Форматування коду

```bash
npm run format:check
npm run format
```

## CI

GitHub Actions pipeline запускає:

1. `npm ci`
2. `npm run format:check`
3. `npx prisma generate`
4. `npm test`
5. `npm run build`

## Як працює Scanner/Notifier

- `ScannerService` щохвилини бере всі `confirmed` підписки. Такий інтервал було обрано для зручності тестування. Для production інтервал варто буде збільшити, адже оновлення репозиторіїв не відбуваються настільки часто.
- Для кожного репозиторію запитує latest tag через GitHub API.
- Порівнює з `last_seen_tag`.
- Якщо тег новий:
  - відправляє email нотифікацію
  - оновлює `last_seen_tag` в БД

## Структура БД

Таблиця `Subscription`:

- `id`
- `email`
- `repo`
- `confirmed`
- `token` (unique)
- `last_seen_tag`
- `createdAt`
- `updatedAt`

Унікальність підписки: `@@unique([email, repo])`.

## Відповідність вимогам задачі

1. Swagger контракт: реалізовано через Fastify Swagger/OpenAPI, доступно в `/docs`.
2. Моноліт: API + Scanner + Notifier в одному сервісі.
3. Дані в БД + міграції: PostgreSQL + Prisma, міграції виконуються при старті контейнера.
4. Dockerfile + docker-compose використовуються для підняття всієї системи.
5. Періодичний скан релізів + `last_seen_tag`.
6. Валідація репозиторію через GitHub API.
7. Обробка rate limit 429/403: повертається `RATE_LIMIT` на рівні сервісу GitHub.
8. Використання Fastify.
9. Юніт-тести бізнес-логіки: (`src/tests/*.test.ts`).
10. README з описом логіки.

## Extra

- API key auth.
- GitHub Actions CI.
