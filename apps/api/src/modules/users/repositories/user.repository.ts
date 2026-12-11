import { SystemRoleName } from '../../auth/permissions';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { BaseRepository } from '../../../common/base/base.repository';
import {
  escapeLike,
  paginate,
  PaginatedResult,
} from '../../../common/utils/paginate';
import type { E164Phone } from '../../auth/auth.types';
import { UserQueryDto } from '../dto/user-query.dto';
import { User } from '../entities/user.entity';
import type { AccountIdentifier } from '../../auth/utils/account-identifier';
import { execute, firstRow, rows } from '../../auth/utils/sql';

export interface LoginCandidate {
  id: string;
  username: string;
  phone: E164Phone | null;
  email: string | null;
  passwordHash: string | null;
  isActive: boolean;
  phoneVerified: boolean;
  /** An account staff made for an owner record: code login only, see `User.otpLoginOnly`. */
  otpLoginOnly: boolean;
  locked: boolean;
}

export interface UsableAccount {
  id: string;
  username: string;
  phone: E164Phone;
}

export interface ProjectInviteCandidate {
  username: string;
}

@Injectable()
export class UserRepository extends BaseRepository<User> {
  constructor(@InjectRepository(User) repository: Repository<User>) {
    super(repository);
  }

  /** Everything login needs in one read. `locked` is evaluated by the database clock. */
  findLoginCandidate(username: string): Promise<LoginCandidate | undefined> {
    return firstRow<LoginCandidate>(
      this.repository.manager,
      `SELECT id, username, phone, email, password_hash AS "passwordHash", is_active AS "isActive",
              (phone_verified_at IS NOT NULL) AS "phoneVerified",
              otp_login_only AS "otpLoginOnly",
              (locked_until IS NOT NULL AND locked_until > now()) AS locked
       FROM users WHERE username = $1`,
      [username],
    );
  }

  /**
   * A verified, active account by username or phone (either of its two numbers): the only kind that can sign in,
   * reset a password or be invited. `phone` in the result is always the primary number.
   */
  findUsable(
    identifier: AccountIdentifier,
    manager?: EntityManager,
  ): Promise<UsableAccount | undefined> {
    const match =
      identifier.kind === 'phone'
        ? '(phone = $1 OR secondary_phone = $1)'
        : 'username = $1';
    const value =
      identifier.kind === 'phone' ? identifier.phone : identifier.username;
    return firstRow<UsableAccount>(
      manager ?? this.repository.manager,
      `SELECT id, username, phone FROM users
       WHERE ${match} AND is_active AND phone_verified_at IS NOT NULL`,
      [value],
    );
  }

  findProjectInviteCandidates(
    projectId: string,
  ): Promise<ProjectInviteCandidate[]> {
    return rows<ProjectInviteCandidate>(
      this.repository.manager,
      `SELECT u.username
       FROM users u
       WHERE u.is_active
         AND u.phone_verified_at IS NOT NULL
         AND NOT EXISTS (
           SELECT 1
           FROM user_role_assignments ura
           WHERE ura.project_id = $1 AND ura.user_id = u.id
         )
       ORDER BY u.username`,
      [projectId],
    );
  }

