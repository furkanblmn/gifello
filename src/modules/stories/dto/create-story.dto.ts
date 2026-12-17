import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { StorySlideDto } from './story-slide.dto';

export class CreateStoryDto {
  @ApiProperty({ type: [StorySlideDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  @ValidateNested({ each: true })
  @Type(() => StorySlideDto)
  slides!: StorySlideDto[];
}
