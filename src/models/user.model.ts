import { IsoDateTime, UserRole, Uuid } from './enums';

/** Mirrors the `users` table. */
export interface UserRow {
  id: Uuid;
  email: string;
  password_hash: string;
  full_name: string | null;
  role: UserRole;
  loyalty_points: number;
  loyalty_tier: string;
  is_active: boolean;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
}

/** Partial projection commonly selected for auth/session checks. */
export type UserAuthRow = Pick<UserRow, 'id' | 'email' | 'role' | 'is_active'>;

/** Mirrors the `refresh_tokens` table. */
export interface RefreshTokenRow {
  id: Uuid;
  user_id: Uuid;
  token_hash: string;
  revoked: boolean;
  replaced_by: Uuid | null;
  expires_at: IsoDateTime;
  created_at: IsoDateTime;
}

/** Mirrors the `password_reset_tokens` table. */
export interface PasswordResetTokenRow {
  id: Uuid;
  user_id: Uuid;
  token_hash: string;
  used: boolean;
  expires_at: IsoDateTime;
  created_at: IsoDateTime;
}

/** Mirrors the `addresses` table. */
export interface AddressRow {
  id: Uuid;
  user_id: Uuid;
  label: string | null;
  full_name: string | null;
  phone: string | null;
  line1: string;
  line2: string | null;
  city: string;
  state: string | null;
  postal_code: string;
  country: string;
  is_default: boolean;
  created_at: IsoDateTime;
}

/** Insertable/updatable field sets (snake_case, matching the DB column names). */
export type UserInsert = Pick<UserRow, 'email' | 'password_hash'> &
  Partial<Pick<UserRow, 'full_name' | 'role' | 'loyalty_points' | 'loyalty_tier' | 'is_active'>>;
export type UserUpdate = Partial<Omit<UserRow, 'id' | 'created_at'>>;

export type AddressInsert = Omit<AddressRow, 'id' | 'created_at'>;
export type AddressUpdate = Partial<Omit<AddressRow, 'id' | 'user_id' | 'created_at'>>;

export type RefreshTokenInsert = Pick<RefreshTokenRow, 'user_id' | 'token_hash' | 'expires_at'>;
export type PasswordResetTokenInsert = Pick<PasswordResetTokenRow, 'user_id' | 'token_hash' | 'expires_at'>;
