import { ApiProperty } from '@nestjs/swagger';
import { AuditFieldsDto } from '../../../common/dto/audit-fields.dto.js';

export class CategoryResponseDto extends AuditFieldsDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'series infantiles' })
  name!: string;

  @ApiProperty({ example: 'series-infantiles' })
  slug!: string;

  @ApiProperty({ example: 'Funko Pop de series animadas para público infantil' })
  description!: string;

  @ApiProperty({ example: true })
  active!: boolean;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
