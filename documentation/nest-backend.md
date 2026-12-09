# Guía de implementación — Backend NestJS + PostgreSQL

> **Repositorio:** `funkoshop-back`  
> **Complementa:** [base-project.md](./base-project.md) (producto, dominio, MVP)  
> **Alcance:** proyecto **desde cero**, solo backend, nivel senior.

---

## 1. Decisiones técnicas (cerradas)

| Tema | Decisión | Motivo |
|------|----------|--------|
| Framework | NestJS 12.x (ESM, Vitest) | Módulos, DI; alineado con el scaffold del repo |
| Base de datos | **PostgreSQL 18** (Docker) | `uuidv7()` nativo; ACID |
| DDL / seeds dev | **SQL versionado** (`scripts/database/reset-and-init.sql`) | Esquema explícito; reset reproducible en DBeaver/`psql` |
| ORM | **Prisma** (cliente + tipos) | Sin `migrate dev` como fuente de verdad inicial; `db pull` o `schema.prisma` alineado al SQL |
| IDs | `UUID` **v7** en BD (`uuidv7()`); Prisma sin `@default` en cliente si el default es solo en PostgreSQL | Orden temporal; expón `id` en API |
| Roles | Tabla `roles` (`code`: `customer`, `admin`, `operator`) + `users.role_id` | Evolución sin enum rígido en BD |
| Auth | JWT **access** en v1; refresh en v1.1 | Header `Authorization: Bearer` |
| Password (API) | **argon2** en register/login nuevos | Proyecto greenfield |
| Password (admin SQL dev) | **bcrypt** vía `pgcrypto` en el script SQL | Ver §5 — alinear verificación en `AuthService` o sustituir admin por seed TS |
| Moneda | COP; **`price_amount`** `Int` (pesos enteros sin decimales) | Legacy `35000` |
| API prefix | `/api/v1` | Versionado explícito |
| Docs | Swagger UI `/api/docs` | Contrato vivo |
| Imágenes MVP | `image_url` string | Sin multer en v1 |
| Gestor de paquetes | **pnpm** | Lockfile determinista |

---

## 2. Bootstrap del repositorio

**Prerrequisitos:** Node.js LTS y **pnpm** (Corepack).

El repo ya tiene scaffold Nest 12. Cuando se añada dominio:

```bash
pnpm add @nestjs/config @nestjs/jwt @nestjs/passport passport passport-jwt
pnpm add @prisma/client argon2 bcrypt class-validator class-transformer
pnpm add @nestjs/swagger swagger-ui-express helmet @nestjs/throttler

pnpm add -D prisma @types/passport-jwt @types/bcrypt

pnpm exec prisma init
```

Commitear **`pnpm-lock.yaml`**. Lint/format: **Biome** (`pnpm lint`, `pnpm format`). Tests: **Vitest** (`pnpm test`, `pnpm test:e2e`).

---

## 3. Docker Compose (PostgreSQL)

Archivo en la raíz: [`docker-compose.yml`](../docker-compose.yml).

- Imagen: `postgres:18-alpine`
- Usuario / contraseña / BD: `funkoshop`
- Puerto: `${POSTGRES_PORT:-5432}:5432`
- Volumen en **`/var/lib/postgresql`** (requerido en PG 18; no usar el path `.../data` de versiones anteriores)

Si el contenedor no arranca tras cambiar de versión de Postgres, recrear volumen:

```bash
docker compose down -v
docker compose up -d
```

**Conexión:**

```env
DATABASE_URL=postgresql://funkoshop:funkoshop@localhost:5432/funkoshop?schema=public
```

---

## 4. Inicializar la base de datos (fuente de verdad: SQL)

1. `docker compose up -d` y esperar healthcheck.
2. Ejecutar [`scripts/database/reset-and-init.sql`](../scripts/database/reset-and-init.sql) en DBeaver o:

