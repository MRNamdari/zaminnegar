import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { activeProjectForOwnerAccount } from './verify-otp-login.handler';

describe('activeProjectForOwnerAccount', () => {
  it('activates the only project linked to an owner account', () => {
    assert.equal(activeProjectForOwnerAccount(['project-1']), 'project-1');
  });

  it('leaves project selection unset when there are zero or multiple owner projects', () => {
    assert.equal(activeProjectForOwnerAccount([]), null);
    assert.equal(
      activeProjectForOwnerAccount(['project-1', 'project-2']),
      null,
    );
  });
});
