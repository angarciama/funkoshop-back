# Funkoshop Back

Backend del e-commerce **Funkoshop** (figuras Funko Pop). API REST con **NestJS** y **PostgreSQL 18**.

## Documentación

| Recurso | Contenido |
|---------|-----------|
| [documentation/README.md](./documentation/README.md) | Índice (arquitectura, contexto, ADR, changelog) |
| [documentation/postman/](./documentation/postman/) | Colección y entorno Postman (API v1) |
| Swagger (app en marcha) | `http://localhost:3000/api/docs` |

## Stack

- NestJS 12 (ESM, Vitest, Biome)
- PostgreSQL 18 (`uuidv7()`, tabla `roles`, permisos por endpoint HTTP)
- Prisma (acceso a datos; esquema en `scripts/database/reset-and-init.sql`)
- JWT + roles (`roles.code`) y servicios asignados por rol
- OpenAPI (Swagger)

## Variables de entorno

Copia `.env.example` a `.env` y ajusta en producción:

```env
NODE_ENV=development
PORT=3000
POSTGRES_PORT=5432
DATABASE_URL=postgresql://funkoshop:funkoshop@localhost:5432/funkoshop?schema=public
JWT_SECRET=change-me-use-at-least-32-chars-in-production
JWT_ACCESS_EXPIRES_IN=15m
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
```

## Base de datos (local)

```bash
docker compose up -d
export DATABASE_URL=postgresql://funkoshop:funkoshop@localhost:5432/funkoshop?schema=public
psql "$DATABASE_URL" -f scripts/database/reset-and-init.sql
```

Usuarios semilla (password `ChangeMe123!`): `admin@funkoshop.local`, `customer@funkoshop.local`, `operator@funkoshop.local`.

## Desarrollo API

```bash
corepack enable
pnpm install
pnpm exec prisma generate
pnpm start:dev
pnpm lint
pnpm test
```

- API: `http://localhost:3000/api/v1`
- Liveness: `http://localhost:3000/health`
- Readiness: `http://localhost:3000/ready`
- Swagger UI: `http://localhost:3000/api/docs`
- OpenAPI JSON: `http://localhost:3000/api/docs-json`

## Licencia

Por definir.