# Changelog

Cambios relevantes del proyecto (API, esquema, seguridad). Formato inspirado en [Keep a Changelog](https://keepachangelog.com/es/ES/).

## [Unreleased]

### Added

- Módulo `cart`: tablas `carts` y `cart_items`, API `/cart/me` (cliente); reserva/liberación de stock vía inventario.
- Módulo `inventory`: tablas `product_inventory` e `inventory_movements`, endpoints admin (ajustes, entradas, movimientos, low-stock).
- Stock en respuestas públicas de productos (`stockOnHand`, `stockReserved`, `stockAvailable`, `inStock`); `initialStock` opcional al crear producto; filtro `inStock` en listado.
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