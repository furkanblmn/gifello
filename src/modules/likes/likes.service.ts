import { NotificationType, Prisma } from '@prisma/client';
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { onDuplicate } from '../../common/utils/prisma-errors';
import { NotificationsService } from '../notifications/notifications.service';
import { PostPresenterService } from '../posts/post-presenter.service';
import { ViewerContextService } from '../users/viewer-context.service';

type LikerFields = {
  userId: number;
  username: string;
  handle: string;
  displayName: string | null;
  avatarUrl: string | null;
  isFollowing: boolean;
};

const likerSelect = {
  id: true,
  createdAt: true,
  user: {
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarUrl: true,
    },
  },
} satisfies Prisma.PostLikeSelect;

export type PostLikeListItem = Prisma.PostLikeGetPayload<{
  select: typeof likerSelect;
}> &
  LikerFields;

export type CommentLikeListItem = Prisma.CommentLikeGetPayload<{
  select: typeof likerSelect;
}> &
  LikerFields;

export type LikeState = {
  isLiked: boolean;
  likeCount: number;
};

@Injectable()
export class LikesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly presenter: PostPresenterService,
    private readonly viewerContext: ViewerContextService,
    private readonly notifications: NotificationsService,
  ) {}

  async listPostLikes(
    postId: number,
    viewerId?: number,
  ): Promise<PostLikeListItem[]> {
    await this.getVisiblePost(postId, viewerId);
    const hidden = await this.viewerContext.getHiddenUserIds(viewerId);
    const rows = await this.prisma.postLike.findMany({
      where: {
        postId,
        ...(hidden.length ? { userId: { notIn: hidden } } : {}),
      },
      select: likerSelect,
      orderBy: {
        createdAt: 'desc',
      },
    });

    return this.withLikerFields(rows, viewerId);
  }

  async listCommentLikes(
    commentId: number,
    viewerId?: number,
  ): Promise<CommentLikeListItem[]> {
    await this.getVisibleComment(commentId, viewerId);
    const hidden = await this.viewerContext.getHiddenUserIds(viewerId);
    const rows = await this.prisma.commentLike.findMany({
      where: {
        commentId,
        ...(hidden.length ? { userId: { notIn: hidden } } : {}),
      },
      select: likerSelect,
      orderBy: {
        createdAt: 'desc',
      },
    });

    return this.withLikerFields(rows, viewerId);
  }

  async likePost(userId: number, postId: number): Promise<LikeState> {
    const post = await this.getVisiblePost(postId, userId);
    const currentPostLikes = async () => ({
      created: false,
      likeCount: (
        await this.prisma.post.findUniqueOrThrow({
          where: { id: postId },
          select: { likesCount: true },
        })
      ).likesCount,
    });
    const { created, likeCount } = await onDuplicate(
      () =>
        this.prisma.$transaction(async (tx) => {
          const existing = await tx.postLike.findUnique({
            where: { postId_userId: { postId, userId } },
            select: { id: true },
          });

          if (existing) {
            const current = await tx.post.findUniqueOrThrow({
              where: { id: postId },
              select: { likesCount: true },
            });
            return { created: false, likeCount: current.likesCount };
          }

          await tx.postLike.create({ data: { postId, userId } });
          const updated = await tx.post.update({
            where: { id: postId },
            data: { likesCount: { increment: 1 } },
            select: { likesCount: true },
          });
          return { created: true, likeCount: updated.likesCount };
        }),
      currentPostLikes,
    );

    if (created) {
      await this.notifications.notify({
        recipientUserId: post.userId,
        actorUserId: userId,
        type: NotificationType.POST_LIKE,
        postId,
      });
    }

    return { isLiked: true, likeCount };
  }

  async unlikePost(userId: number, postId: number): Promise<LikeState> {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      select: { id: true, userId: true },
    });

    if (!post) {
      throw new NotFoundException('Post not found.');
    }

    const likeCount = await this.prisma.$transaction(async (tx) => {
      const deleted = await tx.postLike.deleteMany({
        where: { postId, userId },
      });
      const current = await tx.post.findUniqueOrThrow({
        where: { id: postId },
        select: { likesCount: true },
      });

      if (!deleted.count || current.likesCount <= 0) {
        return current.likesCount;
      }

      const updated = await tx.post.update({
        where: { id: postId },
        data: { likesCount: { decrement: 1 } },
        select: { likesCount: true },
      });
      return updated.likesCount;
    });

    await this.notifications.retract({
      recipientUserId: post.userId,
      actorUserId: userId,
      type: NotificationType.POST_LIKE,
      postId,
    });

    return { isLiked: false, likeCount };
  }

  async likeComment(userId: number, commentId: number): Promise<LikeState> {
    const comment = await this.getVisibleComment(commentId, userId);
    const currentCommentLikes = async () => ({
      created: false,
      likeCount: (
        await this.prisma.comment.findUniqueOrThrow({
          where: { id: commentId },
          select: { likesCount: true },
        })
      ).likesCount,
    });
    const { created, likeCount } = await onDuplicate(
      () =>
        this.prisma.$transaction(async (tx) => {
          const existing = await tx.commentLike.findUnique({
            where: { commentId_userId: { commentId, userId } },
            select: { id: true },
          });

          if (existing) {
            const current = await tx.comment.findUniqueOrThrow({
              where: { id: commentId },
              select: { likesCount: true },
            });
            return { created: false, likeCount: current.likesCount };
          }

          await tx.commentLike.create({ data: { commentId, userId } });
          const updated = await tx.comment.update({
            where: { id: commentId },
            data: { likesCount: { increment: 1 } },
            select: { likesCount: true },
          });
          return { created: true, likeCount: updated.likesCount };
        }),
      currentCommentLikes,
    );

    if (created) {
      await this.notifications.notify({
        recipientUserId: comment.userId,
        actorUserId: userId,
        type: NotificationType.COMMENT_LIKE,
        postId: comment.postId,
        commentId,
      });
    }

    return { isLiked: true, likeCount };
  }

  async unlikeComment(userId: number, commentId: number): Promise<LikeState> {
    const comment = await this.prisma.comment.findUnique({
      where: { id: commentId },
      select: { id: true, userId: true },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found.');
    }

    const likeCount = await this.prisma.$transaction(async (tx) => {
      const deleted = await tx.commentLike.deleteMany({
        where: { commentId, userId },
      });
      const current = await tx.comment.findUniqueOrThrow({
        where: { id: commentId },
        select: { likesCount: true },
      });

      if (!deleted.count || current.likesCount <= 0) {
        return current.likesCount;
      }

      const updated = await tx.comment.update({
        where: { id: commentId },
        data: { likesCount: { decrement: 1 } },
        select: { likesCount: true },
      });
      return updated.likesCount;
    });

    await this.notifications.retract({
      recipientUserId: comment.userId,
      actorUserId: userId,
      type: NotificationType.COMMENT_LIKE,
      commentId,
    });

    return { isLiked: false, likeCount };
  }

  private async getVisiblePost(postId: number, viewerId?: number) {
    const visible = await this.presenter.visibleWhere(viewerId);
    const post = await this.prisma.post.findFirst({
      where: { AND: [{ id: postId }, visible] },
      select: { id: true, userId: true },
    });

    if (!post) {
      throw new NotFoundException('Post not found.');
    }

    return post;
  }

  private async getVisibleComment(commentId: number, viewerId?: number) {
    const comment = await this.prisma.comment.findFirst({
      where: { id: commentId, deletedAt: null },
      select: { id: true, userId: true, postId: true },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found.');
    }

    await this.getVisiblePost(comment.postId, viewerId);

    if (
      viewerId &&
      (await this.viewerContext.isBlockedBetween(viewerId, comment.userId))
    ) {
      throw new NotFoundException('Comment not found.');
    }

    return comment;
  }

  private async withLikerFields<
    T extends {
      user: {
        id: number;
        username: string;
        displayName: string | null;
        avatarUrl: string | null;
      };
    },
  >(rows: T[], viewerId?: number): Promise<Array<T & LikerFields>> {
    const following = await this.viewerContext.getFollowingSet(
      viewerId,
      rows.map((row) => row.user.id),
    );

    return rows.map((row) => ({
      ...row,
      userId: row.user.id,
      username: row.user.username,
      handle: row.user.username,
      displayName: row.user.displayName,
      avatarUrl: row.user.avatarUrl,
      isFollowing: following.has(row.user.id),
    }));
  }
}
