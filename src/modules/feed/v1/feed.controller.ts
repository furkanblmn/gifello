import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import {
  clampLimit,
  optionalIntQuery,
  positiveCursor,
} from '../../../common/utils/pagination.util';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { PostCardResponseDto } from '../../posts/dto/post-response.dto';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import type { AuthUser } from '../../auth/types/auth-user.type';
import { FeedService, type FeedPostItem } from '../feed.service';

@ApiTags('Feed')
@Controller({
  path: 'feed',
  version: '1',
})
export class FeedController {
  constructor(private readonly feedService: FeedService) {}

  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: PostCardResponseDto, isArray: true })
  @Get()
  @ApiBearerAuth('bearer')
  @ApiOperation({
    summary:
      'Get the authenticated user home feed (own + followed accounts). Pass the last post id as cursor for the next page.',
  })
  @ApiQuery({ name: 'cursor', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getHomeFeed(
    @CurrentUser() user: AuthUser,
    @Query('cursor', optionalIntQuery()) cursor?: number,
    @Query('limit', optionalIntQuery()) limit?: number,
  ): Promise<FeedPostItem[]> {
    return this.feedService.getHomeFeed(
      user.userId,
      positiveCursor(cursor),
      clampLimit(limit, 25, 50),
    );
  }
}
