import { Module } from '@nestjs/common';
import { HighlightsController } from './v1/highlights.controller';
import { HighlightsService } from './highlights.service';

@Module({
  controllers: [HighlightsController],
  providers: [HighlightsService],
})
export class HighlightsModule {}
