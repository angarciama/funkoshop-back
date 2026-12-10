import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateInventoryAdjustmentDto {
  @ApiProperty({
    description: 'Delta sobre quantity_on_hand (negativo reduce stock)',
    example: -2,
  })
  @IsInt()
  quantityDelta!: number;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
