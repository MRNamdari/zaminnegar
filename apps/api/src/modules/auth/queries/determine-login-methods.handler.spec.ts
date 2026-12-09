import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { LoginCandidate } from '../../users/repositories/user.repository';
import { loginMethodsFor } from './determine-login-methods.handler';

const candidate = (
  overrides: Partial<LoginCandidate> = {},
): LoginCandidate => ({
  id: 'user-id',
  username: 'user',
  phone: '+989123456789',
  email: null,
  passwordHash: 'hash',
  isActive: true,
  phoneVerified: true,
  otpLoginOnly: false,
  locked: false,
  ...overrides,
});

describe('loginMethodsFor', () => {
  it('offers both methods to regular accounts eligible for OTP', () => {
    assert.deepEqual(loginMethodsFor(candidate()), {
      passwordAvailable: true,
      otpAvailable: true,
    });
  });

  it('offers only OTP to OTP-only owner accounts', () => {
    assert.deepEqual(
      loginMethodsFor(
        candidate({ otpLoginOnly: true, phoneVerified: false }),
      ),
      { passwordAvailable: false, otpAvailable: true },
    );
  });

  it('does not offer OTP to an account without a verified phone', () => {
    assert.deepEqual(loginMethodsFor(candidate({ phoneVerified: false })), {
      passwordAvailable: true,
      otpAvailable: false,
    });
  });

  it('returns no methods for an unknown account', () => {
    assert.deepEqual(loginMethodsFor(undefined), {
      passwordAvailable: false,
      otpAvailable: false,
    });
  });
});
