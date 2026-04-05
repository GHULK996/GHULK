import { UserRole, UserStatus } from '../entities/user.entity';

export class UserResponseDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  role: UserRole;
  status: UserStatus;
  hasPasskey: boolean;
  passkey: string | null;
  preferredLanguage: string;
  preferredCurrency: string;
  createdAt: Date;
  updatedAt: Date;

  constructor(partial: Partial<UserResponseDto>) {
    Object.assign(this, partial);
  }

  static fromEntity(user: import('../entities/user.entity').User): UserResponseDto {
    return new UserResponseDto({
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      username: user.username,
      role: user.role,
      status: user.status,
      hasPasskey: !!user.passkeyHash,
      passkey: user.passkey ?? null,
      preferredLanguage: user.preferredLanguage ?? 'en',
      preferredCurrency: user.preferredCurrency ?? 'USD',
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    });
  }
}
