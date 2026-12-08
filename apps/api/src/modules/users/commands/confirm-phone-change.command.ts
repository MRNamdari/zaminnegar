import type { Principal } from '../../auth/auth.types';
import type { ConfirmPhoneChangeDto } from '../dto/confirm-phone-change.dto';

/** Which of the account's two phone numbers is being confirmed. */
export type PhoneSlot = 'primary' | 'secondary';

export class ConfirmPhoneChangeCommand {
  constructor(
    public readonly actor: Principal,
    public readonly userId: string,
    public readonly dto: ConfirmPhoneChangeDto,
    public readonly slot: PhoneSlot,
  ) {}
}
