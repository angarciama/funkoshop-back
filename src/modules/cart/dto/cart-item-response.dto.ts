import { ApiProperty } from '@nestjs/swagger';

export class CartItemProductDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ description: 'Pesos COP enteros' })
  priceAmount!: number;

  @ApiProperty()
  imageUrl!: string;

  @ApiProperty()
  inStock!: boolean;

  @ApiProperty()
  stockAvailable!: number;
}

export class CartItemResponseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  productId!: string;

  @ApiProperty({ minimum: 1 })
  quantity!: number;

  @ApiProperty({ description: 'priceAmount * quantity (COP)' })
  lineTotalAmount!: number;

  @ApiProperty({ type: CartItemProductDto })
  product!: CartItemProductDto;
}
