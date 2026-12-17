import { DevicePlatform } from '@prisma/client';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { ApnsProvider } from './apns.provider';
import { FcmProvider } from './fcm.provider';
import type { PushPayload } from './push.types';

@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly apns: ApnsProvider,
    private readonly fcm: FcmProvider,
  ) {
    if (!apns.isConfigured) {
      this.logger.warn('APNs is not configured; iOS push is disabled.');
    }
    if (!fcm.isConfigured) {
      this.logger.warn('FCM is not configured; Android push is disabled.');
    }
  }

  /** Fire-and-forget: errors are logged, never thrown to the caller. */
  sendToUsers(userIds: number[], payload: PushPayload): void {
    if (!userIds.length) {
      return;
    }

    // APNs allows 4 KB per payload; long chat texts must be shortened.
    const shortened: PushPayload = {
      ...payload,
      title: truncate(payload.title, 100),
      body: truncate(payload.body, 180),
    };

    void this.deliver([...new Set(userIds)], shortened).catch((error) =>
      this.logger.error(`Push delivery failed: ${String(error)}`),
    );
  }

  private async deliver(userIds: number[], payload: PushPayload) {
    const devices = await this.prisma.deviceToken.findMany({
      where: { userId: { in: userIds } },
      select: { token: true, platform: true },
    });

    if (!devices.length) {
      return;
    }

    const iosTokens = devices
      .filter((device) => device.platform === DevicePlatform.IOS)
      .map((device) => device.token);
    const androidTokens = devices
      .filter((device) => device.platform === DevicePlatform.ANDROID)
      .map((device) => device.token);

    const [ios, android] = await Promise.all([
      this.apns.send(iosTokens, payload),
      this.fcm.send(androidTokens, payload),
    ]);
    const invalidTokens = [...ios.invalidTokens, ...android.invalidTokens];

    if (invalidTokens.length) {
      await this.prisma.deviceToken.deleteMany({
        where: { token: { in: invalidTokens } },
      });
    }
  }
}

function truncate(value: string, max: number): string {
  const chars = [...value];
  return chars.length <= max ? value : `${chars.slice(0, max - 1).join('')}…`;
}
