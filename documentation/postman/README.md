# Postman — Funkoshop API v1

Artefactos para probar la API v1 (contrato en Swagger `/api/docs`).

Índice general: [../README.md](../README.md).

## Archivos

| Archivo | Uso |
|---------|-----|
| [funkoshop-api.postman_collection.json](./funkoshop-api.postman_collection.json) | Rutas implementadas (auth, catálogo, inventario, carrito, admin) |
| [funkoshop-local.postman_environment.json](./funkoshop-local.postman_environment.json) | Entorno local |

## Variables de entorno

| Variable | Descripción |
|----------|-------------|
| `baseUrl` | `http://localhost:3000/api/v1` |
| `probeBaseUrl` | `http://localhost:3000` (health / ready sin prefijo v1) |
| `accessToken` | Se rellena tras **Login** / **Register** (tests de colección) |

La colección duplica `baseUrl` y `accessToken` a nivel de colección para que funcione sin entorno; se recomienda usar **Funkoshop — Local**.

Credenciales de prueba y UUIDs de ejemplo van **en el body o la URL** de cada request (sustituye los placeholders por ids reales, p. ej. desde `GET /products`).

## Importar

1. Postman → **Import** → ambos JSON.
2. Entorno activo: **Funkoshop — Local**.
3. `pnpm start:dev` + Docker + `reset-and-init.sql`.

## Flujos sugeridos

### Panel admin

1. **Auth → Login admin (dev)**
2. **Products** / **Categories** — catálogo
3. **Inventory** — stock, ajustes, entradas, movimientos, low-stock
4. **Users** / **Roles & permissions** — administración

### Tienda (cliente)

1. **Auth → Login customer (dev)** (`customer@funkoshop.local` / `ChangeMe123!`)
2. **Products → GET products** (público; copia un `id` con stock)
3. **Cart → POST add cart item** (pega `productId`)
4. **Cart → GET my cart** — subtotal y líneas
5. **Inventory → GET inventory movements** (como admin) — ver movimientos `reserve` / `release`

Swagger: `http://localhost:3000/api/docs`