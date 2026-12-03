import { User } from '../entities/user.js';
import type { RoleValue } from '../value-objects/role.js';
import type { UserStatusValue } from '../value-objects/user-status.js';
import type { VinculationTypeValue } from '../value-objects/vinculation-type.js';

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');

export interface UserListFilters {
  role?: RoleValue;
  status?: UserStatusValue;
  vinculationType?: VinculationTypeValue;
}

export interface UserRepository {
  save(user: User): Promise<void>;
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findAll(filters?: UserListFilters): Promise<User[]>;
}
