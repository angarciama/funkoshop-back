import { ApiProperty } from '@nestjs/swagger';

export class RoleResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ example: 'admin' })
  code!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  description!: string;

  @ApiProperty()
  active!: boolean;

  @ApiProperty()
  deleted!: boolean;

  @ApiProperty({
    example: [{ method: 'GET', path: '/users' }],
    description: 'Endpoints asignados (path bajo /api/v1)',
  })
  endpoints!: { method: string; path: string }[];

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty({ nullable: true, type: Date })
  updatedAt!: Date | null;

  @ApiProperty({ nullable: true, type: Date })
  deletedAt!: Date | null;
}
