// Swagger response contracts. Mirrors what the service returns.
import { ApiProperty } from '@nestjs/swagger';
import {
  SuccessResponseDto,
  UserSummaryDto,
} from '../../../common/dto/common-response.dto';

export class NotificationResponseDto {
  @ApiProperty({ type: Number, example: 50 })
  id!: number;

  @ApiProperty({ type: Number, example: 12 })
  recipientUserId!: number;

  @ApiProperty({ type: Number, nullable: true, example: 13 })
  actorUserId!: number | null;

  @ApiProperty({
    enum: [
      'FOLLOW_REQUEST',
      'FOLLOW_ACCEPTED',
      'NEW_FOLLOWER',
      'SCENT_POST_NEARBY',
      'POST_LIKE',
      'COMMENT_LIKE',
      'COMMENT_REPLY',
      'POST_COMMENT',
      'MENTION_IN_POST',
      'MENTION_IN_COMMENT',
      'MESSAGE_RECEIVED',
      'REPORT_STATUS_UPDATED',
    ],
    example: 'POST_COMMENT',
  })
  type!:
    | 'FOLLOW_REQUEST'
    | 'FOLLOW_ACCEPTED'
    | 'NEW_FOLLOWER'
    | 'SCENT_POST_NEARBY'
    | 'POST_LIKE'
    | 'COMMENT_LIKE'
    | 'COMMENT_REPLY'
    | 'POST_COMMENT'
    | 'MENTION_IN_POST'
    | 'MENTION_IN_COMMENT'
    | 'MESSAGE_RECEIVED'
    | 'REPORT_STATUS_UPDATED';

  @ApiProperty({ type: Number, nullable: true })
  postId!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  commentId!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  messageId!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  followRequestId!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  reportId!: number | null;

  @ApiProperty({ type: String, nullable: true, example: 'Gifello' })
  title!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'bob gönderine yorum yaptı',
  })
  body!: string | null;

  @ApiProperty({ type: Boolean, example: false })
  isRead!: boolean;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  readAt!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: string;

  @ApiProperty({ type: () => UserSummaryDto, nullable: true })
  actorUser!: UserSummaryDto | null;

  @ApiProperty({ type: String, nullable: true, example: 'bob' })
  username!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'bob' })
  handle!: string | null;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;

  @ApiProperty({
    type: String,
    example: 'gönderine yorum yaptı',
    description: 'Action text without the username',
  })
  action!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Related post thumbnail',
  })
  thumbnailUrl!: string | null;

  @ApiProperty({
    type: Boolean,
    example: false,
    description: 'Show approve/reject buttons',
  })
  isFollowRequest!: boolean;
}

export class ReadAllNotificationsResponseDto extends SuccessResponseDto {
  @ApiProperty({ type: Number, example: 3 })
  updated!: number;
}
