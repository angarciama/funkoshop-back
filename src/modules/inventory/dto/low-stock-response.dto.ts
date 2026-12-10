import { ApiProperty } from '@nestjs/swagger';
import { LowStockProductDto } from './low-stock-product.dto.js';

export class LowStockResponseDto {
  @ApiProperty({ type: [LowStockProductDto] })
  data!: LowStockProductDto[];
}
