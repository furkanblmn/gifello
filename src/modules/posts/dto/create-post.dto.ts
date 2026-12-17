import { ApiPropertyOptional } from '@nestjs/swagger';
import { PostType, PostVisibility } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  Matches,
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { CreatePostMediaDto } from './create-post-media.dto';

export class CreatePostDto {
  @ApiPropertyOptional({
    enum: PostType,
    default: PostType.STANDARD,
    example: PostType.STANDARD,
  })
  @IsOptional()
  @IsEnum(PostType)
  type?: PostType;

  @ApiPropertyOptional({
    example: 'Bugun ofiste olanlari anlatsam olay olur. #ofis',
    description:
      'Required for gossip cauldron posts. Optional for standard/video posts that include media. #hashtags in the caption are added to tags.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  caption?: string;

  @ApiPropertyOptional({
    type: [String],
    example: ['yaz', 'tatil'],
    description:
      'Hashtags without "#". Merged with hashtags found in the caption.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(100, { each: true })
  @Matches(/^#?[\p{L}\p{N}_]+$/u, {
    each: true,
    message: 'Tags may contain letters, numbers and underscores only.',
  })
  tags?: string[];

  @ApiPropertyOptional({
    example: 'Summer Vibes',
    description: 'Video posts: background music title.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(191)
  musicTitle?: string;

  @ApiPropertyOptional({
    example: 'Original audio - alice',
    description: 'Video posts: music source/artist label.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(191)
  musicSource?: string;

  @ApiPropertyOptional({
    enum: PostVisibility,
    default: PostVisibility.PUBLIC,
  })
  @IsOptional()
  @IsEnum(PostVisibility)
  visibility?: PostVisibility;

  @ApiPropertyOptional({
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  commentsDisabled?: boolean;

  @ApiPropertyOptional({
    default: false,
    description:
      'When true, nearby users inside the configured app radius receive a notification.',
  })
  @IsOptional()
  @IsBoolean()
  hasScent?: boolean;

  @ApiPropertyOptional({
    type: [CreatePostMediaDto],
    description:
      'Upload files with POST /v1/media/upload first. Gossip cauldron posts must not include media; VIDEO posts need exactly one VIDEO item.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => CreatePostMediaDto)
  mediaItems?: CreatePostMediaDto[];
}
