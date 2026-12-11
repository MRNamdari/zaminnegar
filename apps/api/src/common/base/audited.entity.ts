import { Column, JoinColumn, ManyToOne, type Relation } from 'typeorm';
import type { User } from '../../modules/users/entities/user.entity';
import { TimestampedEntity } from './timestamped.entity';

/**
 * Timestamps plus the creator of the record. `created_by` is filled by the database from the user the request acts
 * for (see `modules/audit`), never by the application: it is neither inserted nor updated through the entity, and a
 * trigger keeps it from ever changing. It stays null for records nobody created: seeded rows, the bootstrapped
 * administrator, accounts that registered themselves. The account of a creator cannot be deleted while records
 * point to it (`ON DELETE RESTRICT`).
 */
export abstract class AuditedEntity extends TimestampedEntity {
  @Column({ type: 'uuid', name: 'created_by', nullable: true, insert: false, update: false })
  createdById!: string | null;

  /** Named by string: the entity of users itself extends this class. */
  @ManyToOne('User', { nullable: true, onDelete: 'RESTRICT', createForeignKeyConstraints: true })
  @JoinColumn({
    name: 'created_by',
    referencedColumnName: 'id',
    foreignKeyConstraintName: 'fk_created_by__users',
  })
  createdBy?: Relation<User> | null;
}
