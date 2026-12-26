import { TicketMessageEmptyError } from '../errors';

/** Blank: nothing, or only whitespace and invisible spaces (the database rejects plain whitespace too). */
const BLANK = /^[\s\u200B-\u200D\u2060\uFEFF]*$/;

/** The text of a message as stored: without the whitespace around it. Throws when nothing is left. */
export function normalizeMessageContent(content: string): string {
  if (typeof content !== 'string' || BLANK.test(content)) throw new TicketMessageEmptyError();
  return content.trim();
}
