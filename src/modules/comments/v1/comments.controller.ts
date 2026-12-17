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
import { CommentResponseDto } from '../dto/comment-response.dto';
import { SuccessResponseDto } from '../../../common/dto/common-response.dto';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { OptionalUser } from '../../auth/decorators/optional-user.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../../auth/guards/optional-jwt-auth.guard';
import type { AuthUser } from '../../auth/types/auth-user.type';
import { CommentsService, type CommentListItem } from '../comments.service';
import { CreateCommentDto } from '../dto/create-comment.dto';

@ApiTags('Comments')
@ApiBearerAuth('bearer')
@Controller({
  path: 'comments',
  version: '1',
})
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) {}

  @UseGuards(OptionalJwtAuthGuard)
  @ApiOkResponse({ type: CommentResponseDto, isArray: true })
  @Get('post/:postId')
  @ApiOperation({ summary: 'List comments for a post' })
  @ApiParam({ name: 'postId', type: Number, example: 1 })
  listByPost(
    @OptionalUser() user: AuthUser | undefined,
    @Param('postId', ParseIntPipe) postId: number,
  ): Promise<CommentListItem[]> {
    return this.commentsService.listByPost(postId, user?.userId);
  }

  @UseGuards(JwtAuthGuard)
  @ApiCreatedResponse({ type: CommentResponseDto })
  @Post('post/:postId')
  @ApiOperation({ summary: 'Write a comment (or reply) on a post' })
  @ApiParam({ name: 'postId', type: Number, example: 1 })
  @ApiBody({ type: CreateCommentDto })
  create(
    @CurrentUser() user: AuthUser,
    @Param('postId', ParseIntPipe) postId: number,
    @Body() dto: CreateCommentDto,
  ): Promise<CommentListItem> {
    return this.commentsService.create(user.userId, postId, dto);
  }

  @UseGuards(JwtAuthGuard)
  @ApiOkResponse({ type: SuccessResponseDto })
  @Delete(':id')
  @ApiOperation({
    summary: 'Delete a comment (comment author or post owner)',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.commentsService.remove(user.userId, id);
  }
}
