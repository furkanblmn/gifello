// Swagger response contracts. Mirrors what the service returns.
import { ApiProperty } from '@nestjs/swagger';
import { PostCardResponseDto } from '../../posts/dto/post-response.dto';

export class SearchUserResponseDto {
  @ApiProperty({ type: Number, example: 12 })
  id!: number;

  @ApiProperty({ type: Number, example: 12 })
  userId!: number;

  @ApiProperty({ type: String, example: 'alice' })
  username!: string;

  @ApiProperty({ type: String, example: 'alice' })
  handle!: string;

  @ApiProperty({ type: String, nullable: true, example: 'Alice' })
  displayName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;

  @ApiProperty({ type: Boolean, example: false })
  isPrivate!: boolean;

  @ApiProperty({ type: Boolean, example: false })
  isVerified!: boolean;

  @ApiProperty({ type: Boolean, example: true })
  isFollowing!: boolean;
}

export class SearchHashtagResponseDto {
  @ApiProperty({ type: Number, example: 3 })
  id!: number;

  @ApiProperty({ type: String, example: 'tatil' })
  tag!: string;

  @ApiProperty({ type: String, example: '', description: 'tatil' })
  name!: string;

  @ApiProperty({ type: String, example: 'tatil' })
  normalizedTag!: string;

  @ApiProperty({ type: Number, example: 14 })
  postsCount!: number;
}

export class SearchResponseDto {
  @ApiProperty({
    type: String,
    example: 'alice',
    description: 'Query without the @ / # prefix',
  })
  query!: string;

  @ApiProperty({ type: () => SearchUserResponseDto, isArray: true })
  users!: SearchUserResponseDto[];

  @ApiProperty({ type: () => SearchHashtagResponseDto, isArray: true })
  hashtags!: SearchHashtagResponseDto[];

  @ApiProperty({ type: () => PostCardResponseDto, isArray: true })
  posts!: PostCardResponseDto[];
}
