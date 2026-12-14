import type { Principal } from '../../auth/auth.types';

/** A project member picks the document up: pending -> review. */
export class ReviewDocumentCommand {
  constructor(
    public readonly actor: Principal,
    public readonly id: string,
  ) {}
}
