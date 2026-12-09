import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { RoleScope } from '../permissions';
import { PermissionDto } from './permission.dto';
import { RoleSummaryDto } from './role-summary.dto';

/** A role the caller holds: in one project, or (without `projectId`) on the whole system. */
export class CurrentRoleAssignmentDto {
  @ApiProperty({ enum: RoleScope, enumName: 'RoleScope' })
  @Expose()
  scope!: RoleScope;

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'The project the role is held in; null for the system role',
  })
  @Expose()
  projectId!: string | null;

  @ApiProperty({ type: () => RoleSummaryDto })
  @Expose()
  @Type(() => RoleSummaryDto)
  role!: RoleSummaryDto;

  @ApiProperty({ type: () => PermissionDto, isArray: true })
  @Expose()
  @Type(() => PermissionDto)
  permissions!: PermissionDto[];
}
