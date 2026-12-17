import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateCommentDto {
  @ApiProperty({ example: 'Harika olmuş!' })
  @IsString()
  @MinLength(1)
  @MaxLength(2200)
  text!: string;

  @ApiPropertyOptional({
    example: 12,
    description: 'Reply to this comment (must belong to the same post).',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  parentCommentId?: number;
}
