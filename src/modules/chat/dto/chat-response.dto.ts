// Swagger response contracts. Mirrors what the service returns.
import { ApiProperty } from '@nestjs/swagger';
import {
  SuccessResponseDto,
  UserSummaryDto,
} from '../../../common/dto/common-response.dto';

export class ChatParticipantResponseDto {
  @ApiProperty({ type: Number, example: 23 })
  id!: number;

  @ApiProperty({ type: Number, example: 10 })
  conversationId!: number;

  @ApiProperty({ type: Number, example: 12 })
  userId!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  joinedAt!: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  leftAt!: string | null;

  @ApiProperty({ type: Number, nullable: true })
  lastReadMessageId!: number | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  lastReadAt!: string | null;

  @ApiProperty({ type: Boolean, example: false })
  isMuted!: boolean;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: string;

  @ApiProperty({ type: () => UserSummaryDto })
  user!: UserSummaryDto;
}

export class ChatLastMessageResponseDto {
  @ApiProperty({ type: Number, example: 34 })
  id!: number;

  @ApiProperty({ type: String, nullable: true })
  body!: string | null;

  @ApiProperty({
    enum: [
      'TEXT',
      'IMAGE',
      'VIDEO',
      'AUDIO',
      'FILE',
      'LOCATION',
      'SHARE',
      'SYSTEM',
    ],
    example: 'AUDIO',
  })
  messageType!:
    | 'TEXT'
    | 'IMAGE'
    | 'VIDEO'
    | 'AUDIO'
    | 'FILE'
    | 'LOCATION'
    | 'SHARE'
    | 'SYSTEM';

  @ApiProperty({ type: Number, example: 13 })
  senderUserId!: number;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  deletedAt!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;
}

export class ChatConversationResponseDto {
  @ApiProperty({ type: Number, example: 10 })
  id!: number;

  @ApiProperty({ enum: ['DIRECT', 'GROUP'], example: 'DIRECT' })
  conversationType!: 'DIRECT' | 'GROUP';

  @ApiProperty({ type: String, nullable: true })
  title!: string | null;

  @ApiProperty({ type: Number, nullable: true, example: 13 })
  createdByUserId!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  lastMessageId!: number | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  lastMessageAt!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: string;

  @ApiProperty({ type: () => ChatParticipantResponseDto, isArray: true })
  participants!: ChatParticipantResponseDto[];

  @ApiProperty({ type: () => ChatLastMessageResponseDto, nullable: true })
  lastMessage!: ChatLastMessageResponseDto | null;
}

/** The viewer's participant row plus flat fields for the chat list. */
export class ConversationListItemResponseDto {
  @ApiProperty({ type: Number, example: 22, description: 'Participant row id' })
  id!: number;

  @ApiProperty({ type: Number, example: 10 })
  conversationId!: number;

  @ApiProperty({ type: Number, example: 13 })
  userId!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  joinedAt!: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  leftAt!: string | null;

  @ApiProperty({ type: Number, nullable: true })
  lastReadMessageId!: number | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  lastReadAt!: string | null;

  @ApiProperty({ type: Boolean, example: false })
  isMuted!: boolean;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: string;

  @ApiProperty({ type: () => ChatConversationResponseDto })
  conversation!: ChatConversationResponseDto;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Alice',
    description: 'Other user display name (or group title)',
  })
  name!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'alice' })
  handle!: string | null;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;

  @ApiProperty({ type: Number, nullable: true, example: 12 })
  otherUserId!: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '🎤 Sesli mesaj',
    description: 'Last message preview text',
  })
  preview!: string | null;

  @ApiProperty({ type: Number, example: 2 })
  unreadCount!: number;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  lastMessageAt!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Reserved; always null for now',
  })
  typingBy!: string | null;
}

export class SharedContentResponseDto {
  @ApiProperty({ enum: ['STORY', 'POST', 'VIDEO'], example: 'POST' })
  type!: 'STORY' | 'POST' | 'VIDEO';

