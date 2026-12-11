import { Column, Entity, PrimaryColumn } from 'typeorm';
import { Action, Resource, Target } from '../../auth/permissions';

/** Global permission definition. Seeded by migrations; roles can only be granted what is defined here. */
@Entity({ name: 'permissions' })
export class Permission {
  @PrimaryColumn({ type: 'varchar', length: 50, name: 'resource', primaryKeyConstraintName: 'pk_permissions' })
  resource!: Resource;

  @PrimaryColumn({ type: 'varchar', length: 50, name: 'action', primaryKeyConstraintName: 'pk_permissions' })
  action!: Action;

  @PrimaryColumn({
    type: 'enum',
    enum: Target,
    enumName: 'permission_target',
    name: 'target',
    primaryKeyConstraintName: 'pk_permissions',
  })
  target!: Target;

  @Column({ type: 'text', name: 'description', default: '' })
  description!: string;

  /** False for permissions that only a system role may hold (`project:create`, `user:*`, and `any` on resources that have an own relation). */
  @Column({ type: 'boolean', name: 'project_assignable', default: false })
  projectAssignable!: boolean;
}
