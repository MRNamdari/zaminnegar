import type { Principal } from '../../auth/auth.types';

export class RemoveOwnerCommand {
  constructor(
    public readonly actor: Principal,
    public readonly parcelId: string,
    public readonly ownerId: string,
  ) {}
}
