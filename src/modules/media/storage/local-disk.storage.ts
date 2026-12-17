import { Injectable } from '@nestjs/common';
import { copyFile, mkdir, rename, unlink } from 'node:fs/promises';
import { dirname, join, normalize, sep } from 'node:path';
import { storageConfig } from '../../../config/storage.config';
import type { StorageDriver } from './storage-driver.interface';

@Injectable()
export class LocalDiskStorage implements StorageDriver {
  async putFile(localPath: string, key: string): Promise<void> {
    const target = this.resolveKey(key);
    await mkdir(dirname(target), { recursive: true });

    try {
      await rename(localPath, target);
    } catch {
      // Temp dir may be on another device: fall back to copy + delete.
      await copyFile(localPath, target);
      await unlink(localPath).catch(() => undefined);
    }
  }

  async delete(key: string): Promise<void> {
    await unlink(this.resolveKey(key)).catch(() => undefined);
  }

  publicUrl(key: string): string {
    return `${storageConfig.publicBaseUrl}${storageConfig.publicPathPrefix}/${key}`;
  }

  private resolveKey(key: string): string {
    const target = normalize(join(storageConfig.uploadsDir, key));

    if (!target.startsWith(storageConfig.uploadsDir + sep)) {
      throw new Error('Invalid storage key.');
    }

    return target;
  }
}
