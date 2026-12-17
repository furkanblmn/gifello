import {
  ConversationType,
  MessageType,
  NotificationType,
  Prisma,
  SharedContentType,
} from '@prisma/client';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { PostPresenterService } from '../posts/post-presenter.service';
import { ViewerContextService } from '../users/viewer-context.service';
import { SendMessageDto, ShareToChatDto } from './dto/chat.dto';

const userSummarySelect = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
} satisfies Prisma.UserSelect;

const conversationInclude = {
  conversation: {
    include: {
      participants: {
        where: {
          leftAt: null,
        },
        include: {
          user: { select: userSummarySelect },
        },
      },
      lastMessage: {
        select: {
          id: true,
          body: true,
          messageType: true,
          senderUserId: true,
          deletedAt: true,
          createdAt: true,
        },
      },
    },
  },
} satisfies Prisma.ConversationParticipantInclude;

type ConversationRow = Prisma.ConversationParticipantGetPayload<{
  include: typeof conversationInclude;
}>;

export type ConversationListItem = ConversationRow & {
  conversationId: number;
  name: string;
  handle: string | null;
  avatarUrl: string | null;
  otherUserId: number | null;
  preview: string | null;
  unreadCount: number;
  lastMessageAt: Date | null;
  typingBy: string | null;
};

const messageInclude = {
  senderUser: { select: userSummarySelect },
} satisfies Prisma.MessageInclude;

type MessageRow = Prisma.MessageGetPayload<{ include: typeof messageInclude }>;

export type MessageListItem = Omit<MessageRow, 'latitude' | 'longitude'> & {
  latitude: number | null;
  longitude: number | null;
  isOutgoing: boolean;
  time: Date;
  /** text | photo | video | voice | file | location | share | system */
  type: string;
  text: string | null;
  isSeen: boolean;
  isVideo: boolean;
  fileUrl: string | null;
  name: string | null;
  label: string | null;
  shared: {
    type: SharedContentType;
    id: number;
    previewUrl: string | null;
    caption: string | null;
  } | null;
};

const CLIENT_TYPE: Record<MessageType, string> = {
  TEXT: 'text',
  IMAGE: 'photo',
  VIDEO: 'video',
  AUDIO: 'voice',
  FILE: 'file',
  LOCATION: 'location',
  SHARE: 'share',
  SYSTEM: 'system',
};

const PREVIEW_TEXT: Record<MessageType, string> = {
  TEXT: '',
  IMAGE: '📷 Fotoğraf',
  VIDEO: '🎬 Video',
  AUDIO: '🎤 Sesli mesaj',
  FILE: '📎 Dosya',
  LOCATION: '📍 Konum',
  SHARE: '↗️ Paylaşım',
  SYSTEM: '',
};

