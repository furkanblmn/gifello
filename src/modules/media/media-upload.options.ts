import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import { diskStorage } from 'multer';
import { tmpdir } from 'node:os';
import { storageConfig } from '../../config/storage.config';

/** Multer writes to the OS temp dir; MediaService then moves the file into storage. */
export const mediaUploadOptions: MulterOptions = {
  storage: diskStorage({ destination: tmpdir() }),
  limits: {
    fileSize: storageConfig.maxFileBytes,
    files: 2,
  },
};
