// Swagger response contracts. Mirrors what the service returns.
import { ApiProperty } from '@nestjs/swagger';

export class StoryTextResponseDto {
  @ApiProperty({ type: String, example: 'Merhaba' })
  text!: string;

  @ApiProperty({ type: String, example: '', description: 'FFFFFF' })
  color!: string;

  @ApiProperty({
    type: Number,
    example: 0.5,
    description: '0..1 from the left',
  })
  xNorm!: number;

  @ApiProperty({ type: Number, example: 0.4, description: '0..1 from the top' })
  yNorm!: number;

  @ApiProperty({ type: Number, example: 1 })
  scale!: number;

  @ApiProperty({ type: Number, example: 0, description: 'Radians' })
  rotation!: number;
}

export class StoryStickerResponseDto {
  @ApiProperty({
    type: String,
    example: 'https://gifello.app/uploads/stories/s.png',
  })
  imageUrl!: string;

  @ApiProperty({ type: Number, example: 0.2 })
  xNorm!: number;

  @ApiProperty({ type: Number, example: 0.2 })
  yNorm!: number;

  @ApiProperty({ type: Number, example: 1 })
  scale!: number;

  @ApiProperty({ type: Number, example: 0.3 })
  rotation!: number;
}

export class StorySlideResponseDto {
  @ApiProperty({ type: Number, example: 7 })
  id!: number;

  @ApiProperty({
    type: String,
    example: 'https://gifello.app/uploads/stories/2026/12/1.jpg',
  })
  mediaUrl!: string;

  @ApiProperty({ type: String, nullable: true })
  thumbnailUrl!: string | null;

  @ApiProperty({ type: Boolean, example: true })
  isPhoto!: boolean;

  @ApiProperty({ type: Number, nullable: true })
  durationMs!: number | null;

  @ApiProperty({ type: () => StoryTextResponseDto, isArray: true })
  texts!: StoryTextResponseDto[];

  @ApiProperty({ type: () => StoryStickerResponseDto, isArray: true })
  stickers!: StoryStickerResponseDto[];

  @ApiProperty({ type: String, nullable: true, example: 'Song' })
  songTitle!: string | null;

  @ApiProperty({ type: String, nullable: true })
  songPreviewUrl!: string | null;

  @ApiProperty({ type: Number, nullable: true, example: 1000 })
  songStartMs!: number | null;

  @ApiProperty({ type: Number, nullable: true, example: 5000 })
  songEndMs!: number | null;
}

export class StorySlideWithStoryResponseDto extends StorySlideResponseDto {
  @ApiProperty({ type: Number, example: 4 })
  storyId!: number;
}

export class StoryResponseDto {
  @ApiProperty({ type: Number, example: 4 })
  id!: number;

  @ApiProperty({ type: Number, example: 12 })
  userId!: number;

  @ApiProperty({ type: String, example: 'alice' })
  username!: string;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({
    type: String,
    format: 'date-time',
    description: '24 hours after createdAt',
  })
  expiresAt!: string;

  @ApiProperty({
    type: Boolean,
    example: false,
    description: 'Viewer has seen it (always true for own stories)',
  })
  isSeen!: boolean;

  @ApiProperty({ type: () => StorySlideWithStoryResponseDto, isArray: true })
  slides!: StorySlideWithStoryResponseDto[];
}

/** One ring in the stories bar. */
export class StoryTrayItemResponseDto {
  @ApiProperty({ type: Number, example: 12 })
  userId!: number;

  @ApiProperty({ type: String, example: 'alice' })
  username!: string;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;

  @ApiProperty({ type: Boolean, example: false })
  isMe!: boolean;

  @ApiProperty({ type: Boolean, example: true })
  hasUnseen!: boolean;

  @ApiProperty({ type: () => StoryResponseDto, isArray: true })
  stories!: StoryResponseDto[];
}

export class StoryViewerResponseDto {
  @ApiProperty({ type: Number, example: 13 })
  userId!: number;

  @ApiProperty({ type: String, example: 'bob' })
  username!: string;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  viewedAt!: string;
}
