import { describe, expect, it, vi } from 'vitest';
import type { Db } from 'mongodb';
import { MongoUserRepository } from './mongo-user.repository.js';

function createRepository() {
  const cursor = {
    sort: vi.fn(),
    toArray: vi.fn().mockResolvedValue([]),
  };
  cursor.sort.mockReturnValue(cursor);
  const collection = { find: vi.fn().mockReturnValue(cursor) };
  const database = {
    collection: vi.fn().mockReturnValue(collection),
  } as unknown as Db;

  return {
    repository: new MongoUserRepository(database),
    find: collection.find,
  };
}

describe('MongoUserRepository.findAll', () => {
  it('passes the supplied filters to MongoDB', async () => {
    const { repository, find } = createRepository();

    await repository.findAll({
      role: 'CUSTOMER',
      status: 'ACTIVE',
      vinculationType: 'DOCENTE',
    });

    expect(find).toHaveBeenCalledWith({
      role: 'CUSTOMER',
      status: 'ACTIVE',
      vinculationType: 'DOCENTE',
    });
  });

  it('preserves the unfiltered listing behavior', async () => {
    const { repository, find } = createRepository();

    await repository.findAll();

    expect(find).toHaveBeenCalledWith({});
  });
});
