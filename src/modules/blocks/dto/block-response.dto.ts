// Swagger response contracts. Mirrors what the service returns.
import { ApiProperty } from '@nestjs/swagger';
import { SuccessResponseDto } from '../../../common/dto/common-response.dto';

export class BlockedUserResponseDto {
  @ApiProperty({ type: Number, example: 13 })
  id!: number;

  @ApiProperty({ type: Number, example: 13 })
  userId!: number;

  @ApiProperty({ type: String, example: 'bob' })
  username!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'Bob',
    description: 'Same as displayName',
  })
  name!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'Bob' })
  displayName!: string | null;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  blockedAt!: string;
}

export class BlockStateResponseDto extends SuccessResponseDto {
  @ApiProperty({ type: Boolean, example: true })
  isBlocked!: boolean;
}
