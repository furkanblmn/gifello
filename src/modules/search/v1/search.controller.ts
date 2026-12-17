import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { SearchResponseDto } from '../dto/search-response.dto';
import { OptionalUser } from '../../auth/decorators/optional-user.decorator';
import { OptionalJwtAuthGuard } from '../../auth/guards/optional-jwt-auth.guard';
import type { AuthUser } from '../../auth/types/auth-user.type';
import { SearchQueryDto } from '../dto/search-query.dto';
import { SearchService, type SearchResult } from '../search.service';

@ApiTags('Search')
@Controller({
  path: 'search',
  version: '1',
})
export class SearchController {
  constructor(private readonly searchService: SearchService) {}

  @UseGuards(OptionalJwtAuthGuard)
  @ApiBearerAuth('bearer')
  @ApiOperation({
    summary:
      'Search users, hashtags and posts. With a token, blocked users are excluded and isFollowing/isLiked are filled.',
  })
  @ApiBody({ type: SearchQueryDto })
  @ApiCreatedResponse({ type: SearchResponseDto })
  @Post()
  search(
    @OptionalUser() user: AuthUser | undefined,
    @Body() dto: SearchQueryDto,
  ): Promise<SearchResult> {
    return this.searchService.search(
      dto.text ?? '',
      user?.userId,
      dto.type,
      dto.limit,
    );
  }
}
