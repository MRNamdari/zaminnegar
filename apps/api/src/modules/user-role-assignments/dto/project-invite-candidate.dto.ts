import { ApiProperty } from '@nestjs/swagger';
import { Expose, plainToInstance } from 'class-transformer';

export class ProjectInviteCandidateDto {
  @ApiProperty()
  @Expose()
  username!: string;

  static from(candidate: ProjectInviteCandidateDto): ProjectInviteCandidateDto {
    return plainToInstance(ProjectInviteCandidateDto, candidate, {
      excludeExtraneousValues: true,
    });
  }
}
