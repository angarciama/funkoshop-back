import type { HttpMethod, ServiceEndpointRef } from './api-endpoint.utils.js';

export const SYSTEM_ROLE_CODES = ['admin', 'customer', 'operator'] as const;

export type CatalogEndpoint = ServiceEndpointRef & {
  description: string;
  /** Expuesto sin JWT (`@Public()`). El catálogo lo incluye para asignación en UI. */
  isPublic?: boolean;
};

function e(
  method: HttpMethod,
  path: string,
  description: string,
  isPublic?: boolean,
): CatalogEndpoint {
  return { method, path, description, isPublic };
}

/** Catálogo alineado con el seed SQL (`permissions.method` + `permissions.path`). */
export const SERVICE_ENDPOINT_CATALOG: CatalogEndpoint[] = [
  e('POST', '/auth/register', 'Registro de cliente', true),
  e('POST', '/auth/login', 'Inicio de sesión', true),
  e('GET', '/health', 'Liveness (sin prefijo api/v1)', true),
  e('GET', '/ready', 'Readiness (sin prefijo api/v1)', true),
  e('GET', '/users/me', 'Perfil del usuario autenticado'),
  e('PATCH', '/users/me', 'Actualizar perfil propio'),
  e('GET', '/users', 'Listar usuarios (admin)'),
  e('GET', '/users/:id', 'Detalle de usuario (admin)'),
  e('POST', '/users/:id/enable', 'Habilitar usuario'),
  e('POST', '/users/:id/disable', 'Deshabilitar usuario'),
  e('DELETE', '/users/:id', 'Baja lógica de usuario'),
  e('GET', '/permissions', 'Catálogo de servicios/endpoints'),
  e('GET', '/roles', 'Listar roles'),
  e('GET', '/roles/:id', 'Detalle de rol'),
  e('POST', '/roles', 'Crear rol'),
  e('PATCH', '/roles/:id', 'Actualizar rol'),
  e('PUT', '/roles/:id/permissions', 'Asignar endpoints a un rol'),
  e('POST', '/roles/:id/enable', 'Habilitar rol'),
  e('POST', '/roles/:id/disable', 'Deshabilitar rol'),
  e('DELETE', '/roles/:id', 'Baja lógica de rol'),
  e('GET', '/categories', 'Listar categorías', true),
  e('GET', '/categories/by-slug/:slug', 'Categoría por slug', true),
  e('GET', '/categories/:id', 'Detalle de categoría', true),
  e('POST', '/categories', 'Crear categoría'),
  e('PATCH', '/categories/:id', 'Actualizar categoría'),
  e('POST', '/categories/:id/enable', 'Habilitar categoría'),
  e('POST', '/categories/:id/disable', 'Deshabilitar categoría'),
  e('DELETE', '/categories/:id', 'Baja lógica de categoría'),
  e('GET', '/products', 'Listar productos', true),
  e('GET', '/products/:id', 'Detalle de producto', true),
  e('POST', '/products', 'Crear producto'),
  e('PATCH', '/products/:id', 'Actualizar producto'),
  e('POST', '/products/:id/enable', 'Habilitar producto'),
  e('POST', '/products/:id/disable', 'Deshabilitar producto'),
  e('DELETE', '/products/:id', 'Baja lógica de producto'),
  e('GET', '/inventory/products/:productId', 'Stock de un producto (admin)'),
  e('GET', '/inventory/movements', 'Historial de movimientos de inventario'),
  e('GET', '/inventory/low-stock', 'Productos bajo umbral de stock'),
  e('POST', '/inventory/products/:productId/adjustments', 'Ajuste manual de inventario'),
  e('POST', '/inventory/products/:productId/receipts', 'Entrada de mercancía'),
  e('GET', '/cart/me', 'Carrito del usuario autenticado'),
  e('POST', '/cart/me/items', 'Añadir o incrementar ítem en carrito'),
  e('PATCH', '/cart/me/items/:productId', 'Actualizar cantidad de un ítem'),
  e('DELETE', '/cart/me/items/:productId', 'Quitar ítem del carrito'),
  e('DELETE', '/cart/me', 'Vaciar carrito'),
];

/** Atajos para decoradores en controladores. */
export const Endpoint = {
  PermissionsList: { method: 'GET', path: '/permissions' },
  RolesList: { method: 'GET', path: '/roles' },
  RolesGet: { method: 'GET', path: '/roles/:id' },
  RolesCreate: { method: 'POST', path: '/roles' },
  RolesUpdate: { method: 'PATCH', path: '/roles/:id' },
  RolesSetPermissions: { method: 'PUT', path: '/roles/:id/permissions' },
  RolesEnable: { method: 'POST', path: '/roles/:id/enable' },
  RolesDisable: { method: 'POST', path: '/roles/:id/disable' },
  RolesDelete: { method: 'DELETE', path: '/roles/:id' },
  UsersList: { method: 'GET', path: '/users' },
  UsersGet: { method: 'GET', path: '/users/:id' },
  UsersEnable: { method: 'POST', path: '/users/:id/enable' },
  UsersDisable: { method: 'POST', path: '/users/:id/disable' },
  UsersDelete: { method: 'DELETE', path: '/users/:id' },
  CategoriesCreate: { method: 'POST', path: '/categories' },
  CategoriesUpdate: { method: 'PATCH', path: '/categories/:id' },
  CategoriesEnable: { method: 'POST', path: '/categories/:id/enable' },
  CategoriesDisable: { method: 'POST', path: '/categories/:id/disable' },
  CategoriesDelete: { method: 'DELETE', path: '/categories/:id' },
  ProductsCreate: { method: 'POST', path: '/products' },
  ProductsUpdate: { method: 'PATCH', path: '/products/:id' },
  ProductsEnable: { method: 'POST', path: '/products/:id/enable' },
  ProductsDisable: { method: 'POST', path: '/products/:id/disable' },
  ProductsDelete: { method: 'DELETE', path: '/products/:id' },
  InventoryProductGet: { method: 'GET', path: '/inventory/products/:productId' },
  InventoryMovementsList: { method: 'GET', path: '/inventory/movements' },
  InventoryLowStock: { method: 'GET', path: '/inventory/low-stock' },
  InventoryProductAdjust: { method: 'POST', path: '/inventory/products/:productId/adjustments' },
  InventoryProductReceipt: { method: 'POST', path: '/inventory/products/:productId/receipts' },
  CartGetMe: { method: 'GET', path: '/cart/me' },
  CartAddItem: { method: 'POST', path: '/cart/me/items' },
  CartUpdateItem: { method: 'PATCH', path: '/cart/me/items/:productId' },
  CartRemoveItem: { method: 'DELETE', path: '/cart/me/items/:productId' },
  CartClear: { method: 'DELETE', path: '/cart/me' },
} as const satisfies Record<string, ServiceEndpointRef>;
