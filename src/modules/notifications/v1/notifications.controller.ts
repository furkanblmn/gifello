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
  NotificationResponseDto,
  ReadAllNotificationsResponseDto,
} from '../dto/notification-response.dto';
import {
  CountResponseDto,
  SuccessResponseDto,
} from '../../../common/dto/common-response.dto';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import type { AuthUser } from '../../auth/types/auth-user.type';
import {
  RegisterDeviceDto,
  UnregisterDeviceDto,
} from '../dto/register-device.dto';
import {
  NotificationsService,
  type NotificationListItem,
} from '../notifications.service';

@ApiTags('Notifications')
@ApiBearerAuth('bearer')
@UseGuards(JwtAuthGuard)
@Controller({
  path: 'notifications',
  version: '1',
})
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @ApiOkResponse({ type: NotificationResponseDto, isArray: true })
  @Get()
  @ApiOperation({ summary: 'List notifications for the current user' })
  listForCurrentUser(
    @CurrentUser() user: AuthUser,
  ): Promise<NotificationListItem[]> {
    return this.notificationsService.listForUser(user.userId);
  }

  @ApiOkResponse({ type: CountResponseDto })
  @Get('unread-count')
  @ApiOperation({ summary: 'Count unread notifications (badge)' })
  unreadCount(@CurrentUser() user: AuthUser): Promise<{ count: number }> {
    return this.notificationsService.unreadCount(user.userId);
  }

  @ApiCreatedResponse({ type: ReadAllNotificationsResponseDto })
  @Post('read-all')
  @ApiOperation({ summary: 'Mark every notification as read' })
  markAllAsRead(@CurrentUser() user: AuthUser) {
    return this.notificationsService.markAllAsRead(user.userId);
  }

  @ApiCreatedResponse({ type: SuccessResponseDto })
  @Post('devices')
  @ApiOperation({
    summary:
      'Register this phone for push notifications (iOS APNs token or Android FCM token)',
  })
  @ApiBody({ type: RegisterDeviceDto })
  registerDevice(
    @CurrentUser() user: AuthUser,
    @Body() dto: RegisterDeviceDto,
  ) {
    return this.notificationsService.registerDevice(user.userId, dto);
  }

  @ApiCreatedResponse({ type: SuccessResponseDto })
  @Post('devices/unregister')
  @ApiOperation({ summary: 'Stop push notifications for this phone (logout)' })
  @ApiBody({ type: UnregisterDeviceDto })
  unregisterDevice(
    @CurrentUser() user: AuthUser,
    @Body() dto: UnregisterDeviceDto,
  ) {
    return this.notificationsService.unregisterDevice(user.userId, dto.token);
  }

  @ApiCreatedResponse({ type: NotificationResponseDto })
  @Post(':id/read')
  @ApiOperation({ summary: 'Mark one notification as read' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  markAsRead(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<NotificationListItem> {
    return this.notificationsService.markAsRead(user.userId, id);
  }

  @ApiOkResponse({ type: SuccessResponseDto })
  @Delete(':id')
  @ApiOperation({ summary: 'Delete one notification' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  remove(@CurrentUser() user: AuthUser, @Param('id', ParseIntPipe) id: number) {
    return this.notificationsService.remove(user.userId, id);
  }
}
