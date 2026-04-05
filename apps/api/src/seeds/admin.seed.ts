/**
 * One-time seed script to create the first admin user.
 *
 * Usage:
 *   npx ts-node -r tsconfig-paths/register apps/api/src/seeds/admin.seed.ts
 *
 * Set these env vars (or edit the defaults below) before running:
 *   ADMIN_FIRST_NAME, ADMIN_LAST_NAME, ADMIN_EMAIL,
 *   ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_PASSKEY
 */
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { User, UserRole, UserStatus } from '../app/users/entities/user.entity';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const ROUNDS = 10;

const firstName = process.env.ADMIN_FIRST_NAME ?? 'Super';
const lastName  = process.env.ADMIN_LAST_NAME  ?? 'Admin';
const email     = process.env.ADMIN_EMAIL      ?? 'admin@banking.com';
const username  = process.env.ADMIN_USERNAME   ?? 'admin';
const password  = process.env.ADMIN_PASSWORD   ?? 'admin';
const passkey   = process.env.ADMIN_PASSKEY    ?? 'ADMINKEY';

async function seed() {
  const ds = new DataSource({
    type: 'postgres',
    host:     process.env.DB_HOST     ?? 'localhost',
    port:     Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USERNAME ?? 'postgres',
    password: process.env.DB_PASSWORD ?? 'postgres',
    database: process.env.DB_DATABASE ?? 'banking',
    entities: [User],
    synchronize: true,
  });

  await ds.initialize();
  const repo = ds.getRepository(User);

  const existing = await repo.findOne({ where: { username } });
  if (existing) {
    console.log(`Admin user "${username}" already exists. Skipping.`);
    await ds.destroy();
    return;
  }

  const admin = repo.create({
    firstName,
    lastName,
    email,
    username,
    passwordHash: await bcrypt.hash(password, ROUNDS),
    passkeyHash:  await bcrypt.hash(passkey, ROUNDS),
    role:   UserRole.ADMIN,
    status: UserStatus.ACTIVE,
  });

  await repo.save(admin);
  console.log('✅ Admin user created:');
  console.log(`   Username : ${username}`);
  console.log(`   Password : ${password}`);
  console.log(`   Passkey  : ${passkey}`);
  console.log('   Change these credentials immediately in production!');

  await ds.destroy();
}

seed().catch((err) => { console.error(err); process.exit(1); });
