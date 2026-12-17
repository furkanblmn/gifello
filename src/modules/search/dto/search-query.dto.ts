import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const SEARCH_SCOPES = ['ALL', 'USERS', 'POSTS', 'TAGS'] as const;
export type SearchScope = (typeof SEARCH_SCOPES)[number];

export class SearchQueryDto {
  @ApiPropertyOptional({
    example: 'alice',
    description:
      'Search text. "@alice" searches users only, "#yaz" searches tags and tagged posts.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(191)
  text?: string;

  @ApiPropertyOptional({
    enum: SEARCH_SCOPES,
    default: 'ALL',
    description:
      'Limit results to one section (other sections come back empty).',
  })
  @IsOptional()
  @IsIn(SEARCH_SCOPES)
  type?: SearchScope;

  @ApiPropertyOptional({ example: 10, default: 10, maximum: 50 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}
