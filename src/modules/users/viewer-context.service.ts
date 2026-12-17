import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';

/**
 * Answers "how does the current viewer relate to these users / posts?" in
 * batched queries so list endpoints can expose isLiked / isSaved / isFollowing
 * flags and hide blocked accounts without N+1 lookups.
 */
@Injectable()
export class ViewerContextService {
  constructor(private readonly prisma: PrismaService) {}

  /** Users the viewer blocked plus users who blocked the viewer. */
  async getHiddenUserIds(viewerId?: number): Promise<number[]> {
    if (!viewerId) {
      return [];
    }

    const rows = await this.prisma.userBlock.findMany({
      where: {
        OR: [{ blockerUserId: viewerId }, { blockedUserId: viewerId }],
      },
      select: {
        blockerUserId: true,
        blockedUserId: true,
      },
    });

    return [
      ...new Set(
        rows.map((row) =>
          row.blockerUserId === viewerId
            ? row.blockedUserId
            : row.blockerUserId,
        ),
      ),
    ];
  }

  async isBlockedBetween(userA: number, userB: number): Promise<boolean> {
    const count = await this.prisma.userBlock.count({
      where: {
        OR: [
          { blockerUserId: userA, blockedUserId: userB },
          { blockerUserId: userB, blockedUserId: userA },
        ],
      },
    });

    return count > 0;
  }

  async getFollowingIds(viewerId?: number): Promise<number[]> {
    if (!viewerId) {
      return [];
    }

    const rows = await this.prisma.follow.findMany({
      where: { followerUserId: viewerId },
      select: { followingUserId: true },
    });

    return rows.map((row) => row.followingUserId);
  }

  async getFollowingSet(
    viewerId: number | undefined,
    userIds: number[],
  ): Promise<Set<number>> {
    if (!viewerId || !userIds.length) {
      return new Set();
    }

    const rows = await this.prisma.follow.findMany({
      where: {
        followerUserId: viewerId,
        followingUserId: { in: [...new Set(userIds)] },
      },
      select: { followingUserId: true },
    });

    return new Set(rows.map((row) => row.followingUserId));
  }

  async getLikedPostSet(
    viewerId: number | undefined,
    postIds: number[],
  ): Promise<Set<number>> {
    if (!viewerId || !postIds.length) {
      return new Set();
    }

    const rows = await this.prisma.postLike.findMany({
      where: { userId: viewerId, postId: { in: [...new Set(postIds)] } },
      select: { postId: true },
    });

    return new Set(rows.map((row) => row.postId));
  }

  async getSavedPostSet(
    viewerId: number | undefined,
    postIds: number[],
  ): Promise<Set<number>> {
    if (!viewerId || !postIds.length) {
      return new Set();
    }

    const rows = await this.prisma.savedPost.findMany({
      where: { userId: viewerId, postId: { in: [...new Set(postIds)] } },
      select: { postId: true },
    });

    return new Set(rows.map((row) => row.postId));
  }

  async getLikedCommentSet(
    viewerId: number | undefined,
    commentIds: number[],
  ): Promise<Set<number>> {
    if (!viewerId || !commentIds.length) {
      return new Set();
    }

    const rows = await this.prisma.commentLike.findMany({
      where: { userId: viewerId, commentId: { in: [...new Set(commentIds)] } },
      select: { commentId: true },
    });

    return new Set(rows.map((row) => row.commentId));
  }

  /**
   * Whether the viewer may see a user's posts/stories/highlights: own account,
   * public account, or an account the viewer follows; never across a block.
   */
  async canViewUserContent(
    viewerId: number | undefined,
    ownerId: number,
  ): Promise<boolean> {
    if (viewerId === ownerId) {
      return true;
    }

    const owner = await this.prisma.user.findFirst({
      where: { id: ownerId, status: 'ACTIVE', deletedAt: null },
      select: { isPrivate: true },
    });

    if (!owner) {
      return false;
    }

    if (viewerId && (await this.isBlockedBetween(viewerId, ownerId))) {
      return false;
    }

    if (!owner.isPrivate) {
      return true;
    }

    if (!viewerId) {
      return false;
    }

    const follow = await this.prisma.follow.findUnique({
      where: {
        followerUserId_followingUserId: {
          followerUserId: viewerId,
          followingUserId: ownerId,
        },
      },
      select: { id: true },
    });

    return Boolean(follow);
  }
}
