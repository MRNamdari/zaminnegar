import { Injectable } from '@nestjs/common';
import type { EntityManager } from 'typeorm';
import { AccessPolicyService } from '../../auth/abilities/access-policy.service';
import type { Principal } from '../../auth/auth.types';
import type { User } from '../entities/user.entity';
import { Action, Resource } from '../../auth/permissions';
import { RoleRepository } from '../../roles/repositories/role.repository';
import { UserRoleAssignmentService } from '../../user-role-assignments/services/user-role-assignment.service';

/** Who may change which fields of an account: the owner, or a holder of the system-level `user:update`. */
@Injectable()
export class UserEditAccessService {
  constructor(
    private readonly policy: AccessPolicyService,
    private readonly roles: RoleRepository,
    private readonly assignmentRules: UserRoleAssignmentService,
  ) {}

  /** The coarse check, before anything is read: may the principal change these fields of this account? */
  assertMayEdit(actor: Principal, userId: string, fields: readonly string[]): void {
    this.policy.assertCan(actor, Action.update, Resource.user, { id: userId });
    this.policy.assertWritable(actor, Action.update, Resource.user, { id: userId }, fields);
  }

  /**
   * Same rule as for system roles in `UpdateUserHandler`: nobody may change an account whose system role is stronger
   * than their own (an administrator must not take over a superadmin's account). Your own account is always yours.
   */
  async assertMayTouch(actor: Principal, target: User, manager: EntityManager): Promise<void> {
    if (actor.user.id === target.id || !target.systemRoleId) return;
    const role = await this.roles.findWithPermissions(target.systemRoleId, manager);
    if (role) this.policy.assertCanGrantSystem(actor, this.assignmentRules.permissionsOf(role));
  }
}
