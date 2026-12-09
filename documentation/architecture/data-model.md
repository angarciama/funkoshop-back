# Modelo de datos

DDL y seeds: **`scripts/database/reset-and-init.sql`**. Cliente: **`prisma/schema.prisma`**.

## Entidades

```mermaid
erDiagram
  roles ||--o{ users : role_id
  roles }o--o{ permissions : role_permissions
  categories ||--o{ products : category_id
  users ||--o{ users : created_by_id
```

| Tabla | Notas |
|-------|--------|
| `roles` | `code` único; lifecycle + auditoría |
| `permissions` | `method` + `path` (servicio HTTP); sin auditoría |
| `role_permissions` | M:N |
| `users` | `role_id`, perfil, lifecycle + auditoría |
| `categories` | `slug` único |
| `products` | `price_amount` entero (COP), `image_url`, FK categoría |

## Reglas de negocio en BD

- Si `deleted = true` → `active = false` y `deleted_at` obligatorio (CHECK).
- `created_by_id` NOT NULL en entidades auditadas; `updated_*` / `deleted_*` al mutar.
- IDs: UUID v7 (`uuidv7()` en PostgreSQL 18).

## Listados

- **Catálogo público:** `active = true` y `deleted = false` (`catalogRowWhere`).
- **Admin:** a menudo `notDeletedWhere` (puede incluir deshabilitados).

## Seeds de desarrollo

Tras aplicar el script SQL: usuarios `admin@`, `customer@`, `operator@` en `funkoshop.local`, password `ChangeMe123!`.