# Modelo de datos

DDL y seeds: **`scripts/database/reset-and-init.sql`**. Cliente: **`prisma/schema.prisma`**.

## Entidades

```mermaid
erDiagram
  roles ||--o{ users : role_id
  roles }o--o{ permissions : role_permissions
  categories ||--o{ products : category_id
  products ||--|| product_inventory : product_id
  products ||--o{ inventory_movements : product_id
  users ||--|| carts : user_id
  carts ||--o{ cart_items : cart_id
  products ||--o{ cart_items : product_id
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
| `product_inventory` | Stock 1:1; `quantity_on_hand`, `quantity_reserved`, `quantity_available` (generada) |
| `inventory_movements` | Libro mayor append-only (`receipt`, `adjustment`, `reserve`, `release`, `sale`) |
| `carts` | Un carrito por usuario |
| `cart_items` | Líneas con cantidad; UNIQUE `(cart_id, product_id)` |

## Reglas de negocio en BD

- Si `deleted = true` → `active = false` y `deleted_at` obligatorio (CHECK).
- `created_by_id` NOT NULL en entidades auditadas; `updated_*` / `deleted_*` al mutar.
- IDs: UUID v7 (`uuidv7()` en PostgreSQL 18).

## Listados

- **Catálogo público:** `active = true` y `deleted = false` (`catalogRowWhere`).
- **Admin:** a menudo `notDeletedWhere` (puede incluir deshabilitados).

## Seeds de desarrollo

Tras aplicar el script SQL: usuarios `admin@`, `customer@`, `operator@` en `funkoshop.local`, password `ChangeMe123!`.