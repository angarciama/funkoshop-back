# Postman — Funkoshop API v1

Artefactos para probar la API v1 (contrato en Swagger `/api/docs`).

Índice general: [../README.md](../README.md).

## Archivos

| Archivo | Uso |
|---------|-----|
| [funkoshop-api.postman_collection.json](./funkoshop-api.postman_collection.json) | Rutas MVP |
| [funkoshop-local.postman_environment.json](./funkoshop-local.postman_environment.json) | Entorno local |

## Variables de entorno

Solo dos variables:

| Variable | Descripción |
|----------|-------------|
| `baseUrl` | `http://localhost:3000/api/v1` |
| `accessToken` | Se rellena automáticamente tras **Login** / **Register** (tests de colección) |

La colección duplica `baseUrl` y `accessToken` a nivel de colección para que funcione sin entorno; se recomienda usar **Funkoshop — Local**.

Credenciales de prueba y UUIDs de ejemplo van **en el body o la URL** de cada request (no en variables de entorno).

## Importar

1. Postman → **Import** → ambos JSON.
2. Entorno activo: **Funkoshop — Local**.
3. `pnpm start:dev` + Docker + `reset-and-init.sql`.

## Flujo

1. **Auth → Login admin (dev)**
2. Rutas con Bearer (auth heredada de la colección)
3. **Users** — implementado (`/users/me`, listado admin, etc.)

Swagger: `http://localhost:3000/api/docs`