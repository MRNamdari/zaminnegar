import { ResourceAccessRegistry } from '../auth/access/resource-access';
import { memberAccess } from './member.access';
import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { AuthModule } from '../auth/auth.module';
import { RolesPersistenceModule } from '../roles/roles-persistence.module';
import { UsersPersistenceModule } from '../users/users-persistence.module';
import { UserRoleAssignmentsController } from './controllers/user-role-assignments.controller';
import { UserRoleAssignmentCommandHandlers } from './commands';
import { UserRoleAssignmentQueryHandlers } from './queries';
import { UserRoleAssignmentsPersistenceModule } from './user-role-assignments-persistence.module';
import { UserRoleAssignmentService } from './services/user-role-assignment.service';

@Module({
  imports: [
    CqrsModule,
    AuthModule,
    UserRoleAssignmentsPersistenceModule,
    RolesPersistenceModule,
    UsersPersistenceModule,
  ],
  controllers: [UserRoleAssignmentsController],
  providers: [
    ...UserRoleAssignmentCommandHandlers,
    ...UserRoleAssignmentQueryHandlers,
    UserRoleAssignmentService,
  ],
  exports: [UserRoleAssignmentService],
})
export class UserRoleAssignmentsModule {
  constructor(registry: ResourceAccessRegistry) {
    registry.register(memberAccess);
  }
}
