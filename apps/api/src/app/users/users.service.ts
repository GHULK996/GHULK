import {
  Injectable,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, ILike, Repository, FindOptionsWhere } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole, UserStatus } from './entities/user.entity';

const BCRYPT_ROUNDS = 10;

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>
  ) {}

  async findAll(): Promise<User[]> {
    return this.usersRepository.find({ order: { createdAt: 'DESC' } });
  }

  async findPending(): Promise<User[]> {
    return this.usersRepository.find({
      where: { status: UserStatus.PENDING },
      order: { createdAt: 'ASC' },
    });
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { username } });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { email } });
  }

  async findByUsernameOrEmail(identifier: string): Promise<User | null> {
    return this.usersRepository.findOne({
      where: [{ username: identifier }, { email: identifier }],
    });
  }

  async findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async findByIdOrThrow(id: string): Promise<User> {
    const user = await this.findById(id);
    if (!user) throw new NotFoundException('errors.userNotFound');
    return user;
  }

  async createPending(data: {
    firstName: string;
    lastName: string;
    email: string;
    username: string;
    password: string;
  }, lang = 'en'): Promise<User> {
    await this.assertUniqueEmailAndUsername(data.email, data.username);

    const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);
    const user = this.usersRepository.create({
      ...data,
      passwordHash,
      role: UserRole.USER,
      status: UserStatus.PENDING,
      preferredLanguage: lang,
    });
    return this.usersRepository.save(user);
  }

  async createActive(data: {
    firstName: string;
    lastName: string;
    email: string;
    username: string;
    password: string;
    role?: UserRole;
  }): Promise<{ user: User; plainPasskey: string }> {
    await this.assertUniqueEmailAndUsername(data.email, data.username);

    const passwordHash = await bcrypt.hash(data.password, BCRYPT_ROUNDS);
    const { plainPasskey, passkeyHash } = await this.generatePasskey();

    const user = this.usersRepository.create({
      firstName: data.firstName,
      lastName: data.lastName,
      email: data.email,
      username: data.username,
      passwordHash,
      passkeyHash,
      passkey: plainPasskey,
      role: data.role ?? UserRole.USER,
      status: UserStatus.ACTIVE,
    });

    return { user: await this.usersRepository.save(user), plainPasskey };
  }

  async approve(id: string): Promise<{ user: User; plainPasskey: string }> {
    const user = await this.findByIdOrThrow(id);
    const { plainPasskey, passkeyHash } = await this.generatePasskey();

    user.status = UserStatus.ACTIVE;
    user.passkeyHash = passkeyHash;
    user.passkey = plainPasskey;

    return { user: await this.usersRepository.save(user), plainPasskey };
  }

  async reject(id: string): Promise<User> {
    const user = await this.findByIdOrThrow(id);
    user.status = UserStatus.REJECTED;
    return this.usersRepository.save(user);
  }

  async update(
    id: string,
    data: Partial<
      Pick<
        User,
        'firstName' | 'lastName' | 'email' | 'username' | 'role' | 'status'
      >
    > & { password?: string; newPasskey?: string }
  ): Promise<User> {
    const user = await this.findByIdOrThrow(id);
    const { password, newPasskey, ...rest } = data;
    Object.assign(user, rest);
    if (password) {
      user.passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    }
    if (newPasskey) {
      user.passkeyHash = await bcrypt.hash(newPasskey, BCRYPT_ROUNDS);
      user.passkey = newPasskey;
    }
    return this.usersRepository.save(user);
  }

  async updateLanguage(id: string, lang: string): Promise<void> {
    await this.usersRepository.update(id, { preferredLanguage: lang });
  }

  async updateProfile(
    id: string,
    data: Partial<Pick<User, 'firstName' | 'lastName' | 'preferredLanguage' | 'preferredCurrency'>>,
  ): Promise<User> {
    const user = await this.findByIdOrThrow(id);
    Object.assign(user, data);
    return this.usersRepository.save(user);
  }

  async delete(id: string): Promise<void> {
    const user = await this.findByIdOrThrow(id);
    await this.usersRepository.remove(user);
  }

  async regeneratePasskey(
    id: string
  ): Promise<{ user: User; plainPasskey: string }> {
    const user = await this.findByIdOrThrow(id);
    const { plainPasskey, passkeyHash } = await this.generatePasskey();
    user.passkeyHash = passkeyHash;
    user.passkey = plainPasskey;
    return { user: await this.usersRepository.save(user), plainPasskey };
  }

  async validateCredentials(
    identifier: string,
    password: string,
    passkey?: string
  ): Promise<User | null> {
    const user = await this.findByUsernameOrEmail(identifier);
    if (!user || user.status !== UserStatus.ACTIVE) return null;

    const passwordOk = await bcrypt.compare(password, user.passwordHash);
    if (!passwordOk) return null;

    // If user has a passkey set and is not admin, require it
    if (user.passkeyHash && user.role !== UserRole.ADMIN) {
      if (!passkey) return null;
      const passkeyOk = await bcrypt.compare(passkey, user.passkeyHash);
      if (!passkeyOk) return null;
    }

    return user;
  }

  // ── Private helpers ──────────────────────────────────────────────────────────

  private async generatePasskey(): Promise<{
    plainPasskey: string;
    passkeyHash: string;
  }> {
    const crypto = await import('crypto');
    // 6 random bytes → 8 base32-like chars (uppercase alphanumeric, no ambiguous chars)
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = crypto.randomBytes(8);
    const plainPasskey = Array.from(bytes)
      .map((b) => chars[b % chars.length])
      .join('');
    const passkeyHash = await bcrypt.hash(plainPasskey, BCRYPT_ROUNDS);
    return { plainPasskey, passkeyHash };
  }

  private async assertUniqueEmailAndUsername(
    email: string,
    username: string
  ): Promise<void> {
    const [byEmail, byUsername] = await Promise.all([
      this.findByEmail(email),
      this.findByUsername(username),
    ]);
    if (byEmail) throw new ConflictException('errors.emailInUse');
    if (byUsername) throw new ConflictException('errors.usernameTaken');
  }

  async getUsersForAdmin(
    currentUserId: string,
    filters?: { search?: string; status?: UserStatus },
  ): Promise<User[]> {
    const baseWhere: FindOptionsWhere<User> = { id: Not(currentUserId) };

    if (filters?.status) {
      baseWhere.status = filters.status;
    }

    if (filters?.search) {
      const pattern = ILike(`%${filters.search}%`);
      // Search across username and email — return union of matches
      return this.usersRepository.find({
        where: [
          { ...baseWhere, username: pattern },
          { ...baseWhere, email: pattern },
        ],
        order: { createdAt: 'DESC' },
      });
    }

    return this.usersRepository.find({
      where: baseWhere,
      order: { createdAt: 'DESC' },
    });
  }
}
