import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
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
import { PostMediaResponseDto } from '../../posts/dto/post-response.dto';
import type { PostMedia } from '@prisma/client';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import type { AuthUser } from '../../auth/types/auth-user.type';
import {
  UploadMediaFormDto,
  UploadedMediaResponseDto,
} from '../dto/upload-media.dto';
import { MediaService, type UploadedFileInput } from '../media.service';
import { mediaUploadOptions } from '../media-upload.options';

@ApiTags('Media')
@Controller({
  path: 'media',
  version: '1',
})
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @UseGuards(JwtAuthGuard)
  @Post('upload')
  @ApiBearerAuth('bearer')
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: UploadMediaFormDto })
  @ApiCreatedResponse({ type: UploadedMediaResponseDto })
  @ApiOperation({
    summary:
      'Upload a photo, video, voice note or chat file. Returns the public mediaUrl to use in posts, stories, avatars and messages.',
  })
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'file', maxCount: 1 },
        { name: 'thumbnail', maxCount: 1 },
      ],
      mediaUploadOptions,
    ),
  )
  upload(
    @CurrentUser() user: AuthUser,
    // Read as a plain value (not a DTO) so a bad field cannot fail before
    // the service runs and removes multer's temp files.
    @Body('purpose') purpose: string | undefined,
    @UploadedFiles()
    files: { file?: UploadedFileInput[]; thumbnail?: UploadedFileInput[] },
  ): Promise<UploadedMediaResponseDto> {
    return this.mediaService.upload(
      user.userId,
      files?.file?.[0],
      files?.thumbnail?.[0],
      purpose,
    );
  }

  @ApiOkResponse({ type: PostMediaResponseDto, isArray: true })
  @Get('posts/:postId')
  @ApiOperation({ summary: 'List media items for a post' })
  @ApiParam({ name: 'postId', type: Number, example: 1 })
  listForPost(
    @Param('postId', ParseIntPipe) postId: number,
  ): Promise<PostMedia[]> {
    return this.mediaService.listForPost(postId);
  }
}
