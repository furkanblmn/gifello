import { Prisma } from '@prisma/client';
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { onDuplicate } from '../../common/utils/prisma-errors';
import { ViewerContextService } from '../users/viewer-context.service';
import { CreateStoryDto } from './dto/create-story.dto';
import {
  slideSelect,
  toSlideCreateData,
  toSlideView,
  type SlideView,
} from './story-slide.mapper';

const STORY_TTL_MS = 24 * 60 * 60 * 1000;

const storySelect = {
  id: true,
  userId: true,
  createdAt: true,
  expiresAt: true,
  user: { select: { id: true, username: true, avatarUrl: true } },
  slides: { select: slideSelect, orderBy: { sortOrder: 'asc' } },
} satisfies Prisma.StorySelect;

type StoryRow = Prisma.StoryGetPayload<{ select: typeof storySelect }>;

export type StoryItem = {
  id: number;
  userId: number;
  username: string;
  avatarUrl: string | null;
  createdAt: Date;
  expiresAt: Date;
  isSeen: boolean;
  slides: Array<SlideView & { storyId: number }>;
};

export type StoryTrayItem = {
  userId: number;
  username: string;
  avatarUrl: string | null;
  isMe: boolean;
  hasUnseen: boolean;
  stories: StoryItem[];
};

export type StoryViewerItem = {
  userId: number;
  username: string;
  avatarUrl: string | null;
  viewedAt: Date;
};

@Injectable()
export class StoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly viewerContext: ViewerContextService,
  ) {}

  async create(userId: number, dto: CreateStoryDto): Promise<StoryItem> {
    const story = await this.prisma.story.create({
      data: {
        userId,
        expiresAt: new Date(Date.now() + STORY_TTL_MS),
        slides: {
          create: dto.slides.map((slide, index) =>
            toSlideCreateData(slide, index),
          ),
        },
      },
      select: storySelect,
    });

    const [item] = await this.toItems([story], userId);
    return item;
  }

  /** Story ring on Home: own + followed accounts with active stories. */
  async tray(viewerId: number): Promise<StoryTrayItem[]> {
    const [followingIds, hiddenIds] = await Promise.all([
      this.viewerContext.getFollowingIds(viewerId),
      this.viewerContext.getHiddenUserIds(viewerId),
    ]);
    const authorIds = [viewerId, ...followingIds].filter(
      (id) => !hiddenIds.includes(id),
    );
    const rows = await this.prisma.story.findMany({
      where: {
        userId: { in: authorIds },
        deletedAt: null,
        expiresAt: { gt: new Date() },
        user: { status: 'ACTIVE', deletedAt: null },
      },
      select: storySelect,
      orderBy: { createdAt: 'asc' },
    });
    const items = await this.toItems(rows, viewerId);
    const groups = new Map<number, StoryTrayItem>();

    for (const item of items) {
      const group = groups.get(item.userId) ?? {
        userId: item.userId,
        username: item.username,
        avatarUrl: item.avatarUrl,
        isMe: item.userId === viewerId,
        hasUnseen: false,
        stories: [],
      };
      group.stories.push(item);
      group.hasUnseen ||= !item.isSeen;
      groups.set(item.userId, group);
    }

    const latest = (group: StoryTrayItem) =>
      group.stories[group.stories.length - 1].createdAt.getTime();

    return [...groups.values()].sort((a, b) => {
      if (a.isMe !== b.isMe) return a.isMe ? -1 : 1;
      if (a.hasUnseen !== b.hasUnseen) return a.hasUnseen ? -1 : 1;
      return latest(b) - latest(a);
    });
  }

  async listActiveByUser(
    ownerId: number,
    viewerId?: number,
  ): Promise<StoryItem[]> {
    if (!(await this.viewerContext.canViewUserContent(viewerId, ownerId))) {
      return [];
    }

    const rows = await this.prisma.story.findMany({
      where: {
        userId: ownerId,
        deletedAt: null,
        expiresAt: { gt: new Date() },
      },
      select: storySelect,
      orderBy: { createdAt: 'asc' },
    });

    return this.toItems(rows, viewerId);
  }

  /** Own stories including expired ones, newest first (for highlights). */
  async archive(userId: number): Promise<StoryItem[]> {
    const rows = await this.prisma.story.findMany({
      where: { userId, deletedAt: null },
      select: storySelect,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return this.toItems(rows, userId);
  }

  async markViewed(
    viewerId: number,
    storyId: number,
  ): Promise<{ success: true }> {
    const story = await this.prisma.story.findFirst({
      where: { id: storyId, deletedAt: null, expiresAt: { gt: new Date() } },
      select: { id: true, userId: true },
    });

    if (
      !story ||
      !(await this.viewerContext.canViewUserContent(viewerId, story.userId))
    ) {
      throw new NotFoundException('Story not found.');
    }

    if (story.userId !== viewerId) {
      await onDuplicate(
        () =>
          this.prisma.storyView.upsert({
            where: { storyId_userId: { storyId, userId: viewerId } },
            create: { storyId, userId: viewerId },
            update: {},
          }),
        () => Promise.resolve(null),
      );
    }

    return { success: true };
  }

  async listViewers(
    ownerId: number,
    storyId: number,
  ): Promise<StoryViewerItem[]> {
    const story = await this.prisma.story.findFirst({
      where: { id: storyId, deletedAt: null },
      select: { userId: true },
    });

    if (!story) {
      throw new NotFoundException('Story not found.');
    }

    if (story.userId !== ownerId) {
      throw new ForbiddenException('Only the owner can see story viewers.');
    }

    const views = await this.prisma.storyView.findMany({
      where: { storyId },
      select: {
        createdAt: true,
        user: { select: { id: true, username: true, avatarUrl: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return views.map((view) => ({
      userId: view.user.id,
      username: view.user.username,
      avatarUrl: view.user.avatarUrl,
      viewedAt: view.createdAt,
    }));
  }

  async remove(userId: number, storyId: number): Promise<{ success: true }> {
    const result = await this.prisma.story.updateMany({
      where: { id: storyId, userId, deletedAt: null },
      data: { deletedAt: new Date() },
    });

    if (!result.count) {
      throw new NotFoundException('Story not found.');
    }

    return { success: true };
  }

  private async toItems(
    rows: StoryRow[],
    viewerId?: number,
  ): Promise<StoryItem[]> {
    const seen = new Set<number>();

    if (viewerId && rows.length) {
      const views = await this.prisma.storyView.findMany({
        where: { userId: viewerId, storyId: { in: rows.map((row) => row.id) } },
        select: { storyId: true },
      });
      views.forEach((view) => seen.add(view.storyId));
    }

    return rows.map((row) => ({
      id: row.id,
      userId: row.userId,
      username: row.user.username,
      avatarUrl: row.user.avatarUrl,
      createdAt: row.createdAt,
      expiresAt: row.expiresAt,
      isSeen: row.userId === viewerId || seen.has(row.id),
      slides: row.slides.map((slide) => ({
        ...toSlideView(slide),
        storyId: row.id,
      })),
    }));
  }
}
