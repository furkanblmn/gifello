import { Prisma } from '@prisma/client';
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import {
  PostPresenterService,
  type PostCard,
} from '../posts/post-presenter.service';
import { ViewerContextService } from '../users/viewer-context.service';
import type { SearchScope } from './dto/search-query.dto';

export type SearchUserItem = {
  id: number;
  userId: number;
  username: string;
  handle: string;
  displayName: string | null;
  avatarUrl: string | null;
  isPrivate: boolean;
  isVerified: boolean;
  isFollowing: boolean;
};

export type SearchHashtagItem = {
  id: number;
  tag: string;
  name: string;
  normalizedTag: string;
  postsCount: number;
};

export type SearchPostItem = PostCard;

export type SearchResult = {
  query: string;
  users: SearchUserItem[];
  hashtags: SearchHashtagItem[];
  posts: SearchPostItem[];
};

@Injectable()
export class SearchService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly presenter: PostPresenterService,
    private readonly viewerContext: ViewerContextService,
  ) {}

  async search(
    query: string,
    viewerId?: number,
    scope: SearchScope = 'ALL',
    limit = 10,
  ): Promise<SearchResult> {
    const raw = query.trim();
    const prefix = raw[0];
    const q = raw.replace(/^[@#]+/, '').trim();
    const empty: SearchResult = {
      query: q,
      users: [],
      hashtags: [],
      posts: [],
    };

    if (!q) {
      return empty;
    }

    const wantUsers = (scope === 'ALL' || scope === 'USERS') && prefix !== '#';
    const wantTags = (scope === 'ALL' || scope === 'TAGS') && prefix !== '@';
    const wantPosts = (scope === 'ALL' || scope === 'POSTS') && prefix !== '@';

    const [users, hashtags, posts] = await Promise.all([
      wantUsers ? this.searchUsers(q, viewerId, limit) : [],
      wantTags ? this.searchHashtags(q, limit) : [],
      wantPosts ? this.searchPosts(q, viewerId, limit, prefix === '#') : [],
    ]);

    return { query: q, users, hashtags, posts };
  }

  private async searchUsers(
    q: string,
    viewerId: number | undefined,
    limit: number,
  ): Promise<SearchUserItem[]> {
    const hidden = await this.viewerContext.getHiddenUserIds(viewerId);
    const rows = await this.prisma.user.findMany({
      where: {
        status: 'ACTIVE',
        deletedAt: null,
        ...(hidden.length ? { id: { notIn: hidden } } : {}),
        OR: [
          { username: { contains: q.toLowerCase() } },
          { displayName: { contains: q } },
        ],
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        avatarUrl: true,
        isPrivate: true,
        isVerified: true,
        followersCount: true,
      },
      orderBy: [{ followersCount: 'desc' }, { id: 'asc' }],
      take: limit * 3,
    });

    // Exact and prefix username matches first, then by popularity.
    const needle = q.toLowerCase();
    const rank = (username: string) =>
      username === needle ? 0 : username.startsWith(needle) ? 1 : 2;
    const sorted = rows
      .sort((a, b) => rank(a.username) - rank(b.username))
      .slice(0, limit);
    const following = await this.viewerContext.getFollowingSet(
      viewerId,
      sorted.map((row) => row.id),
    );

    return sorted.map((row) => ({
      id: row.id,
      userId: row.id,
      username: row.username,
      handle: row.username,
      displayName: row.displayName,
      avatarUrl: row.avatarUrl,
      isPrivate: row.isPrivate,
      isVerified: row.isVerified,
      isFollowing: following.has(row.id),
    }));
  }

  private async searchHashtags(
    q: string,
    limit: number,
  ): Promise<SearchHashtagItem[]> {
    const rows = await this.prisma.hashtag.findMany({
      where: {
        normalizedTag: { contains: q.toLocaleLowerCase('tr') },
        postsCount: { gt: 0 },
      },
      select: {
        id: true,
        tag: true,
        normalizedTag: true,
        postsCount: true,
      },
      orderBy: { postsCount: 'desc' },
      take: limit,
    });

    return rows.map((row) => ({ ...row, name: `#${row.tag}` }));
  }

  private searchPosts(
    q: string,
    viewerId: number | undefined,
    limit: number,
    tagsOnly: boolean,
  ): Promise<SearchPostItem[]> {
    const tag = q.toLocaleLowerCase('tr');
    const byTag: Prisma.PostWhereInput = {
      hashtags: { some: { hashtag: { normalizedTag: tag } } },
    };

    return this.presenter.findCards(
      viewerId,
      tagsOnly ? byTag : { OR: [{ caption: { contains: q } }, byTag] },
      { take: limit },
    );
  }
}
