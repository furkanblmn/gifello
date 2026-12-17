import { Module } from '@nestjs/common';
import { PostsModule } from '../posts/posts.module';
import { ChatGateway } from './chat.gateway';
import { ChatService } from './chat.service';
import { ChatController } from './v1/chat.controller';

@Module({
  imports: [PostsModule],
  controllers: [ChatController],
  providers: [ChatGateway, ChatService],
})
export class ChatModule {}
