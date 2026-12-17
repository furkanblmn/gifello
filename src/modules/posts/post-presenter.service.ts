import { Prisma, type PostMedia } from '@prisma/client';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { ViewerContextService } from '../users/viewer-context.service';

export const postCardSelect = {
  id: true,
  userId: true,
  type: true,
  hasScent: true,
  caption: true,
  visibility: true,
  commentsDisabled: true,
  likesCount: true,
  commentsCount: true,
  savesCount: true,
  mediaCount: true,
  viewsCount: true,
  musicTitle: true,
  musicSource: true,
  publishedAt: true,
  archivedAt: true,
  deletedAt: true,
  createdAt: true,
  updatedAt: true,
  user: {
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarUrl: true,
      isVerified: true,
    },
  },
  mediaItems: {
    orderBy: { sortOrder: 'asc' },
  },
  hashtags: {
    select: { hashtag: { select: { tag: true } } },
  },
} satisfies Prisma.PostSelect;

export type PostCardRow = Prisma.PostGetPayload<{
  select: typeof postCardSelect;
}>;

/** Minimum shape the presenter needs to compute viewer-specific fields. */
export type PresentablePost = {
  id: number;
  userId: number;
  caption: string | null;
  likesCount: number;
  commentsCount: number;
  viewsCount: number;
  musicTitle: string | null;
  musicSource: string | null;
  user: {
    id: number;
    username: string;
    displayName: string | null;
    avatarUrl: string | null;
  };
  mediaItems: Array<Pick<PostMedia, 'mediaType' | 'mediaUrl' | 'thumbnailUrl'>>;
  hashtags: Array<{ hashtag: { tag: string } }>;
};

/** Flat, mobile-friendly fields added next to the existing post fields. */
export type PostViewerFields = {
  username: string;
  authorUsername: string;
  displayName: string | null;
  avatarUrl: string | null;
  likeCount: number;
  commentCount: number;
  viewCount: number;
  isLiked: boolean;
  isSaved: boolean;
  isFollowing: boolean;
  tags: string[];
  description: string | null;
  videoUri: string | null;
  thumbnailUrl: string | null;
  likedByName: string | null;
  likedByOthers: number;
};

export type PostCard = Omit<PostCardRow, 'hashtags'> & PostViewerFields;

