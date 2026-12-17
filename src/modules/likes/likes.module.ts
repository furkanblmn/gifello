import { Module } from '@nestjs/common';
import { PostsModule } from '../posts/posts.module';
import { LikesController } from './v1/likes.controller';
import { LikesService } from './likes.service';

@Module({
  imports: [PostsModule],
  controllers: [LikesController],
  providers: [LikesService],
})
export class LikesModule {}
