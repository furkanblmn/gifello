// Swagger response contracts. Mirrors what the service returns.
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SuccessResponseDto } from '../../../common/dto/common-response.dto';

export class AuthHealthResponseDto {
  @ApiProperty({ type: String, example: 'auth' })
  module!: string;

  @ApiProperty({ type: String, example: 'ok' })
  status!: string;
}

export class AuthUserResponseDto {
  @ApiProperty({ type: Number, example: 12 })
  id!: number;

  @ApiProperty({ type: String, example: 'alice@example.com' })
  email!: string;

  @ApiProperty({ type: String, example: 'alice' })
  username!: string;

  @ApiProperty({ type: String, nullable: true, example: 'Alice' })
  displayName!: string | null;

  @ApiProperty({ enum: ['USER', 'ADMIN'], example: 'USER' })
  role!: 'USER' | 'ADMIN';

  @ApiProperty({ type: Boolean, example: true })
  isEmailVerified!: boolean;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;
}

export class SessionResponseDto {
  @ApiProperty({ type: Number, example: 25 })
  id!: number;

  @ApiProperty({ type: String, nullable: true })
  deviceId!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'iPhone 15' })
  deviceName!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'ios' })
  platform!: string | null;

  @ApiProperty({ type: String, nullable: true, example: '203.0.113.4' })
  ipAddress!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'Gifello/1.0' })
  userAgent!: string | null;

  @ApiProperty({ enum: ['ACTIVE', 'REVOKED', 'EXPIRED'], example: 'ACTIVE' })
  status!: 'ACTIVE' | 'REVOKED' | 'EXPIRED';

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  lastUsedAt!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  expiresAt!: string;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  revokedAt!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;
}

export class SessionListItemResponseDto extends SessionResponseDto {
  @ApiProperty({
    type: Boolean,
    example: true,
    description: 'True for the session of the access token used',
  })
  current!: boolean;
}

export class RefreshResponseDto {
  @ApiProperty({ type: String, example: 'eyJhbGciOi...' })
  accessToken!: string;

  @ApiProperty({ type: String, example: 'cNBMZNwAMH...' })
  refreshToken!: string;

  @ApiProperty({ type: Number, example: 26 })
  refreshTokenId!: number;

  @ApiProperty({ type: () => SessionResponseDto })
  session!: SessionResponseDto;
}

/** Returned by register and login. */
export class AuthResponseDto extends RefreshResponseDto {
  @ApiProperty({ type: () => AuthUserResponseDto })
  user!: AuthUserResponseDto;

  @ApiProperty({ type: Boolean, example: true })
  emailVerificationRequired!: boolean;

  @ApiPropertyOptional({
    type: String,
    example: '468879',
    description:
      'Development only (NODE_ENV != production): the e-mailed 6-digit code. Never returned in production.',
  })
  verificationCode?: string;
}

export class VerificationCodeSentResponseDto extends SuccessResponseDto {
  @ApiProperty({
    type: String,
    example: 'Doğrulama kodu e-posta adresine gönderildi.',
  })
  message!: string;

  @ApiPropertyOptional({
    type: String,
    example: '681357',
    description: 'Development only.',
  })
  verificationCode?: string;
}

/** Same response whether or not the e-mail exists. */
export class PasswordResetRequestedResponseDto extends SuccessResponseDto {
  @ApiProperty({
    type: String,
    example: 'Doğrulama kodu e-posta adresine gönderildi.',
  })
  message!: string;

  @ApiPropertyOptional({
    type: String,
    example: '725771',
    description: 'Development only, and only when the account exists.',
  })
  resetCode?: string;
}

export class PasswordResetVerifiedResponseDto extends SuccessResponseDto {
  @ApiProperty({
    type: String,
    example: '9bC_IyuiTFcU...',
    description: 'Single-use token for POST /v1/auth/password-reset/confirm',
  })
  resetToken!: string;
}
