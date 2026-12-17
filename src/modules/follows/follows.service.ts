import { FollowRequestStatus, NotificationType, Prisma } from '@prisma/client';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { onDuplicate } from '../../common/utils/prisma-errors';
import { NotificationsService } from '../notifications/notifications.service';
import { ViewerContextService } from '../users/viewer-context.service';

type FollowUserSummary = {
  id: number;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
};

/** Flat, mobile-friendly user fields added next to the nested objects. */
export type FollowUserFields = {
  userId: number;
  username: string;
  handle: string;
  displayName: string | null;
  avatarUrl: string | null;
  isFollowing: boolean;
};

export type FollowFollowerListItem = {
  id: number;
  createdAt: Date;
  follower: FollowUserSummary;
} & FollowUserFields;

export type FollowFollowingListItem = {
  id: number;
  createdAt: Date;
  following: FollowUserSummary;
} & FollowUserFields;

export type FollowRequestListItem = {
  id: number;
  requesterUserId: number;
  targetUserId: number;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  respondedAt: Date | null;
  requester: FollowUserSummary;
  userId: number;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  isApproved: boolean;
};

export type FollowState = {
  status: 'FOLLOWING' | 'REQUESTED' | 'NOT_FOLLOWING';
  isFollowing: boolean;
  isRequested: boolean;
  followersCount: number;
};

const userSummarySelect = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
} satisfies Prisma.UserSelect;

