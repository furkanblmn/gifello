import { NotificationType, Prisma } from '@prisma/client';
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
import { CreateCommentDto } from './dto/create-comment.dto';

const commentSelect = {
  id: true,
  postId: true,
  body: true,
  parentCommentId: true,
  repliesCount: true,
  likesCount: true,
  createdAt: true,
  user: {
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarUrl: true,
    },
  },
} satisfies Prisma.CommentSelect;

type CommentRow = Prisma.CommentGetPayload<{ select: typeof commentSelect }>;

export type CommentListItem = CommentRow & {
  userId: number;
  username: string;
  authorUsername: string;
  avatarUrl: string | null;
  text: string;
  likeCount: number;
  isLiked: boolean;
  isFollowing: boolean;
  isMine: boolean;
};

@Injectable()
export class CommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly presenter: PostPresenterService,
    private readonly viewerContext: ViewerContextService,
    private readonly notifications: NotificationsService,
  ) {}

  async listByPost(
    postId: number,
    viewerId?: number,
  ): Promise<CommentListItem[]> {
    await this.getVisiblePost(postId, viewerId);
    const hidden = await this.viewerContext.getHiddenUserIds(viewerId);
    const rows = await this.prisma.comment.findMany({
      where: {
        postId,
        deletedAt: null,
        ...(hidden.length ? { userId: { notIn: hidden } } : {}),
      },
      select: commentSelect,
      orderBy: {
        createdAt: 'asc',
      },
    });

    return this.toItems(rows, viewerId);
  }

  async create(
    userId: number,
    postId: number,
    dto: CreateCommentDto,
  ): Promise<CommentListItem> {
    const post = await this.getVisiblePost(postId, userId);
    const text = dto.text.trim();

    if (!text) {
      throw new BadRequestException('Comment text is required.');
    }

    if (post.commentsDisabled) {
      throw new ForbiddenException('Comments are disabled for this post.');
    }

    let parent: { id: number; userId: number } | null = null;

    if (dto.parentCommentId) {
      parent = await this.prisma.comment.findFirst({
        where: { id: dto.parentCommentId, postId, deletedAt: null },
        select: { id: true, userId: true },
      });

      if (!parent) {
        throw new NotFoundException('Parent comment not found.');
      }
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const comment = await tx.comment.create({
        data: {
          postId,
          userId,
          parentCommentId: parent?.id ?? null,
          body: text,
        },
        select: commentSelect,
      });

      await tx.post.update({
        where: { id: postId },
        data: { commentsCount: { increment: 1 } },
      });

      if (parent) {
        await tx.comment.update({
          where: { id: parent.id },
          data: { repliesCount: { increment: 1 } },
        });
      }

      return comment;
    });

    await this.notifications.notify({
      recipientUserId: post.userId,
      actorUserId: userId,
      type: NotificationType.POST_COMMENT,
      postId,
      commentId: created.id,
    });

    if (parent && parent.userId !== post.userId) {
      await this.notifications.notify({
        recipientUserId: parent.userId,
        actorUserId: userId,
        type: NotificationType.COMMENT_REPLY,
        postId,
        commentId: created.id,
      });
    }

    const [item] = await this.toItems([created], userId);
    return item;
  }

  /** Comment author or the post owner may delete a comment. */
  async remove(userId: number, commentId: number): Promise<{ success: true }> {
    const comment = await this.prisma.comment.findFirst({
      where: { id: commentId, deletedAt: null },
      select: {
        id: true,
        userId: true,
        postId: true,
        parentCommentId: true,
        post: { select: { userId: true } },
      },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found.');
    }

    if (comment.userId !== userId && comment.post.userId !== userId) {
      throw new ForbiddenException('You cannot delete this comment.');
    }

    await this.prisma.$transaction(async (tx) => {
      const marked = await tx.comment.updateMany({
        where: { id: comment.id, deletedAt: null },
        data: { deletedAt: new Date() },
      });

      // Already deleted by a parallel request: counters were adjusted there.
      if (!marked.count) {
        return;
      }

      await tx.post.updateMany({
        where: { id: comment.postId, commentsCount: { gt: 0 } },
        data: { commentsCount: { decrement: 1 } },
      });

      if (comment.parentCommentId) {
        await tx.comment.updateMany({
          where: { id: comment.parentCommentId, repliesCount: { gt: 0 } },
          data: { repliesCount: { decrement: 1 } },
        });
      }

      await tx.notification.deleteMany({ where: { commentId: comment.id } });
    });

    return { success: true };
  }

  private async getVisiblePost(postId: number, viewerId?: number) {
    const visible = await this.presenter.visibleWhere(viewerId);
    const post = await this.prisma.post.findFirst({
      where: { AND: [{ id: postId }, visible] },
      select: { id: true, userId: true, commentsDisabled: true },
    });

    if (!post) {
      throw new NotFoundException('Post not found.');
    }

    return post;
  }

  private async toItems(
    rows: CommentRow[],
    viewerId?: number,
  ): Promise<CommentListItem[]> {
    const [liked, following] = await Promise.all([
      this.viewerContext.getLikedCommentSet(
        viewerId,
        rows.map((row) => row.id),
      ),
      this.viewerContext.getFollowingSet(
        viewerId,
        rows.map((row) => row.user.id),
      ),
    ]);

    return rows.map((row) => ({
      ...row,
      userId: row.user.id,
      username: row.user.username,
      authorUsername: row.user.username,
      avatarUrl: row.user.avatarUrl,
      text: row.body,
      likeCount: row.likesCount,
      isLiked: liked.has(row.id),
      isFollowing: following.has(row.user.id),
      isMine: viewerId === row.user.id,
    }));
  }
}
