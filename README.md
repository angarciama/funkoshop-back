# Funkoshop Back

Backend del e-commerce **Funkoshop** (figuras Funko Pop). Proyecto **greenfield**: API REST con **NestJS** y **PostgreSQL 18**. Sin migración desde el legacy [`../funkoshop`](../funkoshop).

## Documentación

| Archivo | Contenido |
|---------|-----------|
| [documentation/base-project.md](./documentation/base-project.md) | Visión, dominio, MVP, modelo de datos, API v1 |
| [documentation/nest-backend.md](./documentation/nest-backend.md) | Nest + Prisma cliente, SQL init, módulos, tests |
| [documentation/postman/](./documentation/postman/) | Colección y entorno Postman (API v1) |

## Stack

- NestJS 12 (ESM, Vitest, Biome)
- PostgreSQL 18 (`uuidv7()`, tabla `roles`)
- Prisma (acceso a datos; esquema MVP en SQL)
- JWT + roles por `roles.code` (`customer`, `admin`, `operator`)
- OpenAPI (Swagger)

## Base de datos (local)

```bash
docker compose up -d
# Copiar variables de entorno (ver documentation/base-project.md §12)
export DATABASE_URL=postgresql://funkoshop:funkoshop@localhost:5432/funkoshop?schema=public
psql "$DATABASE_URL" -f scripts/database/reset-and-init.sql
```

Usuarios semilla (password `ChangeMe123!`): `admin@`, `customer@`, `operator@` `funkoshop.local` — ver [nest-backend.md](./documentation/nest-backend.md#5-seeds-y-credenciales-de-desarrollo).

## Desarrollo API

```bash
corepack enable
pnpm install
pnpm start:dev
pnpm lint
pnpm test
```

Cuando se añada Prisma:

```bash
pnpm exec prisma db pull   # tras aplicar el SQL
pnpm exec prisma generate
```

- API: `http://localhost:3000/api/v1`
- Liveness: `http://localhost:3000/health` → `{ "status": "ok" }`
- Readiness (PostgreSQL): `http://localhost:3000/ready`
- Swagger UI: `http://localhost:3000/api/docs`
- OpenAPI JSON: `http://localhost:3000/api/docs-json`

## Licencia

Por definir.