import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('platform_settings')
export class PlatformSettings {
  @PrimaryColumn()
  id: number; // always 1 (singleton row)

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 1000 })
  topUpMinAmount: string; // TypeORM returns decimal as string

  @Column({ type: 'varchar', length: 500, nullable: true })
  cryptoWalletAddress: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  bankIban: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  bankBic: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  bankBeneficiaryName: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  bankReference: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  bankName: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  bankAddress: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  clientAddress: string | null;
}
