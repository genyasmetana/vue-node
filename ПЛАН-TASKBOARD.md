# План: Taskboard — fullstack-додаток (Vue + NestJS)

Цей файл — вхідна точка для нової сесії. Прочитай його повністю, перш ніж щось робити.

## Мета

Побудувати повноцінний веб-додаток, щоб **зрозуміти, як фронт і бек працюють разом**: як запит іде з браузера в базу й назад, де живе логін, як показуються помилки, як зміни приходять у realtime. Тема вторинна, важлива зв'язка. Результат іде в портфоліо і CV.

**Тема:** командна дошка задач, як Trello. Дошки → колонки → картки; учасники з ролями; drag & drop; коментарі й файли; live-оновлення; нагадування; AI-фіча.

## Правила роботи з користувачем (обов'язково)

- **Мова — українська**: спілкування, пояснення, теорія. Код, назви в коді й коміти — англійською.
- **Git:** репозиторій `github.com/genyasmetana/vue-node`, гілка `main`. Коміт і push у `main` — тільки після того, як користувач перевірив і дав добро.
- **У `vue-node/` — тільки код.** Ніяких файлів-завдань, нотаток, демо, навчальних коментарів на кожному рядку. Лише технічно потрібні кореневі файли (workspace, docker-compose, `.env.example`, `.gitignore`). Коментарі в коді — тільки там, де вони потрібні справжньому проєкту. Єдиний виняток — цей план.
- **Кожен етап починається з короткої теорії** (простими словами, з прикладом): що зараз відбудеться між фронтом і беком і чому так.
- **Код переважно пише Claude, але ключові шматки — користувач.** На кожному етапі Claude обирає 1–2 важливі місця (суть фічі, а не рутину: напр. логіка логіну, перевірка прав, optimistic update) і дає їх написати користувачу: готовий каркас файлу, що саме зробити, підказки. Потім Claude рев'ює. Рутину (конфіги, DTO, розмітку) пише Claude. Користувач також проганяє руками й дивиться в браузері (DevTools → Network) і в логи бека. Після етапу — коротко, крок за кроком, пояснити шлях одного запиту через усі шари.
- **Не вантажити за раз.** Одна тема за раз. Якщо користувач пише «не розумію», треба зупинитись і пояснити на простому прикладі, без нових термінів.
- **Питання** — конкретні, про код, який користувач бачив, по одному. Користувач часто просить одразу відповідь, і це ок.
- **Тести користувачу не цікаві.** Писати їх самому, коротко, лише де вони реально захищають логіку. Не робити їх завданням користувача.
- Не перескакувати етапи. Етап закрито, коли фіча працює в браузері і користувач бачив шлях запиту.

## Стек

| Шар | Що | Примітки |
| --- | --- | --- |
| Фронт | **Nuxt 4 (Vue 3) + TypeScript**, Pinia, `@nuxt/ui` або Tailwind | SSR увімкнений; запити до API через проксі Nuxt (див. нижче) |
| Бек | **NestJS 12** (ESM) + TypeScript | Vitest, class-validator **або** Zod через Standard Schema (див. AGENTS.md у form-builder-api) |
| База | **PostgreSQL 18** у Docker | |
| ORM | **Prisma 7** | генератор `prisma-client`, `@prisma/adapter-pg`, `prisma.config.ts` |
| Кеш / черги | **Redis + BullMQ** (`@nestjs/bullmq`) | з етапу 9 |
| Realtime | **Socket.IO** (`@nestjs/websockets`) + `socket.io-client` | етап 6 |
| AI | Claude API | етап 10. Перед роботою завантажити skill `claude-api` (моделі й SDK) |
| Пакетний менеджер | **pnpm 10** workspaces | Node 24 |

## Структура

Проєкт живе прямо в корені `vue-node/` (окремої папки `taskboard/` немає):

```
vue-node/
├── api/                 NestJS
│   ├── prisma/          schema.prisma, migrations/, seed.ts
│   └── src/
├── web/                 Nuxt
├── docker-compose.yml   postgres, redis (пізніше api і web)
├── pnpm-workspace.yaml
├── package.json         скрипти верхнього рівня (dev для обох)
├── .env.example
└── .gitignore
```

**Порти** (3000 і 3001 зайняті іншими проєктами користувача, 5432 — Postgres з `form-builder-api`, 5433 — навчальний сервер з `04-sql`):

