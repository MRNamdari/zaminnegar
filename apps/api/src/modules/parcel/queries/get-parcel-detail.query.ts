import type { Principal } from '../../auth/auth.types';

export class GetParcelDetailQuery {
  constructor(
    public readonly id: string,
    public readonly actor: Principal,
  ) {}
}