  async insertPendingRegistration(
    manager: EntityManager,
    user: {
      username: string;
      phone: E164Phone;
      email: string | null;
      passwordHash: string;
      projectId: string;
    },
  ): Promise<{ id: string } | undefined> {
    return firstRow<{ id: string }>(
      manager,
      `INSERT INTO users (username, phone, email, password_hash, project_id)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [
        user.username,
        user.phone,
        user.email,
        user.passwordHash,
        user.projectId,
      ],
    );
  }

  /** The stored Argon2 hash, which is never selected by default. Undefined when there is no such account. */
  async findPasswordHash(userId: string): Promise<string | null | undefined> {
    const row = await firstRow<{ passwordHash: string | null }>(
      this.repository.manager,
      `SELECT password_hash AS "passwordHash" FROM users WHERE id = $1`,
      [userId],
    );
    return row?.passwordHash;
  }

  /** Locks the user row for the rest of the transaction. */
  lockById(id: string, manager: EntityManager): Promise<User | null> {
    return manager
      .getRepository(User)
      .findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
  }

  /** Locks the account with this username for the rest of the transaction; null when there is none. */
  lockByUsername(
    username: string,
    manager: EntityManager,
  ): Promise<User | null> {
    return manager
      .getRepository(User)
      .findOne({ where: { username }, lock: { mode: 'pessimistic_write' } });
  }

  /**
   * Creates the account that signs in as an owner record: username = national id, the national id as the initial
   * password, no verified phone yet and code login only. The second phone is staff-entered and counts as verified.
   */
  async insertOwnerAccount(
    manager: EntityManager,
    user: {
      username: string;
      phone: E164Phone | null;
      secondaryPhone: E164Phone | null;
      email: string | null;
      passwordHash: string;
      projectId: string;
    },
  ): Promise<{ id: string }> {
    const created = await firstRow<{ id: string }>(
      manager,
      `INSERT INTO users (username, phone, secondary_phone, email, password_hash, otp_login_only, project_id)
       VALUES ($1, $2, $3, $4, $5, true, $6) RETURNING id`,
      [
        user.username,
        user.phone,
        user.secondaryPhone,
        user.email,
        user.passwordHash,
        user.projectId,
      ],
    );
    if (!created) throw new Error('User was not stored');
    // The self-service permissions (own account and membership); an owner account is not a general user, which
    // would also let it create projects.
    await execute(
      manager,
      `INSERT INTO user_role_assignments (user_id, role_id, scope)
       SELECT $1, id, 'system' FROM roles
       WHERE name = $2 AND scope = 'system' AND project_id IS NULL AND is_system
       ON CONFLICT (user_id) WHERE project_id IS NULL DO NOTHING`,
      [created.id, SystemRoleName.ownerAccount],
    );
    return created;
  }

  /** Is the number held, as primary or second phone, by any account other than `exceptUserId`? */
  async phoneInUse(
    phone: E164Phone,
    exceptUserId: string | null,
    manager: EntityManager,
  ): Promise<boolean> {
    return (
      (
        await rows(
          manager,
          `SELECT 1 FROM users WHERE (phone = $1 OR secondary_phone = $1) AND ($2::uuid IS NULL OR id <> $2) LIMIT 1`,
          [phone, exceptUserId],
        )
      ).length > 0
    );
  }

  /** Counts the owner records that belong to the account, in every project. */
  async countOwnerRecords(
    userId: string,
    manager: EntityManager,
  ): Promise<number> {
    const row = await firstRow<{ count: number }>(
      manager,
      `SELECT count(*)::int AS count FROM owners WHERE user_id = $1`,
      [userId],
    );
    return row?.count ?? 0;
  }

  /** Projects where this account is linked to an owner record. */
  async findOwnerProjectIds(
    userId: string,
    manager?: EntityManager,
  ): Promise<string[]> {
    const ownerRows = await rows<{ projectId: string }>(
      manager ?? this.repository.manager,
      `SELECT DISTINCT project_id AS "projectId"
       FROM owners
       WHERE user_id = $1
       ORDER BY "projectId"`,
      [userId],
    );
    return ownerRows.map(({ projectId }) => projectId);
  }

  /** Proves the phone of an owner account by the first successful code login. False when it was already proved. */
  async markPhoneVerified(
    userId: string,
    phone: E164Phone,
    manager: EntityManager,
  ): Promise<boolean> {
    return (
      (await execute(
        manager,
        `UPDATE users SET phone_verified_at = now(), updated_at = now()
         WHERE id = $1 AND phone = $2 AND otp_login_only AND phone_verified_at IS NULL`,
        [userId, phone],
      )) > 0
    );
  }

  findPage(query: UserQueryDto): Promise<PaginatedResult<User>> {
    const qb = this.repository.createQueryBuilder('user');
    if (query.search) {
      qb.andWhere(
        `(user.username ILIKE :search ESCAPE '\\' OR user.phone ILIKE :search ESCAPE '\\')`,
        {
          search: `%${escapeLike(query.search.trim())}%`,
        },
      );
    }
    return paginate(
      qb.orderBy('user.createdAt', 'DESC').addOrderBy('user.id', 'ASC'),
      query,
    );
  }

  /** Counts failures atomically; the Nth consecutive failure locks the account and restarts the count. */
  async registerFailedLogin(
    userId: string,
    maxFailures: number,
    lockoutSeconds: number,
  ): Promise<void> {
    await execute(
      this.repository.manager,
      `UPDATE users SET
         failed_login_count = CASE WHEN failed_login_count + 1 >= $2 THEN 0 ELSE failed_login_count + 1 END,
         locked_until = CASE WHEN failed_login_count + 1 >= $2 THEN now() + make_interval(secs => $3) ELSE locked_until END
       WHERE id = $1`,
      [userId, maxFailures, lockoutSeconds],
    );
  }

  async clearLoginFailures(
    userId: string,
    manager: EntityManager,
  ): Promise<void> {
    await execute(
      manager,
      `UPDATE users SET failed_login_count = 0, locked_until = NULL
       WHERE id = $1 AND (failed_login_count <> 0 OR locked_until IS NOT NULL)`,
      [userId],
    );
  }

  async setPasswordHash(
    userId: string,
    passwordHash: string,
    manager?: EntityManager,
  ): Promise<void> {
    await execute(
      manager ?? this.repository.manager,
      `UPDATE users SET password_hash = $2, failed_login_count = 0, locked_until = NULL, updated_at = now() WHERE id = $1`,
      [userId, passwordHash],
    );
  }
}