| Що | Порт |
| --- | --- |
| web (Nuxt) | **3100** |
| api (Nest) | **4000** |
| Postgres | **5434** → 5432 у контейнері |
| Redis | **6380** → 6379 у контейнері |

**Зв'язок фронт → бек:** браузер ходить лише на `localhost:3100`. Nuxt проксіює `/api/**` → `http://localhost:4000/**` (`routeRules` / `nitro.devProxy`). Тоді один origin, CORS не потрібен, cookie працюють просто. На етапі 1 пояснити CORS у теорії: що буде без проксі і чому ми обрали проксі. Під час SSR запити з сервера Nuxt мають пересилати cookie користувача (`useRequestFetch` / `useRequestHeaders`). Пояснити на етапі 2.

## Модель даних (стартова, уточнюється по ходу)

```
User          id (uuid v7), email unique, name, passwordHash, createdAt
Session       id, userId, refreshTokenHash, expiresAt, revokedAt, createdAt   (refresh-токени)
Board         id, title, ownerId → User, createdAt, updatedAt
BoardMember   boardId + userId (складений PK), role: owner | editor | viewer
Column        id, boardId → Board (Cascade), title, position
Card          id, columnId → Column, boardId → Board, title, description?, position,
              assigneeId? → User, dueAt?, createdAt, updatedAt
Comment       id, cardId → Card (Cascade), authorId → User, body, createdAt
Attachment    id, cardId → Card, uploaderId → User, fileName, mimeType, size, storageKey, createdAt
```

- `timestamptz` для всіх дат, `uuid(7)` для id, `@@map` у snake_case, індекси на зовнішні ключі.
- **Порядок колонок і карток** — дробовий `position` (наприклад, `float` або рядок lexorank): перенесення картки змінює одне поле, без перенумерації всіх.

## Етапи

Кожен етап — одна фіча **наскрізь**: схема → API → екран. Наприкінці етапу щось працює в браузері.

### 1. Каркас: фронт бачить бек

- pnpm workspace, `api/` (`nest new`, ESM, Vitest), `web/` (`nuxi init`), `docker-compose.yml` з Postgres.
- API: `GET /health` → `{ status, db }` (перевірка бази через `SELECT 1`), Prisma підключений, `DATABASE_URL` валідований при старті.
- Web: головна сторінка викликає `/api/health` і показує результат; проксі `/api/**`.
- Одна команда в корені запускає обидва в dev-режимі.
- **Теорія:** що таке origin, CORS і preflight; навіщо проксі; `.env` фронту і бека; що з'являється у вкладці Network.

### 2. Реєстрація і логін

- API: `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`. Пароль — argon2. Access-токен (JWT, ~15 хв) і refresh-токен (~30 днів, у БД зберігається хеш, ротація при кожному refresh) — обидва в **httpOnly cookie** (`SameSite=Lax`, `Secure` у проді). Глобальний guard + `@Public()`. Перед роботою завантажити skill `nestjs-auth`.
- Web: сторінки `/login`, `/register`; Pinia-store користувача; route middleware: незалогінений → `/login`; на `401` один раз спробувати `/auth/refresh`, потім на логін.
- **Теорія:** cookie чи localStorage (XSS, CSRF); access проти refresh; що відбувається при SSR (cookie з браузера → сервер Nuxt → API).

### 3. Дошки

- API: CRUD `/boards` (лише свої дошки), валідація, єдиний формат помилок (як `AllExceptionsFilter` у form-builder-api), Swagger.
- Web: `/boards` — список, створення в модалці, перейменування, видалення з підтвердженням. Помилки валідації з бека показуються під полями форми.
- **Теорія:** контракт API (DTO, коди відповідей); спільні типи фронту й бека; стани запиту (loading / error / empty).

### 4. Колонки і картки

- API: `GET /boards/:id` повертає дошку з колонками й картками **одним запитом** (`include`, без N+1). CRUD колонок і карток.
- Web: `/boards/[id]` — колонки з картками, додати колонку/картку, модалка картки (назва, опис, дедлайн).
- **Теорія:** як структурувати стан сторінки (Pinia vs локальний стан); `useFetch` / `useAsyncData` у Nuxt; повторне завантаження після змін vs оновлення стану локально.

### 5. Drag & drop

