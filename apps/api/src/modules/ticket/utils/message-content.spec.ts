import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { TicketMessageEmptyError } from '../errors';
import { normalizeMessageContent } from './message-content';

describe('normalizeMessageContent', () => {
  it('trims what is around the text and keeps what is inside', () => {
    assert.equal(normalizeMessageContent('  line one\n\nline two \n'), 'line one\n\nline two');
  });

  it('refuses nothing but whitespace and invisible spaces', () => {
    for (const blank of ['', ' ', '\n\t\r', '\u00A0', '\u2003', '\u200B', '\uFEFF \u2060']) {
      assert.throws(() => normalizeMessageContent(blank), TicketMessageEmptyError, JSON.stringify(blank));
    }
  });

  it('refuses what is not text at all', () => {
    assert.throws(() => normalizeMessageContent(undefined as never), TicketMessageEmptyError);
    assert.throws(() => normalizeMessageContent(5 as never), TicketMessageEmptyError);
  });
});
