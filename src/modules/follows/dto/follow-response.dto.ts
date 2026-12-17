// Swagger response contracts. Mirrors what the service returns.
import { ApiProperty } from '@nestjs/swagger';
import {
  SuccessResponseDto,
  UserSummaryDto,
} from '../../../common/dto/common-response.dto';

export class FollowStateResponseDto {
  @ApiProperty({
    enum: ['FOLLOWING', 'REQUESTED', 'NOT_FOLLOWING'],
    example: 'FOLLOWING',
  })
  status!: 'FOLLOWING' | 'REQUESTED' | 'NOT_FOLLOWING';

  @ApiProperty({ type: Boolean, example: true })
  isFollowing!: boolean;

  @ApiProperty({ type: Boolean, example: false })
  isRequested!: boolean;

  @ApiProperty({ type: Number, example: 1 })
  followersCount!: number;
}

export class FollowUserFieldsDto {
  @ApiProperty({ type: Number, example: 13 })
  userId!: number;

  @ApiProperty({ type: String, example: 'bob' })
  username!: string;

  @ApiProperty({ type: String, example: 'bob' })
  handle!: string;

  @ApiProperty({ type: String, nullable: true, example: 'Bob' })
  displayName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;

  @ApiProperty({
    type: Boolean,
    example: false,
    description: 'Viewer follows this user',
  })
  isFollowing!: boolean;
}

export class FollowerResponseDto extends FollowUserFieldsDto {
  @ApiProperty({ type: Number, example: 14 })
  id!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: () => UserSummaryDto })
  follower!: UserSummaryDto;
}

export class FollowingResponseDto extends FollowUserFieldsDto {
  @ApiProperty({ type: Number, example: 14 })
  id!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: () => UserSummaryDto })
  following!: UserSummaryDto;
}

export class FollowRequestResponseDto {
  @ApiProperty({ type: Number, example: 10 })
  id!: number;

  @ApiProperty({ type: Number, example: 13 })
  requesterUserId!: number;

  @ApiProperty({ type: Number, example: 14 })
  targetUserId!: number;

  @ApiProperty({
    enum: ['PENDING', 'ACCEPTED', 'REJECTED', 'CANCELLED'],
    example: 'PENDING',
  })
  status!: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  respondedAt!: string | null;

  @ApiProperty({ type: () => UserSummaryDto })
  requester!: UserSummaryDto;

  @ApiProperty({ type: Number, example: 13 })
  userId!: number;

  @ApiProperty({ type: String, example: 'bob' })
  username!: string;

  @ApiProperty({ type: String, nullable: true, example: 'Bob' })
  displayName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;

  @ApiProperty({ type: Boolean, example: false })
  isApproved!: boolean;
}

export class RejectAllRequestsResponseDto extends SuccessResponseDto {
  @ApiProperty({ type: Number, example: 3, description: 'Rejected requests' })
  count!: number;
}
