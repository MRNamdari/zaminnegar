import { BadRequestException, Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import type { E164Phone } from '../../auth/auth.types';
import { PhoneTakenError } from '../../auth/errors/phone-taken.error';
import { normalizeIranMobile } from '../../auth/utils/iran-phone';
import { translateUniqueViolation } from '../../auth/utils/unique-violation';
import { advisoryLock } from '../../auth/utils/sql';
import { User } from '../../users/entities/user.entity';
import { UserRepository } from '../../users/repositories/user.repository';
import { OwnerContactLockedError } from '../errors/owner-contact-locked.error';

/** Contact details of an owner as they are to be stored on the account; `undefined` means "leave as it is". */
export interface OwnerContact {
  readonly phone?: E164Phone | null;
  readonly secondaryPhone?: E164Phone | null;
  readonly email?: string | null;
}

interface RawContact {
  readonly phone?: string | null;
  readonly secondPhoneNumber?: string | null;
  readonly email?: string | null;
}

const badRequest = (code: string, message: string): BadRequestException =>
  new BadRequestException({ code, message });

/**
 * The user account behind an owner record: its creation, and which contact details staff may write to it. The
 * account is shared by every owner record of the same person, and may be a staff account too, so staff can write
 * contact details only to accounts that were made for owners (`otpLoginOnly`), and the primary phone only until the
 * person has proved it. Anything else is reported rather than overwritten.
 */
@Injectable()
export class OwnerAccountService {
  constructor(private readonly users: UserRepository) {}

  /** Validates and normalises the contact fields of a request: every phone must satisfy the rules of `users.phone`. */
  parseContact(raw: RawContact): OwnerContact {
    const phone = this.parsePhone(raw.phone, 'INVALID_PHONE', 'phone');
    const secondaryPhone = this.parsePhone(
      raw.secondPhoneNumber,
      'INVALID_SECOND_PHONE',
      'secondPhoneNumber',
    );
    if (phone && phone === secondaryPhone)
      throw badRequest(
        'SECOND_PHONE_SAME_AS_PHONE',
        'secondPhoneNumber must differ from phone',
      );
    const email =
      raw.email === undefined
        ? undefined
        : raw.email === null || raw.email.trim() === ''
          ? null
          : raw.email.trim().toLowerCase();
    return { phone, secondaryPhone, email };
  }

  /**
   * The account of the person with this national id, created if it does not exist yet. Run inside the transaction
   * that creates the owner record. Returns the locked account.
   */
  async createOrLink(
    manager: EntityManager,
    input: {
      nationalId: string;
      projectId: string;
      passwordHash: string;
      contact: OwnerContact;
    },
  ): Promise<{ id: string }> {
    await advisoryLock(manager, `owner-account:${input.nationalId}`);
    const existing = await this.users.lockByUsername(input.nationalId, manager);
    if (existing) {
      await this.applyContact(manager, existing, input.contact);
      return existing;
    }

    const { phone = null, secondaryPhone = null, email = null } = input.contact;
    for (const number of [phone, secondaryPhone]) {
      if (number && (await this.users.phoneInUse(number, null, manager)))
        throw new PhoneTakenError();
    }
    try {
      return await this.users.insertOwnerAccount(manager, {
        username: input.nationalId,
        phone,
        secondaryPhone,
        email,
        passwordHash: input.passwordHash,
        projectId: input.projectId,
      });
    } catch (error) {
      throw translateUniqueViolation(error);
    }
  }

  /** Writes the changed contact details to the account, or throws `OWNER_CONTACT_LOCKED` when they are not staff's to change. */
  async applyContact(
    manager: EntityManager,
    user: User,
    contact: OwnerContact,
  ): Promise<void> {
    const changes: Partial<
      Pick<User, 'phone' | 'secondaryPhone' | 'email'>
    > = {};
    const ownerAccount = user.otpLoginOnly;
    const phoneProved = user.phoneVerifiedAt !== null;

    if (contact.phone !== undefined && contact.phone !== user.phone) {
      if (!ownerAccount || phoneProved) throw new OwnerContactLockedError('phone');
      changes.phone = contact.phone;
    }
    if (
      contact.secondaryPhone !== undefined &&
      contact.secondaryPhone !== user.secondaryPhone
    ) {
      if (!ownerAccount) throw new OwnerContactLockedError('secondPhoneNumber');
      changes.secondaryPhone = contact.secondaryPhone;
    }
    if (contact.email !== undefined && contact.email !== user.email) {
      if (!ownerAccount) throw new OwnerContactLockedError('email');
      changes.email = contact.email;
    }
    if (Object.keys(changes).length === 0) return;

    const phone = 'phone' in changes ? changes.phone : user.phone;
    const secondaryPhone =
      'secondaryPhone' in changes ? changes.secondaryPhone : user.secondaryPhone;
    if (phone && phone === secondaryPhone)
      throw badRequest(
        'SECOND_PHONE_SAME_AS_PHONE',
        'secondPhoneNumber must differ from phone',
      );
    for (const number of [changes.phone, changes.secondaryPhone]) {
      if (number && (await this.users.phoneInUse(number, user.id, manager)))
        throw new PhoneTakenError();
    }
    try {
      await manager.getRepository(User).update({ id: user.id }, changes);
    } catch (error) {
      throw translateUniqueViolation(error);
    }
  }

  private parsePhone(
    value: string | null | undefined,
    code: string,
    field: string,
  ): E164Phone | null | undefined {
    if (value === undefined) return undefined;
    if (value === null || value.trim() === '') return null;
    const phone = normalizeIranMobile(value);
    if (!phone)
      throw badRequest(code, `${field} must be a valid Iranian mobile number`);
    return phone;
  }
}
