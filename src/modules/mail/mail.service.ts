import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { Injectable, Logger } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import { appConfig } from '../../config/app.config';
import { mailConfig } from '../../config/mail.config';
import { renderVerificationCodeEmail } from './templates/verification-code.template';

const LOGO_CID = 'gifello-logo';
const LOGO_PATH = join(process.cwd(), 'assets', 'email', 'gifello-logo.jpg');

export type MailAttachment = {
  filename: string;
  path: string;
  cid: string;
};

export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  attachments?: MailAttachment[];
};

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly transporter: Transporter | null = mailConfig.host
    ? createTransport({
        host: mailConfig.host,
        port: mailConfig.port,
        secure: mailConfig.secure,
        auth: mailConfig.user
          ? { user: mailConfig.user, pass: mailConfig.pass }
          : undefined,
      })
    : null;

  get isConfigured(): boolean {
    return this.transporter !== null;
  }

  /** Returns true when the mail was handed to the SMTP server. */
  async send(message: MailMessage): Promise<boolean> {
    if (!this.transporter) {
      this.logger.warn(
        `SMTP is not configured (SMTP_HOST empty); mail "${message.subject}" was not sent.`,
      );

      if (!appConfig.isProduction) {
        this.logger.log(`[dev mail] to=${message.to}\n${message.text}`);
      }

      return false;
    }

    try {
      await this.transporter.sendMail({
        from: mailConfig.from,
        to: message.to,
        subject: message.subject,
        text: message.text,
        html: message.html,
        attachments: message.attachments,
      });
      return true;
    } catch (error) {
      this.logger.error(
        `Mail "${message.subject}" could not be sent: ${String(error)}`,
      );
      return false;
    }
  }

  sendVerificationCode(
    to: string,
    code: string,
    purpose: 'PASSWORD_RESET' | 'EMAIL_VERIFICATION',
    ttlLabel: string,
  ): Promise<boolean> {
    const isReset = purpose === 'PASSWORD_RESET';
    const subject = isReset
      ? 'Gifello şifre sıfırlama kodun'
      : 'Gifello e-posta doğrulama kodun';
    const intro = isReset
      ? 'Şifreni sıfırlamak için aşağıdaki kodu uygulamaya gir.'
      : 'E-posta adresini doğrulamak için aşağıdaki kodu uygulamaya gir.';
    const text = `${intro}\n\nKod: ${code}\n\nKod ${ttlLabel} geçerlidir. Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin.`;
    // The logo is embedded (CID) so it shows without "load images" prompts.
    const hasLogo = existsSync(LOGO_PATH);
    const html = renderVerificationCodeEmail({
      title: isReset ? 'Şifre sıfırlama kodun' : 'E-posta doğrulama kodun',
      intro,
      code,
      ttlLabel,
      logoSrc: hasLogo ? `cid:${LOGO_CID}` : undefined,
    });
    const attachments = hasLogo
      ? [{ filename: 'gifello-logo.jpg', path: LOGO_PATH, cid: LOGO_CID }]
      : undefined;

    return this.send({ to, subject, text, html, attachments });
  }
}
