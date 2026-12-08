import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Metadatos de auditoría (actor = users.id). */
export class AuditFieldsDto {
  @ApiProperty({ format: 'uuid' })
  createdById!: string;

  @ApiPropertyOptional({ nullable: true })
  updatedAt?: Date | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  updatedById?: string | null;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  deletedById?: string | null;

  @ApiPropertyOptional({ nullable: true })
  deletedAt?: Date | null;
}
