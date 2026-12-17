// Swagger response contracts. Mirrors what the service returns.
import { ApiProperty } from '@nestjs/swagger';

/** Generic success flag. */
export class SuccessResponseDto {
  @ApiProperty({ type: Boolean, example: true })
  success!: boolean;
}

export class CountResponseDto {
  @ApiProperty({ type: Number, example: 3 })
  count!: number;
}

/** Minimal user card used inside other objects. */
export class UserSummaryDto {
  @ApiProperty({ type: Number, example: 12 })
  id!: number;

  @ApiProperty({ type: String, example: 'alice' })
  username!: string;

  @ApiProperty({ type: String, nullable: true, example: 'Alice' })
  displayName!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'https://gifello.app/uploads/avatars/2026/12/12-a1.jpg',
  })
  avatarUrl!: string | null;
}

export class UserSummaryVerifiedDto extends UserSummaryDto {
  @ApiProperty({ type: Boolean, example: false })
  isVerified!: boolean;
}
