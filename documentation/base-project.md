# Funkoshop Back — Documento base del proyecto

> **Repositorio:** `funkoshop-back`  
> **Fuente de dominio analizada:** [`../funkoshop`](../funkoshop) (proyecto integrador Grupo 9, Express + EJS + React)  
> **Fecha:** 2025-12-07  
> **Alcance inicial:** backend desde cero — **sin migración de datos**; frontend fuera de este repo.

---

## 1. Propósito de este documento

Define la **visión de producto**, el **dominio**, los **requisitos** y la **arquitectura objetivo** del nuevo backend profesional de Funkoshop. El análisis del código legacy en `../funkoshop` informa **qué problema de negocio resuelve el e-commerce** y **qué flujos existían en wireframes y UI**, pero **no** obliga a reproducir su stack, rutas ni contratos API.

| Documento | Rol |
|-----------|-----|
| **base-project.md** (este archivo) | Especificación y plan del nuevo backend |
| Legacy `../funkoshop` | Referencia histórica de dominio y UX |

---

## 2. Visión de producto (extraída del legacy)

### 2.1 Negocio

**Funkoshop** es un e-commerce de **figuras coleccionables Funko Pop** inspiradas en series, películas, videojuegos, anime y personajes famosos.

- **Audiencia:** coleccionistas y aficionados, con foco en público adulto.
- **Propuesta:** variedad de productos, buen servicio y precios competitivos (referencia mercado Colombia — COP).
- **Referentes de mercado:** [Funko](https://www.funko.com/), [Kurogami](https://kurogami.com/es), [Toogeek](https://toogeek.co/).

### 2.2 Experiencia objetivo (wireframes / legacy)

Según README y vistas EJS del legacy, las pantallas planeadas fueron:

| Pantalla | Comportamiento observado en legacy | Objetivo en nuevo sistema |
|----------|-----------------------------------|---------------------------|
| Inicio | Banner, listado de productos, enlace a colección | API de catálogo + destacados (futuro) |
| Productos / catálogo | Grid con nombre, descripción, precio, imagen | `GET /products` paginado y filtrable |
| Detalle producto | Vista por `id` | `GET /products/:id` |
| Colección | Filtro fijo `category_id = 1` (“series infantiles”) | Filtro por categoría/slug en API |
| Carrito | **Maqueta estática** (sin backend) | Módulo `cart` en fase posterior |
| Registro / Login | Cliente y admin; perfiles distintos | Auth + rol `CUSTOMER` / `ADMIN` |
| Admin productos | CRUD vía formularios EJS | CRUD REST protegido por rol |
| Dashboard React | Métricas y tablas vía `/api/*` | Nuevo contrato API v1 (no compat legacy) |

**Fuera de alcance MVP backend** (ideas del README legacy): visor 3D del producto (Sketchfab, Renault Espace).

### 2.3 Equipo original (contexto)

Yasmin Adriana Orjuela Sánchez, Esteban Navas Valencia, Anderson Garcia Martinez — proyecto académico integrador; Figma: [wireframes comunidad](https://www.figma.com/community/file/1045882478658274168).

---

## 3. Decisiones de alcance del nuevo backend

| Decisión | Elección |
|----------|----------|
| Greenfield | Sí — sin importar MySQL dump ni usuarios del legacy |
| Stack | **NestJS** + **PostgreSQL** |
| Entrega inicial | Solo API REST (`/api/v1/...`) |
| Migración | No |
| Compatibilidad API legacy | No — contrato nuevo y documentado (OpenAPI) |
| Moneda | COP; precios almacenados de forma inequívoca (ver §6) |
| Imágenes | URLs o storage objeto (S3/MinIO); no carpeta `public/` acoplada al servidor |

---

## 4. Actores y permisos

```mermaid
flowchart LR
  Guest[Visitante]
  Customer[Cliente autenticado]
  Admin[Administrador]

  Guest -->|ver catálogo| Catalog[Catálogo]
  Guest -->|registrarse / login| Auth[Auth]
  Customer -->|perfil propio| Profile[Users/me]
  Customer -->|carrito futuro| Cart[Cart]
  Admin -->|CRUD productos| Products[Products]
  Admin -->|listar usuarios| UsersAdmin[Users admin]
```

| Rol | Descripción | Origen conceptual legacy |
|-----|-------------|---------------------------|
| **Visitante** | Navega catálogo sin cuenta | Rutas `/`, `/product-detail/:id` |
| **customer** (`roles.code`) | Compra / cuenta propia (legacy “usuario”) | Registro navbar |
| **admin** | Gestiona catálogo (legacy “Administrador”) | `/user/admin-register` en legacy — **sin registro admin público** |
| **operator** | Reservado (soporte/logística futuro) | — |

En API y JWT se usan los **códigos en minúsculas** de `roles.code`. La documentación heredada puede mencionar `CUSTOMER` / `ADMIN` como alias conceptual.

**Regla de seguridad:** el admin de desarrollo se crea en **`scripts/database/reset-and-init.sql`**; el registro público asigna siempre el rol `customer`.

---

## 5. Requisitos funcionales

### 5.1 MVP (release 1)

| ID | Requisito | Criterio de aceptación |
|----|-----------|------------------------|
| F-01 | Health | `GET /health` y `GET /ready` (DB conectada) |
| F-02 | Registro | Email único, password con política fuerte, username |
| F-03 | Login | JWT access (y refresh opcional en v1.1) |
| F-04 | Perfil | `GET/PATCH /users/me`; sin exponer password |
| F-05 | Categorías | Listado público; datos semilla alineados al dominio legacy |
| F-06 | Productos públicos | Listado paginado + detalle por id |
| F-07 | Productos admin | Crear, actualizar, eliminar (soft delete recomendado) |
| F-08 | Listado usuarios admin | Paginado; solo rol ADMIN |
| F-09 | Documentación | Swagger/OpenAPI en `/api/docs` |

### 5.2 Release 2 (planificado, no bloquea MVP)

| ID | Requisito | Notas |
|----|-----------|-------|
| F-10 | Carrito | Ítems por usuario; cantidades; totales |
| F-11 | Órdenes / checkout | Transacciones; snapshot de precio |
| F-12 | Búsqueda | Full-text o `ilike` sobre nombre/descripción |
| F-13 | Upload imágenes | Presigned URL o multipart con validación |
| F-14 | Avatar usuario | Opcional; legacy usaba multer en perfil |

### 5.3 Reglas de validación (heredadas del legacy, refinadas)

Del `validateRegisterMiddleware` del legacy:

- Nombre completo: mínimo 6 caracteres.
- Username: alfanumérico, 6–10 caracteres en edición; sin espacios.
- Email: formato válido, único en BD.
- Password: mínimo 8 caracteres, mayúscula, minúscula, número y símbolo (equivalente a `isStrongPassword`).
- Confirmación de password en registro.

**Cambio respecto al legacy:** en edición de perfil, la imagen no debe ser obligatoria si no se reemplaza.

---

## 6. Modelo de dominio (PostgreSQL)

Diseño nuevo; inspirado en tablas `products`, `category_product`, `users` del dump `funko_shop.sql`, sin copiar anti-patrones (`user_product` + `shopping_car` sin lógica).

```mermaid
erDiagram
  roles ||--o{ users : role_id
  categories ||--o{ products : category_id
  users ||--o{ cart_items : "fase 2"
  products ||--o{ cart_items : "fase 2"

  roles {
    uuid id PK
    string code UK
    string name
    timestamptz created_at
  }

  users {
    uuid id PK
    string email UK
    string username UK
    string full_name
    string password_hash
    uuid role_id FK
    string avatar_url nullable
    timestamptz created_at
    timestamptz updated_at
  }

  categories {
    uuid id PK
    string name
    string slug UK
    boolean active
    bool deleted
    timestamptz created_at
    timestamptz updated_at
  }

  products {
    uuid id PK
    string name
    text description
    int price_amount
    string image_url
    uuid category_id FK
    boolean active
    bool deleted
    timestamptz created_at
    timestamptz updated_at
  }
```

**IDs:** UUID **v7** en PostgreSQL 18 (`uuidv7()`). **Roles:** `customer`, `admin`, `operator` por `roles.code`. DDL y seeds de desarrollo en `scripts/database/reset-and-init.sql` (ver [nest-backend.md](./nest-backend.md)).

### 6.1 Precios

Legacy: `price int` (ej. `35000` COP). En el nuevo sistema:

- **`price_amount`** (entero, pesos COP sin decimales) + moneda implícita `COP`.
- La API devuelve entero en centavos o pesos enteros; el front formatea con separador de miles (legacy: `toThousand`).

### 6.2 Categorías semilla (dominio legacy)

| slug (propuesto) | Nombre legacy |
|------------------|---------------|
| `series-infantiles` | series infantiles |
| `series-adultos` | series adultos |
| `peliculas` | peliculas |

### 6.3 Datos de ejemplo (referencia, no migración)

El dump legacy incluye 12 productos (Avatar, Wall-e, Deadpool, etc.) con precios entre 32.000 y 60.000 COP. Pueden usarse como **filas de seed opcionales** con `image_url` placeholder hasta tener CDN.

---

## 7. Contrato API (borrador v1)

Prefijo global: **`/api/v1`**.

### 7.1 Auth

| Método | Ruta | Auth | Body / respuesta |
|--------|------|------|------------------|
| POST | `/auth/register` | — | `{ email, username, fullName, password, passwordConfirm }` → usuario + tokens o 201 |
| POST | `/auth/login` | — | `{ email, password }` → `{ accessToken, ... }` |
| POST | `/auth/refresh` | refresh | Opcional v1.1 |

### 7.2 Usuarios

| Método | Ruta | Auth | Rol |
|--------|------|------|-----|
| GET | `/users/me` | JWT | cualquiera |
| PATCH | `/users/me` | JWT | cualquiera |
| GET | `/users` | JWT | ADMIN |
| GET | `/users/:id` | JWT | ADMIN |

### 7.3 Categorías

| Método | Ruta | Auth |
|--------|------|------|
| GET | `/categories` | — |
| POST | `/categories` | ADMIN (si se permiten altas manuales) |

### 7.4 Productos

| Método | Ruta | Auth | Query |
|--------|------|------|-------|
| GET | `/products` | — | `page`, `limit`, `categoryId` o `categorySlug`, `q` (fase 2) |
| GET | `/products/:id` | — | — |
| POST | `/products` | ADMIN | — |
| PATCH | `/products/:id` | ADMIN | — |
| DELETE | `/products/:id` | ADMIN | soft delete |

### 7.5 Formato de respuesta

**Éxito (listado):**

```json
{
  "data": [ ],
  "meta": { "page": 1, "limit": 20, "total": 100, "totalPages": 5 }
}
```

**Error:**

```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [{ "field": "email", "message": "..." }]
}
```

No replicar el shape legacy `{ count, products: [{ products: {...} }] }` usado por el dashboard React antiguo.

---

## 8. Arquitectura técnica objetivo

### 8.1 Stack

| Capa | Tecnología |
|------|------------|
| Runtime | Node.js LTS |
| Framework | NestJS |
| ORM | **Prisma** (cliente; DDL inicial en SQL versionado) |
| BD | **PostgreSQL 18** (Docker Compose) |
| Validación | `class-validator` / Standard Schema (Zod) según módulo |
| Auth | `@nestjs/jwt`, Passport; JWT incluye `roles.code` |
| Docs | `@nestjs/swagger` |
| Tests | **Vitest** unit + e2e (Supertest + DB test) |
| Contenedores | `docker-compose.yml` → `postgres:18-alpine` |

### 8.2 Estructura de carpetas prevista

```
funkoshop-back/
  documentation/
    base-project.md
  src/
    main.ts
    app.module.ts
    config/
    common/
      decorators/
      guards/
      filters/
      dto/
    modules/
      health/
      auth/
      users/
      categories/
      products/
  prisma/                    # schema.prisma + generate
  scripts/database/          # reset-and-init.sql (MVP)
  docker-compose.yml
  .env.example
  README.md
```

### 8.3 Principios (nivel senior)

- Controllers delgados; lógica en services; acceso a datos en repositorios o Prisma service.
- DTOs de entrada/salida; nunca devolver entidades con `password_hash`.
- Guards: `JwtAuthGuard`, `PermissionsGuard` con `@RequireService({ method, path })` (catálogo HTTP en BD + `api-endpoints.catalog.ts`).
- Config validada al arranque (`DATABASE_URL`, `JWT_SECRET`, `PORT`, `CORS_ORIGINS`).
- Esquema MVP vía SQL reproducible; evolución con migraciones SQL o Prisma migrate (una política).
- Logging estructurado; correlation id en requests (interceptor).
- `helmet`, rate limit en auth (`@nestjs/throttler`).
- CORS restringido a orígenes conocidos (no `cors()` abierto como en legacy).

---

## 9. Lecciones del legacy (qué no repetir)

Análisis del código en `../funkoshop/server`:

| Tema | Legacy | Acción en nuevo backend |
|------|--------|-------------------------|
| Sesión | `secret: 'secreto!!'` | Secretos en env; JWT o sesión en Redis si se requiere |
| Admin | `/user/admin-register` público | Solo seed/CLI |
| Autorización | `authMiddleware` solo comprueba sesión | RBAC por ruta y ownership en `/users/me` |
| API usuarios | `GET /api/user` sin auth | Proteger; admin only para listados |
| DELETE producto | Sin middleware | JWT + ADMIN obligatorio |
| Carrito | HTML estático | Modelo `cart_items` cuando corresponda |
| Imágenes | Multer en `public/img` | Storage desacoplado + URLs |
| Contrato API | Anidación confusa, `moment` sin dependencia | OpenAPI + tests de contrato |
| Dashboard | React con fetches rotos | Front futuro consume v1 limpia |

---

## 10. Diagrama de contexto

```mermaid
flowchart TB
  subgraph clients [Clientes futuros]
    Web[SPA / Web tienda]
    AdminPanel[Panel admin]
  end

  subgraph funkoshop_back [funkoshop-back]
    API[NestJS API v1]
    API --> PG[(PostgreSQL)]
  end

  Web --> API
  AdminPanel --> API
```

El legacy combinaba tienda EJS y React en el mismo monorepo hermano; **este repo es únicamente el API**.

---

## 11. Roadmap sugerido

| Fase | Entregable | Duración orientativa |
|------|------------|----------------------|
| **0** | Repo Nest, Docker Postgres, config, health, README | 1–2 días |
| **1** | Prisma client, SQL init (`reset-and-init.sql`), generate | 1–2 días |
| **2** | Auth + users/me + guards | 2–3 días |
| **3** | Categories + Products CRUD + Swagger | 2–3 días |
| **4** | E2E auth/products + CI lint/test | 1–2 días |
| **5** | Cart + orders | Sprint siguiente |

---

## 12. Variables de entorno (`.env.example`)

```env
NODE_ENV=development
PORT=3000
POSTGRES_PORT=5432
DATABASE_URL=postgresql://funkoshop:funkoshop@localhost:5432/funkoshop?schema=public
JWT_SECRET=change-me-use-at-least-32-chars-in-production
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
CORS_ORIGINS=http://localhost:5173,http://localhost:3000
```

Usuarios dev tras `reset-and-init.sql`: `admin@`, `customer@`, `operator@` en `funkoshop.local` — password `ChangeMe123!` (ver [nest-backend.md](./nest-backend.md) §5).

---

## 13. Métricas de éxito del MVP

- [ ] Catálogo público accesible sin autenticación.
- [ ] Admin puede crear/editar/desactivar productos sin tocar la BD a mano.
- [ ] Cliente puede registrarse, iniciar sesión y ver/editar su perfil.
- [ ] Swagger describe el 100 % de endpoints MVP.
- [ ] Suite e2e cubre registro, login, CRUD producto como admin, 401/403 en rutas protegidas.
- [ ] `docker compose up` + SQL init documentados en README.

---

## 14. Referencias al código legacy analizado

| Ruta en `../funkoshop` | Relevancia |
|-------------------------|------------|
| `README.md` | Negocio, wireframes, setup |
| `server/database/funko_shop.sql` | Dominio categorías/productos |
| `server/controllers/*` | Flujos MVC y API antigua |
| `server/views/*` | Campos visibles en UI (perfil, cards) |
| `server/middlewares/validateRegisterMiddleware.js` | Reglas de registro |
| `client/src/components/*` | Necesidades del dashboard (métricas, tablas) — contrato nuevo |
| `server/retro.md` | Contexto de sprints (no técnico) |

---

## 15. Próximo paso inmediato

Inicializar el repositorio `funkoshop-back` según §8.2: Nest CLI, PostgreSQL en Docker, primer módulo `health`, configuración y README alineado con este documento.

---

*Documento generado a partir de análisis estático de `../funkoshop`. No sustituye ADRs ni OpenAPI generado; actualizar cuando cambien alcance del MVP o política de migraciones.*