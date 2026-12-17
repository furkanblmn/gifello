import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

export enum UploadPurpose {
  POST = 'POST',
  VIDEO = 'VIDEO',
  STORY = 'STORY',
  AVATAR = 'AVATAR',
  CHAT = 'CHAT',
}

export class UploadMediaDto {
  @ApiPropertyOptional({
    enum: UploadPurpose,
    default: UploadPurpose.POST,
    description:
      'Where the file will be used. CHAT also accepts documents (pdf, office, zip); AVATAR accepts images only.',
  })
  @IsOptional()
  @IsEnum(UploadPurpose)
  purpose?: UploadPurpose;
}

export class UploadMediaFormDto extends UploadMediaDto {
  @ApiProperty({ type: 'string', format: 'binary' })
  file!: unknown;

  @ApiPropertyOptional({
    type: 'string',
    format: 'binary',
    description: 'Optional cover image for videos (jpeg/png/webp).',
  })
  thumbnail?: unknown;
}

export class UploadedMediaResponseDto {
  @ApiProperty({ example: 'posts/2026/12/1-9f2c.jpg' })
  storageKey!: string;

  @ApiProperty({
    example: 'https://gifello.app/uploads/posts/2026/12/1-9f2c.jpg',
  })
  mediaUrl!: string;

  @ApiProperty({ nullable: true, type: String })
  thumbnailUrl!: string | null;

  @ApiProperty({ enum: ['IMAGE', 'VIDEO', 'AUDIO', 'FILE'], example: 'IMAGE' })
  mediaType!: 'IMAGE' | 'VIDEO' | 'AUDIO' | 'FILE';

  @ApiProperty({ example: 'image/jpeg' })
  mimeType!: string;

  @ApiProperty({ example: 248000 })
  fileSizeBytes!: number;

  @ApiProperty({ example: 'photo.jpg' })
  fileName!: string;
}
