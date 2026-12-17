import { PostType, Prisma, type PostMedia } from '@prisma/client';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { onDuplicate } from '../../common/utils/prisma-errors';
import type { AuthUser } from '../auth/types/auth-user.type';
import { CreatePostDto } from './dto/create-post.dto';
import { collectHashtags } from './hashtag.util';
import {
  PostPresenterService,
  type PostCard,
  type PostViewerFields,
} from './post-presenter.service';

type PostAuthorSummary = {
  id: number;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
};

type UserLocationRow = {
  id: number;
  username?: string;
  latitude: Prisma.Decimal | null;
  longitude: Prisma.Decimal | null;
};

type AppSettingLookup = {
  value: string;
};

type AppSettingDelegate = {
  findUnique(args: {
    where: {
      key: string;
    };
    select: {
      value: true;
    };
  }): Promise<AppSettingLookup | null>;
};

/** Post list items keep every previous field and add the flat viewer fields. */
export type PostListItem = PostCard;

export type PostDetailComment = {
  id: number;
  body: string;
  parentCommentId: number | null;
  repliesCount: number;
  likesCount: number;
  createdAt: Date;
  user: PostAuthorSummary;
};

export type PostDetail = {
  id: number;
  userId: number;
  type: PostType;
  hasScent: boolean;
  caption: string | null;
  visibility: string;
  commentsDisabled: boolean;
  likesCount: number;
  commentsCount: number;
  savesCount: number;
  mediaCount: number;
  viewsCount: number;
  musicTitle: string | null;
  musicSource: string | null;
  publishedAt: Date | null;
  archivedAt: Date | null;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  user: PostAuthorSummary;
  mediaItems: PostMedia[];
  comments: PostDetailComment[];
} & PostViewerFields;

const authorSelect = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
} satisfies Prisma.UserSelect;

const postDetailInclude = {
  user: { select: authorSelect },
  mediaItems: {
    orderBy: {
      sortOrder: 'asc',
    },
  },
  hashtags: {
    select: { hashtag: { select: { tag: true } } },
  },
  comments: {
    where: {
      deletedAt: null,
      parentCommentId: null,
    },
    include: {
      user: { select: authorSelect },
    },
    orderBy: {
      createdAt: 'asc',
    },
    take: 20,
  },
} satisfies Prisma.PostInclude;

type SelectedPostDetailRow = Prisma.PostGetPayload<{
  include: typeof postDetailInclude;
}>;

