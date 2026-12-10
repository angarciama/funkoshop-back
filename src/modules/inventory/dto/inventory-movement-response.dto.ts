import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { INVENTORY_MOVEMENT_TYPES } from '../inventory.constants.js';

export class InventoryMovementResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  productId!: string;

  @ApiProperty({ enum: INVENTORY_MOVEMENT_TYPES })
  movementType!: string;

  @ApiProperty({ description: 'Cambio de unidades (positivo entra, negativo sale)' })
  quantityDelta!: number;

  @ApiPropertyOptional()
  referenceType!: string | null;

  @ApiPropertyOptional({ format: 'uuid' })
  referenceId!: string | null;

  @ApiProperty()
  note!: string;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty({ format: 'uuid' })
  createdById!: string;
}
