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
  BlockStateResponseDto,
  BlockedUserResponseDto,
} from '../dto/block-response.dto';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import type { AuthUser } from '../../auth/types/auth-user.type';
import { BlocksService, type BlockedUserItem } from '../blocks.service';

@ApiTags('Blocks')
@ApiBearerAuth('bearer')
@UseGuards(JwtAuthGuard)
@Controller({
  path: 'blocks',
  version: '1',
})
export class BlocksController {
  constructor(private readonly blocksService: BlocksService) {}

  @ApiOkResponse({ type: BlockedUserResponseDto, isArray: true })
  @Get()
  @ApiOperation({ summary: 'List users blocked by the current user' })
  list(@CurrentUser() user: AuthUser): Promise<BlockedUserItem[]> {
    return this.blocksService.list(user.userId);
  }

  @ApiCreatedResponse({ type: BlockStateResponseDto })
  @Post(':userId')
  @ApiOperation({
    summary:
      'Block a user. They disappear from feed, search, comments and chat; follows between you are removed.',
  })
  @ApiParam({ name: 'userId', type: Number, example: 2 })
  block(
    @CurrentUser() user: AuthUser,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.blocksService.block(user.userId, userId);
  }

  @ApiOkResponse({ type: BlockStateResponseDto })
  @Delete(':userId')
  @ApiOperation({ summary: 'Unblock a user' })
  @ApiParam({ name: 'userId', type: Number, example: 2 })
  unblock(
    @CurrentUser() user: AuthUser,
    @Param('userId', ParseIntPipe) userId: number,
  ) {
    return this.blocksService.unblock(user.userId, userId);
  }
}
