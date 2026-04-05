import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Account } from './account.entity';
import { User } from '../../users/entities/user.entity';

export type InvestmentStatus = 'OFFERED' | 'ACTIVE' | 'COMPLETED' | 'DECLINED' | 'CANCELLED';

@Entity('investment')
export class Investment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ nullable: true })
  sourceAccountId: string | null;

  @ManyToOne(() => Account, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'sourceAccountId' })
  sourceAccount: Account | null;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  amount: string; // TypeORM returns decimal as string

  @Column({ type: 'int' })
  periodDays: number;

  @Column({ type: 'decimal', precision: 5, scale: 2 })
  roiPercentage: string; // TypeORM returns decimal as string

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  expectedReturn: string; // TypeORM returns decimal as string

  @Column({ type: 'varchar', length: 500, nullable: true })
  title: string | null;

  @Column({ type: 'varchar', length: 1000, nullable: true })
  description: string | null;

  @Column({ type: 'varchar', default: 'OFFERED' })
  status: InvestmentStatus;

  @CreateDateColumn()
  offeredAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  acceptedAt: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  maturityDate: Date | null;

  @Column({ type: 'timestamptz', nullable: true })
  completedAt: Date | null;

  @Column({ nullable: true })
  createdById: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'createdById' })
  createdBy: User | null;
}
