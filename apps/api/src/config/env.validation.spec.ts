import { describe, expect, it } from 'vitest';
import { envSchema } from './env.validation';

const base = { DATABASE_URL: 'postgresql://u:p@localhost:5432/db', JWT_ACCESS_SECRET: 'x'.repeat(40) };

describe('provider configuration', () => {
  it('accepts the development defaults', () => {
    expect(envSchema.safeParse(base).success).toBe(true);
  });

  it('refuses to boot with the Resend provider but no API key', () => {
    const result = envSchema.safeParse({ ...base, EMAIL_PROVIDER: 'resend' });

    expect(result.success).toBe(false);
    expect(JSON.stringify(result.error?.issues)).toContain('RESEND_API_KEY');
  });

  it('lists every missing S3 setting at once', () => {
    const paths = envSchema.safeParse({ ...base, STORAGE_PROVIDER: 's3' }).error?.issues.map((i) => i.path[0]);

    expect(paths).toEqual(expect.arrayContaining(['S3_BUCKET', 'S3_REGION', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY', 'S3_PUBLIC_BASE_URL']));
  });

  it('accepts a fully configured S3 provider', () => {
    expect(
      envSchema.safeParse({
        ...base, STORAGE_PROVIDER: 's3', S3_BUCKET: 'b', S3_REGION: 'eu-west-1',
        S3_ACCESS_KEY_ID: 'k', S3_SECRET_ACCESS_KEY: 's', S3_PUBLIC_BASE_URL: 'https://cdn.example.com',
      }).success,
    ).toBe(true);
  });

  it('no longer accepts the unimplemented SES provider', () => {
    expect(envSchema.safeParse({ ...base, EMAIL_PROVIDER: 'ses' }).success).toBe(false);
  });
});

describe('SMTP configuration', () => {
  const paths = (extra: Record<string, string>) =>
    envSchema.safeParse({ ...base, ...extra }).error?.issues.map((i) => i.path[0]) ?? [];

  it('refuses to start with SMTP selected but not configured', () => {
    expect(paths({ EMAIL_PROVIDER: 'smtp' })).toContain('SMTP_HOST');
    expect(paths({ EMAIL_PROVIDER: 'smtp', SMTP_HOST: 'mail.test', SMTP_USER: 'u' })).toContain('SMTP_PASSWORD');
  });

  it('accepts a host alone and defaults to STARTTLS on 587', () => {
    const env = envSchema.parse({ ...base, EMAIL_PROVIDER: 'smtp', SMTP_HOST: 'mail.test' });
    expect(env).toMatchObject({ SMTP_PORT: 587, SMTP_SECURE: false });
  });
});
