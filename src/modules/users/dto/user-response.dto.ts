// Swagger response contracts. Mirrors what the service returns.
import { ApiProperty } from '@nestjs/swagger';

export class UserListItemResponseDto {
  @ApiProperty({ type: Number, example: 12 })
  id!: number;

  @ApiProperty({ type: String, example: 'alice@example.com' })
  email!: string;

  @ApiProperty({ type: String, example: 'alice' })
  username!: string;

  @ApiProperty({ type: String, nullable: true, example: 'Alice' })
  displayName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;

  @ApiProperty({ type: String, nullable: true })
  bio!: string | null;

  @ApiProperty({ type: Boolean, example: false })
  isPrivate!: boolean;

  @ApiProperty({ type: Number, example: 10 })
  followersCount!: number;

  @ApiProperty({ type: Number, example: 4 })
  followingCount!: number;

  @ApiProperty({ type: Number, example: 3 })
  postsCount!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;
}
