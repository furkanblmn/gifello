import { FollowRequestStatus, Prisma } from '@prisma/client';
import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { UploadPurpose } from '../media/dto/upload-media.dto';
import { MediaService, type UploadedFileInput } from '../media/media.service';
import {
  PostPresenterService,
  type PostCard,
} from '../posts/post-presenter.service';
import { ViewerContextService } from '../users/viewer-context.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

const profileSelect = {
  id: true,
  username: true,
  displayName: true,
  firstName: true,
  lastName: true,
  bio: true,
  website: true,
  avatarUrl: true,
  coverUrl: true,
  isPrivate: true,
  isVerified: true,
  followersCount: true,
  followingCount: true,
  postsCount: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

type ProfileRow = Prisma.UserGetPayload<{ select: typeof profileSelect }>;

export type ProfileDetail = ProfileRow & {
  userId: number;
  isFollowing: boolean;
  isFollowRequested: boolean;
  isMe: boolean;
  /** false when the account is private and the viewer does not follow it. */
  canViewPosts: boolean;
  posts: PostCard[];
};

@Injectable()
export class ProfilesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly presenter: PostPresenterService,
    private readonly viewerContext: ViewerContextService,
    private readonly mediaService: MediaService,
  ) {}

  async getByUsername(
    username: string,
    viewerId?: number,
  ): Promise<ProfileDetail> {
    const profile = await this.prisma.user.findFirst({
      where: {
        username: username.trim().toLowerCase(),
        status: 'ACTIVE',
        deletedAt: null,
      },
      select: profileSelect,
    });

    if (
      !profile ||
      (viewerId &&
        (await this.viewerContext.isBlockedBetween(viewerId, profile.id)))
    ) {
      throw new NotFoundException('Profile not found.');
    }

    return this.toDetail(profile, viewerId);
  }

  async getMe(userId: number): Promise<ProfileDetail> {
    const profile = await this.prisma.user.findUnique({
      where: { id: userId },
      select: profileSelect,
    });

    if (!profile) {
      throw new NotFoundException('Profile not found.');
    }

    return this.toDetail(profile, userId);
  }

  async updateMe(
    userId: number,
    dto: UpdateProfileDto,
  ): Promise<ProfileDetail> {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(dto.displayName !== undefined
          ? { displayName: dto.displayName.trim() || null }
          : {}),
        ...(dto.bio !== undefined ? { bio: dto.bio.trim() || null } : {}),
        ...(dto.avatarUrl !== undefined
          ? { avatarUrl: dto.avatarUrl.trim() || null }
          : {}),
        ...(dto.isPrivate !== undefined ? { isPrivate: dto.isPrivate } : {}),
      },
    });

    // Going public: pending requests no longer need approval.
    if (dto.isPrivate === false) {
      await this.acceptPendingRequests(userId);
    }

    return this.getMe(userId);
  }

  async uploadAvatar(
    userId: number,
    file: UploadedFileInput | undefined,
  ): Promise<ProfileDetail> {
    const uploaded = await this.mediaService.upload(
      userId,
      file,
      undefined,
      UploadPurpose.AVATAR,
    );

    await this.prisma.user.update({
      where: { id: userId },
      data: { avatarUrl: uploaded.mediaUrl },
    });

    return this.getMe(userId);
  }

  private async toDetail(
    profile: ProfileRow,
    viewerId?: number,
  ): Promise<ProfileDetail> {
    const isMe = viewerId === profile.id;
    const [follow, request] = await Promise.all([
      viewerId && !isMe
        ? this.prisma.follow.findUnique({
            where: {
              followerUserId_followingUserId: {
                followerUserId: viewerId,
                followingUserId: profile.id,
              },
            },
            select: { id: true },
          })
        : null,
      viewerId && !isMe
        ? this.prisma.followRequest.findFirst({
            where: {
              requesterUserId: viewerId,
              targetUserId: profile.id,
              status: FollowRequestStatus.PENDING,
            },
            select: { id: true },
          })
        : null,
    ]);
    const isFollowing = Boolean(follow);
    const canViewPosts = isMe || !profile.isPrivate || isFollowing;
    const posts = canViewPosts
      ? await this.presenter.findCards(
          viewerId,
          { userId: profile.id },
          { take: 12, orderBy: [{ createdAt: 'desc' }] },
        )
      : [];

    return {
      ...profile,
      userId: profile.id,
      isFollowing,
      isFollowRequested: Boolean(request),
      isMe,
      canViewPosts,
      posts,
    };
  }

  private async acceptPendingRequests(userId: number) {
    const pending = await this.prisma.followRequest.findMany({
      where: { targetUserId: userId, status: FollowRequestStatus.PENDING },
      select: { id: true, requesterUserId: true },
    });

    for (const request of pending) {
      await this.prisma.$transaction(async (tx) => {
        await tx.followRequest.update({
          where: { id: request.id },
          data: {
            status: FollowRequestStatus.ACCEPTED,
            respondedAt: new Date(),
          },
        });
        const exists = await tx.follow.findUnique({
          where: {
            followerUserId_followingUserId: {
              followerUserId: request.requesterUserId,
              followingUserId: userId,
            },
          },
          select: { id: true },
        });

        if (!exists) {
          await tx.follow.create({
            data: {
              followerUserId: request.requesterUserId,
              followingUserId: userId,
            },
          });
          await tx.user.update({
            where: { id: request.requesterUserId },
            data: { followingCount: { increment: 1 } },
          });
          await tx.user.update({
            where: { id: userId },
            data: { followersCount: { increment: 1 } },
          });
        }
      });
    }
  }
}
