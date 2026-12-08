import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsUrl, MaxLength, MinLength, ValidateIf } from 'class-validator';

export class UpdateUserMeDto {
  @ApiPropertyOptional({ example: 'Alice Actualizada' })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  fullName?: string;

  @ApiPropertyOptional({ nullable: true, example: 'https://example.com/avatar.png' })
  @IsOptional()
  @ValidateIf((_object, value) => value !== null)
  @IsUrl()
  avatarUrl?: string | null;
}
