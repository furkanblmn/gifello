import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { ProfileResponseDto } from '../dto/profile-response.dto';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { OptionalUser } from '../../auth/decorators/optional-user.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../auth/guards/optional-jwt-auth.guard';
import type { AuthUser } from '../../auth/types/auth-user.type';
import { mediaUploadOptions } from '../../media/media-upload.options';
import type { UploadedFileInput } from '../../media/media.service';
import { UpdateProfileDto } from '../dto/update-profile.dto';
import { ProfilesService, type ProfileDetail } from '../profiles.service';

@ApiTags('Profiles')
@ApiBearerAuth('bearer')
@Controller({
  path: 'profiles',
  version: '1',
})
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: ProfileResponseDto })
  @Get('me')
  @ApiOperation({ summary: 'Get the current user profile' })
  getMe(@CurrentUser() user: AuthUser): Promise<ProfileDetail> {
    return this.profilesService.getMe(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: ProfileResponseDto })
  @Patch('me')
  @ApiOperation({
    summary: 'Update display name, bio, avatar URL or private account setting',
  })
  @ApiBody({ type: UpdateProfileDto })
  updateMe(
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateProfileDto,
  ): Promise<ProfileDetail> {
    return this.profilesService.updateMe(user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @ApiCreatedResponse({ type: ProfileResponseDto })
  @Post('me/avatar')
  @ApiOperation({ summary: 'Upload a new profile photo (image file)' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['file'],
      properties: { file: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(FileInterceptor('file', mediaUploadOptions))
  uploadAvatar(
    @CurrentUser() user: AuthUser,
    @UploadedFile() file: UploadedFileInput | undefined,
  ): Promise<ProfileDetail> {
    return this.profilesService.uploadAvatar(user.userId, file);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @ApiOkResponse({ type: ProfileResponseDto })
  @Get(':username')
  @ApiOperation({ summary: 'Get a profile by username' })
  @ApiParam({ name: 'username', example: 'alice' })
  getByUsername(
    @OptionalUser() user: AuthUser | undefined,
    @Param('username') username: string,
  ): Promise<ProfileDetail> {
    return this.profilesService.getByUsername(username, user?.userId);
  }
}
