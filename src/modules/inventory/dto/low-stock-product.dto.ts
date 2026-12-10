import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class LowStockProductDto {
  @ApiProperty({ format: 'uuid' })
  productId!: string;

  @ApiProperty()
  productName!: string;

  @ApiProperty()
  quantityOnHand!: number;

  @ApiProperty()
  quantityAvailable!: number;

  @ApiPropertyOptional()
  lowStockThreshold!: number | null;
}