@Injectable()
export class ChatService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly viewerContext: ViewerContextService,
    private readonly presenter: PostPresenterService,
    private readonly notifications: NotificationsService,
  ) {}

  async listConversations(userId: number): Promise<ConversationListItem[]> {
    const [rows, hidden] = await Promise.all([
      this.prisma.conversationParticipant.findMany({
        where: {
          userId,
          leftAt: null,
        },
        include: conversationInclude,
      }),
      this.viewerContext.getHiddenUserIds(userId),
    ]);

    const visible = rows.filter((row) => {
      if (row.conversation.conversationType !== ConversationType.DIRECT) {
        return true;
      }
      const other = row.conversation.participants.find(
        (participant) => participant.userId !== userId,
      );
      return !other || !hidden.includes(other.userId);
    });

    const unreadCounts = await Promise.all(
      visible.map((row) =>
        this.prisma.message.count({
          where: {
            conversationId: row.conversationId,
            senderUserId: { not: userId },
            deletedAt: null,
            ...(row.lastReadMessageId
              ? { id: { gt: row.lastReadMessageId } }
              : {}),
          },
        }),
      ),
    );

    return visible
      .map((row, index) =>
        this.toConversationItem(row, userId, unreadCounts[index]),
      )
      .sort(
        (a, b) =>
          (b.lastMessageAt ?? b.conversation.createdAt).getTime() -
          (a.lastMessageAt ?? a.conversation.createdAt).getTime(),
      );
  }

  /** Opens (or returns the existing) 1:1 conversation with another user. */
  async getOrCreateDirect(
    userId: number,
    otherUserId: number,
  ): Promise<ConversationListItem> {
    const conversationId = await this.ensureDirectConversation(
      userId,
      otherUserId,
    );
    const row = await this.prisma.conversationParticipant.findUniqueOrThrow({
      where: { conversationId_userId: { conversationId, userId } },
      include: conversationInclude,
    });
    const unread = await this.prisma.message.count({
      where: {
        conversationId,
        senderUserId: { not: userId },
        deletedAt: null,
        ...(row.lastReadMessageId ? { id: { gt: row.lastReadMessageId } } : {}),
      },
    });

    return this.toConversationItem(row, userId, unread);
  }

  async listMessages(
    userId: number,
    conversationId: number,
    cursor?: number,
    limit = 50,
  ): Promise<MessageListItem[]> {
    await this.getMembership(userId, conversationId);

    const rows = await this.prisma.message.findMany({
      where: {
        conversationId,
        ...(cursor ? { id: { lt: cursor } } : {}),
      },
      include: messageInclude,
      orderBy: {
        id: 'desc',
      },
      take: limit,
    });

    return this.toMessageItems(rows.reverse(), userId, conversationId);
  }

  async sendMessage(
    userId: number,
    conversationId: number,
    dto: SendMessageDto,
  ): Promise<MessageListItem> {
    const conversation = await this.getMembership(userId, conversationId);
    await this.assertNotBlocked(userId, conversation.otherUserIds);

    const text = dto.text?.trim() || null;
    let shared: { previewUrl: string | null } | null = null;

    switch (dto.type) {
      case MessageType.TEXT:
        if (!text) throw new BadRequestException('Message text is required.');
        break;
      case MessageType.IMAGE:
      case MessageType.VIDEO:
      case MessageType.AUDIO:
        if (!dto.mediaUrl) {
          throw new BadRequestException(
            `mediaUrl is required for ${dto.type}.`,
          );
        }
        break;
      case MessageType.FILE:
        if (!dto.mediaUrl || !dto.fileName) {
          throw new BadRequestException(
            'mediaUrl and fileName are required for FILE.',
          );
        }
        break;
      case MessageType.LOCATION:
        if (dto.latitude === undefined || dto.longitude === undefined) {
          throw new BadRequestException(
            'latitude and longitude are required for LOCATION.',
          );
        }
        break;
      case MessageType.SHARE:
        if (!dto.sharedType || !dto.sharedId) {
          throw new BadRequestException(
            'sharedType and sharedId are required for SHARE.',
          );
        }
        shared = await this.resolveShare(userId, dto.sharedType, dto.sharedId);

        // Never leak a preview of content a recipient is not allowed to see.
        if (
          shared.previewUrl &&
          !(await this.allCanSee(
            conversation.otherUserIds,
            dto.sharedType,
            dto.sharedId,
          ))
        ) {
          shared = { previewUrl: null };
        }
        break;
    }

    if (dto.replyToMessageId) {
      const reply = await this.prisma.message.findFirst({
        where: { id: dto.replyToMessageId, conversationId },
        select: { id: true },
      });

      if (!reply) {
        throw new BadRequestException('Replied message not found.');
      }
    }

    const message = await this.prisma.$transaction(async (tx) => {
      const created = await tx.message.create({
        data: {
          conversationId,
          senderUserId: userId,
          messageType: dto.type,
          body: text,
          mediaUrl: dto.mediaUrl ?? null,
          thumbnailUrl: dto.thumbnailUrl ?? shared?.previewUrl ?? null,
          fileName: dto.fileName ?? null,
          mimeType: dto.mimeType ?? null,
          fileSizeBytes: dto.fileSizeBytes ?? null,
          durationMs: dto.durationMs ?? null,
          latitude: dto.latitude ?? null,
          longitude: dto.longitude ?? null,
          locationLabel: dto.locationLabel ?? null,
          sharedType: dto.type === MessageType.SHARE ? dto.sharedType : null,
          sharedId: dto.type === MessageType.SHARE ? dto.sharedId : null,
          sharedPreviewUrl: shared?.previewUrl ?? null,
          replyToMessageId: dto.replyToMessageId ?? null,
        },
        include: messageInclude,
      });

      await tx.conversation.update({
        where: { id: conversationId },
        data: { lastMessageId: created.id, lastMessageAt: created.createdAt },
      });
      await tx.conversationParticipant.update({
        where: { conversationId_userId: { conversationId, userId } },
        data: { lastReadMessageId: created.id, lastReadAt: created.createdAt },
      });
      // A participant who hid the chat gets it back when a new message arrives.
      await tx.conversationParticipant.updateMany({
        where: {
          conversationId,
          userId: { in: conversation.otherUserIds },
          leftAt: { not: null },
        },
        data: { leftAt: null },
      });

      return created;
    });

    const preview = this.previewOf(message.messageType, message.body);
    const recipients = await this.prisma.conversationParticipant.findMany({
      where: {
        conversationId,
        userId: { not: userId },
        leftAt: null,
        isMuted: false,
      },
      select: { userId: true },
    });

    await Promise.all(
      recipients.map((recipient) =>
        this.notifications.notify({
          recipientUserId: recipient.userId,
          actorUserId: userId,
          type: NotificationType.MESSAGE_RECEIVED,
          messageId: message.id,
          persist: false,
          title: message.senderUser.username,
          body: preview ?? 'Yeni mesaj',
          pushData: { conversationId: String(conversationId) },
        }),
      ),
    );

    const [item] = await this.toMessageItems([message], userId, conversationId);
    return item;
  }

  /** Shares a story / post / video to one or more chats. */
  async share(userId: number, dto: ShareToChatDto): Promise<MessageListItem[]> {
    if (!dto.conversationId && !dto.userIds?.length) {
      throw new BadRequestException('Provide userIds or conversationId.');
    }

    // Validate access once before creating any chats.
    await this.resolveShare(userId, dto.sharedType, dto.sharedId);

    const conversationIds = new Set<number>();

    if (dto.conversationId) {
      await this.getMembership(userId, dto.conversationId);
      conversationIds.add(dto.conversationId);
    }

    for (const otherUserId of dto.userIds ?? []) {
      conversationIds.add(
        await this.ensureDirectConversation(userId, otherUserId),
      );
    }

    const messages: MessageListItem[] = [];

    for (const conversationId of conversationIds) {
      messages.push(
        await this.sendMessage(userId, conversationId, {
          type: MessageType.SHARE,
          sharedType: dto.sharedType,
          sharedId: dto.sharedId,
          text: dto.caption,
        }),
      );
    }

    return messages;
  }

  async markRead(
    userId: number,
    conversationId: number,
  ): Promise<{ success: true; lastReadMessageId: number | null }> {
    await this.getMembership(userId, conversationId);

    const latest = await this.prisma.message.findFirst({
      where: { conversationId },
      orderBy: { id: 'desc' },
      select: { id: true },
    });

    if (!latest) {
      return { success: true, lastReadMessageId: null };
    }

    const participant =
      await this.prisma.conversationParticipant.findUniqueOrThrow({
        where: { conversationId_userId: { conversationId, userId } },
        select: { lastReadMessageId: true },
      });
    const unread = await this.prisma.message.findMany({
      where: {
        conversationId,
        senderUserId: { not: userId },
        ...(participant.lastReadMessageId
          ? { id: { gt: participant.lastReadMessageId } }
          : {}),
      },
      select: { id: true },
    });
    const now = new Date();

    await this.prisma.$transaction([
      this.prisma.conversationParticipant.update({
        where: { conversationId_userId: { conversationId, userId } },
        data: { lastReadMessageId: latest.id, lastReadAt: now },
      }),
      this.prisma.messageRead.createMany({
        data: unread.map((message) => ({
          messageId: message.id,
          userId,
          readAt: now,
        })),
        skipDuplicates: true,
      }),
    ]);

    return { success: true, lastReadMessageId: latest.id };
  }

  private async ensureDirectConversation(
    userId: number,
    otherUserId: number,
  ): Promise<number> {
    if (userId === otherUserId) {
      throw new BadRequestException('You cannot message yourself.');
    }

    const other = await this.prisma.user.findFirst({
      where: { id: otherUserId, status: 'ACTIVE', deletedAt: null },
      select: { id: true },
    });

    if (!other) {
      throw new NotFoundException('User not found.');
    }

    await this.assertNotBlocked(userId, [otherUserId]);

    const existing = await this.prisma.conversation.findFirst({
      where: {
        conversationType: ConversationType.DIRECT,
        AND: [
          { participants: { some: { userId } } },
          { participants: { some: { userId: otherUserId } } },
        ],
      },
      select: { id: true },
    });

    if (existing) {
      await this.prisma.conversationParticipant.updateMany({
        where: { conversationId: existing.id, userId, leftAt: { not: null } },
        data: { leftAt: null },
      });
      return existing.id;
    }

    const created = await this.prisma.conversation.create({
      data: {
        conversationType: ConversationType.DIRECT,
        createdByUserId: userId,
        participants: {
          create: [{ userId }, { userId: otherUserId }],
        },
      },
      select: { id: true },
    });

    return created.id;
  }

  private async getMembership(userId: number, conversationId: number) {
    const membership = await this.prisma.conversationParticipant.findFirst({
      where: {
        userId,
        conversationId,
        leftAt: null,
      },
      select: {
        conversation: {
          select: {
            conversationType: true,
            participants: { select: { userId: true } },
          },
        },
      },
    });

    if (!membership) {
      throw new ForbiddenException(
        'You are not a participant in this conversation.',
      );
    }

    return {
      type: membership.conversation.conversationType,
      otherUserIds: membership.conversation.participants
        .map((participant) => participant.userId)
        .filter((id) => id !== userId),
    };
  }

  private async assertNotBlocked(userId: number, otherUserIds: number[]) {
    const hidden = await this.viewerContext.getHiddenUserIds(userId);

    if (otherUserIds.some((id) => hidden.includes(id))) {
      throw new ForbiddenException('You cannot message this user.');
    }
  }

  private async resolveShare(
    userId: number,
    sharedType: SharedContentType,
    sharedId: number,
  ): Promise<{ previewUrl: string | null }> {
    if (sharedType === SharedContentType.STORY) {
      const story = await this.prisma.story.findFirst({
        where: { id: sharedId, deletedAt: null, expiresAt: { gt: new Date() } },
        select: {
          userId: true,
          slides: {
            select: { mediaUrl: true, thumbnailUrl: true, isPhoto: true },
            orderBy: { sortOrder: 'asc' },
            take: 1,
          },
        },
      });

      if (
        !story ||
        !(await this.viewerContext.canViewUserContent(userId, story.userId))
      ) {
        throw new NotFoundException('Story not found.');
      }

      const slide = story.slides[0];
      return {
        previewUrl: slide
          ? (slide.thumbnailUrl ?? (slide.isPhoto ? slide.mediaUrl : null))
          : null,
      };
    }

    const visible = await this.presenter.visibleWhere(userId);
    const post = await this.prisma.post.findFirst({
      where: {
        AND: [
          { id: sharedId },
          visible,
          sharedType === SharedContentType.VIDEO ? { type: 'VIDEO' } : {},
        ],
      },
      select: {
        mediaItems: {
          select: { mediaType: true, mediaUrl: true, thumbnailUrl: true },
          orderBy: { sortOrder: 'asc' },
          take: 1,
        },
      },
    });

    if (!post) {
      throw new NotFoundException('Post not found.');
    }

    const media = post.mediaItems[0];
    return {
      previewUrl: media
        ? (media.thumbnailUrl ??
          (media.mediaType === 'VIDEO' ? null : media.mediaUrl))
        : null,
    };
  }

  private async allCanSee(
    userIds: number[],
    sharedType: SharedContentType,
    sharedId: number,
  ): Promise<boolean> {
    for (const userId of userIds) {
      try {
        await this.resolveShare(userId, sharedType, sharedId);
      } catch {
        return false;
      }
    }

    return true;
  }

  private previewOf(type: MessageType, body: string | null): string | null {
    if (type === MessageType.TEXT || type === MessageType.SYSTEM) {
      return body;
    }

    return body ? `${PREVIEW_TEXT[type]} · ${body}` : PREVIEW_TEXT[type];
  }

  private toConversationItem(
    row: ConversationRow,
    userId: number,
    unreadCount: number,
  ): ConversationListItem {
    const conversation = row.conversation;
    const others = conversation.participants.filter(
      (participant) => participant.userId !== userId,
    );
    const other =
      conversation.conversationType === ConversationType.DIRECT
        ? others[0]?.user
        : undefined;
    const last = conversation.lastMessage;

    return {
      ...row,
      conversationId: conversation.id,
      name:
        conversation.title ??
        other?.displayName ??
        other?.username ??
        others.map((participant) => participant.user.username).join(', '),
      handle: other?.username ?? null,
      avatarUrl: other?.avatarUrl ?? null,
      otherUserId: other?.id ?? null,
      preview: last
        ? last.deletedAt
          ? 'Mesaj silindi'
          : this.previewOf(last.messageType, last.body)
        : null,
      unreadCount,
      lastMessageAt: conversation.lastMessageAt,
      // Typing indicators need a realtime channel; not available over REST.
      typingBy: null,
    };
  }

  private async toMessageItems(
    rows: MessageRow[],
    userId: number,
    conversationId: number,
  ): Promise<MessageListItem[]> {
    const others = await this.prisma.conversationParticipant.findMany({
      where: { conversationId, userId: { not: userId } },
      select: { lastReadMessageId: true },
    });
    const seenUpTo = Math.max(
      0,
      ...others.map((participant) => participant.lastReadMessageId ?? 0),
    );

    return rows.map((row) => {
      const deleted = Boolean(row.deletedAt);

      const hidden = deleted
        ? {
            body: null,
            mediaUrl: null,
            thumbnailUrl: null,
            fileName: null,
            mimeType: null,
            fileSizeBytes: null,
            locationLabel: null,
            sharedPreviewUrl: null,
          }
        : {};
      const latitude = deleted ? null : row.latitude;
      const longitude = deleted ? null : row.longitude;

      return {
        ...row,
        ...hidden,
        latitude: latitude === null ? null : Number(latitude),
        longitude: longitude === null ? null : Number(longitude),
        isOutgoing: row.senderUserId === userId,
        time: row.createdAt,
        type: CLIENT_TYPE[row.messageType],
        text: deleted ? null : row.body,
        isSeen: row.senderUserId === userId ? row.id <= seenUpTo : true,
        isVideo: row.messageType === MessageType.VIDEO,
        fileUrl:
          !deleted &&
          (row.messageType === MessageType.FILE ||
            row.messageType === MessageType.AUDIO)
            ? row.mediaUrl
            : null,
        name: deleted ? null : row.fileName,
        label: deleted ? null : row.locationLabel,
        shared:
          !deleted &&
          row.messageType === MessageType.SHARE &&
          row.sharedType &&
          row.sharedId
            ? {
                type: row.sharedType,
                id: row.sharedId,
                previewUrl: row.sharedPreviewUrl,
                caption: deleted ? null : row.body,
              }
            : null,
      };
    });
  }
}
