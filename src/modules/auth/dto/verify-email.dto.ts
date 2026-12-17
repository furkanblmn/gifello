import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString } from 'class-validator';

export class VerifyEmailDto {
  @ApiProperty({
    example: '482913',
    description:
      'The 6-digit code from the e-mail (send together with email). A legacy long verification token is also accepted without email.',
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
}
