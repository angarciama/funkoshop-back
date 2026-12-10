import { ApiProperty } from '@nestjs/swagger';
import { InventoryMovementResponseDto } from './inventory-movement-response.dto.js';

class PaginationMetaDto {
  @ApiProperty()
  page!: number;

  @ApiProperty()
  limit!: number;

  @ApiProperty()
  total!: number;

  @ApiProperty()
  totalPages!: number;
}

export class PaginatedInventoryMovementsResponseDto {
  @ApiProperty({ type: [InventoryMovementResponseDto] })
  data!: InventoryMovementResponseDto[];

  @ApiProperty({ type: PaginationMetaDto })
  meta!: PaginationMetaDto;
}
