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
  FollowRequestResponseDto,
  FollowStateResponseDto,
  FollowerResponseDto,
  FollowingResponseDto,
  RejectAllRequestsResponseDto,
} from '../dto/follow-response.dto';
import { SuccessResponseDto } from '../../../common/dto/common-response.dto';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { OptionalUser } from '../../auth/decorators/optional-user.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../auth/guards/optional-jwt-auth.guard';
import type { AuthUser } from '../../auth/types/auth-user.type';
import {
  FollowsService,
  type FollowFollowerListItem,
  type FollowFollowingListItem,
  type FollowRequestListItem,
  type FollowState,
} from '../follows.service';

@ApiTags('Follows')
@ApiBearerAuth('bearer')
@Controller({
  path: 'follows',
  version: '1',
})
export class FollowsController {
  constructor(private readonly followsService: FollowsService) {}

  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: FollowRequestResponseDto, isArray: true })
  @Get('requests/received')
  @ApiOperation({
    summary: 'List follow requests received by the current user',
  })
  listReceivedRequests(
    @CurrentUser() user: AuthUser,
  ): Promise<FollowRequestListItem[]> {
    return this.followsService.listReceivedRequests(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: RejectAllRequestsResponseDto })
  @Delete('requests/received')
  @ApiOperation({
    summary: 'Reject every pending follow request ("hepsini sil")',
  })
  rejectAllRequests(@CurrentUser() user: AuthUser) {
    return this.followsService.rejectAllRequests(user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiCreatedResponse({ type: FollowRequestResponseDto })
  @Post('requests/:id/approve')
  @ApiOperation({ summary: 'Approve a follow request' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  approveRequest(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<FollowRequestListItem> {
    return this.followsService.approveRequest(user.userId, id);
  }

  @UseGuards(JwtAuthGuard)
  @ApiCreatedResponse({ type: FollowRequestResponseDto })
  @Post('requests/:id/reject')
  @ApiOperation({ summary: 'Reject a follow request' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  rejectRequest(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<FollowRequestListItem> {
    return this.followsService.rejectRequest(user.userId, id);
  }

  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: SuccessResponseDto })
  @Delete('followers/:userId')
  @ApiOperation({ summary: 'Remove a user from my followers' })
  @ApiParam({ name: 'userId', type: Number, example: 2 })
  removeFollower(
    @CurrentUser() user: AuthUser,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.followsService.removeFollower(user.userId, userId);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @ApiOkResponse({ type: FollowerResponseDto, isArray: true })
  @Get(':userId/followers')
  @ApiOperation({ summary: 'List followers for a user' })
  @ApiParam({ name: 'userId', type: Number, example: 1 })
  listFollowers(
    @OptionalUser() user: AuthUser | undefined,
    @Param('userId', ParseIntPipe) userId: number,
  ): Promise<FollowFollowerListItem[]> {
    return this.followsService.listFollowers(userId, user?.userId);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @ApiOkResponse({ type: FollowingResponseDto, isArray: true })
  @Get(':userId/following')
  @ApiOperation({ summary: 'List accounts a user follows' })
  @ApiParam({ name: 'userId', type: Number, example: 1 })
  listFollowing(
    @OptionalUser() user: AuthUser | undefined,
    @Param('userId', ParseIntPipe) userId: number,
  ): Promise<FollowFollowingListItem[]> {
    return this.followsService.listFollowing(userId, user?.userId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiCreatedResponse({ type: FollowStateResponseDto })
  @Post(':userId')
  @ApiOperation({
    summary:
      'Follow a user. Private accounts receive a follow request instead (status REQUESTED).',
  })
  @ApiParam({ name: 'userId', type: Number, example: 2 })
  follow(
    @CurrentUser() user: AuthUser,
    @Param('userId', ParseIntPipe) userId: number,
  ): Promise<FollowState> {
    return this.followsService.follow(user.userId, userId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: FollowStateResponseDto })
  @Delete(':userId')
  @ApiOperation({
    summary: 'Unfollow a user or cancel a pending follow request',
  })
  @ApiParam({ name: 'userId', type: Number, example: 2 })
  unfollow(
    @CurrentUser() user: AuthUser,
    @Param('userId', ParseIntPipe) userId: number,
  ): Promise<FollowState> {
    return this.followsService.unfollow(user.userId, userId);
  }
}
