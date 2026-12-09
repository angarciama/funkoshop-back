# ADR-0001: SQL versionado como fuente del esquema MVP

## Estado

Aceptado.

## Contexto

Proyecto greenfield con PostgreSQL 18, seeds de desarrollo y necesidad de reset reproducible (DBeaver, `psql`, CI futuro).

## Decisión

- El esquema y los datos iniciales viven en `scripts/database/reset-and-init.sql`.
- Prisma se usa como **cliente** y reflejo en `schema.prisma`; no se depende de `prisma migrate` como única fuente en esta fase.

## Consecuencias

- Positivo: DDL explícito, UUID v7 y constraints en SQL nativo.
- Positivo: Un comando recrea entorno local completo.
- Negativo: Cambios de esquema exigen editar SQL y Prisma manualmente hasta adoptar migraciones formales.