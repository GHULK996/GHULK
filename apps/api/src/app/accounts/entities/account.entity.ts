import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { AccountType, Currency, CryptoToken } from '../accounts.constants';
import { Transaction } from './transaction.entity';

@Entity('account')
export class Account {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 100 })
  name: string;

  @Column({ type: 'varchar' })
  type: AccountType;

  @Column({ type: 'varchar' })
  currency: Currency;

  @Column({ type: 'varchar', nullable: true })
  cryptoToken: CryptoToken | null;

  @Column({ type: 'decimal', precision: 18, scale: 8, default: 0 })
  balance: string; // TypeORM returns decimal as string; parse in service

  @Column({ default: true })
  isActive: boolean;

  @Column({ default: false })
  isPriority: boolean;

  @Column()
  ownerId: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ownerId' })
  owner: User;

  @OneToMany(() => Transaction, (t) => t.account)
  transactions: Transaction[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
