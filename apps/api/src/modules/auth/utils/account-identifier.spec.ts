import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { USERNAME_PATTERN } from './account-identifier';

describe('USERNAME_PATTERN', () => {
  it('accepts ordinary usernames', () => {
    for (const name of ['farmer_ali', 'abc', 'a1b2c3', 'user_123'])
      assert.ok(USERNAME_PATTERN.test(name), name);
  });

  it('accepts exactly ten digits (a national id)', () => {
    assert.ok(USERNAME_PATTERN.test('0012345678'));
    assert.ok(USERNAME_PATTERN.test('9123456789'));
  });

  it('still rejects other all-digit usernames', () => {
    for (const name of ['123', '123456789', '12345678901', '00000000000000'])
      assert.ok(!USERNAME_PATTERN.test(name), name);
  });

  it('rejects the usual invalid shapes', () => {
    for (const name of ['ab', 'Upper', 'with space', 'a-b', 'x'.repeat(33)])
      assert.ok(!USERNAME_PATTERN.test(name), name);
  });
});
