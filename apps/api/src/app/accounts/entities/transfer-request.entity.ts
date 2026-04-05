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

export type TransferType = 'EXTERNAL_BANK' | 'EXTERNAL_CRYPTO' | 'INTERNAL';
export type TransferRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

@Entity('transfer_request')
export class TransferRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  type: TransferType;

  @Column()
  accountId: string;

  @ManyToOne(() => Account, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'accountId' })
  account: Account;

  @Column()
  userId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  amount: string; // TypeORM returns decimal as string

  @Column({ type: 'varchar', length: 500 })
  description: string;

  // ─── External Bank fields ───────────────────────────────────────────────────
  @Column({ type: 'varchar', length: 200, nullable: true })
  beneficiaryName: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  iban: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  bic: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  bankName: string | null;

  // ─── External Crypto fields ─────────────────────────────────────────────────
  @Column({ type: 'varchar', length: 200, nullable: true })
  walletAddress: string | null;

  // ─── Internal Transfer fields ───────────────────────────────────────────────
  @Column({ nullable: true })
  toAccountId: string | null;

  @ManyToOne(() => Account, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'toAccountId' })
  toAccount: Account | null;

  // ─── Status + audit ─────────────────────────────────────────────────────────
  @Column({ type: 'varchar', default: 'PENDING' })
  status: TransferRequestStatus;

  @Column({ type: 'varchar', length: 1000, nullable: true })
  rejectionReason: string | null;

  @CreateDateColumn()
  requestedAt: Date;

  @Column({ type: 'timestamptz', nullable: true })
  reviewedAt: Date | null;

  @Column({ nullable: true })
  reviewedById: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'reviewedById' })
  reviewedBy: User | null;
}
