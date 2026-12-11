import { ResourceAccessRegistry } from '../auth/access/resource-access';
import { roleAccess } from './role.access';
import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { AuthModule } from '../auth/auth.module';
import { UserRoleAssignmentsModule } from '../user-role-assignments/user-role-assignments.module';
import { UserRoleAssignmentsPersistenceModule } from '../user-role-assignments/user-role-assignments-persistence.module';
import { RolesPersistenceModule } from './roles-persistence.module';
import {
  PermissionsController,
  ProjectRolesController,
  SystemRolesController,
} from './controllers';
import { RoleCommandHandlers } from './commands';
import { RoleQueryHandlers } from './queries';
import { RolePermissionService } from './services/role-permission.service';

@Module({
  imports: [
    CqrsModule,
    AuthModule,
    UserRoleAssignmentsModule,
    UserRoleAssignmentsPersistenceModule,
    RolesPersistenceModule,
  ],
  controllers: [
    PermissionsController,
    ProjectRolesController,
    SystemRolesController,
  ],
  providers: [
    ...RoleCommandHandlers,
    ...RoleQueryHandlers,
    RolePermissionService,
  ],
})
export class RolesModule {
  constructor(registry: ResourceAccessRegistry) {
    registry.register(roleAccess);
  }
}
