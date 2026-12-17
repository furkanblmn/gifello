import { Module } from '@nestjs/common';
import { PostsModule } from '../posts/posts.module';
import { FeedController } from './v1/feed.controller';
import { FeedService } from './feed.service';

@Module({
  imports: [PostsModule],
  controllers: [FeedController],
  providers: [FeedService],
})
export class FeedModule {}
