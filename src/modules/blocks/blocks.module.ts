import { Module } from '@nestjs/common';
import { BlocksController } from './v1/blocks.controller';
import { BlocksService } from './blocks.service';

@Module({
  controllers: [BlocksController],
  providers: [BlocksService],
})
export class BlocksModule {}
