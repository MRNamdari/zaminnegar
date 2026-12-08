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
           FROM project_members pm
           WHERE pm.project_id = $1 AND pm.user_id = u.id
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
