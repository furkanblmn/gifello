import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { MessageType, SharedContentType } from '@prisma/client';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsLatitude,
  IsLongitude,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
  IsEnum,
} from 'class-validator';

const SENDABLE_TYPES = [
  MessageType.TEXT,
  MessageType.IMAGE,
  MessageType.VIDEO,
  MessageType.AUDIO,
  MessageType.FILE,
  MessageType.LOCATION,
  MessageType.SHARE,
] as const;

export type SendableMessageType = (typeof SENDABLE_TYPES)[number];

const urlOptions = { require_tld: false };

export class CreateConversationDto {
  @ApiProperty({ example: 2, description: 'The other user of the 1:1 chat.' })
  @IsInt()
  @Min(1)
  userId!: number;
}

export class SendMessageDto {
  @ApiProperty({
    enum: SENDABLE_TYPES,
    example: MessageType.TEXT,
    description:
      'TEXT=text, IMAGE=photo, VIDEO=video, AUDIO=voice note, FILE=document, LOCATION=location, SHARE=story/post/video share.',
  })
  @IsIn(SENDABLE_TYPES)
  type!: SendableMessageType;

  @ApiPropertyOptional({
    example: 'Selam!',
    description: 'Required for TEXT; optional caption for other types.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  text?: string;

  @ApiPropertyOptional({
    example: 'https://gifello.app/uploads/chat/2026/12/1-abc.jpg',
    description:
      'IMAGE / VIDEO / AUDIO / FILE: URL returned by POST /v1/media/upload (purpose=CHAT).',
  })
  @IsOptional()
  @IsUrl(urlOptions)
  @MaxLength(2048)
  mediaUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUrl(urlOptions)
  @MaxLength(2048)
  thumbnailUrl?: string;

  @ApiPropertyOptional({ example: 'teklif.pdf' })
  @IsOptional()
  @IsString()
  @MaxLength(191)
  fileName?: string;

  @ApiPropertyOptional({ example: 'application/pdf' })
  @IsOptional()
  @IsString()
  @MaxLength(191)
  mimeType?: string;

  @ApiPropertyOptional({ example: 482133 })
  @IsOptional()
  @IsInt()
  @Min(0)
  fileSizeBytes?: number;

  @ApiPropertyOptional({ example: 8200, description: 'Voice/video length.' })
  @IsOptional()
  @IsInt()
  @Min(0)
  durationMs?: number;

  @ApiPropertyOptional({ example: 41.0082 })
  @IsOptional()
  @IsLatitude()
  latitude?: number;

  @ApiPropertyOptional({ example: 28.9784 })
  @IsOptional()
  @IsLongitude()
  longitude?: number;

  @ApiPropertyOptional({ example: 'Sultanahmet' })
  @IsOptional()
  @IsString()
  @MaxLength(191)
  locationLabel?: string;

  @ApiPropertyOptional({ enum: SharedContentType })
  @IsOptional()
  @IsEnum(SharedContentType)
  sharedType?: SharedContentType;

  @ApiPropertyOptional({ example: 5 })
  @IsOptional()
  @IsInt()
  @Min(1)
  sharedId?: number;

  @ApiPropertyOptional({ example: 120 })
  @IsOptional()
  @IsInt()
  @Min(1)
  replyToMessageId?: number;
}

export class ShareToChatDto {
  @ApiProperty({ enum: SharedContentType, example: SharedContentType.POST })
  @IsEnum(SharedContentType)
  sharedType!: SharedContentType;

  @ApiProperty({ example: 5, description: 'Story, post or video post id.' })
  @IsInt()
  @Min(1)
  sharedId!: number;

  @ApiPropertyOptional({
    type: [Number],
    example: [2, 3],
    description: 'Send to these users (1:1 chats are created when needed).',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @IsInt({ each: true })
  @Min(1, { each: true })
  userIds?: number[];

  @ApiPropertyOptional({
    example: 7,
    description: 'Or send to an existing conversation.',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  conversationId?: number;

  @ApiPropertyOptional({ example: 'Buna bak!' })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  caption?: string;
}
