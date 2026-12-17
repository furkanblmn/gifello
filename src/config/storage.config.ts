import { resolve } from 'node:path';

const port = Number(process.env.PORT ?? 3000);

export const storageConfig = {
  driver: process.env.STORAGE_DRIVER ?? 'local',
  uploadsDir: resolve(process.cwd(), process.env.UPLOADS_DIR ?? 'uploads'),
  publicBaseUrl: (
    process.env.PUBLIC_BASE_URL ?? `http://localhost:${port}`
  ).replace(/\/+$/, ''),
  publicPathPrefix: '/uploads',
  maxFileBytes: Number(process.env.MEDIA_MAX_FILE_MB ?? 100) * 1024 * 1024,
};
