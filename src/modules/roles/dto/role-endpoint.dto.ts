import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString, Matches } from 'class-validator';

const HTTP_METHODS = ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'] as const;

export class RoleEndpointDto {
  @ApiProperty({ example: 'GET' })
  @IsIn(HTTP_METHODS)
  method!: (typeof HTTP_METHODS)[number];

  @ApiProperty({ example: '/users' })
  @IsString()
  @Matches(/^\//, { message: 'path must start with /' })
  path!: string;
}
