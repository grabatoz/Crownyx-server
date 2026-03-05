import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'node:fs';
import * as path from 'node:path';
import Handlebars from 'handlebars';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private passwordResetTemplate: Handlebars.TemplateDelegate | null = null;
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

  private loadPasswordResetTemplate(): Handlebars.TemplateDelegate {
    if (this.passwordResetTemplate) return this.passwordResetTemplate;

    const templatePath = path.join(
      __dirname,
      'templates',
      'password-reset.hbs',
    );
    const source = fs.readFileSync(templatePath, 'utf-8');
    this.passwordResetTemplate = Handlebars.compile(source);
    return this.passwordResetTemplate;
  }

  /**
   * Send password reset email via SMTP (Nodemailer) using Handlebars template.
   * Requires MAIL_HOST, MAIL_USER, MAIL_PASS.
   * Gmail: use smtp.gmail.com + App Password.
   * Template: src/mail/templates/password-reset.hbs
   */
  async sendPasswordResetEmail(
    to: string,
    data: {
      resetUrl: string;
      userName?: string;
      expiryMinutes?: number;
    },
  ): Promise<void> {
    if (!this.transporter) {
      throw new Error(
        'Mail (SMTP) is not configured. Set MAIL_HOST, MAIL_USER, MAIL_PASS.',
      );
    }

    const template = this.loadPasswordResetTemplate();
    const html = template({
      resetUrl: data.resetUrl,
      userName: data.userName ?? null,
      expiryMinutes: data.expiryMinutes ?? 60,
    });

    const from =
      this.config.get<string>('MAIL_FROM') ||
      `"${this.config.get<string>('MAIL_FROM_NAME') || 'Crown Excel CMS'}" <${this.config.get<string>('MAIL_USER')}>`;

    try {
      await this.transporter.sendMail({
        from,
        to,
        subject: 'Reset your password - Crown Excel CMS',
        html,
      });
    } catch (err) {
      this.logger.error('Failed to send password reset email via SMTP', err);
      throw err;
    }
  }
}
