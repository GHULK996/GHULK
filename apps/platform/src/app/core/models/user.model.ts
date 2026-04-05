export type UserRole = 'USER' | 'ADMIN';
export type UserStatus = 'PENDING' | 'ACTIVE' | 'REJECTED';

export interface User {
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
  createdAt: string;
  updatedAt: string;
}

export interface WithPasskey {
  user: User;
  passkey: string;
}

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export interface LoginPayload {
  /** Username or email address */
  identifier: string;
  password: string;
  passkey?: string;
}

export interface RegisterPayload {
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  password: string;
}
