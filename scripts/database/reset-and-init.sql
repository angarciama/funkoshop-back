-- =============================================================================
-- Funkoshop — reset public + esquema MVP
-- IDs: UUID v7 (PostgreSQL 18: uuidv7())
-- active: habilitar/deshabilitar. deleted + deleted_at: baja lógica (fila permanece).
-- Auditoría: created_by_id NOT NULL; updated_by_id / deleted_by_id → users(id)
-- Regla: si deleted = true entonces active = false (no se puede re-habilitar).
-- =============================================================================

DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO funkoshop;
GRANT ALL ON SCHEMA public TO public;

-- -----------------------------------------------------------------------------
-- Roles y usuarios (FKs diferidas para bootstrap admin ↔ roles)
-- -----------------------------------------------------------------------------
CREATE TABLE roles (
  id            UUID PRIMARY KEY DEFAULT uuidv7(),
  code          TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  description   TEXT NOT NULL DEFAULT '',
  active        BOOLEAN NOT NULL DEFAULT true,
  deleted       BOOLEAN NOT NULL DEFAULT false,
  deleted_at    TIMESTAMPTZ,
  created_by_id UUID NOT NULL,
  updated_by_id UUID,
  deleted_by_id UUID,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT roles_deleted_active_ck CHECK (NOT deleted OR NOT active),
  CONSTRAINT roles_deleted_at_ck CHECK (NOT deleted OR deleted_at IS NOT NULL)
);

CREATE INDEX roles_active_deleted_idx ON roles (active, deleted);

CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT uuidv7(),
  email         TEXT NOT NULL UNIQUE,
  username      TEXT NOT NULL UNIQUE,
  full_name     TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role_id       UUID NOT NULL,
  avatar_url    TEXT,
  active        BOOLEAN NOT NULL DEFAULT true,
  deleted       BOOLEAN NOT NULL DEFAULT false,
  deleted_at    TIMESTAMPTZ,
  created_by_id UUID NOT NULL,
  updated_by_id UUID,
  deleted_by_id UUID,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT users_deleted_active_ck CHECK (NOT deleted OR NOT active),
  CONSTRAINT users_deleted_at_ck CHECK (NOT deleted OR deleted_at IS NOT NULL)
);

CREATE INDEX users_role_id_idx ON users (role_id);
CREATE INDEX users_active_deleted_idx ON users (active, deleted);

ALTER TABLE users
  ADD CONSTRAINT users_role_id_fkey
    FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE RESTRICT
    DEFERRABLE INITIALLY DEFERRED,
  ADD CONSTRAINT users_created_by_id_fkey
    FOREIGN KEY (created_by_id) REFERENCES users (id) ON DELETE RESTRICT
    DEFERRABLE INITIALLY DEFERRED,
  ADD CONSTRAINT users_updated_by_id_fkey
    FOREIGN KEY (updated_by_id) REFERENCES users (id) ON DELETE SET NULL
    DEFERRABLE INITIALLY DEFERRED,
  ADD CONSTRAINT users_deleted_by_id_fkey
    FOREIGN KEY (deleted_by_id) REFERENCES users (id) ON DELETE SET NULL;

ALTER TABLE roles
  ADD CONSTRAINT roles_created_by_id_fkey
    FOREIGN KEY (created_by_id) REFERENCES users (id) ON DELETE RESTRICT
    DEFERRABLE INITIALLY DEFERRED,
  ADD CONSTRAINT roles_updated_by_id_fkey
    FOREIGN KEY (updated_by_id) REFERENCES users (id) ON DELETE SET NULL
    DEFERRABLE INITIALLY DEFERRED,
  ADD CONSTRAINT roles_deleted_by_id_fkey
    FOREIGN KEY (deleted_by_id) REFERENCES users (id) ON DELETE SET NULL;

