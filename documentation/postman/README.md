# Postman — Funkoshop API v1

Artefactos versionados para probar la API descrita en [base-project.md](../base-project.md) §7.

## Archivos

| Archivo | Uso |
|---------|-----|
| [funkoshop-api.postman_collection.json](./funkoshop-api.postman_collection.json) | Rutas MVP (implementadas y planificadas) |
| [funkoshop-local.postman_environment.json](./funkoshop-local.postman_environment.json) | Variables para desarrollo local |

## Importar

1. Postman → **Import** → arrastra ambos JSON o selecciónalos.
2. En el selector de entorno (arriba a la derecha), elige **Funkoshop — Local**.
3. Asegura API y BD: `pnpm start:dev`, Docker + `reset-and-init.sql`.

## Flujo recomendado

1. **Auth → Login admin (dev)** — guarda `accessToken` y `userId` en entorno y colección.
2. Prueba rutas con Bearer (heredado de la colección).
3. **Auth → Register (customer)** — otro usuario; actualiza el token si necesitas rol `customer`.

Las carpetas **Users**, **Categories**, **Products** y **Health** marcan en descripción lo que **aún no está implementado**; fallarán con 404 hasta que existan los módulos.

## Variables principales

| Variable | Valor local por defecto |
|----------|------------------------|
| `baseUrl` | `http://localhost:3000/api/v1` |
| `openApiUrl` | `http://localhost:3000/api/docs-json` |
| `adminEmail` / `adminPassword` | Seed SQL (`admin@funkoshop.local` / `ChangeMe123!`) |
| `accessToken` | Se rellena tras login/register (tests de colección) |

Swagger UI: `http://localhost:3000/api/docs`