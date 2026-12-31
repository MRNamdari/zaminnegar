import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Relation,
  Unique,
  VirtualColumn,
} from 'typeorm';
import { AuditedEntity } from '../../../common/base/audited.entity';
import { Project } from '../../project/entities/project.entity';
import type { E164Phone } from '../../auth/auth.types';
import { UserRoleAssignment } from '../../user-role-assignments/entities/user-role-assignment.entity';

/**
 * An account. It is usable only when `phone_verified_at` is set (registration finished) and `is_active` is true;
 * deactivation is the "soft delete": the row, its role assignments and its history stay.
 */
@Entity({ name: 'users' })
@Index('ix_users__created_by', ['createdById'])
@Unique('uq_users__username', ['username'])
@Unique('uq_users__phone', ['phone'])
@Index('ix_users__project_id', ['projectId'])
@Index('uq_users__secondary_phone', ['secondaryPhone'], { unique: true })
@Check('ck_users__username_format', `"username" ~ '^[a-z0-9_]{3,32}$'`)
@Check(
  'ck_users__phone_format',
  `"phone" IS NULL OR "phone" ~ '^\\+989[0-9]{9}$'`,
)
@Check(
  'ck_users__secondary_phone_format',
  `"secondary_phone" IS NULL OR "secondary_phone" ~ '^\\+989[0-9]{9}$'`,
)
@Check(
  'ck_users__phone_required_when_verified',
  `"phone_verified_at" IS NULL OR "phone" IS NOT NULL`,
)
export class User extends AuditedEntity {
  @PrimaryGeneratedColumn('uuid', {
    name: 'id',
    primaryKeyConstraintName: 'pk_users',
  })
  id!: string;

  /** Lower-case, 3-32 chars of `a-z0-9_`. */
  @Column({ type: 'varchar', length: 32, name: 'username' })
  username!: string;

  /** E.164 Iranian mobile. Null only for accounts that predate phone registration. */
  @Column({ type: 'varchar', length: 13, name: 'phone', nullable: true })
  phone!: E164Phone | null;

  @Column({ type: 'timestamptz', name: 'phone_verified_at', nullable: true })
  phoneVerifiedAt!: Date | null;

  /**
   * A second Iranian mobile in E.164 form. Optional, and set only once the number has proved ownership: there is no
   * pending state, the code is keyed by the number itself. Owner accounts may store the same number in both phone
   * fields; the `users_check_phones` trigger still prevents either number from being used by another account.
   */
  @Column({ type: 'varchar', length: 13, name: 'secondary_phone', nullable: true })
  secondaryPhone!: E164Phone | null;

  /** Optional and never verified: it identifies nothing and grants nothing. */
  @Column({ type: 'varchar', length: 320, name: 'email', nullable: true })
  email!: string | null;

  /** Argon2id PHC string. Never selected by default and never returned by the API. */
  @Column({
    type: 'varchar',
    length: 255,
    name: 'password_hash',
    nullable: true,
    select: false,
  })
  passwordHash!: string | null;

  @Column({ type: 'boolean', name: 'is_active', default: true })
  isActive!: boolean;

  @Column({ type: 'int', name: 'failed_login_count', default: 0 })
  failedLoginCount!: number;

  @Column({ type: 'timestamptz', name: 'locked_until', nullable: true })
  lockedUntil!: Date | null;

  /**
   * Set for accounts that staff created for an owner record. Such an account signs in with a one-time code only:
   * its first code login proves the phone number, and once the phone is verified the password (initially the
   * national id) can no longer be used to sign in.
   */
  @Column({ type: 'boolean', name: 'otp_login_only', default: false })
  otpLoginOnly!: boolean;

  /**
   * The id of the user's system role (the `user_role_assignments` row without a project); null for users without
   * system-level permissions. Read-only: it is changed through the role assignments.
   */
  @VirtualColumn({
    type: 'uuid',
    query: (userAlias) =>
      `SELECT "system_assignment"."role_id" FROM "user_role_assignments" "system_assignment"
       WHERE "system_assignment"."user_id" = ${userAlias}."id" AND "system_assignment"."project_id" IS NULL`,
  })
  systemRoleId!: string | null;

  @Column({ type: 'uuid', name: 'project_id', nullable: true })
  projectId!: string | null;

  @ManyToOne(() => Project, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({
    name: 'project_id',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'fk_users__project_id__projects',
  })
  project?: Relation<Project> | null;

  @OneToMany(() => UserRoleAssignment, (assignment) => assignment.user)
  roleAssignments?: Relation<UserRoleAssignment>[];
}
