import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ProductInventoryResponseDto {
  @ApiProperty({ format: 'uuid' })
  productId!: string;

  @ApiProperty({ example: 25 })
  quantityOnHand!: number;

  @ApiProperty({ example: 0 })
  quantityReserved!: number;

  @ApiProperty({
    description: 'Unidades disponibles para venta (on hand − reservado)',
    example: 25,
  })
  quantityAvailable!: number;

  @ApiPropertyOptional({ example: 5 })
  lowStockThreshold!: number | null;
}
