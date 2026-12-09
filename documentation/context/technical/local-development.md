# Desarrollo local

## Prerrequisitos

- Node.js LTS, pnpm (`corepack enable`)
- Docker (PostgreSQL 18)

## Pasos

```bash
cp .env.example .env   # ajustar si hace falta
docker compose up -d
export DATABASE_URL=postgresql://funkoshop:funkoshop@localhost:5432/funkoshop?schema=public
psql "$DATABASE_URL" -f scripts/database/reset-and-init.sql
pnpm install
pnpm exec prisma generate
pnpm start:dev
```

## URLs

| Recurso | URL |
|---------|-----|
| API v1 | http://localhost:3000/api/v1 |
| Swagger | http://localhost:3000/api/docs |
| Health | http://localhost:3000/health |
| Ready | http://localhost:3000/ready |

## Cuándo reaplicar SQL

Tras cambios en `reset-and-init.sql` (tablas, seeds, permisos). Luego `prisma generate` si cambió `schema.prisma`.

## Problemas frecuentes

- **`JWT_SECRET`:** mínimo 32 caracteres o la app no arranca.
- **403 en rutas admin:** login de nuevo tras cambiar `role_permissions`; el JWT no lleva endpoints, pero el rol en BD sí.
- **Prisma desactualizado:** ejecutar `pnpm exec prisma generate` tras pull de esquema.

## Pruebas manuales

[Postman](../../postman/README.md) o Swagger con usuario `admin@funkoshop.local` / `ChangeMe123!`.