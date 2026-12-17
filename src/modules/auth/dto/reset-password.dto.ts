import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class ResetPasswordDto {
  @ApiProperty({
    example: '482913',
    description:
      'Either the 6-digit code from the e-mail (send email too), or the resetToken returned by /v1/auth/password-reset/verify (no email needed).',
  })
  @IsString()
  token!: string;

  @ApiPropertyOptional({
    example: 'alice@example.com',
    description: 'Required when token is the 6-digit e-mail code.',
  })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({
    example: 'NewPassword123!',
    minLength: 8,
  })
  @IsString()
  @MinLength(8)
  @MaxLength(128)
  newPassword!: string;
}
