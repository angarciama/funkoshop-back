# Funkoshop Back

Backend del e-commerce **Funkoshop** (figuras Funko Pop). Proyecto **greenfield**: API REST con **NestJS** y **PostgreSQL**. Sin migración desde el repositorio legacy [`../funkoshop`](../funkoshop).

## Documentación

| Archivo | Contenido |
|---------|-----------|
| [documentation/base-project.md](./documentation/base-project.md) | Visión, dominio, MVP, modelo de datos, API v1 |
| [documentation/nest-backend.md](./documentation/nest-backend.md) | Implementación NestJS + Prisma: bootstrap, schema, módulos, tests |

## Stack (objetivo)

- NestJS  
- PostgreSQL 16  
- Prisma  
- JWT + roles `CUSTOMER` | `ADMIN`  
- OpenAPI (Swagger)

## Estado del repositorio

En preparación: solo documentación. El código se generará según `documentation/nest-backend.md`.

## Quick start (cuando exista el código)

```bash
corepack enable
cp .env.example .env
docker compose up -d
pnpm install
pnpm exec prisma migrate dev
pnpm exec prisma db seed
pnpm start:dev
```

- API: `http://localhost:3000/api/v1`  
- Swagger: `http://localhost:3000/api/docs`

## Licencia

Por definir.