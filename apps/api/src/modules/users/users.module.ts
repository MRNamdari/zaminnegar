import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { AuthModule } from '../auth/auth.module';
import { ProjectMembersModule } from '../project-members/project-members.module';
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
    ProjectMembersModule,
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
export class UsersModule {}
