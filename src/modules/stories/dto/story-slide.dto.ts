import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

const urlOptions = { require_tld: false };

export class StoryTextOverlayDto {
  @ApiProperty({ example: 'Günaydın!' })
  @IsString()
  @MaxLength(500)
  text!: string;

  @ApiProperty({ example: '#FFFFFF' })
  @IsString()
  @MaxLength(32)
  color!: string;

  @ApiProperty({ example: 0.5, description: 'Horizontal position, 0..1' })
  @IsNumber()
  xNorm!: number;

  @ApiProperty({ example: 0.3, description: 'Vertical position, 0..1' })
  @IsNumber()
  yNorm!: number;

  @ApiProperty({ example: 1 })
  @IsNumber()
  scale!: number;

  @ApiProperty({ example: 0, description: 'Rotation in radians' })
  @IsNumber()
  rotation!: number;
}

export class StoryStickerDto {
  @ApiProperty({ example: 'https://gifello.app/uploads/stickers/heart.png' })
  @IsUrl(urlOptions)
  @MaxLength(2048)
  imageUrl!: string;

  @ApiProperty({ example: 0.7 })
  @IsNumber()
  xNorm!: number;

  @ApiProperty({ example: 0.6 })
  @IsNumber()
  yNorm!: number;

  @ApiProperty({ example: 1.2 })
  @IsNumber()
  scale!: number;

  @ApiProperty({ example: 0.1 })
  @IsNumber()
  rotation!: number;
}

export class StorySlideDto {
  @ApiProperty({
    example: 'https://gifello.app/uploads/stories/2026/12/1-abc.jpg',
    description: 'Upload with POST /v1/media/upload (purpose=STORY) first.',
  })
  @IsUrl(urlOptions)
  @MaxLength(2048)
  mediaUrl!: string;

  @ApiProperty({ example: true })
  @IsBoolean()
  isPhoto!: boolean;

  @ApiPropertyOptional({ example: null })
  @IsOptional()
  @IsUrl(urlOptions)
  @MaxLength(2048)
  thumbnailUrl?: string;

  @ApiPropertyOptional({ example: 15000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  durationMs?: number;

  @ApiPropertyOptional({ type: [StoryTextOverlayDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => StoryTextOverlayDto)
  texts?: StoryTextOverlayDto[];

  @ApiPropertyOptional({ type: [StoryStickerDto] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @ValidateNested({ each: true })
  @Type(() => StoryStickerDto)
  stickers?: StoryStickerDto[];

  @ApiPropertyOptional({ example: 'Summer Vibes' })
  @IsOptional()
  @IsString()
  @MaxLength(191)
  songTitle?: string;

  @ApiPropertyOptional({ example: 'https://cdn.example.com/preview.m4a' })
  @IsOptional()
  @IsUrl(urlOptions)
  @MaxLength(2048)
  songPreviewUrl?: string;

  @ApiPropertyOptional({ example: 12000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  songStartMs?: number;

  @ApiPropertyOptional({ example: 27000 })
  @IsOptional()
  @IsInt()
  @Min(0)
  songEndMs?: number;
}
