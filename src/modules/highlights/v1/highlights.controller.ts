import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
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
import { HighlightResponseDto } from '../dto/highlight-response.dto';
import { SuccessResponseDto } from '../../../common/dto/common-response.dto';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { OptionalUser } from '../../auth/decorators/optional-user.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../auth/guards/optional-jwt-auth.guard';
import type { AuthUser } from '../../auth/types/auth-user.type';
import { CreateHighlightDto, UpdateHighlightDto } from '../dto/highlight.dto';
import { HighlightsService, type HighlightItem } from '../highlights.service';

@ApiTags('Highlights')
@ApiBearerAuth('bearer')
@Controller({
  path: 'highlights',
  version: '1',
})
export class HighlightsController {
  constructor(private readonly highlightsService: HighlightsService) {}

  @UseGuards(OptionalJwtAuthGuard)
  @ApiOkResponse({ type: HighlightResponseDto, isArray: true })
  @Get('users/:userId')
  @ApiOperation({ summary: "List a user's highlights (profile rings)" })
  @ApiParam({ name: 'userId', type: Number, example: 1 })
  listByUser(
    @OptionalUser() user: AuthUser | undefined,
    @Param('userId', ParseIntPipe) userId: number,
  ): Promise<HighlightItem[]> {
    return this.highlightsService.listByUser(userId, user?.userId);
  }

  @UseGuards(OptionalJwtAuthGuard)
  @ApiOkResponse({ type: HighlightResponseDto })
  @Get(':id')
  @ApiOperation({ summary: 'Get one highlight with its slides' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  getById(
    @OptionalUser() user: AuthUser | undefined,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<HighlightItem> {
    return this.highlightsService.getById(id, user?.userId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiCreatedResponse({ type: HighlightResponseDto })
  @Post()
  @ApiOperation({
    summary: 'Create a highlight from story slides or uploaded slides',
  })
  @ApiBody({ type: CreateHighlightDto })
  create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateHighlightDto,
  ): Promise<HighlightItem> {
    return this.highlightsService.create(user.userId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: HighlightResponseDto })
  @Patch(':id')
  @ApiOperation({ summary: 'Rename, change cover or edit slides' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiBody({ type: UpdateHighlightDto })
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateHighlightDto,
  ): Promise<HighlightItem> {
    return this.highlightsService.update(user.userId, id, dto);
  }

  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: SuccessResponseDto })
  @Delete(':id')
  @ApiOperation({ summary: 'Delete a highlight' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.highlightsService.remove(user.userId, id);
  }
}
