import { ApiProperty } from '@nestjs/swagger';

export class ProductCategorySummaryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'series-infantiles' })
  slug!: string;

  @ApiProperty({ example: 'series infantiles' })
  name!: string;
}
