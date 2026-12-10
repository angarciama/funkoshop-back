# Contexto de negocio

## Producto

**Funkoshop** — e-commerce de figuras coleccionables Funko Pop (series, películas, anime, etc.). Moneda de referencia: **COP** (precios enteros en API).

## Actores

| Actor | Descripción |
|-------|-------------|
| Visitante | Navega catálogo sin cuenta |
| Cliente (`customer`) | Cuenta propia; registro público |
| Administrador (`admin`) | Gestiona catálogo, usuarios y roles |
| Operador (`operator`) | Rol reservado en BD; sin procesos definidos aún |

## Capacidades actuales (backend)

- Catálogo público de categorías y productos.
- Registro, login y perfil propio.
- Panel admin: categorías, productos, inventario, usuarios, roles y asignación de servicios HTTP por rol.
- Tienda: stock visible en listado y detalle de productos; carrito propio con reserva de inventario.

## Fuera de alcance implementado

| Capacidad | Estado |
|-----------|--------|
| Carrito (`cart`) | Implementado (cliente autenticado; reserva stock) |
| Pedidos / checkout (`orders`) | No implementado |
| Pagos | No implementado |
| Búsqueda full-text en productos | No implementado |
| Subida de imágenes (solo URL) | Parcial |

Ver [roadmap](./roadmap.md).

## Glosario breve

- **Carrito:** lista temporal de compra antes de pagar.
- **Pedido (order):** compra confirmada con precios congelados; no es lo mismo que el pago.
- **Servicio (permiso):** par `method` + `path` (ej. `GET /users`) asignado a un rol.