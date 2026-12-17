import { Injectable, Logger } from '@nestjs/common';
import { createTransport, type Transporter } from 'nodemailer';
import { appConfig } from '../../config/app.config';
import { mailConfig } from '../../config/mail.config';

export type MailMessage = {
  to: string;
  subject: string;
  text: string;
  html?: string;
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
    const html = `<div style="font-family:Arial,sans-serif;font-size:15px;color:#222">
<p>${intro}</p>
<p style="font-size:28px;font-weight:bold;letter-spacing:6px">${code}</p>
<p>Kod ${ttlLabel} geçerlidir. Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin.</p>
</div>`;

    return this.send({ to, subject, text, html });
  }
}