-- -----------------------------------------------------------------------------
-- Categorías y productos
-- -----------------------------------------------------------------------------
CREATE TABLE categories (
  id            UUID PRIMARY KEY DEFAULT uuidv7(),
  name          TEXT NOT NULL,
  slug          TEXT NOT NULL UNIQUE,
  description   TEXT NOT NULL DEFAULT '',
  active        BOOLEAN NOT NULL DEFAULT true,
  deleted       BOOLEAN NOT NULL DEFAULT false,
  deleted_at    TIMESTAMPTZ,
  created_by_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  updated_by_id UUID REFERENCES users (id) ON DELETE SET NULL,
  deleted_by_id UUID REFERENCES users (id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT categories_deleted_active_ck CHECK (NOT deleted OR NOT active),
  CONSTRAINT categories_deleted_at_ck CHECK (NOT deleted OR deleted_at IS NOT NULL)
);

CREATE INDEX categories_active_deleted_idx ON categories (active, deleted);

CREATE TABLE products (
  id            UUID PRIMARY KEY DEFAULT uuidv7(),
  name          TEXT NOT NULL,
  description   TEXT NOT NULL,
  price_amount  INTEGER NOT NULL CHECK (price_amount > 0),
  image_url     TEXT NOT NULL,
  active        BOOLEAN NOT NULL DEFAULT true,
  deleted       BOOLEAN NOT NULL DEFAULT false,
  deleted_at    TIMESTAMPTZ,
  category_id   UUID NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
  created_by_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  updated_by_id UUID REFERENCES users (id) ON DELETE SET NULL,
  deleted_by_id UUID REFERENCES users (id) ON DELETE SET NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT products_deleted_active_ck CHECK (NOT deleted OR NOT active),
  CONSTRAINT products_deleted_at_ck CHECK (NOT deleted OR deleted_at IS NOT NULL)
);

CREATE INDEX products_category_id_idx ON products (category_id);
CREATE INDEX products_active_deleted_idx ON products (active, deleted);

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- Bootstrap: admin (creador de roles y de sí mismo)
-- -----------------------------------------------------------------------------
BEGIN;
SET CONSTRAINTS ALL DEFERRED;

DO $$
DECLARE
  admin_id        UUID := uuidv7();
  role_customer   UUID := uuidv7();
  role_admin      UUID := uuidv7();
  role_operator   UUID := uuidv7();
BEGIN
  INSERT INTO roles (id, code, name, description, created_by_id, updated_by_id)
  VALUES
    (role_customer, 'customer', 'Cliente', 'Usuario de tienda: compra y gestiona su perfil', admin_id, admin_id),
    (
      role_admin,
      'admin',
      'Administrador',
      'Gestiona catálogo, usuarios y operaciones del panel',
      admin_id,
      admin_id
    ),
    (
      role_operator,
      'operator',
      'Operador',
      'Soporte operativo (reservado para flujos futuros)',
      admin_id,
      admin_id
    );

  INSERT INTO users (
    id,
    email,
    username,
    full_name,
    password_hash,
    role_id,
    created_by_id,
    updated_by_id
  )
  VALUES (
    admin_id,
    'admin@funkoshop.local',
    'admin',
    'Administrador',
    crypt('ChangeMe123!', gen_salt('bf', 10)),
    role_admin,
    admin_id,
    admin_id
  );
END $$;

COMMIT;

-- -----------------------------------------------------------------------------
-- Usuarios semilla adicionales (desarrollo) — Password: ChangeMe123!
-- -----------------------------------------------------------------------------
INSERT INTO users (email, username, full_name, password_hash, role_id, created_by_id, updated_by_id)
SELECT
  v.email,
  v.username,
  v.full_name,
  crypt('ChangeMe123!', gen_salt('bf', 10)),
  r.id,
  a.id,
  a.id
FROM (
  VALUES
    ('customer@funkoshop.local', 'customer', 'Cliente Demo', 'customer'),
    ('operator@funkoshop.local', 'operator', 'Operador Demo', 'operator')
) AS v(email, username, full_name, role_code)
JOIN roles r ON r.code = v.role_code
CROSS JOIN users a
WHERE a.email = 'admin@funkoshop.local';

-- -----------------------------------------------------------------------------
-- Catálogo semilla
-- -----------------------------------------------------------------------------
INSERT INTO categories (name, slug, description, created_by_id, updated_by_id)
SELECT
  v.name,
  v.slug,
  v.description,
  a.id,
  a.id
FROM (
  VALUES
    (
      'series infantiles',
      'series-infantiles',
      'Funko Pop de series animadas para público infantil'
    ),
    (
      'series adultos',
      'series-adultos',
      'Funko Pop de series dirigidas a público adulto'
    ),
    ('peliculas', 'peliculas', 'Personajes de películas')
) AS v(name, slug, description)
CROSS JOIN users a
WHERE a.email = 'admin@funkoshop.local';

INSERT INTO products (name, description, price_amount, image_url, category_id, created_by_id, updated_by_id)
SELECT
  v.name,
  v.description,
  v.price_amount,
  v.image_url,
  c.id,
  a.id,
  a.id
FROM (
  VALUES
    (
      'Avatar maestro del aire',
      'Personaje Funko Pop de la serie Avatar',
      35000,
      'https://example.com/products/avatar.png',
      'series-infantiles'
    ),
    (
      'Wall-e',
      'Funko Pop de la película Wall-e',
      32000,
      'https://example.com/products/walle.png',
      'peliculas'
    ),
    (
      'Deadpool',
      'Funko Pop Marvel Deadpool',
      45000,
      'https://example.com/products/deadpool.png',
      'series-adultos'
    ),
    (
      'Stitch',
      'Funko Pop Disney Stitch',
      38000,
      'https://example.com/products/stitch.png',
      'series-infantiles'
    ),
    (
      'Iron Man',
      'Funko Pop Marvel Iron Man',
      52000,
      'https://example.com/products/ironman.png',
      'peliculas'
    )
) AS v(name, description, price_amount, image_url, category_slug)
JOIN categories c ON c.slug = v.category_slug
CROSS JOIN users a
WHERE a.email = 'admin@funkoshop.local';