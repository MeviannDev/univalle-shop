import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose, {
  type Connection,
  type Model,
} from 'mongoose';
import { MongoTagRepository } from '../src/catalog/infrastructure/persistence/mongo/mongo-tag.repository.js';
import {
  ProductMongoSchema,
  ProductSchema,
  type ProductDocument,
} from '../src/catalog/infrastructure/persistence/mongo/product.schema.js';
import {
  TagMongoSchema,
  TagSchema,
  type TagDocument,
} from '../src/catalog/infrastructure/persistence/mongo/tag.schema.js';
import { TagAlreadyExistsError } from '../src/catalog/domain/tag.js';

describe('MongoTagRepository', () => {
  let replicaSet: MongoMemoryReplSet;
  let connection: Connection;
  let tags: Model<TagDocument>;
  let products: Model<ProductDocument>;
  let repository: MongoTagRepository;

  beforeAll(async () => {
    replicaSet = await MongoMemoryReplSet.create({
      replSet: { count: 1 },
    });
    connection = await mongoose
      .createConnection(replicaSet.getUri())
      .asPromise();
    tags = connection.model<TagDocument>(TagSchema.name, TagMongoSchema);
    products = connection.model<ProductDocument>(
      ProductSchema.name,
      ProductMongoSchema,
    );
    await Promise.all([tags.init(), products.init()]);
    repository = new MongoTagRepository(tags, products, connection);
  }, 120_000);

  beforeEach(async () => {
    await Promise.all([tags.deleteMany({}), products.deleteMany({})]);
  });

  afterAll(async () => {
    await connection.close();
    await replicaSet.stop();
  });

  it('creates normalized tags and rejects duplicates', async () => {
    const tag = await repository.create('  Universitario  ');

    expect(tag.name).toBe('universitario');
    expect(tag.slug).toBe('universitario');
    await expect(repository.create('universitario')).rejects.toBeInstanceOf(
      TagAlreadyExistsError,
    );
  });

  it('deletes a tag and removes it from every associated product', async () => {
    const tag = await repository.create('oferta');
    const product = await products.create({
      name: 'Cuaderno',
      description: 'Cuaderno universitario',
      price: 12000,
      category: 'papelería',
      tags: [tag.id],
      images: [],
      stock: 5,
      active: true,
    });

    await expect(repository.delete(tag.id!)).resolves.toBe(true);
    await expect(repository.findAll()).resolves.toEqual([]);
    await expect(products.findById(product._id).lean().exec()).resolves.toMatchObject({
      tags: [],
    });
  });

  it('resets tags and associations without deleting products', async () => {
    const tag = await repository.create('nuevo');
    const product = await products.create({
      name: 'Cuaderno',
      description: 'Cuaderno universitario',
      price: 12000,
      category: 'papelería',
      tags: [tag.id],
      images: [],
      stock: 5,
      active: true,
    });

    await repository.reset();

    await expect(repository.findAll()).resolves.toEqual([]);
    await expect(products.findById(product._id).lean().exec()).resolves.toMatchObject({
      name: 'Cuaderno',
      tags: [],
    });
  });
});
