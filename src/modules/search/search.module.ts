import { Module } from '@nestjs/common';
import { PostsModule } from '../posts/posts.module';
import { SearchController } from './v1/search.controller';
import { SearchService } from './search.service';

@Module({
  imports: [PostsModule],
  controllers: [SearchController],
  providers: [SearchService],
})
export class SearchModule {}
