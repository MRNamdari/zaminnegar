import { ResourceAccessRegistry } from '../auth/access/resource-access';
import { userAccess } from './user.access';
import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { AuthModule } from '../auth/auth.module';
import { UserRoleAssignmentsModule } from '../user-role-assignments/user-role-assignments.module';
import { UserRoleAssignmentsPersistenceModule } from '../user-role-assignments/user-role-assignments-persistence.module';
import { RolesPersistenceModule } from '../roles/roles-persistence.module';
import { UsersController } from './controllers/users.controller';
import { UserCommandHandlers } from './commands';
import { UserQueryHandlers } from './queries';
import { UserEditAccessService } from './services/user-edit-access.service';
import { UsersPersistenceModule } from './users-persistence.module';

@Module({
  imports: [
    CqrsModule,
    AuthModule,
    UserRoleAssignmentsModule,
    UserRoleAssignmentsPersistenceModule,
    RolesPersistenceModule,
    UsersPersistenceModule,
  ],
  controllers: [UsersController],
  providers: [
    ...UserCommandHandlers,
    ...UserQueryHandlers,
    UserEditAccessService,
  ],
})
export class UsersModule {
  constructor(registry: ResourceAccessRegistry) {
    registry.register(userAccess);
  }
}
