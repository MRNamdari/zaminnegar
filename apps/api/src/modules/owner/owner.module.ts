import { ResourceAccessRegistry } from '../auth/access/resource-access';
import { ownerAccess } from './owner.access';
import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ParcelOwnership } from '../parcel/entities/parcel-ownership.entity';
import { ParcelOwnershipRepository } from '../parcel/repositories/parcel-ownership.repository';
import { UserRoleAssignmentsModule } from '../user-role-assignments/user-role-assignments.module';
import { UserRoleAssignmentsPersistenceModule } from '../user-role-assignments/user-role-assignments-persistence.module';
import { UsersPersistenceModule } from '../users/users-persistence.module';
import { OwnerAccountService } from './services/owner-account.service';
import { Project } from '../project/entities/project.entity';
import { ProjectRepository } from '../project/repositories/project.repository';
import { OwnerCommandHandlers } from './commands';
import { Owner } from './entities/owner.entity';
import { OwnerQueryHandlers } from './queries';
import { OwnerRepository } from './repositories/owner.repository';
import { OwnerController } from './owner.controller';

@Module({
  controllers: [OwnerController],
  imports: [
    CqrsModule,
    TypeOrmModule.forFeature([Owner, Project, ParcelOwnership]),
    UsersPersistenceModule,
    UserRoleAssignmentsModule,
    UserRoleAssignmentsPersistenceModule,
  ],
  providers: [
    OwnerRepository,
    OwnerAccountService,
    ProjectRepository,
    ParcelOwnershipRepository,
    ...OwnerCommandHandlers,
    ...OwnerQueryHandlers,
  ],
  exports: [OwnerRepository],
})
export class OwnerModule {
  constructor(registry: ResourceAccessRegistry) {
    registry.register(ownerAccess);
  }
}
