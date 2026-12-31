import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { UserRepository } from '../../users/repositories/user.repository';
import { OwnerAccountService } from './owner-account.service';

describe('OwnerAccountService', () => {
  it('accepts the same number as the primary and second phone', () => {
    const accounts = new OwnerAccountService({} as UserRepository);

    assert.deepEqual(
      accounts.parseContact({
        phone: '09123456789',
        secondPhoneNumber: '+989123456789',
      }),
      {
        phone: '+989123456789',
        secondaryPhone: '+989123456789',
        email: undefined,
      },
    );
  });
});
