import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DocumentStatus } from '@/common/enums/document-status.enum';
import { canTransition } from './document-status.rules';

const { pending, review, rejected, approved } = DocumentStatus;

describe('canTransition', () => {
  it('lets a pending document be picked up or decided', () => {
    for (const to of [review, approved, rejected]) assert.ok(canTransition(pending, to), `pending -> ${to}`);
  });

  it('lets a document under review be decided, but not picked up again', () => {
    assert.ok(canTransition(review, approved));
    assert.ok(canTransition(review, rejected));
    assert.ok(!canTransition(review, review));
    assert.ok(!canTransition(review, pending));
  });

  it('never leaves a decision', () => {
    for (const from of [approved, rejected]) {
      for (const to of Object.values(DocumentStatus)) assert.ok(!canTransition(from, to), `${from} -> ${to}`);
    }
  });

  it('never goes back to pending', () => {
    for (const from of Object.values(DocumentStatus)) assert.ok(!canTransition(from, pending));
  });
});
