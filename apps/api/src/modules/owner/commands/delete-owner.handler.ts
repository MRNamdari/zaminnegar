import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { ParcelOwnershipRepository } from '@/modules/parcel/repositories/parcel-ownership.repository';
import { UserRoleAssignmentRepository } from '@/modules/user-role-assignments/repositories/user-role-assignment.repository';
import { UserRoleAssignmentService } from '@/modules/user-role-assignments/services/user-role-assignment.service';
import { UserRepository } from '@/modules/users/repositories/user.repository';
import { OwnerNotFoundError } from '../errors/owner-not-found.error';
import { OwnerRepository } from '../repositories/owner.repository';
import { DeleteOwnerCommand } from './delete-owner.command';

/**
 * Deletes an owner record and what was made for it: its share records, the account's `owner` role in the project and,
 * when that was the person's last owner record, the account itself. An account that staff made for an owner is
 * deleted only while it holds no other role; an account that exists for other reasons is never deleted here.
 */
@CommandHandler(DeleteOwnerCommand)
export class DeleteOwnerHandler implements ICommandHandler<DeleteOwnerCommand, void> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly owners: OwnerRepository,
    private readonly ownerships: ParcelOwnershipRepository,
    private readonly users: UserRepository,
    private readonly assignments: UserRoleAssignmentRepository,
    private readonly assignmentRules: UserRoleAssignmentService,
  ) {}

  async execute({ id }: DeleteOwnerCommand): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const owner = await this.owners.findById(id, manager);
      if (!owner) throw new OwnerNotFoundError(id);
      const account = await this.users.lockById(owner.userId, manager);

      await this.ownerships.removeByOwner(id, manager);
      await this.owners.deleteById(id, manager);
      await this.assignmentRules.revokeOwnerRole(manager, owner.projectId, owner.userId);

      if (
        account?.otpLoginOnly &&
        (await this.users.countOwnerRecords(account.id, manager)) === 0 &&
        !(await this.assignments.holdsAnyRole(account.id, manager))
      ) {
        await this.users.deleteById(account.id, manager);
      }
    });
  }
}
