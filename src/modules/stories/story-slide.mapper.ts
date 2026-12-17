import { Prisma } from '@prisma/client';
import { BadRequestException } from '@nestjs/common';
import type { StorySlideDto } from './dto/story-slide.dto';

export type SlideRow = {
  id: number;
  mediaUrl: string;
  thumbnailUrl: string | null;
  isPhoto: boolean;
  durationMs: number | null;
  texts: Prisma.JsonValue;
  stickers: Prisma.JsonValue;
  songTitle: string | null;
  songPreviewUrl: string | null;
  songStartMs: number | null;
  songEndMs: number | null;
};

export type SlideView = Omit<SlideRow, 'texts' | 'stickers'> & {
  texts: Prisma.JsonArray;
  stickers: Prisma.JsonArray;
};

export const slideSelect = {
  id: true,
  mediaUrl: true,
  thumbnailUrl: true,
  isPhoto: true,
  durationMs: true,
  texts: true,
  stickers: true,
  songTitle: true,
  songPreviewUrl: true,
  songStartMs: true,
  songEndMs: true,
} as const;

export function toSlideView(row: SlideRow): SlideView {
  return {
    ...row,
    texts: Array.isArray(row.texts) ? row.texts : [],
    stickers: Array.isArray(row.stickers) ? row.stickers : [],
  };
}

/** Shared create data for StorySlide and HighlightSlide rows. */
export function toSlideCreateData(slide: StorySlideDto, sortOrder: number) {
  if (
    slide.songStartMs !== undefined &&
    slide.songEndMs !== undefined &&
    slide.songEndMs < slide.songStartMs
  ) {
    throw new BadRequestException('songEndMs must be after songStartMs.');
  }

  const toJson = (value: unknown[] | undefined) =>
    value?.length
      ? (JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue)
      : Prisma.DbNull;

  return {
    sortOrder,
    mediaUrl: slide.mediaUrl,
    thumbnailUrl: slide.thumbnailUrl ?? null,
    isPhoto: slide.isPhoto,
    durationMs: slide.durationMs ?? null,
    texts: toJson(slide.texts),
    stickers: toJson(slide.stickers),
    songTitle: slide.songTitle?.trim() || null,
    songPreviewUrl: slide.songPreviewUrl ?? null,
    songStartMs: slide.songStartMs ?? null,
    songEndMs: slide.songEndMs ?? null,
  };
}

/** Copies an existing slide row (story → highlight). */
export function copySlideData(row: SlideRow, sortOrder: number) {
  return {
    sortOrder,
    mediaUrl: row.mediaUrl,
    thumbnailUrl: row.thumbnailUrl,
    isPhoto: row.isPhoto,
    durationMs: row.durationMs,
    texts:
      row.texts === null ? Prisma.DbNull : (row.texts as Prisma.InputJsonValue),
    stickers:
      row.stickers === null
        ? Prisma.DbNull
        : (row.stickers as Prisma.InputJsonValue),
    songTitle: row.songTitle,
    songPreviewUrl: row.songPreviewUrl,
    songStartMs: row.songStartMs,
    songEndMs: row.songEndMs,
  };
}
