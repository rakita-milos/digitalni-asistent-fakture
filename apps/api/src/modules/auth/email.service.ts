import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';

import { env } from '../../config/env';

export interface EmailAttachment {
  filename: string;
  content: Buffer;
  contentType: string;
}

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
  attachments?: EmailAttachment[];
}

/**
 * E-mail adapter (§2: provajder TBD).
 *
 * - `log` — razvoj/test: poruka ide u log i pamti se zadnja poruka (za e2e reset tok).
 * - `http` — generički provajder (Resend i sl.): POST JSON `{ from, to, subject, text, html?, attachments? }`
 *   na `MAIL_HTTP_URL`, sa `Authorization: Bearer <MAIL_HTTP_TOKEN | MAIL_API_KEY>`; prilozi idu kao
 *   base64 (`content`) — isti format kao Resend `/emails`.
 *
 * U produkciji `log` namjerno pada da se ne desi „tiho“ ne-slanje (reset lozinke, faktura e-mailom).
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  lastMessage?: EmailMessage;

  async send(message: EmailMessage): Promise<void> {
    this.lastMessage = message;

    // Prazna vrijednost u .env (MAIL_PROVIDER=) se ponaša kao `log` — starije konfiguracije
    // ne smiju pasti na „nepoznat provajder“; u produkciji `log` i dalje baca grešku.
    const provider = env.MAIL_PROVIDER?.trim() || 'log';

    if (provider === 'log') {
      if (env.NODE_ENV === 'production') {
        throw new Error('E-mail provajder nije konfigurisan (MAIL_PROVIDER=log u produkciji)');
      }

      this.logger.log(`Email (log) -> ${message.to}: ${message.subject}`);
      return;
    }

    if (provider === 'http') {
      await this.sendHttp(message);
      return;
    }

    throw new ServiceUnavailableException(`Nepoznat e-mail provajder: ${provider}`);
  }

  /** Generički HTTP adapter — provajder se bira konfiguracijom, ne kodom. */
  private async sendHttp(message: EmailMessage): Promise<void> {
    const url = env.MAIL_HTTP_URL?.trim();

    if (!url) {
      throw new ServiceUnavailableException('MAIL_HTTP_URL nije konfigurisan');
    }

    const token = env.MAIL_HTTP_TOKEN?.trim() || env.MAIL_API_KEY?.trim();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), env.MAIL_HTTP_TIMEOUT_MS);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          ...(token ? { authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          from: env.MAIL_FROM,
          to: message.to,
          subject: message.subject,
          text: message.text,
          ...(message.html ? { html: message.html } : {}),
          ...(message.attachments?.length
            ? {
                attachments: message.attachments.map((attachment) => ({
                  filename: attachment.filename,
                  content: attachment.content.toString('base64'),
                  content_type: attachment.contentType,
                })),
              }
            : {}),
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        // Tijelo odgovora ne logujemo (može sadržati sadržaj poruke ili primaoca).
        this.logger.error(`E-mail provajder je vratio HTTP ${response.status}`);
        throw new Error(`E-mail provajder je vratio ${response.status}`);
      }

      this.logger.log(`Email (http) poslan na ${message.to}`);
    } catch (error) {
      if ((error as Error).name === 'AbortError') {
        this.logger.error(`E-mail provajder nije odgovorio u ${env.MAIL_HTTP_TIMEOUT_MS} ms`);
        throw new Error('E-mail provajder nije odgovorio na vrijeme');
      }
      throw error;
    } finally {
      clearTimeout(timer);
    }
  }
}
