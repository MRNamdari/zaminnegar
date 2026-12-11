import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Relation,
} from 'typeorm';
import { AuditedEntity } from '../../../common/base/audited.entity';
import { RoleScope } from '../../auth/permissions';
import { Project } from '../../project/entities/project.entity';
import { Role } from '../../roles/entities/role.entity';
import { User } from '../../users/entities/user.entity';

/**
 * A role held by a user, either in one project (`scope = 'project'`, `projectId` set) or on the whole system
 * (`scope = 'system'`, no project). A user holds at most one role per project and at most one system role (the two
 * partial unique indexes). A database trigger guarantees that the role has the same scope as the assignment and,
 * for a project assignment, is predefined or owned by this very project.
 */
@Entity({ name: 'user_role_assignments' })
@Index('ix_user_role_assignments__created_by', ['createdById'])
@Index('ix_user_role_assignments__project_id', ['projectId'])
@Index('ix_user_role_assignments__role_id', ['roleId'])
@Index(
  'uq_user_role_assignments__user_id__project_id',
  ['userId', 'projectId'],
  { unique: true, where: '"project_id" IS NOT NULL' },
)
@Index('uq_user_role_assignments__user_id__system', ['userId'], {
  unique: true,
  where: '"project_id" IS NULL',
})
@Check(
  'ck_user_role_assignments__scope_matches_project',
  `("scope" = 'system' AND "project_id" IS NULL) OR ("scope" = 'project' AND "project_id" IS NOT NULL)`,
)
export class UserRoleAssignment extends AuditedEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'id',
    primaryKeyConstraintName: 'pk_user_role_assignments',
  })
  id!: string;

  @Column({ type: 'uuid', name: 'user_id' })
  userId!: string;

  @Column({ type: 'uuid', name: 'role_id' })
  roleId!: string;

  @Column({ type: 'enum', enum: RoleScope, enumName: 'role_scope', name: 'scope' })
  scope!: RoleScope;

  /** Null exactly when the assignment is a system one. */
  @Column({ type: 'uuid', name: 'project_id', nullable: true })
  projectId!: string | null;

  @ManyToOne(() => User, (user) => user.roleAssignments, {
    nullable: false,
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'user_id',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'fk_user_role_assignments__user_id__users',
  })
  user?: Relation<User>;

  @ManyToOne(() => Project, { nullable: true, onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'project_id',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'fk_user_role_assignments__project_id__projects',
  })
  project?: Relation<Project> | null;

  /** Deferred so that deleting a project can remove its assignments and its custom roles in one statement. */
  @ManyToOne(() => Role, {
    nullable: false,
    onDelete: 'NO ACTION',
    deferrable: 'INITIALLY DEFERRED',
  })
  @JoinColumn({
    name: 'role_id',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'fk_user_role_assignments__role_id__roles',
  })
  role?: Relation<Role>;
}
