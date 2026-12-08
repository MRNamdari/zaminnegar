import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { AuthModule } from '../auth/auth.module';
import { RolesPersistenceModule } from '../roles/roles-persistence.module';
import { UsersPersistenceModule } from '../users/users-persistence.module';
import { ProjectMembersController } from './controllers/project-members.controller';
import { ProjectMemberCommandHandlers } from './commands';
import { ProjectMemberQueryHandlers } from './queries';
import { ProjectMembersPersistenceModule } from './project-members-persistence.module';
import { ProjectMembershipService } from './services/project-membership.service';

@Module({
  imports: [
    CqrsModule,
    AuthModule,
    ProjectMembersPersistenceModule,
    RolesPersistenceModule,
    UsersPersistenceModule,
  ],
  controllers: [ProjectMembersController],
  providers: [
    ...ProjectMemberCommandHandlers,
    ...ProjectMemberQueryHandlers,
    ProjectMembershipService,
  ],
  exports: [ProjectMembershipService],
})
export class ProjectMembersModule {}
