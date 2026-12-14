import type { Principal } from '../../auth/auth.types';

/** pending | review -> approved. From now on the owner can only read the document. */
export class ApproveDocumentCommand {
  constructor(
    public readonly actor: Principal,
    public readonly id: string,
  ) {}
}
