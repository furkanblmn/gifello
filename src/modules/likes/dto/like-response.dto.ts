// Swagger response contracts. Mirrors what the service returns.
import { ApiProperty } from '@nestjs/swagger';
import { UserSummaryDto } from '../../../common/dto/common-response.dto';

export class LikeStateResponseDto {
  @ApiProperty({ type: Boolean, example: true })
  isLiked!: boolean;

  @ApiProperty({ type: Number, example: 5 })
  likeCount!: number;
}

export class LikerResponseDto {
  @ApiProperty({ type: Number, example: 25 })
  id!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: () => UserSummaryDto })
  user!: UserSummaryDto;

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

  @ApiProperty({ type: Boolean, example: false })
  isFollowing!: boolean;
}
