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
  private contactTemplate: Handlebars.TemplateDelegate | null = null;
  private transporter: nodemailer.Transporter | null = null;

  constructor(private readonly config: ConfigService) {
    const host = this.config.get<string>('MAIL_HOST');
    const user = this.config.get<string>('MAIL_USER');
    const pass = this.config.get<string>('MAIL_PASS');
    if (host && user && pass) {
      this.transporter = nodemailer.createTransport({
        host,
        port: this.config.get<number>('MAIL_PORT') || 465,
        secure: this.config.get<string>('MAIL_SECURE') === 'true',
        auth: { user, pass },
      });
    }
  }

  private loadPasswordResetTemplate(): Handlebars.TemplateDelegate {
    if (this.passwordResetTemplate) return this.passwordResetTemplate;

    const templatePath = path.join(__dirname, 'templates', 'password-reset.hbs');
    const source = fs.readFileSync(templatePath, 'utf-8');
    this.passwordResetTemplate = Handlebars.compile(source);
    return this.passwordResetTemplate;
  }

  /** Logo URL for email templates. Use LOGO_URL or APP_URL - must be publicly accessible. */
  private getLogoUrl(): string | null {
    const logoUrl = this.config.get<string>('LOGO_URL')?.trim();
    if (logoUrl) return logoUrl;
    const appUrl = this.config.get<string>('APP_URL')?.trim();
    if (appUrl && !appUrl.includes('localhost')) {
      return `${appUrl.replace(/\/$/, '')}/public/crown-excel-logo.png`;
    }
    return null;
  }

  private loadContactTemplate(): Handlebars.TemplateDelegate {
    if (this.contactTemplate) return this.contactTemplate;

    const templatePath = path.join(__dirname, 'templates', 'contact.hbs');
    const source = fs.readFileSync(templatePath, 'utf-8');
    this.contactTemplate = Handlebars.compile(source);
    return this.contactTemplate;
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
      throw new Error('Mail (SMTP) is not configured. Set MAIL_HOST, MAIL_USER, MAIL_PASS.');
    }

    const logoUrl = this.getLogoUrl();

    const template = this.loadPasswordResetTemplate();
    const html = template({
      resetUrl: data.resetUrl,
      userName: data.userName ?? null,
      expiryMinutes: data.expiryMinutes ?? 60,
      logoUrl,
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

  /**
   * Send contact form submission email via SMTP using Handlebars template.
   * Sends to site contact email, with Reply-To set to visitor's email.
   */
  async sendContactEmail(
    to: string,
    data: {
      name: string;
      email: string;
      phone: string | null;
      subject: string;
      message: string;
    },
  ): Promise<void> {
    if (!this.transporter) {
      throw new Error('Mail (SMTP) is not configured. Set MAIL_HOST, MAIL_USER, MAIL_PASS.');
    }

    const logoUrl = this.getLogoUrl();

    const template = this.loadContactTemplate();
    const html = template({
      name: data.name,
      email: data.email,
      phone: data.phone,
      subject: data.subject,
      message: data.message,
      logoUrl,
    });

    const from =
      this.config.get<string>('MAIL_FROM') ||
      `"${this.config.get<string>('MAIL_FROM_NAME') || 'Crown Excel'}" <${this.config.get<string>('MAIL_USER')}>`;

    try {
      await this.transporter.sendMail({
        from,
        to,
        replyTo: data.email,
        subject: `[Contact Form] ${data.subject}`,
        html,
      });
    } catch (err) {
      this.logger.error('Failed to send contact form email via SMTP', err);
      throw err;
    }
  }
}
