import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import {
  StoryResponseDto,
  StoryTrayItemResponseDto,
  StoryViewerResponseDto,
} from '../dto/story-response.dto';
import { SuccessResponseDto } from '../../../common/dto/common-response.dto';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { OptionalUser } from '../../auth/decorators/optional-user.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../auth/guards/optional-jwt-auth.guard';
import type { AuthUser } from '../../auth/types/auth-user.type';
import { CreateStoryDto } from '../dto/create-story.dto';
import {
  StoriesService,
  type StoryItem,
  type StoryTrayItem,
  type StoryViewerItem,
} from '../stories.service';

@ApiTags('Stories')
@ApiBearerAuth('bearer')
@Controller({
  path: 'stories',
  version: '1',
})
export class StoriesController {
  constructor(private readonly storiesService: StoriesService) {}

  @UseGuards(JwtAuthGuard)
  @ApiCreatedResponse({ type: StoryResponseDto })
  @Post()
  @ApiOperation({
    summary:
      'Publish a story with one or more slides (photo/video, texts, stickers, music). Visible for 24 hours.',
  })
  @ApiBody({ type: CreateStoryDto })
  create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateStoryDto,
  ): Promise<StoryItem> {
    return this.storiesService.create(user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: StoryTrayItemResponseDto, isArray: true })
  @Get('feed')
  @ApiOperation({
    summary:
      'Story rings for Home: own + followed users with active stories, grouped by user (own first, then unseen).',
  })
  tray(@CurrentUser() user: AuthUser): Promise<StoryTrayItem[]> {
    return this.storiesService.tray(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: StoryResponseDto, isArray: true })
  @Get('me/archive')
  @ApiOperation({
    summary: 'Own stories including expired ones (to build highlights)',
  })
  archive(@CurrentUser() user: AuthUser): Promise<StoryItem[]> {
    return this.storiesService.archive(user.userId);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @ApiOkResponse({ type: StoryResponseDto, isArray: true })
  @Get('users/:userId')
  @ApiOperation({ summary: "List a user's active stories" })
  @ApiParam({ name: 'userId', type: Number, example: 1 })
  listByUser(
    @OptionalUser() user: AuthUser | undefined,
    @Param('userId', ParseIntPipe) userId: number,
  ): Promise<StoryItem[]> {
    return this.storiesService.listActiveByUser(userId, user?.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 300, ttl: 60_000 } })
  @ApiCreatedResponse({ type: SuccessResponseDto })
  @Post(':id/view')
  @ApiOperation({ summary: 'Mark a story as seen' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  markViewed(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.storiesService.markViewed(user.userId, id);
  }

  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: StoryViewerResponseDto, isArray: true })
  @Get(':id/viewers')
  @ApiOperation({ summary: 'List who viewed my story' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  listViewers(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<StoryViewerItem[]> {
    return this.storiesService.listViewers(user.userId, id);
  }

  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: SuccessResponseDto })
  @Delete(':id')
  @ApiOperation({ summary: 'Delete my story' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.storiesService.remove(user.userId, id);
  }
}