```bash
psql "$DATABASE_URL" -f scripts/database/reset-and-init.sql
```

El script hace `DROP SCHEMA public CASCADE`, crea tablas, seeds de categorías/producto ejemplo y usuario **admin** de desarrollo.

### 4.1 Prisma alineado al SQL

Tras aplicar el SQL, generar el cliente:

**Opción A — introspect:**

```bash
pnpm exec prisma db pull
pnpm exec prisma generate
```

**Opción B — `schema.prisma` manual** (equivalente al SQL):

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Role {
  id          String    @id @default(dbgenerated("uuidv7()")) @db.Uuid
  code        String    @unique
  name        String
  description String    @default("")
  active      Boolean   @default(true)
  deleted     Boolean  @default(false)
  createdAt   DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt   DateTime @default(now()) @updatedAt @map("updated_at") @db.Timestamptz(6)
  users       User[]

  @@index([active, deleted])
  @@map("roles")
}

model User {
  id           String   @id @default(dbgenerated("uuidv7()")) @db.Uuid
  email        String   @unique
  username     String   @unique
  fullName     String   @map("full_name")
  passwordHash String   @map("password_hash")
  roleId       String   @map("role_id") @db.Uuid
  role         Role     @relation(fields: [roleId], references: [id])
  avatarUrl    String?  @map("avatar_url")
  active       Boolean  @default(true)
  deleted      Boolean  @default(false)
  createdAt    DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt    DateTime @default(now()) @updatedAt @map("updated_at") @db.Timestamptz(6)

  @@index([roleId])
  @@index([active, deleted])
  @@map("users")
}

model Category {
  id          String    @id @default(dbgenerated("uuidv7()")) @db.Uuid
  name        String
  slug        String    @unique
  description String    @default("")
  active      Boolean  @default(true)
  deleted     Boolean  @default(false)
  createdAt   DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt   DateTime @default(now()) @updatedAt @map("updated_at") @db.Timestamptz(6)
  products    Product[]

  @@index([active, deleted])
  @@map("categories")
}

model Product {
  id          String    @id @default(dbgenerated("uuidv7()")) @db.Uuid
  name        String
  description String
  priceAmount Int       @map("price_amount")
  imageUrl    String    @map("image_url")
  active      Boolean  @default(true)
  deleted     Boolean  @default(false)
  categoryId  String    @map("category_id") @db.Uuid
  category    Category  @relation(fields: [categoryId], references: [id])
  createdAt   DateTime @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt   DateTime @default(now()) @updatedAt @map("updated_at") @db.Timestamptz(6)

  @@index([categoryId])
  @@index([active, deleted])
  @@map("products")
}
```

**Migraciones futuras:** introducir `prisma/migrations/` cuando el equipo pase el DDL a Prisma migrate, o seguir con scripts numerados en `scripts/database/` — una sola política por entorno.

---

## 5. Seeds y credenciales de desarrollo

| Origen | Contenido |
|--------|-----------|
| `reset-and-init.sql` | `roles`, categorías, 5 productos, usuarios admin/customer/operator |
| Prisma `seed` | **Opcional**; no reemplaza el SQL en v1 si el catálogo ya está en BD |

**Usuarios dev (SQL)** — password común `ChangeMe123!` (bcrypt `pgcrypto`):

| Rol | Email | Username |
|-----|-------|----------|
| admin | `admin@funkoshop.local` | `admin` |
| customer | `customer@funkoshop.local` | `customer` |
| operator | `operator@funkoshop.local` | `operator` |

Todas las tablas de negocio usan `active` (habilitar/deshabilitar) y `deleted` + `deleted_at` (baja lógica). `CHECK (NOT deleted OR NOT active)` y `NOT deleted OR deleted_at IS NOT NULL`. Orden de columnas de auditoría: `active`, `deleted`, `created_at`, `created_by_id`, `updated_at`, `updated_by_id`, `deleted_at`, `deleted_by_id`. `updated_at` / `updated_by_id` NULL hasta el primer update (Prisma `@updatedAt` en update). `created_by_id` NOT NULL.

En **`AuthService`**, al implementar login:

- Registrar nuevos usuarios con **argon2**.
- Aceptar **bcrypt** para hashes existentes (p. ej. prefijo `$2`) **o** eliminar el `INSERT` de admin del SQL y crear admin con seed TS argon2.

Constante de rol por defecto en register: buscar `roles.id` donde `code = 'customer'`.

---

## 6. Estructura `src/` (módulos Nest)

```
src/
  main.ts
  app.module.ts
  config/
    configuration.ts
    env.validation.ts
  prisma/
    prisma.module.ts
    prisma.service.ts
  common/
    decorators/
      require-endpoint.decorator.ts     # @RequireService({ method, path }) p. ej. GET /users
      current-user.decorator.ts
    domain/
      api-endpoints.catalog.ts          # catálogo HTTP (sincronizado con seed SQL)
      api-endpoint.utils.ts
    guards/
      jwt-auth.guard.ts
      permissions.guard.ts
    filters/
      http-exception.filter.ts
    dto/
      pagination-query.dto.ts
  modules/
    health/
    auth/
    users/
    roles/
    categories/
    products/
