import { NotificationType, Prisma } from '@prisma/client';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { ViewerContextService } from '../users/viewer-context.service';
import { RegisterDeviceDto } from './dto/register-device.dto';
import {
  NOTIFICATION_ACTION_TEXT,
  NOTIFICATION_PREFERENCE,
} from './notification-text';
import { PushService } from './push/push.service';

const notificationInclude = {
  actorUser: {
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarUrl: true,
    },
  },
  post: {
    select: {
      id: true,
      mediaItems: {
        select: { mediaUrl: true, thumbnailUrl: true },
        orderBy: { sortOrder: 'asc' },
        take: 1,
      },
    },
  },
  followRequest: {
    select: { id: true, status: true },
  },
} satisfies Prisma.NotificationInclude;

type NotificationRow = Prisma.NotificationGetPayload<{
  include: typeof notificationInclude;
}>;

export type NotificationListItem = Omit<
  NotificationRow,
  'post' | 'followRequest'
> & {
  username: string | null;
  handle: string | null;
  avatarUrl: string | null;
  action: string;
  thumbnailUrl: string | null;
  isFollowRequest: boolean;
};

export type NotifyInput = {
  recipientUserId: number;
  actorUserId?: number | null;
  type: NotificationType;
  postId?: number;
  commentId?: number;
  messageId?: number;
  followRequestId?: number;
  title?: string;
  body?: string;
  /** false = push only, no row in the notification list (chat messages). */
  persist?: boolean;
  /** Extra deep-link data sent with the push. */
  pushData?: Record<string, string>;
};

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly push: PushService,
    private readonly viewerContext: ViewerContextService,
  ) {}

  async listForUser(userId: number): Promise<NotificationListItem[]> {
    const hiddenUserIds = await this.viewerContext.getHiddenUserIds(userId);
    const rows = await this.prisma.notification.findMany({
      where: {
        recipientUserId: userId,
        ...(hiddenUserIds.length
          ? {
              OR: [
                { actorUserId: null },
                { actorUserId: { notIn: hiddenUserIds } },
              ],
            }
          : {}),
      },
      include: notificationInclude,
      orderBy: {
        createdAt: 'desc',
      },
      take: 50,
    });

    return rows.map((row) => this.toListItem(row));
  }

  async unreadCount(userId: number): Promise<{ count: number }> {
    const count = await this.prisma.notification.count({
      where: { recipientUserId: userId, isRead: false },
    });

    return { count };
  }

  async markAsRead(userId: number, id: number): Promise<NotificationListItem> {
    await this.findOwnedOrThrow(userId, id);

    const row = await this.prisma.notification.update({
      where: { id },
      data: {
        isRead: true,
        readAt: new Date(),
      },
      include: notificationInclude,
    });

    return this.toListItem(row);
  }

  async markAllAsRead(
    userId: number,
  ): Promise<{ success: true; updated: number }> {
    const result = await this.prisma.notification.updateMany({
      where: { recipientUserId: userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });

    return { success: true, updated: result.count };
  }

  async remove(userId: number, id: number): Promise<{ success: true }> {
    await this.findOwnedOrThrow(userId, id);
    await this.prisma.notification.delete({ where: { id } });

    return { success: true };
  }

  async registerDevice(
    userId: number,
    dto: RegisterDeviceDto,
  ): Promise<{ success: true }> {
    const data = {
      userId,
      platform: dto.platform,
      deviceId: dto.deviceId ?? null,
      appVersion: dto.appVersion ?? null,
      lastSeenAt: new Date(),
    };

    // A token belongs to one device; re-registering moves it to the new user.
    await this.prisma.deviceToken.upsert({
      where: { token: dto.token },
      create: { ...data, token: dto.token },
      update: data,
    });

    return { success: true };
  }

  async unregisterDevice(
    userId: number,
    token: string,
  ): Promise<{ success: true }> {
    await this.prisma.deviceToken.deleteMany({ where: { userId, token } });

    return { success: true };
  }

  /**
   * Creates an in-app notification (unless persist=false) and sends a push.
   * Skips self-notifications, blocked pairs and disabled preferences.
   * Never throws: social actions must not fail because of notifications.
   */
  async notify(input: NotifyInput): Promise<void> {
    try {
      const actorId = input.actorUserId ?? null;

      if (actorId && actorId === input.recipientUserId) {
        return;
      }

      if (
        actorId &&
        (await this.viewerContext.isBlockedBetween(
          actorId,
          input.recipientUserId,
        ))
      ) {
        return;
      }

      const preferences = await this.prisma.notificationPreference.findUnique({
        where: { userId: input.recipientUserId },
      });
      const preferenceKey = NOTIFICATION_PREFERENCE[input.type];

      if (preferences && preferenceKey && !preferences[preferenceKey]) {
        return;
      }

      const actor = actorId
        ? await this.prisma.user.findUnique({
            where: { id: actorId },
            select: { username: true },
          })
        : null;
      const action = NOTIFICATION_ACTION_TEXT[input.type];
      const title = input.title ?? 'Gifello';
      const body =
        input.body ?? (actor ? `${actor.username} ${action}` : action);

      let notificationId: number | null = null;

      if (input.persist !== false) {
        const created = await this.prisma.notification.create({
          data: {
            recipientUserId: input.recipientUserId,
            actorUserId: actorId,
            type: input.type,
            postId: input.postId ?? null,
            commentId: input.commentId ?? null,
            messageId: input.messageId ?? null,
            followRequestId: input.followRequestId ?? null,
            title,
            body,
          },
          select: { id: true },
        });
        notificationId = created.id;
      }

      if (preferences && !preferences.pushEnabled) {
        return;
      }

      const unread = await this.prisma.notification.count({
        where: { recipientUserId: input.recipientUserId, isRead: false },
      });
      const data: Record<string, string> = {
        type: input.type,
        ...(notificationId ? { notificationId: String(notificationId) } : {}),
        ...(actorId ? { actorUserId: String(actorId) } : {}),
        ...(actor ? { actorUsername: actor.username } : {}),
        ...(input.postId ? { postId: String(input.postId) } : {}),
        ...(input.commentId ? { commentId: String(input.commentId) } : {}),
        ...(input.messageId ? { messageId: String(input.messageId) } : {}),
        ...(input.followRequestId
          ? { followRequestId: String(input.followRequestId) }
          : {}),
        ...(input.pushData ?? {}),
      };

      this.push.sendToUsers([input.recipientUserId], {
        title,
        body,
        data,
        badge: unread,
      });
    } catch (error) {
      this.logger.error(
        `Notification ${input.type} for user ${input.recipientUserId} failed: ${String(error)}`,
      );
    }
  }

  /** Removes notifications created by an action that was undone (unlike, unfollow). */
  async retract(where: {
    recipientUserId: number;
    actorUserId: number;
    type: NotificationType;
    postId?: number;
    commentId?: number;
  }): Promise<void> {
    await this.prisma.notification
      .deleteMany({ where })
      .catch((error) =>
        this.logger.warn(`Notification retract failed: ${String(error)}`),
      );
  }

  private async findOwnedOrThrow(userId: number, id: number) {
    const notification = await this.prisma.notification.findFirst({
      where: {
        id,
        recipientUserId: userId,
      },
      select: { id: true },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found.');
    }

    return notification;
  }

  private toListItem(row: NotificationRow): NotificationListItem {
    const { post, followRequest, ...rest } = row;
    const media = post?.mediaItems[0];

    return {
      ...rest,
      username: row.actorUser?.username ?? null,
      handle: row.actorUser?.username ?? null,
      avatarUrl: row.actorUser?.avatarUrl ?? null,
      action: NOTIFICATION_ACTION_TEXT[row.type],
      thumbnailUrl: media ? (media.thumbnailUrl ?? media.mediaUrl) : null,
      isFollowRequest:
        row.type === NotificationType.FOLLOW_REQUEST &&
        followRequest?.status === 'PENDING',
    };
  }
}