@Injectable()
export class FollowsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly viewerContext: ViewerContextService,
    private readonly notifications: NotificationsService,
  ) {}

  async listFollowers(
    userId: number,
    viewerId?: number,
  ): Promise<FollowFollowerListItem[]> {
    const hidden = await this.viewerContext.getHiddenUserIds(viewerId);
    const rows = await this.prisma.follow.findMany({
      where: {
        followingUserId: userId,
        ...(hidden.length ? { followerUserId: { notIn: hidden } } : {}),
      },
      select: {
        id: true,
        createdAt: true,
        follower: { select: userSummarySelect },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    const following = await this.viewerContext.getFollowingSet(
      viewerId,
      rows.map((row) => row.follower.id),
    );

    return rows.map((row) => ({
      id: row.id,
      createdAt: row.createdAt,
      follower: row.follower,
      ...this.userFields(row.follower, following),
    }));
  }

  async listFollowing(
    userId: number,
    viewerId?: number,
  ): Promise<FollowFollowingListItem[]> {
    const hidden = await this.viewerContext.getHiddenUserIds(viewerId);
    const rows = await this.prisma.follow.findMany({
      where: {
        followerUserId: userId,
        ...(hidden.length ? { followingUserId: { notIn: hidden } } : {}),
      },
      select: {
        id: true,
        createdAt: true,
        following: { select: userSummarySelect },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    const following = await this.viewerContext.getFollowingSet(
      viewerId,
      rows.map((row) => row.following.id),
    );

    return rows.map((row) => ({
      id: row.id,
      createdAt: row.createdAt,
      following: row.following,
      ...this.userFields(row.following, following),
    }));
  }

  async listReceivedRequests(userId: number): Promise<FollowRequestListItem[]> {
    const hidden = await this.viewerContext.getHiddenUserIds(userId);
    const rows = await this.prisma.followRequest.findMany({
      where: {
        targetUserId: userId,
        status: FollowRequestStatus.PENDING,
        ...(hidden.length ? { requesterUserId: { notIn: hidden } } : {}),
      },
      include: {
        requester: { select: userSummarySelect },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return rows.map((row) => ({
      id: row.id,
      requesterUserId: row.requesterUserId,
      targetUserId: row.targetUserId,
      status: row.status,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      respondedAt: row.respondedAt,
      requester: row.requester,
      userId: row.requester.id,
      username: row.requester.username,
      displayName: row.requester.displayName,
      avatarUrl: row.requester.avatarUrl,
      isApproved: false,
    }));
  }

  /** Follows a public account, or sends a follow request to a private one. */
  async follow(viewerId: number, targetUserId: number): Promise<FollowState> {
    if (viewerId === targetUserId) {
      throw new BadRequestException('You cannot follow yourself.');
    }

    const target = await this.prisma.user.findFirst({
      where: { id: targetUserId, status: 'ACTIVE', deletedAt: null },
      select: { id: true, isPrivate: true },
    });

    if (
      !target ||
      (await this.viewerContext.isBlockedBetween(viewerId, targetUserId))
    ) {
      throw new NotFoundException('User not found.');
    }

    const existing = await this.prisma.follow.findUnique({
      where: {
        followerUserId_followingUserId: {
          followerUserId: viewerId,
          followingUserId: targetUserId,
        },
      },
      select: { id: true },
    });

    if (existing) {
      return this.state(viewerId, targetUserId);
    }

    if (target.isPrivate) {
      const current = await this.prisma.followRequest.findUnique({
        where: {
          requesterUserId_targetUserId: {
            requesterUserId: viewerId,
            targetUserId,
          },
        },
        select: { id: true, status: true },
      });

      if (current?.status === FollowRequestStatus.PENDING) {
        return this.state(viewerId, targetUserId);
      }

      const request = await onDuplicate(
        () =>
          this.prisma.followRequest.upsert({
            where: {
              requesterUserId_targetUserId: {
                requesterUserId: viewerId,
                targetUserId,
              },
            },
            create: { requesterUserId: viewerId, targetUserId },
            update: { status: FollowRequestStatus.PENDING, respondedAt: null },
            select: { id: true },
          }),
        () => Promise.resolve(null),
      );

      if (!request) {
        return this.state(viewerId, targetUserId);
      }

      await this.notifications.notify({
        recipientUserId: targetUserId,
        actorUserId: viewerId,
        type: NotificationType.FOLLOW_REQUEST,
        followRequestId: request.id,
      });

      return this.state(viewerId, targetUserId);
    }

    const created = await this.createFollow(viewerId, targetUserId);

    if (created) {
      await this.notifications.notify({
        recipientUserId: targetUserId,
        actorUserId: viewerId,
        type: NotificationType.NEW_FOLLOWER,
      });
    }

    return this.state(viewerId, targetUserId);
  }

  /** Unfollows, or cancels a pending follow request. */
  async unfollow(viewerId: number, targetUserId: number): Promise<FollowState> {
    await this.removeFollow(viewerId, targetUserId);
    await this.prisma.followRequest.updateMany({
      where: {
        requesterUserId: viewerId,
        targetUserId,
        status: FollowRequestStatus.PENDING,
      },
      data: {
        status: FollowRequestStatus.CANCELLED,
        respondedAt: new Date(),
      },
    });
    await this.notifications.retract({
      recipientUserId: targetUserId,
      actorUserId: viewerId,
      type: NotificationType.NEW_FOLLOWER,
    });
    await this.notifications.retract({
      recipientUserId: targetUserId,
      actorUserId: viewerId,
      type: NotificationType.FOLLOW_REQUEST,
    });

    return this.state(viewerId, targetUserId);
  }

  /** Removes someone from the current user's followers. */
  async removeFollower(
    viewerId: number,
    followerUserId: number,
  ): Promise<{ success: true }> {
    await this.removeFollow(followerUserId, viewerId);

    return { success: true };
  }

  async approveRequest(
    viewerId: number,
    requestId: number,
  ): Promise<FollowRequestListItem> {
    const request = await this.getPendingRequest(viewerId, requestId);

    await this.prisma.followRequest.update({
      where: { id: request.id },
      data: {
        status: FollowRequestStatus.ACCEPTED,
        respondedAt: new Date(),
      },
    });
    await this.createFollow(request.requesterUserId, viewerId);
    await this.notifications.notify({
      recipientUserId: request.requesterUserId,
      actorUserId: viewerId,
      type: NotificationType.FOLLOW_ACCEPTED,
      followRequestId: request.id,
    });

    return this.toRequestItem(request.id);
  }

  async rejectRequest(
    viewerId: number,
    requestId: number,
  ): Promise<FollowRequestListItem> {
    const request = await this.getPendingRequest(viewerId, requestId);

    await this.prisma.followRequest.update({
      where: { id: request.id },
      data: {
        status: FollowRequestStatus.REJECTED,
        respondedAt: new Date(),
      },
    });

    return this.toRequestItem(request.id);
  }

  /** "Hepsini sil": rejects every pending request the user received. */
  async rejectAllRequests(
    viewerId: number,
  ): Promise<{ success: true; count: number }> {
    const result = await this.prisma.followRequest.updateMany({
      where: { targetUserId: viewerId, status: FollowRequestStatus.PENDING },
      data: {
        status: FollowRequestStatus.REJECTED,
        respondedAt: new Date(),
      },
    });

    return { success: true, count: result.count };
  }

  private async getPendingRequest(viewerId: number, requestId: number) {
    const request = await this.prisma.followRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        requesterUserId: true,
        targetUserId: true,
        status: true,
      },
    });

    if (!request || request.targetUserId !== viewerId) {
      throw new NotFoundException('Follow request not found.');
    }

    if (request.status !== FollowRequestStatus.PENDING) {
      throw new ForbiddenException('Follow request was already answered.');
    }

    return request;
  }

  private async toRequestItem(id: number): Promise<FollowRequestListItem> {
    const row = await this.prisma.followRequest.findUniqueOrThrow({
      where: { id },
      include: { requester: { select: userSummarySelect } },
    });

    return {
      id: row.id,
      requesterUserId: row.requesterUserId,
      targetUserId: row.targetUserId,
      status: row.status,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      respondedAt: row.respondedAt,
      requester: row.requester,
      userId: row.requester.id,
      username: row.requester.username,
      displayName: row.requester.displayName,
      avatarUrl: row.requester.avatarUrl,
      isApproved: row.status === FollowRequestStatus.ACCEPTED,
    };
  }

  /** Returns true when a new follow row was created. */
  private async createFollow(
    followerUserId: number,
    followingUserId: number,
  ): Promise<boolean> {
    return onDuplicate(
      () => this.createFollowTx(followerUserId, followingUserId),
      () => Promise.resolve(false),
    );
  }

  private createFollowTx(
    followerUserId: number,
    followingUserId: number,
  ): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.follow.findUnique({
        where: {
          followerUserId_followingUserId: { followerUserId, followingUserId },
        },
        select: { id: true },
      });

      if (existing) {
        return false;
      }

      await tx.follow.create({ data: { followerUserId, followingUserId } });
      await tx.user.update({
        where: { id: followerUserId },
        data: { followingCount: { increment: 1 } },
      });
      await tx.user.update({
        where: { id: followingUserId },
        data: { followersCount: { increment: 1 } },
      });

      return true;
    });
  }

  private async removeFollow(followerUserId: number, followingUserId: number) {
    await this.prisma.$transaction(async (tx) => {
      const deleted = await tx.follow.deleteMany({
        where: { followerUserId, followingUserId },
      });

      if (!deleted.count) {
        return;
      }

      await tx.user.updateMany({
        where: { id: followerUserId, followingCount: { gt: 0 } },
        data: { followingCount: { decrement: 1 } },
      });
      await tx.user.updateMany({
        where: { id: followingUserId, followersCount: { gt: 0 } },
        data: { followersCount: { decrement: 1 } },
      });
    });
  }

  private async state(
    viewerId: number,
    targetUserId: number,
  ): Promise<FollowState> {
    const [follow, request, target] = await Promise.all([
      this.prisma.follow.findUnique({
        where: {
          followerUserId_followingUserId: {
            followerUserId: viewerId,
            followingUserId: targetUserId,
          },
        },
        select: { id: true },
      }),
      this.prisma.followRequest.findFirst({
        where: {
          requesterUserId: viewerId,
          targetUserId,
          status: FollowRequestStatus.PENDING,
        },
        select: { id: true },
      }),
      this.prisma.user.findUnique({
        where: { id: targetUserId },
        select: { followersCount: true },
      }),
    ]);

    return {
      status: follow ? 'FOLLOWING' : request ? 'REQUESTED' : 'NOT_FOLLOWING',
      isFollowing: Boolean(follow),
      isRequested: Boolean(request),
      followersCount: target?.followersCount ?? 0,
    };
  }

  private userFields(
    user: FollowUserSummary,
    following: Set<number>,
  ): FollowUserFields {
    return {
      userId: user.id,
      username: user.username,
      handle: user.username,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      isFollowing: following.has(user.id),
    };
  }
}
