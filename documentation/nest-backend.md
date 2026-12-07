# Guía de implementación — Backend NestJS + PostgreSQL

> **Repositorio:** `funkoshop-back`  
> **Complementa:** [base-project.md](./base-project.md) (producto, dominio, MVP)  
> **Alcance:** proyecto **desde cero**, solo backend, nivel senior.

---

## 1. Decisiones técnicas (cerradas)

| Tema | Decisión | Motivo |
|------|----------|--------|
| Framework | NestJS 11.x (o última estable al crear el repo) | Módulos, DI, ecosistema enterprise |
| Base de datos | PostgreSQL 16+ | ACID, JSON cuando haga falta, ecosistema maduro |
| ORM | **Prisma** | Migraciones, tipos, seeds, DX en greenfield |
| IDs | `UUID` v4 (`@default(uuid())`) | Seguros para exponer en API pública |
| Auth | JWT **access** en v1; refresh en v1.1 | Simplicidad MVP; header `Authorization: Bearer` |
| Password | **argon2** (`argon2` package) | Preferible a bcrypt en proyectos nuevos |
| Moneda | COP; `price_cents` `BigInt` (pesos enteros × 100 no usado — **1 unidad = 1 peso COP entero** en `price_amount`) | Legacy usaba enteros (`35000`); campo `price_amount` `Int` documentado como pesos COP sin decimales |
| API prefix | `/api/v1` | Versionado explícito |
| Docs | Swagger UI `/api/docs` | Contrato vivo |
| Imágenes MVP | `image_url` string (URL externa o placeholder) | Sin multer en v1 |
| Gestor de paquetes | **pnpm** | Lockfile determinista, installs rápidos; obligatorio en este repo |

---

## 2. Bootstrap del repositorio

**Prerrequisitos:** Node.js LTS y **pnpm** (vía Corepack):

```bash
corepack enable
corepack prepare pnpm@latest --activate
pnpm -v
```

Ejecutar en la raíz de `funkoshop-back` (conservar `documentation/`):

```bash
pnpm dlx @nestjs/cli new . --package-manager pnpm --skip-git

# Dependencias de dominio
pnpm add @nestjs/config @nestjs/jwt @nestjs/passport passport passport-jwt
pnpm add @prisma/client argon2 class-validator class-transformer
pnpm add @nestjs/swagger swagger-ui-express helmet @nestjs/throttler

pnpm add -D prisma @types/passport-jwt

pnpm exec prisma init
```

En `package.json`, fijar el gestor (ajustar versión de pnpm al instalar):

```json
{
  "packageManager": "pnpm@9.15.0"
}
```

Commitear **`pnpm-lock.yaml`**; no usar `npm` ni `yarn` en este proyecto (`corepack` respeta `packageManager`).

**Nota:** si `nest new` choca con archivos existentes, crear en carpeta temporal y fusionar, o usar `nest new funkoshop-api` y mover contenido.

---

## 3. Docker Compose (PostgreSQL)

```yaml
# docker-compose.yml (referencia)
services:
  postgres:
    image: postgres:16-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: funkoshop
      POSTGRES_PASSWORD: funkoshop
      POSTGRES_DB: funkoshop
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U funkoshop -d funkoshop"]
      interval: 5s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:
```

`DATABASE_URL=postgresql://funkoshop:funkoshop@localhost:5432/funkoshop?schema=public`

---

## 4. Esquema Prisma (MVP)

```prisma
// prisma/schema.prisma

generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  CUSTOMER
  ADMIN
}

model User {
  id           String   @id @default(uuid())
  email        String   @unique
  username     String   @unique
  fullName     String   @map("full_name")
  passwordHash String   @map("password_hash")
  role         Role     @default(CUSTOMER)
  avatarUrl    String?  @map("avatar_url")
  createdAt    DateTime @default(now()) @map("created_at")
  updatedAt    DateTime @updatedAt @map("updated_at")

  @@map("users")
}

model Category {
  id        String    @id @default(uuid())
  name      String
  slug      String    @unique
  createdAt DateTime  @default(now()) @map("created_at")
  products  Product[]

  @@map("categories")
}

model Product {
  id          String    @id @default(uuid())
  name        String
  description String    @db.Text
  priceAmount Int       @map("price_amount") // pesos COP, enteros
  imageUrl    String    @map("image_url")
  active      Boolean   @default(true)
  deletedAt   DateTime? @map("deleted_at")
  categoryId  String    @map("category_id")
  category    Category  @relation(fields: [categoryId], references: [id])
  createdAt   DateTime  @default(now()) @map("created_at")
  updatedAt   DateTime  @updatedAt @map("updated_at")

  @@index([categoryId])
  @@index([active, deletedAt])
  @@map("products")
}
```

Migración y seed:

```bash
docker compose up -d
pnpm exec prisma migrate dev --name init
pnpm exec prisma db seed
```

---

## 5. Seed (`prisma/seed.ts`)

Contenido mínimo:

1. **Categorías** (slugs del base-project): `series-infantiles`, `series-adultos`, `peliculas`.
2. **Usuario ADMIN** desde env: `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` (hash argon2).
3. *(Opcional)* 2–3 productos de ejemplo con `image_url` placeholder.

`package.json`:

```json
{
  "prisma": {
    "seed": "ts-node --compiler-options {\"module\":\"CommonJS\"} prisma/seed.ts"
  }
}
```

---

## 6. Estructura `src/` (módulos Nest)

