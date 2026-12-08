import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProjectMember } from './entities/project-member.entity';
import { ProjectMemberRepository } from './repositories/project-member.repository';

@Module({
  imports: [TypeOrmModule.forFeature([ProjectMember])],
  providers: [ProjectMemberRepository],
  exports: [ProjectMemberRepository],
})
export class ProjectMembersPersistenceModule {}
