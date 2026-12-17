import { Global, Module } from '@nestjs/common';
import { MediaController } from './v1/media.controller';
import { MediaService } from './media.service';
import { LocalDiskStorage } from './storage/local-disk.storage';
import { STORAGE_DRIVER } from './storage/storage-driver.interface';

@Global()
@Module({
  controllers: [MediaController],
  providers: [
    MediaService,
    {
      // Swap this provider for an S3 driver when STORAGE_DRIVER=s3 is added.
      provide: STORAGE_DRIVER,
      useClass: LocalDiskStorage,
    },
  ],
  exports: [MediaService],
})
export class MediaModule {}
