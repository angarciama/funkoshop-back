# Arquitectura — Vista general

## Capas

```mermaid
flowchart LR
  HTTP[Cliente HTTP] --> Nest[NestJS AppModule]
  Nest --> G1[JwtAuthGuard]
  G1 --> G2[PermissionsGuard]
  G2 --> M[Módulos]
  M --> P[PrismaService]
  P --> DB[(PostgreSQL)]
```

## Módulos (`src/modules/`)

| Módulo | Responsabilidad |
|--------|-----------------|
| `health` | Liveness y readiness (sin prefijo `/api/v1`) |
| `auth` | Registro e inicio de sesión (JWT access) |
| `users` | Perfil (`/users/me`) y administración de usuarios |
| `roles` | CRUD de roles, asignación de servicios HTTP, catálogo `GET /permissions` |
| `categories` | Catálogo público + mutaciones admin |
| `products` | Listado/detalle público + mutaciones admin |
| `inventory` | Stock por producto, ajustes/entradas y movimientos (admin) |
| `cart` | Carrito por usuario (`/cart/me`) con reserva de stock |

Infraestructura compartida: `src/prisma/`, `src/config/`, `src/common/`.

## HTTP

- Prefijo global: `/api/v1` (ver `src/main.ts`).
- Excluidos del prefijo: `GET /health`, `GET /ready`.
- Validación: `ValidationPipe` global (whitelist, transform).

## Patrones transversales (`src/common/domain/`)

- **Auditoría:** `auditOnCreate`, `auditOnUpdate`, `auditOnSoftDelete`.
- **Catálogo:** `catalogRowWhere` (activo y no eliminado), `notDeletedWhere`.
- **Lifecycle:** `enableCatalogRow`, `disableCatalogRow`, `softDeleteCatalogRow`.

## Documentación relacionada

- [Auth y RBAC](./auth-and-rbac.md)
- [Modelo de datos](./data-model.md)
- [Stack y operación](../context/technical/stack-and-tooling.md)