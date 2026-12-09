# Changelog

Cambios relevantes del proyecto (API, esquema, seguridad). Formato inspirado en [Keep a Changelog](https://keepachangelog.com/es/ES/).

## [Unreleased]

### Added

- Estructura de documentación en `documentation/` (architecture, context, adr, changelog).
- RBAC por servicios HTTP (`permissions.method` + `permissions.path`).
- Módulo `roles` (CRUD, asignación de endpoints, `GET /permissions`).

### Changed

- Autorización admin basada en `@RequireService` en lugar de rol fijo único.

### Removed

- Documentos monolíticos `base-project.md` y `nest-backend.md` (sustituidos por estructura modular).

## [0.0.1] — MVP inicial

### Added

- Auth (register/login JWT), users, categories, products, health.
- PostgreSQL 18, seeds, auditoría y soft delete en catálogo.
- Swagger, Postman, Vitest, Biome.