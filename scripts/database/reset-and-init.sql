-- =============================================================================
-- Funkoshop — reset public + esquema MVP
-- IDs: UUID v7 (PostgreSQL 18: uuidv7())
-- active / deleted (+ deleted_at): estado y baja lógica.
-- Auditoría al final de cada tabla:
--   active, deleted, created_at, created_by_id, updated_at, updated_by_id,
--   deleted_at, deleted_by_id
-- updated_at / updated_by_id: NULL hasta la primera actualización.
-- =============================================================================

DROP SCHEMA public CASCADE;
CREATE SCHEMA public;
GRANT ALL ON SCHEMA public TO funkoshop;
GRANT ALL ON SCHEMA public TO public;

-- -----------------------------------------------------------------------------
-- Roles y usuarios (FKs diferidas para bootstrap admin ↔ roles)
-- -----------------------------------------------------------------------------
CREATE TABLE roles (
  id          UUID PRIMARY KEY DEFAULT uuidv7(),
  code        TEXT NOT NULL UNIQUE,
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  active      BOOLEAN NOT NULL DEFAULT true,
  deleted     BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id UUID NOT NULL,
  updated_at  TIMESTAMPTZ,
  updated_by_id UUID,
  deleted_at  TIMESTAMPTZ,
  deleted_by_id UUID,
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
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id UUID NOT NULL,
  updated_at    TIMESTAMPTZ,
  updated_by_id UUID,
  deleted_at    TIMESTAMPTZ,
  deleted_by_id UUID,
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
-- Permisos (catálogo del sistema; sin auditoría)
-- -----------------------------------------------------------------------------
CREATE TABLE permissions (
  id          UUID PRIMARY KEY DEFAULT uuidv7(),
  method      TEXT NOT NULL,
  path        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  CONSTRAINT permissions_method_path_uq UNIQUE (method, path)
);

CREATE TABLE role_permissions (
  role_id       UUID NOT NULL REFERENCES roles (id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions (id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

INSERT INTO permissions (method, path, description)
VALUES
  ('POST', '/auth/register', 'Registro de cliente'),
  ('POST', '/auth/login', 'Inicio de sesión'),
  ('GET', '/health', 'Liveness (sin prefijo api/v1)'),
  ('GET', '/ready', 'Readiness (sin prefijo api/v1)'),
  ('GET', '/users/me', 'Perfil del usuario autenticado'),
  ('PATCH', '/users/me', 'Actualizar perfil propio'),
  ('GET', '/users', 'Listar usuarios (admin)'),
  ('GET', '/users/:id', 'Detalle de usuario (admin)'),
  ('POST', '/users/:id/enable', 'Habilitar usuario'),
  ('POST', '/users/:id/disable', 'Deshabilitar usuario'),
  ('DELETE', '/users/:id', 'Baja lógica de usuario'),
  ('GET', '/permissions', 'Catálogo de servicios/endpoints'),
  ('GET', '/roles', 'Listar roles'),
  ('GET', '/roles/:id', 'Detalle de rol'),
  ('POST', '/roles', 'Crear rol'),
  ('PATCH', '/roles/:id', 'Actualizar rol'),
  ('PUT', '/roles/:id/permissions', 'Asignar endpoints a un rol'),
  ('POST', '/roles/:id/enable', 'Habilitar rol'),
  ('POST', '/roles/:id/disable', 'Deshabilitar rol'),
  ('DELETE', '/roles/:id', 'Baja lógica de rol'),
  ('GET', '/categories', 'Listar categorías'),
  ('GET', '/categories/by-slug/:slug', 'Categoría por slug'),
  ('GET', '/categories/:id', 'Detalle de categoría'),
  ('POST', '/categories', 'Crear categoría'),
  ('PATCH', '/categories/:id', 'Actualizar categoría'),
  ('POST', '/categories/:id/enable', 'Habilitar categoría'),
  ('POST', '/categories/:id/disable', 'Deshabilitar categoría'),
  ('DELETE', '/categories/:id', 'Baja lógica de categoría'),
  ('GET', '/products', 'Listar productos'),
  ('GET', '/products/:id', 'Detalle de producto'),
  ('POST', '/products', 'Crear producto'),
  ('PATCH', '/products/:id', 'Actualizar producto'),
  ('POST', '/products/:id/enable', 'Habilitar producto'),
  ('POST', '/products/:id/disable', 'Deshabilitar producto'),
  ('DELETE', '/products/:id', 'Baja lógica de producto'),
  ('GET', '/inventory/products/:productId', 'Stock de un producto (admin)'),
  ('GET', '/inventory/movements', 'Historial de movimientos de inventario'),
  ('GET', '/inventory/low-stock', 'Productos bajo umbral de stock'),
  ('POST', '/inventory/products/:productId/adjustments', 'Ajuste manual de inventario'),
  ('POST', '/inventory/products/:productId/receipts', 'Entrada de mercancía'),
  ('GET', '/cart/me', 'Carrito del usuario autenticado'),
  ('POST', '/cart/me/items', 'Añadir o incrementar ítem en carrito'),
  ('PATCH', '/cart/me/items/:productId', 'Actualizar cantidad de un ítem'),
  ('DELETE', '/cart/me/items/:productId', 'Quitar ítem del carrito'),
  ('DELETE', '/cart/me', 'Vaciar carrito');

-- -----------------------------------------------------------------------------
-- Categorías y productos
-- -----------------------------------------------------------------------------
CREATE TABLE categories (
  id          UUID PRIMARY KEY DEFAULT uuidv7(),
  name        TEXT NOT NULL,
  slug        TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  active      BOOLEAN NOT NULL DEFAULT true,
  deleted     BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  updated_at  TIMESTAMPTZ,
  updated_by_id UUID REFERENCES users (id) ON DELETE SET NULL,
  deleted_at  TIMESTAMPTZ,
  deleted_by_id UUID REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT categories_deleted_active_ck CHECK (NOT deleted OR NOT active),
  CONSTRAINT categories_deleted_at_ck CHECK (NOT deleted OR deleted_at IS NOT NULL)
);

CREATE INDEX categories_active_deleted_idx ON categories (active, deleted);

CREATE TABLE products (
  id           UUID PRIMARY KEY DEFAULT uuidv7(),
  name         TEXT NOT NULL,
  description  TEXT NOT NULL,
  price_amount INTEGER NOT NULL CHECK (price_amount > 0),
  image_url    TEXT NOT NULL,
  category_id  UUID NOT NULL REFERENCES categories (id) ON DELETE RESTRICT,
  active       BOOLEAN NOT NULL DEFAULT true,
  deleted      BOOLEAN NOT NULL DEFAULT false,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  updated_at   TIMESTAMPTZ,
  updated_by_id UUID REFERENCES users (id) ON DELETE SET NULL,
  deleted_at   TIMESTAMPTZ,
  deleted_by_id UUID REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT products_deleted_active_ck CHECK (NOT deleted OR NOT active),
  CONSTRAINT products_deleted_at_ck CHECK (NOT deleted OR deleted_at IS NOT NULL)
);

CREATE INDEX products_category_id_idx ON products (category_id);
CREATE INDEX products_active_deleted_idx ON products (active, deleted);

-- -----------------------------------------------------------------------------
-- Inventario (1:1 producto; movimientos append-only)
-- -----------------------------------------------------------------------------
CREATE TABLE product_inventory (
  product_id          UUID PRIMARY KEY REFERENCES products (id) ON DELETE RESTRICT,
  quantity_on_hand    INTEGER NOT NULL DEFAULT 0 CHECK (quantity_on_hand >= 0),
  quantity_reserved   INTEGER NOT NULL DEFAULT 0 CHECK (quantity_reserved >= 0),
  quantity_available  INTEGER GENERATED ALWAYS AS (quantity_on_hand - quantity_reserved) STORED,
  low_stock_threshold INTEGER CHECK (low_stock_threshold IS NULL OR low_stock_threshold >= 0),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id       UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  updated_at          TIMESTAMPTZ,
  updated_by_id       UUID REFERENCES users (id) ON DELETE SET NULL,
  CONSTRAINT product_inventory_reserved_ck CHECK (quantity_reserved <= quantity_on_hand),
  CONSTRAINT product_inventory_available_ck CHECK (quantity_available >= 0)
);

CREATE INDEX product_inventory_available_idx ON product_inventory (quantity_available);

CREATE TABLE inventory_movements (
  id             UUID PRIMARY KEY DEFAULT uuidv7(),
  product_id     UUID NOT NULL REFERENCES products (id) ON DELETE RESTRICT,
  movement_type  TEXT NOT NULL,
  quantity_delta INTEGER NOT NULL CHECK (quantity_delta <> 0),
  reference_type TEXT,
  reference_id   UUID,
  note           TEXT NOT NULL DEFAULT '',
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_by_id  UUID NOT NULL REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT inventory_movements_type_ck CHECK (
    movement_type IN ('receipt', 'adjustment', 'reserve', 'release', 'sale')
  )
);

CREATE INDEX inventory_movements_product_id_idx ON inventory_movements (product_id);
CREATE INDEX inventory_movements_created_at_idx ON inventory_movements (created_at DESC);

-- -----------------------------------------------------------------------------
-- Carrito (un carrito por usuario)
-- -----------------------------------------------------------------------------
CREATE TABLE carts (
  id         UUID PRIMARY KEY DEFAULT uuidv7(),
  user_id    UUID NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ
);

CREATE TABLE cart_items (
  id         UUID PRIMARY KEY DEFAULT uuidv7(),
  cart_id    UUID NOT NULL REFERENCES carts (id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES products (id) ON DELETE RESTRICT,
  quantity   INTEGER NOT NULL CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ,
  CONSTRAINT cart_items_cart_product_uq UNIQUE (cart_id, product_id)
);

CREATE INDEX cart_items_cart_id_idx ON cart_items (cart_id);
CREATE INDEX cart_items_product_id_idx ON cart_items (product_id);

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- Bootstrap: admin (creador de roles y de sí mismo)
-- -----------------------------------------------------------------------------
BEGIN;
SET CONSTRAINTS ALL DEFERRED;

DO $$
DECLARE
  admin_id      UUID := uuidv7();
  role_customer UUID := uuidv7();
  role_admin    UUID := uuidv7();
  role_operator UUID := uuidv7();
BEGIN
  INSERT INTO roles (id, code, name, description, created_by_id)
  VALUES
    (role_customer, 'customer', 'Cliente', 'Usuario de tienda: compra y gestiona su perfil', admin_id),
    (
      role_admin,
      'admin',
      'Administrador',
      'Gestiona catálogo, usuarios y operaciones del panel',
      admin_id
    ),
    (
      role_operator,
      'operator',
      'Operador',
      'Soporte operativo (reservado para flujos futuros)',
      admin_id
    );

  INSERT INTO users (
    id,
    email,
    username,
    full_name,
    password_hash,
    role_id,
    created_by_id
  )
  VALUES (
    admin_id,
    'admin@funkoshop.local',
    'admin',
    'Administrador',
    crypt('ChangeMe123!', gen_salt('bf', 10)),
    role_admin,
    admin_id
  );
END $$;

COMMIT;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.code = 'admin';

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON (
  (p.method = 'POST' AND p.path IN ('/auth/login', '/auth/register'))
  OR (p.method = 'GET' AND p.path IN ('/users/me', '/cart/me'))
  OR (p.method = 'PATCH' AND p.path IN ('/users/me', '/cart/me/items/:productId'))
  OR (p.method = 'POST' AND p.path = '/cart/me/items')
  OR (p.method = 'DELETE' AND p.path IN ('/cart/me', '/cart/me/items/:productId'))
)
WHERE r.code = 'customer';

-- -----------------------------------------------------------------------------
-- Usuarios semilla adicionales (desarrollo) — Password: ChangeMe123!
-- -----------------------------------------------------------------------------
INSERT INTO users (email, username, full_name, password_hash, role_id, created_by_id)
SELECT
  v.email,
  v.username,
  v.full_name,
  crypt('ChangeMe123!', gen_salt('bf', 10)),
  r.id,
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
INSERT INTO categories (name, slug, description, created_by_id)
SELECT
  v.name,
  v.slug,
  v.description,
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

INSERT INTO products (name, description, price_amount, image_url, category_id, created_by_id)
SELECT
  v.name,
  v.description,
  v.price_amount,
  v.image_url,
  c.id,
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

INSERT INTO product_inventory (product_id, quantity_on_hand, low_stock_threshold, created_by_id)
SELECT
  p.id,
  v.quantity_on_hand,
  v.low_stock_threshold,
  a.id
FROM (
  VALUES
    ('Avatar maestro del aire', 25, 5),
    ('Wall-e', 12, 3),
    ('Deadpool', 0, 2),
    ('Stitch', 8, 2),
    ('Iron Man', 40, 10)
) AS v(product_name, quantity_on_hand, low_stock_threshold)
JOIN products p ON p.name = v.product_name
CROSS JOIN users a
WHERE a.email = 'admin@funkoshop.local';

INSERT INTO inventory_movements (product_id, movement_type, quantity_delta, reference_type, note, created_by_id)
SELECT
  pi.product_id,
  'receipt',
  pi.quantity_on_hand,
  'manual',
  'Stock inicial semilla',
  pi.created_by_id
FROM product_inventory pi
WHERE pi.quantity_on_hand > 0;