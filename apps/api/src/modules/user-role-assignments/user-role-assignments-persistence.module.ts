import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserRoleAssignment } from './entities/user-role-assignment.entity';
import { UserRoleAssignmentRepository } from './repositories/user-role-assignment.repository';

@Module({
  imports: [TypeOrmModule.forFeature([UserRoleAssignment])],
  providers: [UserRoleAssignmentRepository],
  exports: [UserRoleAssignmentRepository],
})
export class UserRoleAssignmentsPersistenceModule {}
