// Swagger response contracts. Mirrors what the service returns.
import { ApiProperty } from '@nestjs/swagger';
import { UserSummaryDto } from '../../../common/dto/common-response.dto';

export class CommentResponseDto {
  @ApiProperty({ type: Number, example: 19 })
  id!: number;

  @ApiProperty({ type: Number, example: 20 })
  postId!: number;

  @ApiProperty({ type: String, example: 'Harika!' })
  body!: string;

  @ApiProperty({ type: Number, nullable: true })
  parentCommentId!: number | null;

  @ApiProperty({ type: Number, example: 0 })
  repliesCount!: number;

  @ApiProperty({ type: Number, example: 0 })
  likesCount!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: () => UserSummaryDto })
  user!: UserSummaryDto;

  @ApiProperty({ type: Number, example: 13 })
  userId!: number;

  @ApiProperty({ type: String, example: 'bob' })
  username!: string;

  @ApiProperty({ type: String, example: 'bob' })
  authorUsername!: string;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;

  @ApiProperty({
    type: String,
    example: 'Harika!',
    description: 'Same as body',
  })
  text!: string;

  @ApiProperty({ type: Number, example: 0 })
  likeCount!: number;

  @ApiProperty({ type: Boolean, example: false })
  isLiked!: boolean;

  @ApiProperty({ type: Boolean, example: false })
  isFollowing!: boolean;

  @ApiProperty({
    type: Boolean,
    example: true,
    description: 'Viewer wrote this comment',
  })
  isMine!: boolean;
}
