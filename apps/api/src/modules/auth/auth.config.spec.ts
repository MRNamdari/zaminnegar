import 'reflect-metadata';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ConfigService } from '@nestjs/config';
import { loadAccessConfig } from './auth.config';

const SECRET = 'x'.repeat(32);

function config(values: Record<string, string | number> = {}): ConfigService {
  return new ConfigService({
    OTP_HMAC_SECRET: SECRET,
    ...values,
  });
}

describe('loadAccessConfig session lifetime', () => {
  it('uses SESSION_TTL_HOURS as the absolute lifetime fallback', () => {
    const result = loadAccessConfig(config({ SESSION_TTL_HOURS: 72 }));

    assert.equal(result.session.absoluteTtlSeconds, 72 * 60 * 60);
  });

  it('prefers SESSION_ABSOLUTE_TTL_SECONDS when explicitly configured', () => {
    const result = loadAccessConfig(
      config({
        SESSION_TTL_HOURS: 72,
        SESSION_ABSOLUTE_TTL_SECONDS: 12_345,
      }),
    );

    assert.equal(result.session.absoluteTtlSeconds, 12_345);
  });

  it('defaults the absolute lifetime to 24 hours', () => {
    const result = loadAccessConfig(config());

    assert.equal(result.session.absoluteTtlSeconds, 24 * 60 * 60);
  });
});