@Injectable()
export class PostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly presenter: PostPresenterService,
  ) {}

  list(type?: PostType, viewerId?: number): Promise<PostListItem[]> {
    // VIDEO posts live in the video tab; older app builds don't know the type.
    return this.presenter.findCards(
      viewerId,
      type ? { type } : { type: { not: PostType.VIDEO } },
      {
        take: 20,
      },
    );
  }

  listVideos(
    viewerId?: number,
    cursor?: number,
    limit = 20,
  ): Promise<PostListItem[]> {
    return this.presenter.findCards(
      viewerId,
      { type: PostType.VIDEO },
      { cursor, take: limit, orderBy: [{ id: 'desc' }] },
    );
  }

  async getById(id: number, viewerId?: number): Promise<PostDetail> {
    const visible = await this.presenter.visibleWhere(viewerId);
    const post = await this.prisma.post.findFirst({
      where: { AND: [{ id }, visible] },
      include: postDetailInclude,
    });

    if (!post) {
      throw new NotFoundException('Post not found.');
    }

    return this.toPostDetail(post, viewerId);
  }

  async create(user: AuthUser, dto: CreatePostDto): Promise<PostDetail> {
    const type = dto.type ?? PostType.STANDARD;
    const mediaItems = dto.mediaItems ?? [];
    const caption = (dto.caption ?? '').trim();
    const hasScent = dto.hasScent ?? false;
    const tags = collectHashtags(caption, dto.tags);

    if (type === PostType.GOSSIP_CAULDRON) {
      if (!caption) {
        throw new BadRequestException('Post caption is required.');
      }

      if (mediaItems.length > 0) {
        throw new BadRequestException(
          'Gossip cauldron posts are text-only and cannot include media.',
        );
      }
    }

    if (type === PostType.STANDARD && !caption && mediaItems.length === 0) {
      throw new BadRequestException(
        'A post needs a caption or at least one media item.',
      );
    }

    if (
      type === PostType.VIDEO &&
      (mediaItems.length !== 1 || mediaItems[0].mediaType !== 'VIDEO')
    ) {
      throw new BadRequestException(
        'Video posts must contain exactly one VIDEO media item.',
      );
    }

    if (hasScent) {
      const authorLocation = await this.prisma.user.findUnique({
        where: { id: user.userId },
        select: {
          latitude: true,
          longitude: true,
        },
      });

      if (!authorLocation?.latitude || !authorLocation.longitude) {
        throw new BadRequestException(
          'Scent posts require the author to have a saved location.',
        );
      }
    }

    if (tags.length) {
      await this.prisma.hashtag.createMany({
        data: tags.map((tag) => ({ tag, normalizedTag: tag })),
        skipDuplicates: true,
      });
    }

    const createdPostId = await this.prisma.$transaction(async (tx) => {
      const createdPost = await tx.post.create({
        data: {
          userId: user.userId,
          type,
          hasScent,
          caption: caption || null,
          visibility: dto.visibility ?? 'PUBLIC',
          commentsDisabled: dto.commentsDisabled ?? false,
          mediaCount: mediaItems.length,
          musicTitle: dto.musicTitle?.trim() || null,
          musicSource: dto.musicSource?.trim() || null,
          publishedAt: new Date(),
          mediaItems: mediaItems.length
            ? {
                create: mediaItems.map((item, index) => ({
                  mediaType: item.mediaType,
                  storageKey: item.storageKey,
                  mediaUrl: item.mediaUrl,
                  thumbnailUrl: item.thumbnailUrl ?? null,
                  mimeType: item.mimeType ?? null,
                  width: item.width ?? null,
                  height: item.height ?? null,
                  durationMs: item.durationMs ?? null,
                  fileSizeBytes: item.fileSizeBytes ?? null,
                  sortOrder: index,
                })),
              }
            : undefined,
        },
        select: { id: true },
      });

      if (tags.length) {
        const hashtags = await tx.hashtag.findMany({
          where: { normalizedTag: { in: tags } },
          select: { id: true },
        });
        await tx.hashtag.updateMany({
          where: { id: { in: hashtags.map((hashtag) => hashtag.id) } },
          data: { postsCount: { increment: 1 } },
        });
        await tx.postHashtag.createMany({
          data: hashtags.map((hashtag) => ({
            postId: createdPost.id,
            hashtagId: hashtag.id,
          })),
        });
      }

      await tx.user.update({
        where: { id: user.userId },
        data: {
          postsCount: {
            increment: 1,
          },
        },
      });

      return createdPost.id;
    });

    if (hasScent) {
      await this.notifyNearbyUsersForScentPost(
        createdPostId,
        user.userId,
        caption,
      );
    }

    const createdPost = await this.prisma.post.findUniqueOrThrow({
      where: { id: createdPostId },
      include: postDetailInclude,
    });

    return this.toPostDetail(createdPost, user.userId);
  }

  async listGossipCauldron(viewerId?: number): Promise<PostListItem[]> {
    return this.list(PostType.GOSSIP_CAULDRON, viewerId);
  }

  /** Counts one view of a (video) post. Returns the new view count. */
  async registerView(
    id: number,
    viewerId?: number,
  ): Promise<{ viewCount: number }> {
    await this.getVisibleIdOrThrow(id, viewerId);

    const post = await this.prisma.post.update({
      where: { id },
      data: { viewsCount: { increment: 1 } },
      select: { viewsCount: true },
    });

    return { viewCount: post.viewsCount };
  }

  async save(
    userId: number,
    postId: number,
  ): Promise<{ isSaved: true; saveCount: number }> {
    await this.getVisibleIdOrThrow(postId, userId);

    const currentSaves = async () =>
      (
        await this.prisma.post.findUniqueOrThrow({
          where: { id: postId },
          select: { savesCount: true },
        })
      ).savesCount;
    const saveCount = await onDuplicate(
      () =>
        this.prisma.$transaction(async (tx) => {
          const existing = await tx.savedPost.findUnique({
            where: { userId_postId: { userId, postId } },
            select: { id: true },
          });

          if (!existing) {
            await tx.savedPost.create({ data: { userId, postId } });
            const post = await tx.post.update({
              where: { id: postId },
              data: { savesCount: { increment: 1 } },
              select: { savesCount: true },
            });
            return post.savesCount;
          }

          const post = await tx.post.findUniqueOrThrow({
            where: { id: postId },
            select: { savesCount: true },
          });
          return post.savesCount;
        }),
      currentSaves,
    );

    return { isSaved: true, saveCount };
  }

  async unsave(
    userId: number,
    postId: number,
  ): Promise<{ isSaved: false; saveCount: number }> {
    const saveCount = await this.prisma.$transaction(async (tx) => {
      const deleted = await tx.savedPost.deleteMany({
        where: { userId, postId },
      });
      const post = await tx.post.findUnique({
        where: { id: postId },
        select: { savesCount: true },
      });

      if (!post) {
        throw new NotFoundException('Post not found.');
      }

      if (deleted.count > 0 && post.savesCount > 0) {
        const updated = await tx.post.update({
          where: { id: postId },
          data: { savesCount: { decrement: 1 } },
          select: { savesCount: true },
        });
        return updated.savesCount;
      }

      return post.savesCount;
    });

    return { isSaved: false, saveCount };
  }

  async listSaved(userId: number, limit = 20): Promise<PostListItem[]> {
    const saved = await this.prisma.savedPost.findMany({
      where: { userId },
      select: { id: true, postId: true },
      orderBy: { id: 'desc' },
      take: limit,
    });

    if (!saved.length) {
      return [];
    }

    const cards = await this.presenter.findCards(
      userId,
      { id: { in: saved.map((item) => item.postId) } },
      { take: saved.length },
    );
    const byId = new Map(cards.map((card) => [card.id, card]));

    // Keep "most recently saved first" order.
    return saved
      .map((item) => byId.get(item.postId))
      .filter((card): card is PostCard => Boolean(card));
  }

  private async getVisibleIdOrThrow(id: number, viewerId?: number) {
    const visible = await this.presenter.visibleWhere(viewerId);
    const post = await this.prisma.post.findFirst({
      where: { AND: [{ id }, visible] },
      select: { id: true },
    });

    if (!post) {
      throw new NotFoundException('Post not found.');
    }

    return post.id;
  }

  private async toPostDetail(
    row: SelectedPostDetailRow,
    viewerId?: number,
  ): Promise<PostDetail> {
    const [viewerFields] = await this.presenter.viewerFields(viewerId, [row]);

    return {
      id: row.id,
      userId: row.userId,
      type: row.type,
      hasScent: row.hasScent,
      caption: row.caption,
      visibility: row.visibility,
      commentsDisabled: row.commentsDisabled,
      likesCount: row.likesCount,
      commentsCount: row.commentsCount,
      savesCount: row.savesCount,
      mediaCount: row.mediaCount,
      viewsCount: row.viewsCount,
      musicTitle: row.musicTitle,
      musicSource: row.musicSource,
      publishedAt: row.publishedAt,
      archivedAt: row.archivedAt,
      deletedAt: row.deletedAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      user: row.user,
      mediaItems: row.mediaItems,
      comments: row.comments.map((comment) => ({
        id: comment.id,
        body: comment.body,
        parentCommentId: comment.parentCommentId,
        repliesCount: comment.repliesCount,
        likesCount: comment.likesCount,
        createdAt: comment.createdAt,
        user: comment.user,
      })),
      ...viewerFields,
    };
  }
  private async notifyNearbyUsersForScentPost(
    postId: number,
    actorUserId: number,
    caption: string,
  ) {
    const actor = (await this.prisma.user.findUnique({
      where: { id: actorUserId },
      select: {
        id: true,
        username: true,
        latitude: true,
        longitude: true,
      },
    })) as UserLocationRow | null;

    if (!actor?.latitude || !actor.longitude) {
      return;
    }

    const radiusMeters = await this.getScentRadiusMeters();
    const candidateUsers = (await this.prisma.user.findMany({
      where: {
        id: {
          not: actorUserId,
        },
        status: 'ACTIVE',
        deletedAt: null,
        latitude: {
          not: null,
        },
        longitude: {
          not: null,
        },
      },
      select: {
        id: true,
        latitude: true,
        longitude: true,
      },
    })) as UserLocationRow[];

    const nearbyUserIds = candidateUsers
      .filter((candidate) => {
        if (!candidate.latitude || !candidate.longitude) {
          return false;
        }

        const distance = this.calculateDistanceMeters(
          Number(actor.latitude),
          Number(actor.longitude),
          Number(candidate.latitude),
          Number(candidate.longitude),
        );

        return distance <= radiusMeters;
      })
      .map((candidate) => candidate.id);

    if (!nearbyUserIds.length) {
      return;
    }

    await this.prisma.notification.createMany({
      data: nearbyUserIds.map((recipientUserId) => ({
        recipientUserId,
        actorUserId,
        type: 'SCENT_POST_NEARBY',
        postId,
        title: 'Yakınında yeni bir koku postu var',
        body: caption.slice(0, 160),
      })),
    });
  }

  private async getScentRadiusMeters(): Promise<number> {
    const appSettingDelegate = this.prisma
      .appSetting as unknown as AppSettingDelegate;

    const setting = await appSettingDelegate.findUnique({
      where: {
        key: 'POST_SCENT_RADIUS_METERS',
      },
      select: {
        value: true,
      },
    });

    const parsed = Number(setting?.value ?? '300');

    if (!Number.isFinite(parsed) || parsed <= 0) {
      return 300;
    }

    return parsed;
  }

  private calculateDistanceMeters(
    fromLat: number,
    fromLng: number,
    toLat: number,
    toLng: number,
  ): number {
    const earthRadiusMeters = 6_371_000;
    const dLat = this.toRadians(toLat - fromLat);
    const dLng = this.toRadians(toLng - fromLng);
    const lat1 = this.toRadians(fromLat);
    const lat2 = this.toRadians(toLat);

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return earthRadiusMeters * c;
  }

  private toRadians(value: number): number {
    return (value * Math.PI) / 180;
  }
}
