// Swagger response contracts. Mirrors what the service returns.
import { ApiProperty } from '@nestjs/swagger';
import { PostCardResponseDto } from '../../posts/dto/post-response.dto';

export class ProfileResponseDto {
  @ApiProperty({ type: Number, example: 12 })
  id!: number;

  @ApiProperty({ type: String, example: 'alice' })
  username!: string;

  @ApiProperty({ type: String, nullable: true, example: 'Alice' })
  displayName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  firstName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  lastName!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'Merhaba' })
  bio!: string | null;

  @ApiProperty({ type: String, nullable: true })
  website!: string | null;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;

  @ApiProperty({ type: String, nullable: true })
  coverUrl!: string | null;

  @ApiProperty({ type: Boolean, example: false })
  isPrivate!: boolean;

  @ApiProperty({ type: Boolean, example: false })
  isVerified!: boolean;

  @ApiProperty({ type: Number, example: 10 })
  followersCount!: number;

  @ApiProperty({ type: Number, example: 4 })
  followingCount!: number;

  @ApiProperty({ type: Number, example: 3 })
  postsCount!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: Number, example: 12 })
  userId!: number;

  @ApiProperty({ type: Boolean, example: false })
  isFollowing!: boolean;

  @ApiProperty({ type: Boolean, example: false })
  isFollowRequested!: boolean;

  @ApiProperty({ type: Boolean, example: false })
  isMe!: boolean;

  @ApiProperty({
    type: Boolean,
    example: true,
    description: 'False for private accounts the viewer does not follow',
  })
  canViewPosts!: boolean;

  @ApiProperty({
    type: () => PostCardResponseDto,
    isArray: true,
    description: 'Latest posts; empty when canViewPosts is false',
  })
  posts!: PostCardResponseDto[];
}
