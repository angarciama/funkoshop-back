import { ApiProperty } from '@nestjs/swagger';
import { CartItemResponseDto } from './cart-item-response.dto.js';

export class CartResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ type: [CartItemResponseDto] })
  items!: CartItemResponseDto[];

  @ApiProperty({ description: 'Suma de lineTotalAmount (COP)' })
  subtotalAmount!: number;

  @ApiProperty()
  itemCount!: number;

  @ApiProperty()
  updatedAt!: Date | null;
}
