import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private transporter: nodemailer.Transporter | null = null;

  constructor(private readonly config: ConfigService) {
    const host = this.config.get<string>('MAIL_HOST');
    const user = this.config.get<string>('MAIL_USER');
    const pass = this.config.get<string>('MAIL_PASS');
    if (host && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port: this.config.get<number>('MAIL_PORT') || 587,
        secure: this.config.get<string>('MAIL_SECURE') === 'true',
        auth: { user, pass },
      });
    }
  }

  async sendPasswordResetEmail(to: string, resetLink: string): Promise<boolean> {
    const from = this.config.get<string>('MAIL_FROM') || 'noreply@crownexcel.com';
    const subject = 'Reset your password - Crown Excel';
    const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <div style="max-width: 500px; margin: 0 auto; padding: 20px;">
    <h2 style="color: #1a1a1a;">Reset your password</h2>
    <p>You requested a password reset for your Crown Excel account.</p>
    <p>Click the link below to set a new password. This link is valid for <strong>1 hour</strong>.</p>
    <p><a href="${resetLink}" style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">Reset Password</a></p>
    <p style="font-size: 14px; color: #666;">If you didn't request this, you can safely ignore this email.</p>
    <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;">
    <p style="font-size: 12px; color: #999;">Crown Excel Trading</p>
  </div>
</body>
</html>
`;

    if (!this.transporter) {
      this.logger.warn('Mail not configured. Reset link (log only): ' + resetLink);
      return true; // Don't fail the request
    }

    try {
      await this.transporter.sendMail({ from, to, subject, html });
      return true;
    } catch (err) {
      this.logger.error('Failed to send password reset email', err);
      throw err;
    }
  }
}
