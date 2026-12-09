# Roadmap de producto (backend)

Orden sugerido para cerrar el flujo de compra. Sin fechas comprometidas; actualizar al planificar sprints.

| Fase | Entregable | Notas |
|------|------------|--------|
| **Hecho** | Catálogo, auth, usuarios, RBAC por endpoint, health | MVP actual |
| **Siguiente** | Módulo `cart` | Ítems por usuario, cantidades |
| **Después** | Módulo `orders` + checkout | Transacción, snapshot de precios |
| **Opcional** | Pagos | Pasarela + estados de pedido |
| **Mejora catálogo** | Búsqueda `q`, destacados | Query en `GET /products` |
| **Mejora media** | Storage de imágenes | `@nestjs/storage` o URLs firmadas |

Cualquier cambio de alcance relevante debe reflejarse en [changelog](../../changelog/CHANGELOG.md).