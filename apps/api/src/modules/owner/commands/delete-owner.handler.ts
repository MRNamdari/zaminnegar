import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource, EntityManager } from 'typeorm';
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
 * deleted only while it holds no other role and nothing points to it; an account that exists for other reasons is
 * never deleted here.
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
        !(await this.assignments.holdsRoleBesidesOwnerAccount(account.id, manager))
      ) {
        await this.dropAccount(manager, account.id);
      }
    });
  }

  /**
   * Deletes the account unless records still point to it (created by it, or changes logged for it): then it stays,
   * since the account of a creator or an actor cannot be removed. The attempt runs in a savepoint so that a refusal
   * does not abort the deletion of the owner record.
   */
  private async dropAccount(manager: EntityManager, userId: string): Promise<void> {
    await manager.query('SAVEPOINT drop_owner_account');
    try {
      await this.users.deleteById(userId, manager);
      await manager.query('RELEASE SAVEPOINT drop_owner_account');
    } catch (error) {
      if ((error as { driverError?: { code?: string } }).driverError?.code !== '23503') throw error;
      await manager.query('ROLLBACK TO SAVEPOINT drop_owner_account');
    }
  }
}
