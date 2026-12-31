import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formatTrackingCode, generateTrackingCode } from './tracking-code';

describe('ticket tracking codes', () => {
  it('preserves leading zeroes and always generates eight digits', () => {
    assert.equal(formatTrackingCode(482719), '00482719');
    assert.match(generateTrackingCode(), /^\d{8}$/);
  });
});
