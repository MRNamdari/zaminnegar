import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { UserNotFoundError } from '@/modules/auth/errors/user-not-found.error';
import { UserRepository } from '@/modules/users/repositories/user.repository';
import { Owner } from '../entities/owner.entity';
import { OwnerNotFoundError } from '../errors/owner-not-found.error';
import { OwnerRepository } from '../repositories/owner.repository';
import { OwnerAccountService } from '../services/owner-account.service';
import { UpdateOwnerCommand } from './update-owner.command';

@CommandHandler(UpdateOwnerCommand)
export class UpdateOwnerHandler implements ICommandHandler<UpdateOwnerCommand, Owner> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly owners: OwnerRepository,
    private readonly users: UserRepository,
    private readonly accounts: OwnerAccountService,
  ) {}

  async execute({ id, dto }: UpdateOwnerCommand): Promise<Owner> {
    const contact = this.accounts.parseContact(dto);

    return this.dataSource.transaction(async (manager) => {
      const owner = await this.owners.findById(id, manager);
      if (!owner) throw new OwnerNotFoundError(id);

      // Phone, second phone and email are the account's: written there, and only where staff may write them.
      const account = await this.users.lockById(owner.userId, manager);
      if (!account) throw new UserNotFoundError();
      await this.accounts.applyContact(manager, account, contact);

      // `null` clears an optional field, `undefined` leaves it untouched.
      if (dto.name !== undefined) owner.name = dto.name;
      if (dto.notes !== undefined) owner.notes = dto.notes;
      if (dto.status !== undefined) owner.status = dto.status;
      if (dto.type !== undefined) owner.type = dto.type;
      if (dto.dateOfBirth !== undefined) owner.dateOfBirth = dto.dateOfBirth;
      if (dto.fatherName !== undefined) owner.fatherName = dto.fatherName;
      await this.owners.save(owner, manager);

      const updated = await this.owners.findById(id, manager);
      if (!updated) throw new OwnerNotFoundError(id);
      return updated;
    });
  }
}