- API: `PATCH /cards/:id/move` `{ columnId, position }` у транзакції; перевірка, що колонка належить тій самій дошці.
- Web: перетягування карток і колонок (vue-draggable-plus або аналог). **Optimistic update**: картка переїжджає одразу, а якщо бек відповів помилкою, повертається назад, і з'являється повідомлення.
- **Теорія:** optimistic UI проти «чекати відповіді»; дробовий position; що буде, якщо двоє тягнуть одночасно.

### 6. Realtime

- API: Socket.IO gateway, кімната на дошку (`board:<id>`), авторизація сокета за тим самим токеном; після кожної зміни карток/колонок — подія в кімнату.
- Web: підключення на сторінці дошки, застосування подій до стану; два браузери показують зміни одне одного.
- **Теорія:** HTTP-запит vs постійне з'єднання; WebSocket vs SSE vs polling; як не застосувати власну зміну двічі.

### 7. Учасники і ролі

- API: запрошення за email, `BoardMember` з ролями; guard/перевірка прав на кожен ендпоінт (viewer лише читає, editor змінює, owner керує учасниками); `403`.
- Web: сторінка налаштувань дошки, список учасників; кнопки, яких не можна, сховані, а `403` все одно обробляється.
- **Теорія:** автентифікація vs авторизація; чому перевірка прав лише на фронті — не захист.

### 8. Коментарі і файли

- API: коментарі до картки (з cursor-пагінацією), завантаження файлів (multipart, ліміти розміру й типу), зберігання локально або в S3-сумісному сховищі (MinIO у docker-compose).
- Web: коментарі в модалці картки; завантаження файлу з прогресом; перегляд/скачування.
- **Теорія:** multipart/form-data; чому файли не кладуть у Postgres; presigned URL.

### 9. Нагадування (фонові задачі)

- Redis + BullMQ: при встановленні `dueAt` планується задача «нагадати за годину»; при зміні або видаленні дедлайну — переплановується або скасовується. Нагадування — запис у таблицю сповіщень + подія через сокет (email опційно).
- Web: дзвіночок зі сповіщеннями.
- **Теорія:** навіщо черга, а не `setTimeout`; ретраї; що буде при перезапуску сервера.

### 10. AI: «розбий задачу на підзадачі»

- API: ендпоінт, що надсилає назву й опис картки в Claude API і **стрімить** відповідь (structured output → список підзадач); rate limit на користувача.
- Web: кнопка в модалці картки; підзадачі з'являються по одній; «додати вибрані» створює картки або чекліст.
- **Теорія:** стрімінг (SSE / ReadableStream) від бека до UI; чому ключ API ніколи не потрапляє на фронт.

### 11. Docker і деплой

- Multi-stage Dockerfile для `api` і `web`; `docker compose up` піднімає все з нуля (міграції при старті через `prisma migrate deploy`), healthchecks.
- Деплой (Railway / Render / Fly.io), змінні оточення, домен; README англійською з посиланням на демо.
- **Теорія:** build vs runtime змінні; чому міграції — окремий крок; що таке healthcheck.

## Технічні нотатки з попередньої сесії (щоб не наступити знову)

- **Docker Desktop** встановлений, запускається командою `open -a Docker`.
- **Prisma 7:**
  - `migrate dev` **не** генерує клієнт, тому скрипт має бути `prisma migrate dev && prisma generate`;
  - генератор `prisma-client` з `output` в `src/generated/prisma`, `moduleFormat = "esm"`, `importFileExtension = "js"`;
  - згенерований клієнт — у `.gitignore` і в `ignorePatterns` oxlint;
  - клієнт створюється з `new PrismaClient({ adapter: new PrismaPg({ connectionString }) })`;
  - `include` робить 2 запити (`IN`), а не JOIN.
- **Prisma блокує `migrate reset` та інші руйнівні дії, якщо їх запускає AI-агент.** Не обходити: попросити користувача запустити команду самому.
- **pnpm 10** блокує build-скрипти. Потрібно `"pnpm": { "onlyBuiltDependencies": ["@prisma/engines", "prisma", "esbuild"], "ignoredBuiltDependencies": ["@scarf/scarf"] }`.
- **Енами** в нижньому регістрі (`admin`, `text`…), щоб збігались з API без перетворень.
- **Nest + Vitest:** `ConfigModule.forRoot` валідує env під час **імпорту** модуля, тому env для тестів треба задавати через `vi.hoisted` або `test.env` у конфігу vitest. e2e — на окремій базі (`<db>_test`), `fileParallelism: false`, міграції через `prisma migrate deploy` у `globalSetup`.
- **Перевіряти версії пакетів** через `npm view <pkg> time`: брати стабільну, не rc і не свіжішу за ~2 тижні.
- **Приклад робочого Nest + Prisma коду** (PrismaService, репозиторій, транзакції, cursor-пагінація, фільтр помилок, interceptors, e2e з тестовою базою): `../react-node/form-builder-api/src` і `../react-node/form-builder-api/test`. Брати звідти **ідеї**, але тут писати чисто, без навчальних коментарів.

