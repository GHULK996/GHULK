import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { Transporter } from 'nodemailer';
import { mailT } from './mail-i18n';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: Transporter;

  constructor(private readonly config: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: config.get<string>('MAIL_HOST'),
      port: config.get<number>('MAIL_PORT'),
      secure: false,
      auth: {
        user: config.get<string>('MAIL_USER'),
        pass: config.get<string>('MAIL_PASS'),
      },
    });
  }

  // ── Public email methods ────────────────────────────────────────────────────

  /** Sent to user immediately after self-registration */
  async sendRegistrationConfirmation(opts: {
    to: string;
    fullName: string;
    username: string;
    lang: string;
  }): Promise<void> {
    const t = (key: string, args?: Record<string, string>) => mailT(opts.lang, key, args);
    const subject = t('registrationConfirmation.subject');
    const html = this.wrap({
      lang: opts.lang,
      preheader: t('registrationConfirmation.preheader'),
      accentColor: '#d97706',
      headerEmoji: '⏳',
      headerTitle: t('registrationConfirmation.headerTitle'),
      body: `
        <p style="margin:0 0 16px;font-size:16px;color:#374151;">
          ${t('registrationConfirmation.greeting', { fullName: opts.fullName })}
        </p>
        <p style="margin:0 0 16px;font-size:15px;color:#4b5563;line-height:1.6;">
          ${t('registrationConfirmation.body')}
        </p>

        ${this.infoBox([
          { label: t('newRegistrationAlert.labelUsername'), value: opts.username },
          { label: t('newRegistrationAlert.labelEmail'), value: opts.to },
          { label: t('registrationConfirmation.statusLabel'), value: t('registrationConfirmation.statusValue') },
        ])}

        <p style="margin:24px 0 8px;font-size:15px;color:#4b5563;line-height:1.6;">
          <strong>${t('registrationConfirmation.whatNext')}</strong>
        </p>
        <p style="margin:0 0 16px;font-size:15px;color:#4b5563;line-height:1.6;">
          ${t('registrationConfirmation.whatNextBody')}
        </p>

        ${this.callout(t('registrationConfirmation.callout'), '#fef3c7', '#92400e')}
      `,
    });
    await this.send({ to: opts.to, subject, html });
  }

  /** Notify admin that a new user registration is pending approval */
  async sendNewRegistrationAlert(opts: {
    adminEmail: string;
    userFullName: string;
    userEmail: string;
    username: string;
    lang: string;
  }): Promise<void> {
    const t = (key: string) => mailT(opts.lang, key);
    const subject = `${t('newRegistrationAlert.subjectPrefix')} ${opts.username}`;
    const html = this.wrap({
      lang: opts.lang,
      preheader: `${opts.userFullName} ${t('newRegistrationAlert.preheaderSuffix')}`,
      accentColor: '#2563eb',
      headerEmoji: '🔔',
      headerTitle: t('newRegistrationAlert.headerTitle'),
      body: `
        <p style="margin:0 0 16px;font-size:16px;color:#374151;">
          ${t('newRegistrationAlert.body')}
        </p>

        ${this.infoBox([
          { label: t('newRegistrationAlert.labelFullName'), value: opts.userFullName },
          { label: t('newRegistrationAlert.labelEmail'), value: opts.userEmail },
          { label: t('newRegistrationAlert.labelUsername'), value: opts.username },
        ])}

        <p style="margin:24px 0 16px;font-size:15px;color:#4b5563;">
          ${t('newRegistrationAlert.instructions')}
        </p>

        ${this.button(t('newRegistrationAlert.buttonLabel'), 'http://localhost:4200/admin/pending', '#2563eb')}
      `,
    });
    await this.send({ to: opts.adminEmail, subject, html });
  }

  /** Send the generated passkey to an approved user */
  async sendApprovalWithPasskey(opts: {
    to: string;
    fullName: string;
    username: string;
    passkey: string;
    lang: string;
  }): Promise<void> {
    const t = (key: string, args?: Record<string, string>) => mailT(opts.lang, key, args);
    const subject = t('approvalWithPasskey.subject');
    const html = this.wrap({
      lang: opts.lang,
      preheader: t('approvalWithPasskey.preheader'),
      accentColor: '#16a34a',
      headerEmoji: '✅',
      headerTitle: t('approvalWithPasskey.headerTitle'),
      body: `
        <p style="margin:0 0 16px;font-size:16px;color:#374151;">
          ${t('approvalWithPasskey.greeting', { fullName: opts.fullName })}
        </p>
        <p style="margin:0 0 24px;font-size:15px;color:#4b5563;line-height:1.6;">
          ${t('approvalWithPasskey.body')}
        </p>

        ${this.infoBox([{ label: t('approvalWithPasskey.labelUsername'), value: opts.username }])}

        <p style="margin:24px 0 8px;font-size:14px;font-weight:600;color:#374151;letter-spacing:0.5px;text-transform:uppercase;">
          ${t('approvalWithPasskey.passkeyHeading')}
        </p>
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td align="center" style="padding:20px;background:#f0fdf4;border:2px solid #86efac;border-radius:10px;">
              <div style="font-family:'Courier New',Courier,monospace;font-size:32px;font-weight:700;letter-spacing:10px;color:#14532d;">
                ${opts.passkey}
              </div>
            </td>
          </tr>
        </table>

        ${this.callout('⚠️ ' + t('approvalWithPasskey.callout'), '#fef2f2', '#991b1b')}

        <p style="margin:24px 0 8px;font-size:15px;color:#4b5563;line-height:1.6;">
          ${t('approvalWithPasskey.loginInstructions')}
        </p>
        <ul style="margin:0 0 24px;padding-left:20px;font-size:15px;color:#4b5563;line-height:2;">
          <li>${t('approvalWithPasskey.listUsername')}</li>
          <li>${t('approvalWithPasskey.listPassword')}</li>
          <li>${t('approvalWithPasskey.listPasskey')}</li>
        </ul>

        ${this.button(t('approvalWithPasskey.buttonLabel'), 'http://localhost:4200/auth/login', '#16a34a')}
      `,
    });
    await this.send({ to: opts.to, subject, html });
  }

  /** Notify a user that their registration was rejected */
  async sendRejectionNotice(opts: { to: string; fullName: string; lang: string }): Promise<void> {
    const t = (key: string, args?: Record<string, string>) => mailT(opts.lang, key, args);
    const subject = t('rejectionNotice.subject');
    const html = this.wrap({
      lang: opts.lang,
      preheader: t('rejectionNotice.preheader'),
      accentColor: '#dc2626',
      headerEmoji: '📋',
      headerTitle: t('rejectionNotice.headerTitle'),
      body: `
        <p style="margin:0 0 16px;font-size:16px;color:#374151;">
          ${t('rejectionNotice.greeting', { fullName: opts.fullName })}
        </p>
        <p style="margin:0 0 16px;font-size:15px;color:#4b5563;line-height:1.6;">
          ${t('rejectionNotice.body')}
        </p>
        ${this.callout(t('rejectionNotice.callout'), '#fef2f2', '#991b1b')}
      `,
    });
    await this.send({ to: opts.to, subject, html });
  }

  /** Send credentials to a manually added user */
  async sendManualAccountCreated(opts: {
    to: string;
    fullName: string;
    username: string;
    passkey: string;
    lang: string;
  }): Promise<void> {
    const t = (key: string, args?: Record<string, string>) => mailT(opts.lang, key, args);
    const subject = t('manualAccountCreated.subject');
    const html = this.wrap({
      lang: opts.lang,
      preheader: t('manualAccountCreated.preheader'),
      accentColor: '#2563eb',
      headerEmoji: '🏦',
      headerTitle: t('manualAccountCreated.headerTitle'),
      body: `
        <p style="margin:0 0 16px;font-size:16px;color:#374151;">
          ${t('manualAccountCreated.greeting', { fullName: opts.fullName })}
        </p>
        <p style="margin:0 0 24px;font-size:15px;color:#4b5563;line-height:1.6;">
          ${t('manualAccountCreated.body')}
        </p>

        ${this.infoBox([
          { label: t('manualAccountCreated.labelUsername'), value: opts.username },
          { label: t('manualAccountCreated.labelEmail'), value: opts.to },
        ])}

        <p style="margin:24px 0 8px;font-size:14px;font-weight:600;color:#374151;letter-spacing:0.5px;text-transform:uppercase;">
          ${t('manualAccountCreated.passkeyHeading')}
        </p>
        <table width="100%" cellpadding="0" cellspacing="0">
          <tr>
            <td align="center" style="padding:20px;background:#eff6ff;border:2px solid #93c5fd;border-radius:10px;">
              <div style="font-family:'Courier New',Courier,monospace;font-size:32px;font-weight:700;letter-spacing:10px;color:#1e3a8a;">
                ${opts.passkey}
              </div>
            </td>
          </tr>
        </table>

        ${this.callout('⚠️ ' + t('manualAccountCreated.callout'), '#fef2f2', '#991b1b')}

        ${this.button(t('manualAccountCreated.buttonLabel'), 'http://localhost:4200/auth/login', '#2563eb')}
      `,
    });
    await this.send({ to: opts.to, subject, html });
  }

  // ── Private helpers ─────────────────────────────────────────────────────────

  private wrap(opts: {
    lang: string;
    preheader: string;
    accentColor: string;
    headerEmoji: string;
    headerTitle: string;
    body: string;
  }): string {
    const brand = mailT(opts.lang, 'footer.brand');
    const footerRights = mailT(opts.lang, 'footer.footerRights');
    const footerDisclaimer = mailT(opts.lang, 'footer.footerDisclaimer');

    return `<!DOCTYPE html>
<html lang="${opts.lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${brand}</title>
</head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">
    ${opts.preheader}&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;&nbsp;&#8203;
  </div>

  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f1f5f9;">
    <tr>
      <td align="center" style="padding:40px 16px;">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">

          <tr>
            <td style="background:linear-gradient(135deg,#1e3a5f 0%,#1e40af 100%);border-radius:14px 14px 0 0;padding:36px 40px;text-align:center;">
              <div style="font-size:40px;margin-bottom:10px;">${opts.headerEmoji}</div>
              <div style="font-size:13px;color:#93c5fd;letter-spacing:3px;text-transform:uppercase;margin-bottom:6px;">${brand}</div>
              <div style="font-size:26px;font-weight:700;color:#ffffff;letter-spacing:-0.3px;">${opts.headerTitle}</div>
            </td>
          </tr>

          <tr>
            <td style="background:#ffffff;padding:40px 40px 32px;">
              ${opts.body}
            </td>
          </tr>

          <tr>
            <td style="background:#f8fafc;border-radius:0 0 14px 14px;border-top:1px solid #e2e8f0;padding:24px 40px;text-align:center;">
              <p style="margin:0 0 6px;font-size:12px;color:#94a3b8;">
                © ${new Date().getFullYear()} ${brand} · ${footerRights}
              </p>
              <p style="margin:0;font-size:12px;color:#cbd5e1;">
                ${footerDisclaimer}
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
  }

  private infoBox(rows: { label: string; value: string }[]): string {
    const cells = rows
      .map(
        (r) => `
      <tr>
        <td style="padding:10px 16px;font-size:13px;font-weight:600;color:#6b7280;white-space:nowrap;border-bottom:1px solid #f1f5f9;width:120px;">
          ${r.label}
        </td>
        <td style="padding:10px 16px;font-size:14px;color:#111827;border-bottom:1px solid #f1f5f9;">
          ${r.value}
        </td>
      </tr>`,
      )
      .join('');

    return `
      <table width="100%" cellpadding="0" cellspacing="0"
        style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;margin-bottom:20px;border-collapse:collapse;">
        ${cells}
      </table>`;
  }

  private button(label: string, url: string, bg: string): string {
    return `
      <table width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td align="center" style="padding:8px 0 0;">
            <a href="${url}"
              style="display:inline-block;background-color:${bg};color:#ffffff;font-size:15px;font-weight:600;text-decoration:none;padding:14px 36px;border-radius:8px;letter-spacing:0.3px;">
              ${label}
            </a>
          </td>
        </tr>
      </table>`;
  }

  private callout(text: string, bg: string, color: string): string {
    return `
      <table width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;">
        <tr>
          <td style="background:${bg};border-left:4px solid ${color};border-radius:6px;padding:14px 16px;font-size:13px;color:${color};line-height:1.5;">
            ${text}
          </td>
        </tr>
      </table>`;
  }

  private async send(opts: { to: string; subject: string; html: string }): Promise<void> {
    try {
      const from = this.config.get<string>('MAIL_FROM') ?? 'Banking Platform <noreply@banking.com>';
      const info = await this.transporter.sendMail({ from, ...opts });
      this.logger.log(`Email sent to ${opts.to} — messageId: ${info.messageId}`);
    } catch (err) {
      this.logger.error(`Failed to send email to ${opts.to}`);
      this.logger.error(err);
    }
  }
}
