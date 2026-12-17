import { Injectable, Logger } from '@nestjs/common';
import { sign } from 'node:crypto';
import { connect, type ClientHttp2Session } from 'node:http2';
import { pushConfig } from '../../../config/push.config';
import type { PushPayload, PushSendResult } from './push.types';

const INVALID_REASONS = new Set([
  'BadDeviceToken',
  'Unregistered',
  'DeviceTokenNotForTopic',
]);

/** Apple Push Notification service over HTTP/2 with a .p8 token key. */
@Injectable()
export class ApnsProvider {
  private readonly logger = new Logger(ApnsProvider.name);
  private cachedJwt: { token: string; issuedAt: number } | null = null;

  get isConfigured(): boolean {
    const { keyId, teamId, bundleId, privateKey } = pushConfig.apns;
    return Boolean(keyId && teamId && bundleId && privateKey);
  }

  async send(tokens: string[], payload: PushPayload): Promise<PushSendResult> {
    if (!this.isConfigured || !tokens.length) {
      return { invalidTokens: [] };
    }

    const host = pushConfig.apns.production
      ? 'https://api.push.apple.com'
      : 'https://api.sandbox.push.apple.com';
    const session = connect(host);
    session.on('error', (error) =>
      this.logger.warn(`APNs connection error: ${String(error)}`),
    );

    const body = JSON.stringify({
      aps: {
        alert: { title: payload.title, body: payload.body },
        sound: 'default',
        ...(payload.badge !== undefined ? { badge: payload.badge } : {}),
      },
      ...(payload.data ?? {}),
    });

    try {
      const results = await Promise.all(
        tokens.map((token) =>
          // APNs device tokens are hex; anything else is invalid.
          /^[0-9a-fA-F]{32,200}$/.test(token)
            ? this.sendOne(session, token, body)
            : Promise.resolve(true),
        ),
      );
      return {
        invalidTokens: tokens.filter((_token, index) => results[index]),
      };
    } finally {
      session.close();
    }
  }

  /** Resolves true when the token is invalid and should be removed. */
  private sendOne(
    session: ClientHttp2Session,
    token: string,
    body: string,
  ): Promise<boolean> {
    return new Promise((resolve) => {
      const request = session.request({
        ':method': 'POST',
        ':path': `/3/device/${token}`,
        authorization: `bearer ${this.getJwt()}`,
        'apns-topic': pushConfig.apns.bundleId,
        'apns-push-type': 'alert',
        'apns-priority': '10',
        'content-type': 'application/json',
      });

      let status = 0;
      let response = '';
      request.setTimeout(10_000, () => {
        this.logger.warn('APNs request timed out.');
        request.close();
        resolve(false);
      });
      request.setEncoding('utf8');
      request.on('response', (headers) => {
        status = Number(headers[':status']);
      });
      request.on('data', (chunk: string) => {
        response += chunk;
      });
      request.on('end', () => {
        if (status === 200) {
          resolve(false);
          return;
        }

        let reason = '';
        try {
          reason = (JSON.parse(response) as { reason?: string }).reason ?? '';
        } catch {
          reason = response;
        }

        this.logger.warn(`APNs rejected a push (${status}): ${reason}`);
        resolve(status === 410 || INVALID_REASONS.has(reason));
      });
      request.on('error', (error) => {
        this.logger.warn(`APNs request failed: ${String(error)}`);
        resolve(false);
      });
      request.end(body);
    });
  }

  private getJwt(): string {
    const now = Math.floor(Date.now() / 1000);

    // Apple accepts provider tokens for up to 60 minutes; refresh after 50.
    if (this.cachedJwt && now - this.cachedJwt.issuedAt < 50 * 60) {
      return this.cachedJwt.token;
    }

    const encode = (value: object) =>
      Buffer.from(JSON.stringify(value)).toString('base64url');
    const unsigned = `${encode({ alg: 'ES256', kid: pushConfig.apns.keyId })}.${encode({ iss: pushConfig.apns.teamId, iat: now })}`;
    const signature = sign('sha256', Buffer.from(unsigned), {
      key: pushConfig.apns.privateKey,
      dsaEncoding: 'ieee-p1363',
    }).toString('base64url');

    this.cachedJwt = { token: `${unsigned}.${signature}`, issuedAt: now };
    return this.cachedJwt.token;
  }
}
