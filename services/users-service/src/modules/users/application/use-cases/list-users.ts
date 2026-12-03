import {
  UserListFilters,
  UserRepository,
} from '../../domain/ports/user.repository.js';
import { RoleValue } from '../../domain/value-objects/role.js';
import { requireAdmin } from './user-helpers.js';

export class ListUsers {
  constructor(private readonly users: UserRepository) {}
  async execute(actorRole: RoleValue, filters: UserListFilters = {}) {
    requireAdmin(actorRole);
    return (await this.users.findAll(filters)).map((user) => user.toProfile());
  }
}
