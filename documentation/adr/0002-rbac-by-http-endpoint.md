# ADR-0002: RBAC por servicio HTTP

## Estado

Aceptado.

## Contexto

El panel admin debe asignar qué puede hacer cada rol sin acoplar permisos a nombres internos de servicios Nest.

## Decisión

- Tabla `permissions` con `method` y `path` (relativo a `/api/v1`, ej. `GET /users`).
- Tabla `role_permissions` asigna servicios a roles.
- Controladores admin usan `@RequireService`; el guard compara la petición real con los grants del rol.
- `roles.code` sigue en JWT para identidad y reglas de negocio (registro `customer`), no como único mecanismo de autorización.

## Consecuencias

- Positivo: Alineación con Postman/Swagger y UI de permisos.
- Positivo: Cambios de permisos en BD sin redeploy de nombres de código abstractos.
- Negativo: Cada ruta nueva requiere seed + catálogo TS + decorador.
- Negativo: Carga de permisos en cada request JWT (aceptable en MVP; cache opcional después).