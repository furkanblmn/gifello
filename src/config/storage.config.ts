import { resolve } from 'node:path';

const port = Number(process.env.PORT ?? 3000);
// Production runs behind Passenger on gifello.app, where PORT is not public.
const defaultBaseUrl =
  process.env.NODE_ENV === 'production'
    ? 'https://gifello.app'
    : `http://localhost:${port}`;

export const storageConfig = {
  driver: process.env.STORAGE_DRIVER ?? 'local',
  uploadsDir: resolve(process.cwd(), process.env.UPLOADS_DIR ?? 'uploads'),
  publicBaseUrl: (process.env.PUBLIC_BASE_URL || defaultBaseUrl).replace(
    /\/+$/,
    '',
  ),
  publicPathPrefix: '/uploads',
  maxFileBytes: Number(process.env.MEDIA_MAX_FILE_MB ?? 100) * 1024 * 1024,
};
