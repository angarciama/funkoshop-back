# Auth y control de acceso (RBAC)

## Autenticación

- **JWT** en header `Authorization: Bearer <token>`.
- Payload: `{ sub: userId, role: roles.code }` — no incluye la lista de servicios.
- Rutas `@Public()` omiten JWT (`src/common/decorators/public.decorator.ts`).

En cada request autenticado, `JwtStrategy` carga el usuario, valida `active`/`deleted` (usuario y rol) y construye `RequestUser` con `endpoints: { method, path }[]` desde `role_permissions`.

## Autorización

1. **Solo JWT:** rutas sin `@RequireService` (ej. `GET/PATCH /users/me`).
2. **JWT + servicio asignado:** rutas con `@RequireService(Endpoint.*)` o `@RequireEndpoint(method, path)`.

`PermissionsGuard` comprueba que el rol tenga en BD el mismo `method` + plantilla de `path` (ej. `GET` + `/users`, `GET` + `/users/:id`) y que coincida con la URL real de la petición.

### Convención de `path`

Relativo a `baseUrl` de la API (`http://localhost:3000/api/v1`), por ejemplo `/users`, no `/api/v1/users`.

Catálogo sincronizado entre:

- Tabla `permissions` (seed en SQL),
- `src/common/domain/api-endpoints.catalog.ts`,
- Decoradores en controladores.

## Roles

| `roles.code` | Uso |
|--------------|-----|
| `customer` | Registro público; tienda (futuro carrito) |
| `admin` | Panel; seed con todos los servicios |
| `operator` | Reservado; sin flujos propios aún |

`roles.code` identifica al rol en JWT y respuestas; **no** sustituye los permisos por endpoint para rutas admin.

## Checklist al añadir ruta protegida

1. Fila en `permissions` (SQL seed).
2. Entrada en `api-endpoints.catalog.ts` / `Endpoint.*` si aplica.
3. `@RequireService(...)` en el handler.
4. Actualizar Postman si mantenéis la colección manual.