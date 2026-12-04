import { describe, expect, it } from 'vitest';
import { validate } from 'class-validator';
import { ListUsersQueryDto } from './list-users-query.dto.js';

describe('ListUsersQueryDto', () => {
  it('accepts each supported filter value', async () => {
    const filters = Object.assign(new ListUsersQueryDto(), {
      role: 'ADMIN',
      status: 'ACTIVE',
      vinculationType: 'DOCENTE',
    });

    await expect(validate(filters)).resolves.toHaveLength(0);
  });

  it('rejects unsupported filter values', async () => {
    const filters = Object.assign(new ListUsersQueryDto(), {
      role: 'OWNER',
      status: 'DELETED',
      vinculationType: 'STAFF',
    });

    await expect(validate(filters)).resolves.not.toHaveLength(0);
  });
});
