import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, Matches } from 'class-validator';

export class VerifyResetCodeDto {
  @ApiProperty({ example: 'alice@example.com' })
  @IsEmail()
  email!: string;

  @ApiProperty({
    example: '482913',
    description: '6-digit code sent by e-mail.',
  })
  @Matches(/^\d{6}$/, { message: 'code must be 6 digits.' })
  code!: string;
}
