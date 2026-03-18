## Daily Tracker Pro

### Backend development (NestJS + Prisma)

#### Start infrastructure

```bash
docker compose up -d
```

This starts PostgreSQL 15 and Redis 7 locally for development.

#### Run migrations

From `apps/api`:

```bash
npx prisma migrate dev
```

#### Generate Prisma client

From `apps/api`:

```bash
npx prisma generate
```

#### Start backend

From `apps/api`:

```bash
npm run start:dev
```
