import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { AuthModule } from '../auth/auth.module';
import { ProjectMembersModule } from '../project-members/project-members.module';
import { ProjectMembersPersistenceModule } from '../project-members/project-members-persistence.module';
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
    ProjectMembersModule,
    ProjectMembersPersistenceModule,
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
export class RolesModule {}
