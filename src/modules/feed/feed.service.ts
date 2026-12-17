import { Injectable } from '@nestjs/common';
import {
  PostPresenterService,
  type PostCard,
} from '../posts/post-presenter.service';
import { ViewerContextService } from '../users/viewer-context.service';

export type FeedPostItem = PostCard;

@Injectable()
export class FeedService {
  constructor(
    private readonly presenter: PostPresenterService,
    private readonly viewerContext: ViewerContextService,
  ) {}

  async getHomeFeed(
    userId: number,
    cursor?: number,
    limit = 25,
  ): Promise<FeedPostItem[]> {
    const followingIds = await this.viewerContext.getFollowingIds(userId);

    return this.presenter.findCards(
      userId,
      // VIDEO posts are served by the video tab (/v1/posts/videos).
      { userId: { in: [userId, ...followingIds] }, type: { not: 'VIDEO' } },
      { cursor, take: limit, orderBy: [{ id: 'desc' }] },
    );
  }
}