## Прогрес

- **Етап 1** — готово (health, проксі, Postgres у Docker).
- **Етап 2** — готово: register/login/refresh/logout/me, httpOnly cookie, ротація refresh + виявлення reuse, SSR-refresh у `web/server/middleware/session.ts`, клієнтський 401 → refresh → повтор у `web/app/plugins/api.ts`. Swagger винесено раніше: `localhost:4000/docs`. Помилки під полями форм — на етапі 3.
- **Етап 3** — готово: CRUD `/boards`, перевірка власника в `BoardsService.findOwned` (чужа дошка → 404), єдиний формат помилок (`AllExceptionsFilter`, поле `fields` для валідації), типи для фронта генеруються з OpenAPI (`pnpm --filter web api:types`), сторінка `/boards`.
- **Етап 4** — готово: таблиці `columns`/`cards`, `GET /boards/:id` з колонками й картками через `include`, CRUD колонок і карток, `LOG_SQL=true` друкує SQL, сторінка `/boards/[id]`, стан дошки в `web/app/composables/useBoard.ts` (provide/inject, `useAsyncData` з `deep: true`). `addCard`/`removeCard` написав користувач.
- **Етап 5** — готово: `PATCH /cards/:id/move` і `PATCH /columns/:id/move` у `$transaction` з rebalance (`api/src/common/position.ts`), SortableJS через `web/app/composables/useSortable.ts` (DOM відкочується, порядок малює стор), `positionAt` у `web/app/utils/position.ts`, оптимістичний `moveColumn` з відкатом. Оптимістичний `moveCard` теж з відкатом. Етап 6: теорію вже розповідали, при старті коротко нагадати.
- **Етап 6** — готово (чекає перевірки у двох вкладках): gateway `api/src/realtime/realtime.gateway.ts` (JWT з cookie при handshake, `board:join` з перевіркою власника, кімната `board:<id>`), `BoardEventsService` шле `board:event` з сервісів після запису, автор зміни пропускається через заголовок `x-socket-id` (AsyncLocalStorage у `common/request-context.ts`). `AuthGuard` пропускає не-HTTP контексти. Web: `nitro.devProxy` для `/socket.io` (ws), `utils/socket.ts`, `composables/useBoardRealtime.ts` (join, resync після перепідключення, refresh при `Unauthorized`). `handleBoardEvent` у `useBoard.ts` застосовує події через upsert (повтор події не дублює), `cards.moved` прибирає картки з інших колонок; написав Claude на прохання користувача.
- **Етап 7** — в роботі: таблиця `board_members` (роль `owner|editor|viewer`), `boards.owner_id` прибрано, власники перенесені міграцією `board_members`. Уся авторизація — `BoardAccessService.require(userId, boardId, minRole)` (не учасник → 404, мала роль → 403); колонки/картки через `findForUser(..., minRole)`. Учасники: `api/src/members` (додати за email уже зареєстрованого, змінити роль, видалити/вийти; owner незмінний), події `member.*`, видаленого виводимо з кімнати сокета. Web: `role`/`canEdit`/`isOwner` у `useBoard`, сховані кнопки й вимкнене перетягування для viewer, сторінка `pages/boards/[id]/members.vue` (дошка переїхала в `[id]/index.vue`). Залишилось: `require` пише користувач (тести в `board-access.service.spec.ts`).
- Архітектура фронта не вирішена: обговорювали модулі за фічами (`app/modules/<feature>`) замість дефолтної структури Nuxt; користувач відклав рішення.

## Старт нової сесії

1. Прочитати цей файл.
2. Перевірити, що Docker запущений (`docker info`), і що порти 3100, 4000, 5434, 6380 вільні.
3. Почати **етап 1** з короткої теорії (origin, CORS, проксі), потім каркас.
