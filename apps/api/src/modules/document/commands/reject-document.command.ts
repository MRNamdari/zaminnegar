import type { Principal } from '../../auth/auth.types';

/** pending | review -> rejected, with the reason the owner will see. */
export class RejectDocumentCommand {
  constructor(
    public readonly actor: Principal,
    public readonly id: string,
    public readonly reason: string,
  ) {}
}