```

### 6.1 `main.ts` (checklist)

- `app.setGlobalPrefix('api/v1')`
- `ValidationPipe` o `StandardSchemaValidationPipe` según DTOs
- Swagger "Funkoshop API"
- `helmet()`, CORS desde `CORS_ORIGINS`
- Throttler en register/login

### 6.2 Auth

| Endpoint | Lógica |
|----------|--------|
| `POST /auth/register` | `role_id` → rol `customer`; hash argon2; 409 si email/username duplicado |
| `POST /auth/login` | Verificar hash; JWT `{ sub: userId, role: roles.code }` |

No exponer registro con rol `admin`.

### 6.3 Health (`@nestjs/terminus`)

Rutas **sin** prefijo `api/v1` (probes de orquestador). `@Public()`.

| Endpoint | Uso |
|----------|-----|
| `GET /health` | Liveness — proceso arriba |
| `GET /ready` | Readiness — `SELECT 1` vía Prisma |

`main.ts`: `setGlobalPrefix('api/v1', { exclude: ['health', 'ready'] })`, `enableShutdownHooks()`.

### 6.4 Users

| Endpoint | Guard |
|----------|-------|
| `GET /users/me` | JWT |
| `PATCH /users/me` | JWT |
| `GET /users` | JWT + servicio `GET /users` |
| `GET /users/:id` | JWT + `GET /users/:id` |
| `POST /users/:id/enable` | `POST /users/:id/enable` |
| `POST /users/:id/disable` | `POST /users/:id/disable` (no sobre sí mismo) |
| `DELETE /users/:id` | `DELETE /users/:id` → soft delete (no sobre sí mismo) |

### 6.4.1 Roles y permisos

Tablas `permissions` (`method`, `path` relativo a `/api/v1`, p. ej. `GET` + `/users`), `role_permissions`. El JWT sigue llevando `role` (`roles.code`); en cada request `JwtStrategy` carga `endpoints: { method, path }[]` del rol.

| Endpoint API (bajo `/api/v1`) | Servicio en BD |
|-------------------------------|----------------|
| `GET /permissions` | `GET` + `/permissions` |
| `GET /roles` | `GET` + `/roles` |
| `PUT /roles/:id/permissions` | body `{ endpoints: [{ method, path }] }` |

Rutas `@Public()` (catálogo tienda, auth) figuran en el catálogo para asignación en UI; la aplicación solo exige el servicio en rutas con `@RequireService(...)` (p. ej. `GET /users`). Seed: `admin` → todos los servicios; `customer` → perfil (`GET|PATCH /users/me`) y auth en BD, sin `GET /users`.

### 6.5 Categories

| Endpoint | Guard |
|----------|-------|
| `GET /categories` | público (`active` y `deleted=false`) |
| `POST /categories` | `categories:create` |
| `PATCH /categories/:id` | `categories:update` |
| `POST /categories/:id/enable` | `categories:enable` |
| `POST /categories/:id/disable` | `categories:disable` |
| `DELETE /categories/:id` | `categories:delete` |

### 6.6 Products

| Endpoint | Guard |
|----------|-------|
| `GET /products` | público; `page`, `limit`, `categorySlug`; `deleted=false` y `active` |
| `GET /products/:id` | público |
| `POST /products` | `products:create` |
| `PATCH /products/:id` | `products:update` (sin `active`; usar enable/disable) |
| `POST /products/:id/enable` | `products:enable` |
| `POST /products/:id/disable` | `products:disable` |
| `DELETE /products/:id` | `products:delete` |

Rol `operator` queda en BD sin permisos de panel hasta asignarlos vía `PUT /roles/:id/permissions`.

---

## 7. JWT

- `JWT_SECRET` (≥ 32 caracteres en prod)
- `JWT_ACCESS_EXPIRES_IN=15m`
- Payload: `sub`, `role` (string `roles.code`)

---

## 8. Paginación estándar

Query: `page` (default 1), `limit` (default 20, max 100).

```typescript
{
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}
```

---

## 9. Tests

| Tipo | Qué cubrir |
|------|------------|
| Unit | `AuthService` (argon2 + bcrypt admin), `ProductsService` (soft delete) |
| E2E | register → login → admin SQL login → `POST /products` → GET público → 403 customer en POST |

E2E: Postgres de test (`DATABASE_URL` o servicio CI); preparar BD con el mismo SQL o truncate entre tests.

```bash
pnpm test
pnpm test:e2e
```

---

## 10. Scripts `package.json` recomendados

Añadir cuando exista Prisma:

```json
{
  "scripts": {
    "db:up": "docker compose up -d",
    "db:down": "docker compose down",
    "db:reset": "psql \"$DATABASE_URL\" -f scripts/database/reset-and-init.sql",
    "prisma:generate": "prisma generate",
    "prisma:pull": "prisma db pull"
  }
}
```

---

## 11. CI (GitLab / GitHub — referencia)

1. `corepack enable` y `pnpm install --frozen-lockfile`
2. `pnpm lint:ci`
3. Servicio `postgres:18` en el job
4. Aplicar `scripts/database/reset-and-init.sql` (o `prisma migrate deploy` si ya hay migraciones)
5. `pnpm test` + `pnpm test:e2e`

---

## 12. Seguridad (checklist)

- [ ] Secrets solo en env / CI
- [ ] Rate limit en login y register
- [ ] DTOs estrictos
- [ ] No loguear passwords ni tokens
- [ ] Admin en prod: proceso manual; no endpoints públicos de elevación
- [ ] Soft delete en productos

---

## 13. Orden de implementación

1. `docker compose up -d` + `reset-and-init.sql`  
2. Prisma `db pull` / `schema.prisma` + `generate`  
3. `PrismaModule`, `HealthModule`  
4. `ConfigModule` + validación env  
5. `AuthModule` (argon2 + bcrypt dev admin)  
6. `UsersModule`  
7. `CategoriesModule` + `ProductsModule`  
8. Swagger + exception filter  
9. E2E + README  

Alineado con fases 0–4 de [base-project.md](./base-project.md#11-roadmap-sugerido).

---

## 14. Fuera de alcance v1

- Refresh tokens  
- `cart` y `orders`  
- Upload S3/MinIO  
- Full-text `q`  
- WebSockets, colas, microservicios  

---

*Actualizado para Postgres 18, UUID v7, roles en tabla y DDL vía SQL. Revisar versiones de paquetes al ampliar dependencias.*