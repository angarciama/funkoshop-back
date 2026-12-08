-- =============================================================================
-- Funkoshop — reset public + esquema MVP
-- IDs: UUID v7 (PostgreSQL 18: uuidv7())
-- Roles: tabla roles + users.role_id FK
-- =============================================================================

DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO funkoshop;
GRANT ALL ON SCHEMA public TO public;

-- -----------------------------------------------------------------------------
-- Roles (PK UUID v7; catálogo por code)
-- -----------------------------------------------------------------------------
CREATE TABLE roles (
  id         UUID PRIMARY KEY DEFAULT uuidv7(),
  code       TEXT NOT NULL UNIQUE,
  name       TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO roles (code, name) VALUES
  ('customer', 'Cliente'),
  ('admin',    'Administrador'),
  ('operator', 'Operador');

-- -----------------------------------------------------------------------------
-- Usuarios (un rol por usuario)
-- -----------------------------------------------------------------------------
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT uuidv7(),
  email         TEXT NOT NULL UNIQUE,
  username      TEXT NOT NULL UNIQUE,
  full_name     TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role_id       UUID NOT NULL REFERENCES roles (id) ON DELETE RESTRICT,
  avatar_url    TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX users_role_id_idx ON users (role_id);

-- -----------------------------------------------------------------------------
-- Categorías y productos
-- -----------------------------------------------------------------------------
CREATE TABLE categories (
  id         UUID PRIMARY KEY DEFAULT uuidv7(),
  name       TEXT NOT NULL,
  slug       TEXT NOT NULL UNIQUE,
  active     BOOLEAN NOT NULL DEFAULT true,
  deleted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX categories_active_deleted_at_idx ON categories (active, deleted_at);

CREATE TABLE products (
  id           UUID PRIMARY KEY DEFAULT uuidv7(),
  name         TEXT NOT NULL,
  description  TEXT NOT NULL,
  price_amount INTEGER NOT NULL CHECK (price_amount > 0),
  image_url    TEXT NOT NULL,
  active       BOOLEAN NOT NULL DEFAULT true,
  deleted_at   TIMESTAMPTZ,
  category_id  UUID NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX products_category_id_idx ON products (category_id);
CREATE INDEX products_active_deleted_at_idx ON products (active, deleted_at);

-- -----------------------------------------------------------------------------
-- Datos iniciales de catálogo
-- -----------------------------------------------------------------------------
INSERT INTO categories (name, slug) VALUES
  ('series infantiles', 'series-infantiles'),
  ('series adultos', 'series-adultos'),
  ('peliculas', 'peliculas');

INSERT INTO products (name, description, price_amount, image_url, category_id)
SELECT
  'Avatar maestro del aire',
  'Personaje FunkoPop de la serie Avatar',
  35000,
  'https://example.com/products/avatar.png',
  c.id
FROM categories c
WHERE c.slug = 'series-infantiles';

-- -----------------------------------------------------------------------------
-- Administrador (desarrollo)
-- Email: admin@funkoshop.local  |  Username: admin  |  Password: ChangeMe123!
-- Hash bcrypt (pgcrypto). La API debe verificar bcrypt para este usuario o
-- reemplazar el admin por seed TS con argon2 al implementar AuthModule.
-- -----------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO users (email, username, full_name, password_hash, role_id)
SELECT
  'admin@funkoshop.local',
  'admin',
  'Administrador',
  crypt('ChangeMe123!', gen_salt('bf', 10)),
  r.id
FROM roles r
WHERE r.code = 'admin';

-- -----------------------------------------------------------------------------
-- Comprobaciones rápidas (opcional)
-- -----------------------------------------------------------------------------
-- SELECT id, code FROM roles ORDER BY code;
-- SELECT u.email, u.username, r.code AS role FROM users u JOIN roles r ON r.id = u.role_id;