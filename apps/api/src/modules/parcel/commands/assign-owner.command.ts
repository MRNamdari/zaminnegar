import type { Principal } from '../../auth/auth.types';
import { AssignOwnerDto } from '../dto/assign-owner.dto';

export class AssignOwnerCommand {
  constructor(
    public readonly actor: Principal,
    public readonly parcelId: string,
    public readonly dto: AssignOwnerDto,
  ) {}
}
