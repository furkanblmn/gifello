import { Global, Module } from '@nestjs/common';
import { NotificationsController } from './v1/notifications.controller';
import { NotificationsService } from './notifications.service';
import { ApnsProvider } from './push/apns.provider';
import { FcmProvider } from './push/fcm.provider';
import { PushService } from './push/push.service';

@Global()
@Module({
  controllers: [NotificationsController],
  providers: [NotificationsService, PushService, ApnsProvider, FcmProvider],
  exports: [NotificationsService, PushService],
})
export class NotificationsModule {}
