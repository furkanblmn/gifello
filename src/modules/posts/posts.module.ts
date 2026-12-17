import { Module } from '@nestjs/common';
import { PostsController } from './v1/posts.controller';
import { PostPresenterService } from './post-presenter.service';
import { PostsService } from './posts.service';

@Module({
  controllers: [PostsController],
  providers: [PostsService, PostPresenterService],
  exports: [PostsService, PostPresenterService],
})
export class PostsModule {}
