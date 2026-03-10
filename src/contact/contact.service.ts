import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MailService } from '../mail/mail.service';
import { ContactDto } from './dto/contact.dto';

@Injectable()
export class ContactService {
  constructor(
    private readonly mailService: MailService,
    private readonly config: ConfigService,
  ) {}

  async sendContactEmail(dto: ContactDto): Promise<void> {
    const toEmail = this.config.get<string>('MAIL_USER');

    if (!toEmail?.trim()) {
      throw new Error(
        'Contact email not configured. Set MAIL_USER in .env',
      );
    }

    await this.mailService.sendContactEmail(toEmail.trim(), {
      name: dto.name,
      email: dto.email,
      phone: dto.phone ?? null,
      subject: dto.subject,
      message: dto.message,
    });
  }
}
