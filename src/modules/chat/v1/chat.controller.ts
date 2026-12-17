import {
  Body,
  Controller,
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
  ConversationListItemResponseDto,
  MarkConversationReadResponseDto,
  MessageResponseDto,
} from '../dto/chat-response.dto';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import type { AuthUser } from '../../auth/types/auth-user.type';
import {
  ChatService,
  type ConversationListItem,
  type MessageListItem,
} from '../chat.service';
import {
  CreateConversationDto,
  SendMessageDto,
  ShareToChatDto,
} from '../dto/chat.dto';
import {
  clampLimit,
  optionalIntQuery,
  positiveCursor,
} from '../../../common/utils/pagination.util';

@ApiTags('Chat')
@ApiBearerAuth('bearer')
@UseGuards(JwtAuthGuard)
@Controller({
  path: 'chat',
  version: '1',
})
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @ApiOkResponse({ type: ConversationListItemResponseDto, isArray: true })
  @Get('conversations')
  @ApiOperation({
    summary:
      'List conversations for the current user (preview, unreadCount, other user)',
  })
  listConversations(
    @CurrentUser() user: AuthUser,
  ): Promise<ConversationListItem[]> {
    return this.chatService.listConversations(user.userId);
  }

  @ApiCreatedResponse({ type: ConversationListItemResponseDto })
  @Post('conversations')
  @ApiOperation({ summary: 'Open (or get) a 1:1 conversation with a user' })
  @ApiBody({ type: CreateConversationDto })
  getOrCreateDirect(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateConversationDto,
  ): Promise<ConversationListItem> {
    return this.chatService.getOrCreateDirect(user.userId, dto.userId);
  }

  @ApiOkResponse({ type: MessageResponseDto, isArray: true })
  @Get('conversations/:id/messages')
  @ApiQuery({ name: 'cursor', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiOperation({
    summary:
      'List messages (oldest → newest). Pass the oldest loaded id as cursor for older pages.',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  listMessages(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) conversationId: number,
    @Query('cursor', optionalIntQuery()) cursor?: number,
    @Query('limit', optionalIntQuery()) limit?: number,
  ): Promise<MessageListItem[]> {
    return this.chatService.listMessages(
      user.userId,
      conversationId,
      positiveCursor(cursor),
      clampLimit(limit, 50, 100),
    );
  }

  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @ApiCreatedResponse({ type: MessageResponseDto })
  @Post('conversations/:id/messages')
  @ApiOperation({
    summary:
      'Send a text, photo, video, voice, file, location or share message',
  })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiBody({ type: SendMessageDto })
  sendMessage(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) conversationId: number,
    @Body() dto: SendMessageDto,
  ): Promise<MessageListItem> {
    return this.chatService.sendMessage(user.userId, conversationId, dto);
  }

  @Throttle({ default: { limit: 120, ttl: 60_000 } })
  @ApiCreatedResponse({ type: MarkConversationReadResponseDto })
  @Post('conversations/:id/read')
  @ApiOperation({ summary: 'Mark every message in the conversation as read' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  markRead(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) conversationId: number,
  ) {
    return this.chatService.markRead(user.userId, conversationId);
  }

  @ApiCreatedResponse({ type: MessageResponseDto, isArray: true })
  @Post('share')
  @ApiOperation({
    summary: 'Share a story, post or video to one or more people via chat',
  })
  @ApiBody({ type: ShareToChatDto })
  share(
    @CurrentUser() user: AuthUser,
    @Body() dto: ShareToChatDto,
  ): Promise<MessageListItem[]> {
    return this.chatService.share(user.userId, dto);
  }
}
