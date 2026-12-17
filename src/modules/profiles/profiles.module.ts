import { Module } from '@nestjs/common';
import { PostsModule } from '../posts/posts.module';
import { ProfilesController } from './v1/profiles.controller';
import { ProfilesService } from './profiles.service';

@Module({
  imports: [PostsModule],
  controllers: [ProfilesController],
  providers: [ProfilesService],
})
export class ProfilesModule {}