@Injectable()
export class PostPresenterService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly viewerContext: ViewerContextService,
  ) {}

  /**
   * Where-clause for posts the viewer may see: published, not deleted, author
   * active and not blocked, and visibility / private-account rules respected.
   */
  async visibleWhere(viewerId?: number): Promise<Prisma.PostWhereInput> {
    const [hiddenUserIds, followingIds] = await Promise.all([
      this.viewerContext.getHiddenUserIds(viewerId),
      this.viewerContext.getFollowingIds(viewerId),
    ]);

    const audience: Prisma.PostWhereInput[] = [
      { visibility: 'PUBLIC', user: { isPrivate: false } },
    ];

    if (viewerId) {
      audience.push({ userId: viewerId });

      if (followingIds.length) {
        audience.push({
          userId: { in: followingIds },
          visibility: { in: ['PUBLIC', 'FOLLOWERS_ONLY'] },
        });
      }
    }

    return {
      AND: [
        { deletedAt: null, archivedAt: null, publishedAt: { not: null } },
        { user: { status: 'ACTIVE', deletedAt: null } },
        hiddenUserIds.length ? { userId: { notIn: hiddenUserIds } } : {},
        { OR: audience },
      ],
    };
  }

  async findCards(
    viewerId: number | undefined,
    where: Prisma.PostWhereInput,
    options: {
      take?: number;
      cursor?: number;
      orderBy?: Prisma.PostOrderByWithRelationInput[];
    } = {},
  ): Promise<PostCard[]> {
    const visible = await this.visibleWhere(viewerId);
    const rows = await this.prisma.post.findMany({
      where: {
        AND: [
          visible,
          where,
          options.cursor ? { id: { lt: options.cursor } } : {},
        ],
      },
      select: postCardSelect,
      orderBy: options.orderBy ?? [{ publishedAt: 'desc' }, { id: 'desc' }],
      take: options.take ?? 20,
    });

    return this.toCards(viewerId, rows);
  }

  async toCards(
    viewerId: number | undefined,
    rows: PostCardRow[],
  ): Promise<PostCard[]> {
    const fields = await this.viewerFields(viewerId, rows);

    return rows.map((row, index) => {
      const { hashtags: _hashtags, ...rest } = row;
      void _hashtags;
      return { ...rest, ...fields[index] };
    });
  }

  /** Computes the flat viewer fields for any post-like rows, in order. */
  async viewerFields(
    viewerId: number | undefined,
    rows: PresentablePost[],
  ): Promise<PostViewerFields[]> {
    const postIds = rows.map((row) => row.id);
    const authorIds = rows.map((row) => row.userId);

    const [liked, saved, following, likedBy] = await Promise.all([
      this.viewerContext.getLikedPostSet(viewerId, postIds),
      this.viewerContext.getSavedPostSet(viewerId, postIds),
      this.viewerContext.getFollowingSet(viewerId, authorIds),
      this.getLikedByNames(viewerId, rows),
    ]);

    return rows.map((row) => {
      const video = row.mediaItems.find((item) => item.mediaType === 'VIDEO');
      const first = row.mediaItems[0];
      const likedByName = likedBy.get(row.id) ?? null;

      return {
        username: row.user.username,
        authorUsername: row.user.username,
        displayName: row.user.displayName,
        avatarUrl: row.user.avatarUrl,
        likeCount: row.likesCount,
        commentCount: row.commentsCount,
        viewCount: row.viewsCount,
        isLiked: liked.has(row.id),
        isSaved: saved.has(row.id),
        isFollowing: following.has(row.userId),
        tags: row.hashtags.map((item) => item.hashtag.tag),
        description: row.caption,
        videoUri: video?.mediaUrl ?? null,
        thumbnailUrl: first
          ? (first.thumbnailUrl ??
            (first.mediaType === 'VIDEO' ? null : first.mediaUrl))
          : null,
        likedByName,
        likedByOthers: likedByName ? Math.max(row.likesCount - 1, 0) : 0,
      };
    });
  }

  /**
   * "Liked by X and N others": the latest liker the viewer follows, else the
   * latest liker. One small indexed query per post (take 1) instead of
   * loading every like row; blocked/blocking users are never named.
   */
  private async getLikedByNames(
    viewerId: number | undefined,
    rows: PresentablePost[],
  ): Promise<Map<number, string>> {
    const result = new Map<number, string>();
    const liked = rows.filter((row) => row.likesCount > 0);

    if (!liked.length) {
      return result;
    }

    const [followingIds, hiddenIds] = await Promise.all([
      this.viewerContext.getFollowingIds(viewerId),
      this.viewerContext.getHiddenUserIds(viewerId),
    ]);
    const excluded = viewerId ? [...hiddenIds, viewerId] : hiddenIds;
    const notExcluded = excluded.length ? { notIn: excluded } : {};
    const latestLiker = (postId: number, userFilter: Prisma.IntFilter) =>
      this.prisma.postLike.findFirst({
        where: { postId, userId: userFilter },
        orderBy: { createdAt: 'desc' },
        select: { user: { select: { username: true } } },
      });

    await Promise.all(
      liked.map(async (row) => {
        const fromFollowing = followingIds.length
          ? await latestLiker(row.id, { in: followingIds, ...notExcluded })
          : null;
        const like = fromFollowing ?? (await latestLiker(row.id, notExcluded));

        if (like) {
          result.set(row.id, like.user.username);
        }
      }),
    );

    return result;
  }
}
