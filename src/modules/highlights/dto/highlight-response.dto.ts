// Swagger response contracts. Mirrors what the service returns.
import { ApiProperty } from '@nestjs/swagger';
import { StorySlideResponseDto } from '../../stories/dto/story-response.dto';

export class HighlightResponseDto {
  @ApiProperty({ type: Number, example: 4 })
  id!: number;

  @ApiProperty({ type: Number, example: 12 })
  userId!: number;

  @ApiProperty({ type: String, example: 'Tatil' })
  name!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Custom cover, else the first slide image',
  })
  coverUrl!: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: string;

  @ApiProperty({ type: () => StorySlideResponseDto, isArray: true })
  slides!: StorySlideResponseDto[];
}
