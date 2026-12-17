import {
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
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import {
  LikeStateResponseDto,
  LikerResponseDto,
} from '../dto/like-response.dto';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { OptionalUser } from '../../auth/decorators/optional-user.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../auth/guards/optional-jwt-auth.guard';
import type { AuthUser } from '../../auth/types/auth-user.type';
import {
  LikesService,
  type CommentLikeListItem,
  type LikeState,
  type PostLikeListItem,
} from '../likes.service';

@ApiTags('Likes')
@ApiBearerAuth('bearer')
@Controller({
  path: 'likes',
  version: '1',
})
export class LikesController {
  constructor(private readonly likesService: LikesService) {}

  @UseGuards(OptionalJwtAuthGuard)
  @ApiOkResponse({ type: LikerResponseDto, isArray: true })
  @Get('posts/:postId')
  @ApiOperation({ summary: 'List users who liked a post' })
  @ApiParam({ name: 'postId', type: Number, example: 1 })
  listPostLikes(
    @OptionalUser() user: AuthUser | undefined,
    @Param('postId', ParseIntPipe) postId: number,
  ): Promise<PostLikeListItem[]> {
    return this.likesService.listPostLikes(postId, user?.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @ApiCreatedResponse({ type: LikeStateResponseDto })
  @Post('posts/:postId')
  @ApiOperation({ summary: 'Like a post (idempotent)' })
  @ApiParam({ name: 'postId', type: Number, example: 1 })
  likePost(
    @CurrentUser() user: AuthUser,
    @Param('postId', ParseIntPipe) postId: number,
  ): Promise<LikeState> {
    return this.likesService.likePost(user.userId, postId);
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @ApiOkResponse({ type: LikeStateResponseDto })
  @Delete('posts/:postId')
  @ApiOperation({ summary: 'Remove like from a post (idempotent)' })
  @ApiParam({ name: 'postId', type: Number, example: 1 })
  unlikePost(
    @CurrentUser() user: AuthUser,
    @Param('postId', ParseIntPipe) postId: number,
  ): Promise<LikeState> {
    return this.likesService.unlikePost(user.userId, postId);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @ApiOkResponse({ type: LikerResponseDto, isArray: true })
  @Get('comments/:commentId')
  @ApiOperation({ summary: 'List users who liked a comment' })
  @ApiParam({ name: 'commentId', type: Number, example: 1 })
  listCommentLikes(
    @OptionalUser() user: AuthUser | undefined,
    @Param('commentId', ParseIntPipe) commentId: number,
  ): Promise<CommentLikeListItem[]> {
    return this.likesService.listCommentLikes(commentId, user?.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @ApiCreatedResponse({ type: LikeStateResponseDto })
  @Post('comments/:commentId')
  @ApiOperation({ summary: 'Like a comment (idempotent)' })
  @ApiParam({ name: 'commentId', type: Number, example: 1 })
  likeComment(
    @CurrentUser() user: AuthUser,
    @Param('commentId', ParseIntPipe) commentId: number,
  ): Promise<LikeState> {
    return this.likesService.likeComment(user.userId, commentId);
  }

  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @ApiOkResponse({ type: LikeStateResponseDto })
  @Delete('comments/:commentId')
  @ApiOperation({ summary: 'Remove like from a comment (idempotent)' })
  @ApiParam({ name: 'commentId', type: Number, example: 1 })
  unlikeComment(
    @CurrentUser() user: AuthUser,
    @Param('commentId', ParseIntPipe) commentId: number,
  ): Promise<LikeState> {
    return this.likesService.unlikeComment(user.userId, commentId);
  }
}
