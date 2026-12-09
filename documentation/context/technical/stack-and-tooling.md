# Contexto técnico

## Stack

| Componente | Versión / herramienta |
|------------|------------------------|
| Node.js | LTS |
| NestJS | 12 (ESM) |
| TypeScript | 6.x |
| PostgreSQL | 18 (Docker) |
| Prisma | 6.x (cliente; DDL en SQL) |
| Tests | Vitest |
| Lint / format | Biome |
| Paquetes | pnpm |

## Convenciones del repo

- Imports ESM con sufijo `.js`.
- Tests unitarios junto al código (`*.spec.ts`); e2e en `test/`.
- Mocks Vitest: `vi.fn()`, no `jest.fn()`.

## Scripts útiles (`package.json`)

| Script | Uso |
|--------|-----|
| `pnpm start:dev` | API en watch |
| `pnpm build` | Compilar |
| `pnpm test` | Unit tests |
| `pnpm test:e2e` | E2E (mínimo hoy) |
| `pnpm lint` | Biome check |
| `pnpm db:up` / `db:down` | Docker Postgres |
| `pnpm prisma:generate` | Cliente Prisma |

## OpenAPI

Módulos incluidos en Swagger: `Health`, `Auth`, `Users`, `Roles`, `Categories`, `Products` (`src/main.ts`).