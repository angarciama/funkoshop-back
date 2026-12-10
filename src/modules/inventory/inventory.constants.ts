export const INVENTORY_MOVEMENT_TYPES = [
  'receipt',
  'adjustment',
  'reserve',
  'release',
  'sale',
] as const;

export type InventoryMovementType = (typeof INVENTORY_MOVEMENT_TYPES)[number];

export const INVENTORY_REFERENCE_MANUAL = 'manual' as const;
export const INVENTORY_REFERENCE_CART = 'cart' as const;
