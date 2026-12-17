/**
 * Branded HTML for the 6-digit code e-mails (password reset, e-mail
 * verification). Table layout and inline styles only, so Gmail, Outlook and
 * Apple Mail render it the same way. Colours come from the Gifello logo
 * (assets/brand/gifello_logo.jpeg).
 */

export const BRAND = {
  magentaDark: '#9C0A55',
  pink: '#F42887',
  orange: '#FCB147',
  yellow: '#FFE81A',
  ink: '#1F1A24',
  muted: '#6B6472',
  canvas: '#FFF5FA',
  codeBg: '#FFF0F7',
  border: '#F8D3E6',
} as const;

export type VerificationCodeTemplate = {
  title: string;
  intro: string;
  code: string;
  ttlLabel: string;
  /** `cid:...` or an https URL; without it only the wordmark is shown. */
  logoSrc?: string;
};

const FONT =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export function renderVerificationCodeEmail(
  input: VerificationCodeTemplate,
): string {
  const { title, intro, code, ttlLabel, logoSrc } = input;
  const logo = logoSrc
    ? `<img src="${logoSrc}" width="64" height="64" alt="Gifello" style="display:block;width:64px;height:64px;border:0;border-radius:16px;margin:0 auto;">`
    : '';

  return `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${title}</title>
</head>
<body style="margin:0;padding:0;background:${BRAND.canvas};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">Gifello kodun: ${code}. ${ttlLabel} geçerli.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BRAND.canvas};">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;">
    <tr><td align="center" style="padding:0 4px 24px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
        ${logo ? `<tr><td align="center" style="padding-bottom:10px;">${logo}</td></tr>` : ''}
        <tr><td align="center" style="font-family:${FONT};font-size:24px;font-weight:800;letter-spacing:-0.5px;color:${BRAND.magentaDark};">Gifello</td></tr>
      </table>
    </td></tr>
    <tr><td style="background:#FFFFFF;border-radius:20px;overflow:hidden;box-shadow:0 6px 24px rgba(156,10,85,0.08);">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        <tr><td height="6" style="height:6px;font-size:0;line-height:0;background-color:${BRAND.pink};background-image:linear-gradient(90deg,${BRAND.magentaDark},${BRAND.pink},${BRAND.orange},${BRAND.yellow});">&nbsp;</td></tr>
        <tr><td style="padding:32px 32px 8px;font-family:${FONT};">
          <h1 style="margin:0 0 12px;font-size:22px;line-height:1.3;font-weight:800;color:${BRAND.ink};">${title}</h1>
          <p style="margin:0;font-size:15px;line-height:1.6;color:${BRAND.muted};">${intro}</p>
        </td></tr>
        <tr><td align="center" style="padding:24px 16px;">
          <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
            <td align="center" style="padding:16px 18px 16px 28px;background:${BRAND.codeBg};border:2px solid ${BRAND.border};border-radius:16px;font-family:'SF Mono',Menlo,Consolas,'Courier New',monospace;font-size:34px;line-height:1;font-weight:800;letter-spacing:10px;color:${BRAND.magentaDark};-webkit-user-select:all;user-select:all;">${code}</td>
          </tr></table>
          <p style="margin:10px 0 0;font-family:${FONT};font-size:12px;color:${BRAND.muted};">Kodu kopyalamak için üzerine dokunup basılı tut.</p>
        </td></tr>
        <tr><td style="padding:0 32px 32px;font-family:${FONT};">
          <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:${BRAND.ink};">Kod <strong>${ttlLabel}</strong> geçerlidir. Kodu kimseyle paylaşma; Gifello ekibi senden asla kodunu istemez.</p>
          <p style="margin:0;font-size:13px;line-height:1.6;color:${BRAND.muted};">Bu isteği sen yapmadıysan bu e-postayı yok sayabilirsin, hesabında bir değişiklik olmaz.</p>
        </td></tr>
      </table>
    </td></tr>
    <tr><td align="center" style="padding:24px 16px 0;font-family:${FONT};font-size:12px;line-height:1.6;color:${BRAND.muted};">
      Bu e-posta otomatik gönderildi, lütfen yanıtlama.<br>
      © Gifello · <a href="https://gifello.app" style="color:${BRAND.pink};text-decoration:none;">gifello.app</a>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;
}
