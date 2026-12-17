import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { StorySlideDto } from '../../stories/dto/story-slide.dto';

export class CreateHighlightDto {
  @ApiProperty({ example: 'Tatil' })
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  name!: string;

  @ApiPropertyOptional({
    example: 'https://gifello.app/uploads/stories/2026/12/1-abc.jpg',
    description: 'Defaults to the first slide image.',
  })
  @IsOptional()
  @IsUrl({ require_tld: false })
  @MaxLength(2048)
  coverUrl?: string;

  @ApiPropertyOptional({
    type: [Number],
    example: [10, 11],
    description:
      'Copy slides from my stories (ids from /v1/stories/me/archive).',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsInt({ each: true })
  @Min(1, { each: true })
  storySlideIds?: number[];

  @ApiPropertyOptional({
    type: [StorySlideDto],
    description: 'Or send slides directly (same fields as story slides).',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => StorySlideDto)
  slides?: StorySlideDto[];
}

export class UpdateHighlightDto {
  @ApiPropertyOptional({ example: 'Yaz 2026' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  name?: string;

  @ApiPropertyOptional({
    example: 'https://gifello.app/uploads/stories/2026/12/1-def.jpg',
    description: 'Empty string resets the cover to the first slide.',
  })
  @IsOptional()
  @ValidateIf((dto: UpdateHighlightDto) => dto.coverUrl !== '')
  @IsUrl({ require_tld: false })
  @MaxLength(2048)
  coverUrl?: string;

  @ApiPropertyOptional({
    type: [StorySlideDto],
    description: 'Replaces every slide of the highlight.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => StorySlideDto)
  slides?: StorySlideDto[];

  @ApiPropertyOptional({
    type: [Number],
    description: 'Append slides copied from my stories.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsInt({ each: true })
  @Min(1, { each: true })
  addStorySlideIds?: number[];

  @ApiPropertyOptional({
    type: [Number],
    description: 'Remove these highlight slide ids.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(100)
  @IsInt({ each: true })
  @Min(1, { each: true })
  removeSlideIds?: number[];
}
