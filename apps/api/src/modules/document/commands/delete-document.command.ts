import type { Principal } from '../../auth/auth.types';

/** Soft delete: the record (and the file on the file server) is kept. */
export class DeleteDocumentCommand {
  constructor(
    public readonly actor: Principal,
    public readonly id: string,
  ) {}
}
