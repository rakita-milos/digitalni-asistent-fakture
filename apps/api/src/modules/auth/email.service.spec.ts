import { ServiceUnavailableException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { env } from '../../config/env';
import { EmailService } from './email.service';

const originalEnv = { ...env };

function mockFetch(response: { ok: boolean; status: number } = { ok: true, status: 200 }) {
  const fn = vi.fn(async () => response as Response);
  globalThis.fetch = fn as unknown as typeof fetch;
  return fn;
}

describe('EmailService', () => {
  let service: EmailService;

  beforeEach(() => {
    service = new EmailService();
    Object.assign(env, {
      NODE_ENV: 'test',
      MAIL_PROVIDER: 'log',
      MAIL_FROM: 'Naplatko <no-reply@naplatko.ba>',
      MAIL_HTTP_URL: undefined,
      MAIL_HTTP_TOKEN: undefined,
      MAIL_API_KEY: undefined,
    });
  });

  afterEach(() => {
    Object.assign(env, originalEnv);
    vi.restoreAllMocks();
    delete (globalThis as { fetch?: unknown }).fetch;
  });

  it('log režim pamti poruku i ne zove mrežu', async () => {
    const fetchMock = mockFetch();

    await service.send({ to: 'kupac@example.ba', subject: 'Faktura', text: 'Tekst' });

    expect(service.lastMessage).toMatchObject({ to: 'kupac@example.ba', subject: 'Faktura' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('prazan MAIL_PROVIDER se tretira kao log', async () => {
    Object.assign(env, { MAIL_PROVIDER: '' });
    const fetchMock = mockFetch();

    await service.send({ to: 'kupac@example.ba', subject: 'Test', text: 'Tekst' });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('u produkciji log provajder pada (da ne bude tiho ne-slanje)', async () => {
    Object.assign(env, { NODE_ENV: 'production' });
    mockFetch();

    await expect(
      service.send({ to: 'kupac@example.ba', subject: 'Test', text: 'Tekst' }),
    ).rejects.toThrow(/E-mail provajder nije konfigurisan/);
  });

  it('http provajder šalje JSON sa tokenom, from i prilogom', async () => {
    Object.assign(env, {
      MAIL_PROVIDER: 'http',
      MAIL_HTTP_URL: 'https://api.resend.com/emails',
      MAIL_HTTP_TOKEN: 're_123',
    });
    const fetchMock = mockFetch();

    await service.send({
      to: 'kupac@example.ba',
      subject: 'Faktura 2026-0001',
      text: 'U prilogu je faktura.',
      html: '<p>U prilogu je faktura.</p>',
      attachments: [
        { filename: 'faktura.pdf', content: Buffer.from('%PDF-1.4'), contentType: 'application/pdf' },
      ],
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.resend.com/emails');
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer re_123');

    const body = JSON.parse(String(init.body));
    expect(body).toMatchObject({
      from: 'Naplatko <no-reply@naplatko.ba>',
      to: 'kupac@example.ba',
      subject: 'Faktura 2026-0001',
      text: 'U prilogu je faktura.',
      html: '<p>U prilogu je faktura.</p>',
    });
    expect(body.attachments).toEqual([
      {
        filename: 'faktura.pdf',
        content: Buffer.from('%PDF-1.4').toString('base64'),
        content_type: 'application/pdf',
      },
    ]);
  });

  it('http provajder prihvata i MAIL_API_KEY kao token', async () => {
    Object.assign(env, {
      MAIL_PROVIDER: 'http',
      MAIL_HTTP_URL: 'https://mail.example.test/send',
      MAIL_API_KEY: 'legacy-key',
    });
    const fetchMock = mockFetch();

    await service.send({ to: 'kupac@example.ba', subject: 'Test', text: 'Tekst' });

    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer legacy-key');
  });

  it('http greška provajdera se prijavljuje bez sadržaja odgovora', async () => {
    Object.assign(env, {
      MAIL_PROVIDER: 'http',
      MAIL_HTTP_URL: 'https://mail.example.test/send',
    });
    mockFetch({ ok: false, status: 422 });

    await expect(
      service.send({ to: 'kupac@example.ba', subject: 'Test', text: 'Tekst' }),
    ).rejects.toThrow('E-mail provajder je vratio 422');
  });

  it('bez MAIL_HTTP_URL baca 503', async () => {
    Object.assign(env, { MAIL_PROVIDER: 'http' });

    await expect(
      service.send({ to: 'kupac@example.ba', subject: 'Test', text: 'Tekst' }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });

  it('nepoznat provajder baca 503', async () => {
    Object.assign(env, { MAIL_PROVIDER: 'sendgrid' });

    await expect(
      service.send({ to: 'kupac@example.ba', subject: 'Test', text: 'Tekst' }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
  });
});
