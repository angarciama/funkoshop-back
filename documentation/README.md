# Documentación — Funkoshop Back

Índice de documentación humana del backend. El **contrato HTTP** vive en Swagger (`/api/docs`) en tiempo de ejecución.

## Mapa

| Ruta | Audiencia | Contenido |
|------|-----------|-----------|
| [architecture/](./architecture/) | Desarrollo | Módulos, seguridad, modelo de datos |
| [context/bussines/](./context/bussines/) | Producto / negocio | Dominio, actores, roadmap |
| [context/technical/](./context/technical/) | Desarrollo / ops | Stack, entorno, base de datos |
| [adr/](./adr/) | Equipo | Decisiones de arquitectura (ADRs) |
| [changelog/](./changelog/) | Todos | Historial de cambios relevantes |
| [postman/](./postman/) | Integración | Colección y entorno Postman |

## Fuentes de verdad (no duplicar en prose)

| Tema | Fuente |
|------|--------|
| Endpoints, DTOs, ejemplos request/response | Swagger `/api/docs` |
| Esquema y seeds | `scripts/database/reset-and-init.sql` |
| Cliente ORM | `prisma/schema.prisma` |
| Catálogo RBAC (código) | `src/common/domain/api-endpoints.catalog.ts` |
| Variables de entorno | `.env.example` |

## Arranque rápido

Ver [README](../README.md) en la raíz del repositorio.