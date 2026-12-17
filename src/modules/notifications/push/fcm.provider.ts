import { Injectable, Logger } from '@nestjs/common';
import { sign } from 'node:crypto';
import { pushConfig } from '../../../config/push.config';
import type { PushPayload, PushSendResult } from './push.types';

type FcmErrorBody = {
  error?: {
    status?: string;
    message?: string;
    details?: Array<{ errorCode?: string }>;
  };
};

/** Firebase Cloud Messaging HTTP v1 API with a service account. */
@Injectable()
export class FcmProvider {
  private readonly logger = new Logger(FcmProvider.name);
  private cachedAccessToken: { token: string; expiresAt: number } | null = null;

  get isConfigured(): boolean {
    const { projectId, clientEmail, privateKey } = pushConfig.fcm;
    return Boolean(projectId && clientEmail && privateKey);
  }

  async send(tokens: string[], payload: PushPayload): Promise<PushSendResult> {
    if (!this.isConfigured || !tokens.length) {
      return { invalidTokens: [] };
    }

    let accessToken: string;
    try {
      accessToken = await this.getAccessToken();
    } catch (error) {
      this.logger.error(`FCM auth failed: ${String(error)}`);
      return { invalidTokens: [] };
    }

    const url = `https://fcm.googleapis.com/v1/projects/${pushConfig.fcm.projectId}/messages:send`;
    const results = await Promise.all(
      tokens.map(async (token) => {
        try {
          const response = await fetch(url, {
            method: 'POST',
            headers: {
              authorization: `Bearer ${accessToken}`,
              'content-type': 'application/json',
            },
            body: JSON.stringify({
              message: {
                token,
                notification: { title: payload.title, body: payload.body },
                data: payload.data ?? {},
                android: {
                  priority: 'HIGH',
                  notification: {
                    sound: 'default',
                    ...(payload.badge !== undefined
                      ? { notification_count: payload.badge }
                      : {}),
                  },
                },
              },
            }),
          });

          if (response.ok) {
            return false;
          }

          const body = (await response
            .json()
            .catch(() => ({}))) as FcmErrorBody;
          const codes = (body.error?.details ?? []).map((d) => d.errorCode);
          this.logger.warn(
            `FCM rejected a push (${response.status}): ${body.error?.message ?? ''}`,
          );
          return (
            response.status === 404 ||
            codes.includes('UNREGISTERED') ||
            (codes.includes('INVALID_ARGUMENT') &&
              /registration token/i.test(body.error?.message ?? ''))
          );
        } catch (error) {
          this.logger.warn(`FCM request failed: ${String(error)}`);
          return false;
        }
      }),
    );

    return { invalidTokens: tokens.filter((_token, index) => results[index]) };
  }

  private async getAccessToken(): Promise<string> {
    const now = Math.floor(Date.now() / 1000);

    if (this.cachedAccessToken && this.cachedAccessToken.expiresAt - 60 > now) {
      return this.cachedAccessToken.token;
    }

    const encode = (value: object) =>
      Buffer.from(JSON.stringify(value)).toString('base64url');
    const unsigned = `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({
      iss: pushConfig.fcm.clientEmail,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })}`;
    const signature = sign(
      'RSA-SHA256',
      Buffer.from(unsigned),
      pushConfig.fcm.privateKey,
    ).toString('base64url');

    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion: `${unsigned}.${signature}`,
      }),
    });

    if (!response.ok) {
      throw new Error(`token endpoint returned ${response.status}`);
    }

    const body = (await response.json()) as {
      access_token: string;
      expires_in: number;
    };
    this.cachedAccessToken = {
      token: body.access_token,
      expiresAt: now + body.expires_in,
    };
    return body.access_token;
  }
}
