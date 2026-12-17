export const STORAGE_DRIVER = Symbol('STORAGE_DRIVER');

/**
 * Abstraction over where uploaded files live. The local disk driver is used
 * today; an S3-compatible driver only needs to implement these three methods
 * and be selected with STORAGE_DRIVER in media.module.ts.
 */
export interface StorageDriver {
  /** Moves/uploads a temporary local file to the given storage key. */
  putFile(localPath: string, key: string, mimeType: string): Promise<void>;
  delete(key: string): Promise<void>;
  publicUrl(key: string): string;
}
