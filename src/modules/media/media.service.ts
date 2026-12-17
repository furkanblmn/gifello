import { type PostMedia } from '@prisma/client';
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { unlink } from 'node:fs/promises';
import { PrismaService } from '../../database/prisma/prisma.service';
import {
  UploadPurpose,
  type UploadedMediaResponseDto,
} from './dto/upload-media.dto';
import {
  STORAGE_DRIVER,
  type StorageDriver,
} from './storage/storage-driver.interface';

export type UploadedFileInput = {
  path: string;
  originalname: string;
  mimetype: string;
  size: number;
};

type MediaKind = UploadedMediaResponseDto['mediaType'];

const MEDIA_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
  'video/3gpp': '3gp',
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/aac': 'aac',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/ogg': 'ogg',
  'audio/webm': 'weba',
  'audio/3gpp': '3gp',
};

/** Extra document types accepted only for chat attachments. */
const DOCUMENT_EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/zip': 'zip',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
    'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation':
    'pptx',
  'text/plain': 'txt',
};

const FOLDER_BY_PURPOSE: Record<UploadPurpose, string> = {
  [UploadPurpose.POST]: 'posts',
  [UploadPurpose.VIDEO]: 'videos',
  [UploadPurpose.STORY]: 'stories',
  [UploadPurpose.AVATAR]: 'avatars',
  [UploadPurpose.CHAT]: 'chat',
};

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(STORAGE_DRIVER) private readonly storage: StorageDriver,
  ) {}

  listForPost(postId: number): Promise<PostMedia[]> {
    return this.prisma.postMedia.findMany({
      where: { postId },
      orderBy: {
        sortOrder: 'asc',
      },
    });
  }

  async upload(
    userId: number,
    file: UploadedFileInput | undefined,
    thumbnail: UploadedFileInput | undefined,
    requestedPurpose?: string,
  ): Promise<UploadedMediaResponseDto> {
    try {
      const purpose = (requestedPurpose || UploadPurpose.POST) as UploadPurpose;

      if (!Object.values(UploadPurpose).includes(purpose)) {
        throw new BadRequestException(
          `purpose must be one of: ${Object.values(UploadPurpose).join(', ')}.`,
        );
      }

      if (!file) {
        throw new BadRequestException('A file field named "file" is required.');
      }

      const mimeType = file.mimetype.toLowerCase();
      const kind = this.detectKind(mimeType, purpose);
      const extension =
        MEDIA_EXTENSIONS[mimeType] ?? DOCUMENT_EXTENSIONS[mimeType];

      if (purpose === UploadPurpose.AVATAR && kind !== 'IMAGE') {
        throw new BadRequestException('Avatar must be an image.');
      }

      if (
        (purpose === UploadPurpose.VIDEO && kind !== 'VIDEO') ||
        (purpose === UploadPurpose.STORY &&
          kind !== 'IMAGE' &&
          kind !== 'VIDEO')
      ) {
        throw new BadRequestException(
          `File type ${mimeType} is not allowed for ${purpose}.`,
        );
      }

      const key = this.buildKey(purpose, userId, extension);
      await this.storage.putFile(file.path, key, mimeType);
      const mediaUrl = this.storage.publicUrl(key);

      let thumbnailUrl: string | null = kind === 'IMAGE' ? mediaUrl : null;

      if (thumbnail) {
        const thumbMime = thumbnail.mimetype.toLowerCase();

        if (this.detectKind(thumbMime, UploadPurpose.POST) !== 'IMAGE') {
          throw new BadRequestException('Thumbnail must be an image.');
        }

        const thumbKey = this.buildKey(
          purpose,
          userId,
          MEDIA_EXTENSIONS[thumbMime],
          'thumb',
        );
        await this.storage.putFile(thumbnail.path, thumbKey, thumbMime);
        thumbnailUrl = this.storage.publicUrl(thumbKey);
      }

      return {
        storageKey: key,
        mediaUrl,
        thumbnailUrl,
        mediaType: kind,
        mimeType,
        fileSizeBytes: file.size,
        fileName: file.originalname,
      };
    } finally {
      // Multer temp files that were not moved into storage are discarded.
      await Promise.all(
        [file, thumbnail]
          .filter((item): item is UploadedFileInput => Boolean(item))
          .map((item) => unlink(item.path).catch(() => undefined)),
      );
    }
  }

  /** Builds the public URL of a stored key (used by other modules). */
  publicUrl(key: string): string {
    return this.storage.publicUrl(key);
  }

  async deleteByKey(key: string): Promise<void> {
    try {
      await this.storage.delete(key);
    } catch (error) {
      this.logger.warn(`Could not delete ${key}: ${String(error)}`);
    }
  }

  private detectKind(mimeType: string, purpose: UploadPurpose): MediaKind {
    if (MEDIA_EXTENSIONS[mimeType]) {
      if (mimeType.startsWith('image/')) return 'IMAGE';
      if (mimeType.startsWith('video/')) return 'VIDEO';
      return 'AUDIO';
    }

    if (purpose === UploadPurpose.CHAT && DOCUMENT_EXTENSIONS[mimeType]) {
      return 'FILE';
    }

    throw new BadRequestException(`File type ${mimeType} is not supported.`);
  }

  private buildKey(
    purpose: UploadPurpose,
    userId: number,
    extension: string,
    suffix?: string,
  ): string {
    const now = new Date();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const random = randomBytes(12).toString('hex');

    return `${FOLDER_BY_PURPOSE[purpose]}/${now.getUTCFullYear()}/${month}/${userId}-${random}${suffix ? `-${suffix}` : ''}.${extension}`;
  }
}
