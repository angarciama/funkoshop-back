import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { ArrayNotEmpty, IsArray, ValidateNested } from 'class-validator';
import { RoleEndpointDto } from './role-endpoint.dto.js';

export class SetRolePermissionsDto {
  @ApiProperty({
    type: RoleEndpointDto,
    isArray: true,
    example: [
      { method: 'GET', path: '/users' },
      { method: 'GET', path: '/users/:id' },
    ],
    description: 'Servicios HTTP asignados al rol (path relativo a /api/v1)',
  })
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => RoleEndpointDto)
  endpoints!: RoleEndpointDto[];
}
