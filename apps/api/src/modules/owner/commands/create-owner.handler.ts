import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { PasswordService } from '@/modules/auth/services/password.service';
import { toLatinDigits } from '@/modules/auth/utils/iran-phone';
import { ProjectNotFoundError } from '@/modules/project/errors/project-not-found.error';
import { ProjectRepository } from '@/modules/project/repositories/project.repository';
import { UserRoleAssignmentService } from '@/modules/user-role-assignments/services/user-role-assignment.service';
import { Owner } from '../entities/owner.entity';
import { InvalidNationalIdError } from '../errors/invalid-national-id.error';
import { OwnerAlreadyExistsError } from '../errors/owner-already-exists.error';
import { OwnerRoleConflictError } from '../errors/owner-role-conflict.error';
import { OwnerRepository } from '../repositories/owner.repository';
import { OwnerAccountService } from '../services/owner-account.service';
import { CreateOwnerCommand } from './create-owner.command';

/**
 * Creates an owner record together with what makes it usable, in one transaction:
 *   - the user account of the person (username = national id, initial password = national id, signs in with a
 *     code only), or the existing account of that national id;
 *   - the predefined `owner` role of the account in this project.
 */
@CommandHandler(CreateOwnerCommand)
export class CreateOwnerHandler implements ICommandHandler<
  CreateOwnerCommand,
  Owner
> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly owners: OwnerRepository,
    private readonly projects: ProjectRepository,
    private readonly accounts: OwnerAccountService,
    private readonly passwords: PasswordService,
    private readonly assignmentRules: UserRoleAssignmentService,
  ) {}

  async execute({ dto, projectId }: CreateOwnerCommand): Promise<Owner> {
    const nationalId = toLatinDigits(dto.nationalId.trim());
    if (!/^\d{10}$/.test(nationalId)) throw new InvalidNationalIdError();
    const contact = this.accounts.parseContact(dto);
    const passwordHash = await this.passwords.hash(nationalId); // outside the transaction: Argon2 is slow

    return this.dataSource.transaction(async (manager) => {
      if (!(await this.projects.findById(projectId, manager)))
        throw new ProjectNotFoundError(projectId);

      const account = await this.accounts.createOrLink(manager, {
        nationalId,
        projectId,
        passwordHash,
        contact,
      });
      if (await this.owners.existsForUser(projectId, account.id, manager))
        throw new OwnerAlreadyExistsError();
      if (!(await this.assignmentRules.assignOwnerRole(manager, projectId, account.id)))
        throw new OwnerRoleConflictError();

      const saved = await this.owners.save(
        this.owners.build({
          projectId,
          userId: account.id,
          name: dto.name,
          notes: dto.notes ?? null,
          nationalId,
          dateOfBirth: dto.dateOfBirth ?? null,
          fatherName: dto.fatherName ?? null,
          status: dto.status,
          type: dto.type,
        }),
        manager,
      );
      const created = await this.owners.findById(saved.id, manager); // with the contact details of the account
      if (!created) throw new Error('Owner was not stored');
      return created;
    });
  }
}
