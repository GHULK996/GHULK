import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { Account } from './account.entity';
import { TransactionType } from '../accounts.constants';

@Entity('transaction')
export class Transaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar' })
  type: TransactionType;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  amount: string; // TypeORM returns decimal as string; parse in service

  @Column({ length: 500, nullable: true })
  description: string | null;

  @Column({ type: 'decimal', precision: 15, scale: 2 })
  balanceAfter: string; // snapshot at transaction time

  @Column()
  accountId: string;

  @ManyToOne(() => Account, (a) => a.transactions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'accountId' })
  account: Account;

  @CreateDateColumn()
  date: Date;
}
