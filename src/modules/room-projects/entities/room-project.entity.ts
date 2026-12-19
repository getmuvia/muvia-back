import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  Unique,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Market } from '../../markets/entities/market.entity';
import type { ProjectDto } from '../dto/project.dto';

@Entity('room_projects')
@Unique('UQ_room_project_revision', ['ownerId', 'market', 'revision'])
export class RoomProject {
  @PrimaryColumn({ type: 'uuid', name: 'owner_id' })
  ownerId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner_id' })
  owner: User;

  @PrimaryColumn({ type: 'char', length: 2 })
  market: string;

  @ManyToOne(() => Market)
  @JoinColumn({ name: 'market' })
  country: Market;

  // The empty name is the account's unnamed draft in this market.
  @PrimaryColumn({ type: 'varchar', length: 80 })
  name: string;

  @Column({ length: 32 })
  revision: string;

  @Column({ type: 'jsonb' })
  project: ProjectDto;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
