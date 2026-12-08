import { ApiProperty } from '@nestjs/swagger';
import { AuditFieldsDto } from '../../../common/dto/audit-fields.dto.js';
import { ProductCategorySummaryDto } from './product-category.dto.js';

export class ProductResponseDto extends AuditFieldsDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Avatar maestro del aire' })
  name!: string;

  @ApiProperty()
  description!: string;

  @ApiProperty({ description: 'Pesos COP enteros', example: 35000 })
  priceAmount!: number;

  @ApiProperty({ example: 'https://example.com/products/avatar.png' })
  imageUrl!: string;

  @ApiProperty()
  active!: boolean;

  @ApiProperty({ format: 'uuid' })
  categoryId!: string;

  @ApiProperty({ type: ProductCategorySummaryDto })
  category!: ProductCategorySummaryDto;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
