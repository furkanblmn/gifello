import { FollowRequestStatus } from '@prisma/client';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';

export type BlockedUserItem = {
  id: number;
  userId: number;
  username: string;
  name: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  blockedAt: Date;
};

@Injectable()
export class BlocksService {
  constructor(private readonly prisma: PrismaService) {}

  async list(viewerId: number): Promise<BlockedUserItem[]> {
    const rows = await this.prisma.userBlock.findMany({
      where: { blockerUserId: viewerId },
      select: {
        createdAt: true,
        blocked: {
          select: {
            id: true,
            username: true,
            displayName: true,
            avatarUrl: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => ({
      id: row.blocked.id,
      userId: row.blocked.id,
      username: row.blocked.username,
      name: row.blocked.displayName ?? row.blocked.username,
      displayName: row.blocked.displayName,
      avatarUrl: row.blocked.avatarUrl,
      blockedAt: row.createdAt,
    }));
  }

  /**
   * Blocks a user: removes follows in both directions and cancels pending
   * follow requests, so the two accounts no longer see each other.
   */
  async block(
    viewerId: number,
    targetUserId: number,
  ): Promise<{ success: true; isBlocked: true }> {
    if (viewerId === targetUserId) {
      throw new BadRequestException('You cannot block yourself.');
    }

    const target = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: { id: true },
    });

    if (!target) {
      throw new NotFoundException('User not found.');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.userBlock.upsert({
        where: {
          blockerUserId_blockedUserId: {
            blockerUserId: viewerId,
            blockedUserId: targetUserId,
          },
        },
        create: { blockerUserId: viewerId, blockedUserId: targetUserId },
        update: {},
      });

      for (const [followerUserId, followingUserId] of [
        [viewerId, targetUserId],
        [targetUserId, viewerId],
      ]) {
        const deleted = await tx.follow.deleteMany({
          where: { followerUserId, followingUserId },
        });

        if (deleted.count) {
          await tx.user.updateMany({
            where: { id: followerUserId, followingCount: { gt: 0 } },
            data: { followingCount: { decrement: 1 } },
          });
          await tx.user.updateMany({
            where: { id: followingUserId, followersCount: { gt: 0 } },
            data: { followersCount: { decrement: 1 } },
          });
        }
      }

      await tx.followRequest.updateMany({
        where: {
          status: FollowRequestStatus.PENDING,
          OR: [
            { requesterUserId: viewerId, targetUserId },
            { requesterUserId: targetUserId, targetUserId: viewerId },
          ],
        },
        data: {
          status: FollowRequestStatus.CANCELLED,
          respondedAt: new Date(),
        },
      });
    });

    return { success: true, isBlocked: true };
  }

  async unblock(
    viewerId: number,
    targetUserId: number,
  ): Promise<{ success: true; isBlocked: false }> {
    await this.prisma.userBlock.deleteMany({
      where: { blockerUserId: viewerId, blockedUserId: targetUserId },
    });

    return { success: true, isBlocked: false };
  }
}
