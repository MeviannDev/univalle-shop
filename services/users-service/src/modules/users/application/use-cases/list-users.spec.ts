import { describe, expect, it } from 'vitest';
import { User } from '../../domain/entities/user.js';
import { InMemoryUserRepository } from '../../infrastructure/adapters/out/persistence/in-memory-user.repository.js';
import { Email } from '../../domain/value-objects/email.js';
import { Role } from '../../domain/value-objects/role.js';
import { VinculationType } from '../../domain/value-objects/vinculation-type.js';
import { ListUsers } from './list-users.js';

function createUser(
  id: string,
  role: 'CUSTOMER' | 'ADMIN',
  status: 'PENDING_VERIFICATION' | 'ACTIVE' | 'SUSPENDED',
  vinculationType: 'ESTUDIANTE' | 'DOCENTE',
): User {
  const user = User.register({
    id,
    email: Email.create(`${id}@correounivalle.edu.co`),
    firstName: 'Test',
    lastName: id,
    passwordHash: 'argon2-hash',
    vinculationType: VinculationType.create(vinculationType),
  });
  if (status !== 'PENDING_VERIFICATION') {
    user.verifyEmail();
    if (status === 'SUSPENDED') user.suspend();
  }
  if (role === 'ADMIN') user.changeRole(Role.create('ADMIN'), 'another-admin');
  return user;
}

async function createListUsers(): Promise<ListUsers> {
  const repository = new InMemoryUserRepository();
  await Promise.all([
    repository.save(createUser('active-docente', 'CUSTOMER', 'ACTIVE', 'DOCENTE')),
    repository.save(
      createUser('suspended-estudiante', 'CUSTOMER', 'SUSPENDED', 'ESTUDIANTE'),
    ),
    repository.save(createUser('active-admin', 'ADMIN', 'ACTIVE', 'ESTUDIANTE')),
  ]);
  return new ListUsers(repository);
}

describe('ListUsers', () => {
  it('combines role, status, and vinculation type filters', async () => {
    const listUsers = await createListUsers();

    const result = await listUsers.execute('ADMIN', {
      role: 'CUSTOMER',
      status: 'ACTIVE',
      vinculationType: 'DOCENTE',
    });

    expect(result.map((user) => user.id)).toEqual(['active-docente']);
  });

  it('filters by each supported field and returns all users without filters', async () => {
    const listUsers = await createListUsers();

    await expect(
      listUsers.execute('ADMIN', { role: 'ADMIN' }),
    ).resolves.toMatchObject([{ id: 'active-admin' }]);
    await expect(
      listUsers.execute('ADMIN', { status: 'SUSPENDED' }),
    ).resolves.toMatchObject([{ id: 'suspended-estudiante' }]);
    await expect(
      listUsers.execute('ADMIN', { vinculationType: 'DOCENTE' }),
    ).resolves.toMatchObject([{ id: 'active-docente' }]);
    await expect(listUsers.execute('ADMIN')).resolves.toHaveLength(3);
  });

  it('still requires an administrator to list users', async () => {
    const listUsers = await createListUsers();

    await expect(listUsers.execute('CUSTOMER', { status: 'ACTIVE' })).rejects.toThrow(
      'Only administrators can perform this operation',
    );
  });
});
