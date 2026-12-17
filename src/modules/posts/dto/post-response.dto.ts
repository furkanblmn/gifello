// Swagger response contracts. Mirrors what the service returns.
import { ApiProperty } from '@nestjs/swagger';
import {
  UserSummaryDto,
  UserSummaryVerifiedDto,
} from '../../../common/dto/common-response.dto';

export class PostMediaResponseDto {
  @ApiProperty({ type: Number, example: 19 })
  id!: number;

  @ApiProperty({ type: Number, example: 20 })
  postId!: number;

  @ApiProperty({ enum: ['IMAGE', 'VIDEO', 'CAROUSEL_ITEM'], example: 'IMAGE' })
  mediaType!: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ITEM';

  @ApiProperty({ type: String, example: 'posts/2026/12/20-a404.png' })
  storageKey!: string;

  @ApiProperty({
    type: String,
    example: 'https://gifello.app/uploads/posts/2026/12/20-a404.png',
  })
  mediaUrl!: string;

  @ApiProperty({ type: String, nullable: true })
  thumbnailUrl!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'image/png' })
  mimeType!: string | null;

  @ApiProperty({ type: Number, nullable: true })
  width!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  height!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  durationMs!: number | null;

  @ApiProperty({ type: Number, nullable: true })
  fileSizeBytes!: number | null;

  @ApiProperty({ type: Number, example: 0 })
  sortOrder!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: string;
}

export class PostBaseResponseDto {
  @ApiProperty({ type: Number, example: 20 })
  id!: number;

  @ApiProperty({ type: Number, example: 12 })
  userId!: number;

  @ApiProperty({
    enum: ['STANDARD', 'GOSSIP_CAULDRON', 'VIDEO'],
    example: 'STANDARD',
  })
  type!: 'STANDARD' | 'GOSSIP_CAULDRON' | 'VIDEO';

  @ApiProperty({ type: Boolean, example: false })
  hasScent!: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Yeni gönderi ',
    description: 'tatil',
  })
  caption!: string | null;

  @ApiProperty({
    enum: ['PUBLIC', 'FOLLOWERS_ONLY', 'PRIVATE'],
    example: 'PUBLIC',
  })
  visibility!: 'PUBLIC' | 'FOLLOWERS_ONLY' | 'PRIVATE';

  @ApiProperty({ type: Boolean, example: false })
  commentsDisabled!: boolean;

  @ApiProperty({ type: Number, example: 4 })
  likesCount!: number;

  @ApiProperty({ type: Number, example: 2 })
  commentsCount!: number;

  @ApiProperty({ type: Number, example: 1 })
  savesCount!: number;

  @ApiProperty({ type: Number, example: 1 })
  mediaCount!: number;

  @ApiProperty({ type: Number, example: 0 })
  viewsCount!: number;

  @ApiProperty({ type: String, nullable: true, example: 'Summer' })
  musicTitle!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'Original' })
  musicSource!: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  publishedAt!: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  archivedAt!: string | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  deletedAt!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: string;

  @ApiProperty({ type: () => PostMediaResponseDto, isArray: true })
  mediaItems!: PostMediaResponseDto[];

  @ApiProperty({
    type: String,
    example: 'alice',
    description: 'Flat author fields for the mobile app',
  })
  username!: string;

  @ApiProperty({ type: String, example: 'alice' })
  authorUsername!: string;

  @ApiProperty({ type: String, nullable: true, example: 'Alice' })
  displayName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;

  @ApiProperty({ type: Number, example: 4 })
  likeCount!: number;

  @ApiProperty({ type: Number, example: 2 })
  commentCount!: number;

  @ApiProperty({ type: Number, example: 0 })
  viewCount!: number;

  @ApiProperty({
    type: Boolean,
    example: false,
    description: 'Viewer state (false when anonymous)',
  })
  isLiked!: boolean;

  @ApiProperty({ type: Boolean, example: false })
  isSaved!: boolean;

  @ApiProperty({ type: Boolean, example: true })
  isFollowing!: boolean;

  @ApiProperty({ type: String, isArray: true, example: ['tatil'] })
  tags!: string[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Yeni gönderi ',
    description: 'tatil#Same as caption',
  })
  description!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'First video media URL (VIDEO posts)',
  })
  videoUri!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Cover image: video thumbnail or first image',
  })
  thumbnailUrl!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'bob',
    description:
      '"Liked by bob and N others"; a liker the viewer follows is preferred',
  })
  likedByName!: string | null;

  @ApiProperty({ type: Number, example: 3 })
  likedByOthers!: number;
}

/** Post as shown in feeds, lists, search and profiles. */
export class PostCardResponseDto extends PostBaseResponseDto {
  @ApiProperty({ type: () => UserSummaryVerifiedDto })
  user!: UserSummaryVerifiedDto;
}

export class PostDetailCommentResponseDto {
  @ApiProperty({ type: Number, example: 19 })
  id!: number;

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
}

export class PostDetailResponseDto extends PostBaseResponseDto {
  @ApiProperty({ type: () => UserSummaryDto })
  user!: UserSummaryDto;

  @ApiProperty({ type: () => PostDetailCommentResponseDto, isArray: true })
  comments!: PostDetailCommentResponseDto[];
}

export class PostViewResponseDto {
  @ApiProperty({ type: Number, example: 128 })
  viewCount!: number;
}

export class PostSaveStateResponseDto {
  @ApiProperty({ type: Boolean, example: true })
  isSaved!: boolean;

  @ApiProperty({ type: Number, example: 1 })
  saveCount!: number;
}
