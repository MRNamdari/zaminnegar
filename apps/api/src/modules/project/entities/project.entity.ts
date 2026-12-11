import { Column, Entity, Index, OneToMany, PrimaryGeneratedColumn, Relation, Unique } from 'typeorm';
import { AuditedEntity } from '../../../common/base/audited.entity';
import { IProject } from '../../../common/interfaces/project.interface';
import { Block } from '../../block/entities/block.entity';
import { Boundary } from '../../boundary/entities/boundary.entity';
import { Owner } from '../../owner/entities/owner.entity';
import { Parcel } from '../../parcel/entities/parcel.entity';
import { Region } from '../../region/entities/region.entity';

@Entity({ name: 'projects' })
@Index('ix_projects__created_by', ['createdById'])
@Unique('uq_projects__name', ['name'])
export class Project extends AuditedEntity implements IProject {
  @PrimaryGeneratedColumn('uuid', {
    name: 'id',
    primaryKeyConstraintName: 'pk_projects',
  })
  id!: string;

  @Column({ type: 'varchar', length: 200, name: 'name' })
  name!: string;

  @Column({ type: 'text', name: 'description', default: '' })
  description!: string;

  @OneToMany(() => Boundary, (boundary) => boundary.project)
  boundaries?: Relation<Boundary>[];

  @OneToMany(() => Region, (region) => region.project)
  regions?: Relation<Region>[];

  @OneToMany(() => Block, (block) => block.project)
  blocks?: Relation<Block>[];

  @OneToMany(() => Parcel, (parcel) => parcel.project)
  parcels?: Relation<Parcel>[];

  @OneToMany(() => Owner, (owner) => owner.project)
  owners?: Relation<Owner>[];
}
