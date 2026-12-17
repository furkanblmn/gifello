import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import {
  PostCardResponseDto,
  PostDetailResponseDto,
  PostSaveStateResponseDto,
  PostViewResponseDto,
} from '../dto/post-response.dto';
import { Throttle } from '@nestjs/throttler';
import {
  clampLimit,
  optionalIntQuery,
  positiveCursor,
} from '../../../common/utils/pagination.util';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { OptionalUser } from '../../auth/decorators/optional-user.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../auth/guards/optional-jwt-auth.guard';
import type { AuthUser } from '../../auth/types/auth-user.type';
import { CreatePostDto } from '../dto/create-post.dto';
import { ListPostsFilterDto } from '../dto/list-posts-filter.dto';
import {
  PostsService,
  type PostDetail,
  type PostListItem,
} from '../posts.service';

@ApiTags('Posts')
@Controller({
  path: 'posts',
  version: '1',
})
export class PostsController {
  constructor(private readonly postsService: PostsService) {}

  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth('bearer')
  @ApiOperation({
    summary:
      'List posts with optional filter payload. Token is optional; with a token isLiked/isSaved/isFollowing are filled and blocked users are hidden.',
  })
  @ApiBody({ type: ListPostsFilterDto })
  @ApiCreatedResponse({ type: PostCardResponseDto, isArray: true })
  @Post()
  list(
    @OptionalUser() user: AuthUser | undefined,
    @Body() filter: ListPostsFilterDto,
  ): Promise<PostListItem[]> {
    return this.postsService.list(filter.type, user?.userId);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth('bearer')
  @ApiOkResponse({ type: PostCardResponseDto, isArray: true })
  @Get('gossip-cauldron')
  @ApiOperation({ summary: 'List text-only gossip cauldron posts' })
  listGossipCauldron(
    @OptionalUser() user: AuthUser | undefined,
  ): Promise<PostListItem[]> {
    return this.postsService.listGossipCauldron(user?.userId);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth('bearer')
  @ApiOkResponse({ type: PostCardResponseDto, isArray: true })
  @Get('videos')
  @ApiQuery({ name: 'cursor', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiOperation({
    summary:
      'Video tab feed (vertical). Newest first; pass the last id as cursor for the next page.',
  })
  listVideos(
    @OptionalUser() user: AuthUser | undefined,
    @Query('cursor', optionalIntQuery()) cursor?: number,
    @Query('limit', optionalIntQuery()) limit?: number,
  ): Promise<PostListItem[]> {
    return this.postsService.listVideos(
      user?.userId,
      positiveCursor(cursor),
      clampLimit(limit, 20, 50),
    );
  }

  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: PostCardResponseDto, isArray: true })
  @Get('saved')
  @ApiBearerAuth('bearer')
  @ApiOperation({
    summary:
      'List posts saved by the current user, most recently saved first (limit only, max 50).',
  })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  listSaved(
    @CurrentUser() user: AuthUser,
    @Query('limit', optionalIntQuery()) limit?: number,
  ): Promise<PostListItem[]> {
    return this.postsService.listSaved(user.userId, clampLimit(limit, 20, 50));
  }

  @UseGuards(JwtAuthGuard)
  @ApiCreatedResponse({ type: PostDetailResponseDto })
  @Post('create')
  @ApiBearerAuth('bearer')
  @ApiOperation({
    summary:
      'Create a post (STANDARD photo/video, VIDEO for the video tab, or text-only GOSSIP_CAULDRON).',
  })
  @ApiBody({ type: CreatePostDto })
  create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreatePostDto,
  ): Promise<PostDetail> {
    return this.postsService.create(user, dto);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth('bearer')
  @Throttle({ default: { limit: 300, ttl: 60_000 } })
  @ApiCreatedResponse({ type: PostViewResponseDto })
  @Post(':id/view')
  @ApiOperation({ summary: 'Count a view of a video/post' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  registerView(
    @OptionalUser() user: AuthUser | undefined,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<{ viewCount: number }> {
    return this.postsService.registerView(id, user?.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @ApiCreatedResponse({ type: PostSaveStateResponseDto })
  @Post(':id/save')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Save a post' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  save(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.postsService.save(user.userId, id);
  }

  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: PostSaveStateResponseDto })
  @Delete(':id/save')
  @ApiBearerAuth('bearer')
  @ApiOperation({ summary: 'Remove a post from saved posts' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  unsave(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.postsService.unsave(user.userId, id);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth('bearer')
  @ApiOkResponse({ type: PostDetailResponseDto })
  @Get(':id')
  @ApiOperation({ summary: 'Get a post by ID' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  getById(
    @OptionalUser() user: AuthUser | undefined,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<PostDetail> {
    return this.postsService.getById(id, user?.userId);
  }
}