```
src/
  main.ts
  app.module.ts
  config/
    configuration.ts
    env.validation.ts          # Joi o class-validator
  prisma/
    prisma.module.ts
    prisma.service.ts
  common/
    decorators/
      roles.decorator.ts
      current-user.decorator.ts
    guards/
      jwt-auth.guard.ts
      roles.guard.ts
    filters/
      http-exception.filter.ts
    dto/
      pagination-query.dto.ts
    interceptors/
      logging.interceptor.ts   # opcional: request id
  modules/
    health/
      health.module.ts
      health.controller.ts     # GET /health, GET /ready
    auth/
      auth.module.ts
      auth.controller.ts
      auth.service.ts
      dto/
      strategies/
        jwt.strategy.ts
    users/
      users.module.ts
      users.controller.ts
      users.service.ts
      dto/
    categories/
      categories.module.ts
      categories.controller.ts
      categories.service.ts
    products/
      products.module.ts
      products.controller.ts
      products.service.ts
      dto/
```

### 6.1 `main.ts` (checklist)

- `app.setGlobalPrefix('api/v1')`
- `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`
- `SwaggerModule` título "Funkoshop API"
- `helmet()`
- CORS: split `CORS_ORIGINS` desde config
- `ThrottlerModule` en `auth` routes (register/login)

### 6.2 Auth

| Endpoint | Lógica |
|----------|--------|
| `POST /auth/register` | Rol fijo `CUSTOMER`; hash argon2; conflicto 409 si email/username existe |
| `POST /auth/login` | Comparar argon2; payload JWT `{ sub: userId, role }` |

No exponer `POST /auth/register` con rol ADMIN.

### 6.3 Users

| Endpoint | Guard |
|----------|-------|
| `GET /users/me` | JWT |
| `PATCH /users/me` | JWT |
| `GET /users` | JWT + `@Roles(Role.ADMIN)` |
| `GET /users/:id` | JWT + ADMIN |

Respuesta usuario: DTO sin `passwordHash`.

### 6.4 Categories

| Endpoint | Guard |
|----------|-------|
| `GET /categories` | público |

Alta de categorías: solo ADMIN si se implementa `POST`; MVP puede vivir solo en seed.

### 6.5 Products

| Endpoint | Guard |
|----------|-------|
| `GET /products` | público; query `page`, `limit`, `categorySlug`; excluir `deletedAt != null` |
| `GET /products/:id` | público |
| `POST /products` | ADMIN |
| `PATCH /products/:id` | ADMIN |
| `DELETE /products/:id` | ADMIN → set `deletedAt` (soft delete) |

---

## 7. JWT

Variables:

- `JWT_SECRET` (min 32 chars en prod)
- `JWT_ACCESS_EXPIRES_IN=15m`

Strategy: extraer `sub` y `role`; `CurrentUser` decorator para controllers.

---

## 8. Paginación estándar

Query DTO: `page` (default 1), `limit` (default 20, max 100).

Respuesta:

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
| Unit | `AuthService` (hash/verify), `ProductsService` (soft delete) |
| E2E | `register` → `login` → admin seed login → `POST /products` → `GET /products` público → `403` customer en POST |

E2E: base de datos de prueba (Docker o `DATABASE_URL` test); `beforeEach` truncate o `prisma migrate reset --force` en CI.

```bash
pnpm test
pnpm test:e2e
```

---

## 10. Scripts `package.json` recomendados

```json
{
  "scripts": {
    "start": "nest start",
    "start:dev": "nest start --watch",
    "build": "nest build",
    "lint": "biome check ./src ./test",
    "lint:ci": "biome ci ./src ./test",
    "test": "jest",
    "test:e2e": "jest --config ./test/jest-e2e.json",
    "prisma:generate": "prisma generate",
    "prisma:migrate": "prisma migrate dev",
    "prisma:seed": "prisma db seed",
    "db:up": "docker compose up -d",
    "db:down": "docker compose down"
  }
}
```

---

## 11. CI (GitLab / GitHub — referencia)

Pipeline mínimo senior:

1. `corepack enable` y `pnpm install --frozen-lockfile`
2. `pnpm lint:ci`
3. Servicio `postgres` en job
4. `pnpm exec prisma migrate deploy`
5. `pnpm test` + `pnpm test:e2e`

---

## 12. Seguridad (checklist)

- [ ] Secrets solo en env / CI variables
- [ ] Rate limit en login y register
- [ ] Validación estricta en DTOs
- [ ] No loguear passwords ni tokens
- [ ] ADMIN solo por seed en dev; en prod proceso manual o IaC
- [ ] Soft delete productos; no borrado físico en MVP

---

## 13. Orden de implementación

1. Docker + Prisma schema + migrate + seed  
2. `PrismaModule`, `HealthModule`  
3. `ConfigModule` + validación env  
4. `AuthModule` + JWT + register/login  
5. `UsersModule` (`/me`, list admin)  
6. `CategoriesModule` + `ProductsModule`  
7. Swagger + exception filter  
8. E2E + README  

Alineado con fases 0–4 de [base-project.md](./base-project.md#11-roadmap-sugerido).

---

## 14. Fuera de alcance v1

- Refresh tokens y cookies httpOnly  
- Módulos `cart` y `orders`  
- Upload a S3/MinIO  
- Full-text search (`q`)  
- WebSockets, colas, microservicios  

---

*Documento listo para ejecutar el scaffold en Agent mode o manualmente. Actualizar versiones de paquetes al momento del `pnpm install`.*