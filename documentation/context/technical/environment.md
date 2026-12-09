# Variables de entorno

Referencia alineada con `.env.example`. En producción usar secretos del proveedor (no commitear `.env`).

| Variable | Requerida | Descripción |
|----------|-----------|-------------|
| `NODE_ENV` | No | `development` / `production` |
| `PORT` | No | Puerto HTTP (default 3000) |
| `POSTGRES_PORT` | No | Puerto host Docker Postgres |
| `DATABASE_URL` | **Sí** | Connection string PostgreSQL |
| `JWT_SECRET` | **Sí** | ≥ 32 caracteres (HS256) |
| `JWT_ACCESS_EXPIRES_IN` | No | Ej. `15m` |
| `CORS_ORIGINS` | No | Lista separada por comas; vacío = sin CORS explícito |

Validación al arranque: `src/config/env.validation.ts`.