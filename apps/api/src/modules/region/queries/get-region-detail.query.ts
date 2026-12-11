import type { Principal } from '../../auth/auth.types';

export class GetRegionDetailQuery {
  constructor(
    public readonly id: string,
    public readonly actor: Principal,
  ) {}
}