  @ApiProperty({ type: Number, example: 20 })
  id!: number;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Null when a recipient may not see the content',
  })
  previewUrl!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'Bak' })
  caption!: string | null;
}

export class MessageResponseDto {
  @ApiProperty({ type: Number, example: 31 })
  id!: number;

  @ApiProperty({ type: Number, example: 10 })
  conversationId!: number;

  @ApiProperty({ type: Number, example: 13 })
  senderUserId!: number;

  @ApiProperty({
    enum: [
      'TEXT',
      'IMAGE',
      'VIDEO',
      'AUDIO',
      'FILE',
      'LOCATION',
      'SHARE',
      'SYSTEM',
    ],
    example: 'TEXT',
  })
  messageType!:
    | 'TEXT'
    | 'IMAGE'
    | 'VIDEO'
    | 'AUDIO'
    | 'FILE'
    | 'LOCATION'
    | 'SHARE'
    | 'SYSTEM';

  @ApiProperty({ type: String, nullable: true, example: 'Selam!' })
  body!: string | null;

  @ApiProperty({ type: String, nullable: true })
  mediaUrl!: string | null;

  @ApiProperty({ type: String, nullable: true })
  thumbnailUrl!: string | null;

  @ApiProperty({ type: String, nullable: true })
  fileName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  mimeType!: string | null;

  @ApiProperty({ type: Number, nullable: true })
  fileSizeBytes!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  durationMs!: number | null;

  @ApiProperty({ type: Number, nullable: true, example: 41.0082 })
  latitude!: number | null;

  @ApiProperty({ type: Number, nullable: true, example: 28.9784 })
  longitude!: number | null;

  @ApiProperty({ type: String, nullable: true, example: 'Sultanahmet' })
  locationLabel!: string | null;

  @ApiProperty({ enum: ['STORY', 'POST', 'VIDEO'], nullable: true })
  sharedType!: 'STORY' | 'POST' | 'VIDEO' | null;

  @ApiProperty({ type: Number, nullable: true })
  sharedId!: number | null;

  @ApiProperty({ type: String, nullable: true })
  sharedPreviewUrl!: string | null;

  @ApiProperty({ type: Number, nullable: true })
  replyToMessageId!: number | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  editedAt!: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'Deleted messages keep their row; content fields are null',
  })
  deletedAt!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: string;

  @ApiProperty({ type: () => UserSummaryDto })
  senderUser!: UserSummaryDto;

  @ApiProperty({
    type: Boolean,
    example: true,
    description: 'Sent by the viewer',
  })
  isOutgoing!: boolean;

  @ApiProperty({
    type: String,
    format: 'date-time',
    description: 'Same as createdAt',
  })
  time!: string;

  @ApiProperty({
    enum: [
      'text',
      'photo',
      'video',
      'voice',
      'file',
      'location',
      'share',
      'system',
    ],
    example: 'text',
    description: 'Lower-case type for the app',
  })
  type!:
    | 'text'
    | 'photo'
    | 'video'
    | 'voice'
    | 'file'
    | 'location'
    | 'share'
    | 'system';

  @ApiProperty({ type: String, nullable: true, example: 'Selam!' })
  text!: string | null;

  @ApiProperty({
    type: Boolean,
    example: false,
    description: 'Other participant has read it',
  })
  isSeen!: boolean;

  @ApiProperty({ type: Boolean, example: false })
  isVideo!: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'FILE and voice messages',
  })
  fileUrl!: string | null;

  @ApiProperty({ type: String, nullable: true, description: 'File name' })
  name!: string | null;

  @ApiProperty({ type: String, nullable: true, description: 'Location label' })
  label!: string | null;

  @ApiProperty({ type: () => SharedContentResponseDto, nullable: true })
  shared!: SharedContentResponseDto | null;
}

export class MarkConversationReadResponseDto extends SuccessResponseDto {
  @ApiProperty({ type: Number, nullable: true, example: 34 })
  lastReadMessageId!: number | null;
}
