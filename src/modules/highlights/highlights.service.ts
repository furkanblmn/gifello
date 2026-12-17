import { Prisma } from '@prisma/client';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import {
  copySlideData,
  slideSelect,
  toSlideCreateData,
  toSlideView,
  type SlideView,
} from '../stories/story-slide.mapper';
import { ViewerContextService } from '../users/viewer-context.service';
import { CreateHighlightDto, UpdateHighlightDto } from './dto/highlight.dto';

const highlightSelect = {
  id: true,
  userId: true,
  name: true,
  coverUrl: true,
  createdAt: true,
  updatedAt: true,
  slides: { select: slideSelect, orderBy: { sortOrder: 'asc' } },
} satisfies Prisma.HighlightSelect;

type HighlightRow = Prisma.HighlightGetPayload<{
  select: typeof highlightSelect;
}>;

export type HighlightItem = {
  id: number;
  userId: number;
  name: string;
  coverUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
  slides: SlideView[];
};

type SlideCreate = ReturnType<typeof toSlideCreateData>;

@Injectable()
export class HighlightsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly viewerContext: ViewerContextService,
  ) {}

  async listByUser(
    ownerId: number,
    viewerId?: number,
  ): Promise<HighlightItem[]> {
    if (!(await this.viewerContext.canViewUserContent(viewerId, ownerId))) {
      return [];
    }

    const rows = await this.prisma.highlight.findMany({
      where: { userId: ownerId },
      select: highlightSelect,
      orderBy: { createdAt: 'desc' },
    });

    return rows.map((row) => this.toItem(row));
  }

  async getById(id: number, viewerId?: number): Promise<HighlightItem> {
    const row = await this.prisma.highlight.findUnique({
      where: { id },
      select: highlightSelect,
    });

    if (
      !row ||
      !(await this.viewerContext.canViewUserContent(viewerId, row.userId))
    ) {
      throw new NotFoundException('Highlight not found.');
    }

    return this.toItem(row);
  }

  async create(
    userId: number,
    dto: CreateHighlightDto,
  ): Promise<HighlightItem> {
    const slides = [
      ...(await this.copyStorySlides(userId, dto.storySlideIds ?? [])),
      ...(dto.slides ?? []).map((slide, index) =>
        toSlideCreateData(slide, index),
      ),
    ].map((slide, index) => ({ ...slide, sortOrder: index }));

    if (!slides.length) {
      throw new BadRequestException(
        'A highlight needs at least one slide (storySlideIds or slides).',
      );
    }

    const row = await this.prisma.highlight.create({
      data: {
        userId,
        name: dto.name.trim(),
        coverUrl: dto.coverUrl ?? null,
        slides: { create: slides },
      },
      select: highlightSelect,
    });

    return this.toItem(row);
  }

  async update(
    userId: number,
    id: number,
    dto: UpdateHighlightDto,
  ): Promise<HighlightItem> {
    const highlight = await this.getOwned(userId, id);
    const appended = await this.copyStorySlides(
      userId,
      dto.addStorySlideIds ?? [],
    );

    await this.prisma.$transaction(async (tx) => {
      await tx.highlight.update({
        where: { id },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.coverUrl !== undefined
            ? { coverUrl: dto.coverUrl || null }
            : {}),
        },
      });

      if (dto.slides) {
        await tx.highlightSlide.deleteMany({ where: { highlightId: id } });
      } else if (dto.removeSlideIds?.length) {
        await tx.highlightSlide.deleteMany({
          where: { highlightId: id, id: { in: dto.removeSlideIds } },
        });
      }

      const kept = await tx.highlightSlide.findMany({
        where: { highlightId: id },
        select: { id: true },
        orderBy: { sortOrder: 'asc' },
      });

      // Re-number in two passes to respect the (highlightId, sortOrder) unique key.
      for (const [index, slide] of kept.entries()) {
        await tx.highlightSlide.update({
          where: { id: slide.id },
          data: { sortOrder: -1 - index },
        });
      }
      for (const [index, slide] of kept.entries()) {
        await tx.highlightSlide.update({
          where: { id: slide.id },
          data: { sortOrder: index },
        });
      }

      const newSlides: SlideCreate[] = [
        ...(dto.slides ?? []).map((slide, index) =>
          toSlideCreateData(slide, index),
        ),
        ...appended,
      ];

      if (newSlides.length) {
        await tx.highlightSlide.createMany({
          data: newSlides.map((slide, index) => ({
            ...slide,
            highlightId: highlight.id,
            sortOrder: kept.length + index,
          })),
        });
      }

      const total = await tx.highlightSlide.count({
        where: { highlightId: id },
      });

      if (!total) {
        throw new BadRequestException(
          'A highlight must keep at least one slide; delete it instead.',
        );
      }
    });

    return this.getById(id, userId);
  }

  async remove(userId: number, id: number): Promise<{ success: true }> {
    await this.getOwned(userId, id);
    await this.prisma.highlight.delete({ where: { id } });

    return { success: true };
  }

  private async getOwned(userId: number, id: number) {
    const highlight = await this.prisma.highlight.findFirst({
      where: { id, userId },
      select: { id: true },
    });

    if (!highlight) {
      throw new NotFoundException('Highlight not found.');
    }

    return highlight;
  }

  private async copyStorySlides(
    userId: number,
    storySlideIds: number[],
  ): Promise<SlideCreate[]> {
    if (!storySlideIds.length) {
      return [];
    }

    const rows = await this.prisma.storySlide.findMany({
      where: {
        id: { in: storySlideIds },
        story: { userId, deletedAt: null },
      },
      select: slideSelect,
    });

    if (rows.length !== new Set(storySlideIds).size) {
      throw new BadRequestException(
        'Some story slides were not found among your stories.',
      );
    }

    const byId = new Map(rows.map((row) => [row.id, row]));

    return [...new Set(storySlideIds)].map((slideId, index) =>
      copySlideData(byId.get(slideId)!, index),
    ) as SlideCreate[];
  }

  private toItem(row: HighlightRow): HighlightItem {
    const slides = row.slides.map((slide) => toSlideView(slide));
    const first = slides[0];

    return {
      id: row.id,
      userId: row.userId,
      name: row.name,
      coverUrl:
        row.coverUrl ??
        (first ? (first.isPhoto ? first.mediaUrl : first.thumbnailUrl) : null),
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      slides,
    };
  }
}
