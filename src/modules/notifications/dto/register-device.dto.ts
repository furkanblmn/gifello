import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DevicePlatform } from '@prisma/client';
import {
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class RegisterDeviceDto {
  @ApiProperty({ enum: DevicePlatform, example: DevicePlatform.IOS })
  @IsEnum(DevicePlatform)
  platform!: DevicePlatform;

  @ApiProperty({
    example: 'f1c2d3...apns-device-token-or-fcm-registration-token',
    description: 'APNs device token (iOS) or FCM registration token (Android).',
  })
  @IsString()
  @MaxLength(512)
  @Matches(/^[A-Za-z0-9_:.-]+$/, { message: 'token has an invalid format.' })
  token!: string;

  @ApiPropertyOptional({ example: 'iphone-15-abc' })
  @IsOptional()
  @IsString()
  @MaxLength(191)
  deviceId?: string;

  @ApiPropertyOptional({ example: '1.4.0' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  appVersion?: string;
}

export class UnregisterDeviceDto {
  @ApiProperty({ example: 'f1c2d3...token' })
  @IsString()
  @MaxLength(512)
  token!: string;
}
