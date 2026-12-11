import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose, { type Connection, type Model } from 'mongoose';
import type { Product } from '../src/catalog/domain/product.js';
import { MongoProductRepository } from '../src/catalog/infrastructure/persistence/mongo/mongo-product.repository.js';
import {
  InventoryReservationMongoSchema,
  InventoryReservationSchema,
  type InventoryReservationDocument,
} from '../src/catalog/infrastructure/persistence/mongo/inventory-reservation.schema.js';
import {
  ProductMongoSchema,
  ProductSchema,
  type ProductDocument,
} from '../src/catalog/infrastructure/persistence/mongo/product.schema.js';
import { SearchIndexOutboxWorker } from '../src/catalog/infrastructure/persistence/mongo/search-index-outbox.worker.js';
import {
  SearchIndexOutboxMongoSchema,
  SearchIndexOutboxSchema,
  SearchIndexOutboxStatus,
  type SearchIndexOutboxDocument,
} from '../src/catalog/infrastructure/persistence/mongo/search-index-outbox.schema.js';
import {
  CategoryMongoSchema,
  CategorySchema,
  type CategoryDocument,
} from '../src/catalog/infrastructure/persistence/mongo/category.schema.js';

describe('SearchIndexOutboxWorker', () => {
  let replicaSet: MongoMemoryReplSet;
  let connection: Connection;
  let products: Model<ProductDocument>;
  let reservations: Model<InventoryReservationDocument>;
  let outbox: Model<SearchIndexOutboxDocument>;
  let categories: Model<CategoryDocument>;
  let productRepository: MongoProductRepository;
  let requests: { url: string; method: string; body?: string }[];
  let failSearchRequests: boolean;
  let previousSearchServiceUrl: string | undefined;

  beforeAll(async () => {
    replicaSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    connection = await mongoose
      .createConnection(replicaSet.getUri())
      .asPromise();
    products = connection.model<ProductDocument>(
      ProductSchema.name,
      ProductMongoSchema,
    );
    reservations = connection.model<InventoryReservationDocument>(
      InventoryReservationSchema.name,
      InventoryReservationMongoSchema,
    );
    outbox = connection.model<SearchIndexOutboxDocument>(
      SearchIndexOutboxSchema.name,
      SearchIndexOutboxMongoSchema,
    );
    categories = connection.model<CategoryDocument>(
      CategorySchema.name,
      CategoryMongoSchema,
    );
    await Promise.all([
      products.init(),
      reservations.init(),
      outbox.init(),
      categories.init(),
    ]);
    productRepository = new MongoProductRepository(
      products,
      reservations,
      outbox,
      categories,
      connection,
    );
    previousSearchServiceUrl = process.env.SEARCH_SERVICE_URL;
    process.env.SEARCH_SERVICE_URL = 'http://search.test:3007';
  }, 120_000);

  beforeEach(async () => {
    await Promise.all([
      products.deleteMany({}).exec(),
      reservations.deleteMany({}).exec(),
      outbox.deleteMany({}).exec(),
      categories.deleteMany({}).exec(),
    ]);
    requests = [];
    failSearchRequests = false;
    vi.stubGlobal(
      'fetch',
      async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
        const url =
          typeof input === 'string'
            ? input
            : input instanceof URL
              ? input.href
              : input.url;
        requests.push({
          url,
          method: init?.method ?? 'GET',
          ...(typeof init?.body === 'string' ? { body: init.body } : {}),
        });
        if (failSearchRequests) {
          throw new Error('Search service is unavailable');
        }
        return new Response(null, {
          status: init?.method === 'DELETE' ? 204 : 200,
        });
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  afterAll(async () => {
    await connection?.close();
    await replicaSet?.stop();
    if (previousSearchServiceUrl === undefined) {
      delete process.env.SEARCH_SERVICE_URL;
    } else {
      process.env.SEARCH_SERVICE_URL = previousSearchServiceUrl;
    }
  });

  it('stores create and update sync events in the same product transaction', async () => {
    const product = await productRepository.create({
      name: 'Cuaderno',
      description: 'Cuaderno universitario',
      price: 12000,
      category: 'papelería',
      images: ['https://example.com/cuaderno.jpg'],
      stock: 5,
    });
    const productId = requireProductId(product);

    await productRepository.update(productId, { name: 'Cuaderno rojo' });
    const event = await outbox.findOne({ productId }).lean().exec();

    expect(event).toMatchObject({
      productId,
      status: SearchIndexOutboxStatus.PENDING,
      generation: 2,
    });

    await new SearchIndexOutboxWorker(products, outbox).processPendingOnce();

    expect(requests).toHaveLength(1);
    expect(requests[0]?.url).toBe(
      `http://search.test:3007/internal/search/products/${productId}`,
    );
    expect(requests[0]?.method).toBe('PUT');
    expect(JSON.parse(requests[0]?.body ?? '{}')).toMatchObject({
      name: 'Cuaderno rojo',
      category: 'papelería',
      imageUrl: 'https://example.com/cuaderno.jpg',
      isActive: true,
    });
    expect((await outbox.findOne({ productId }).lean().exec())?.status).toBe(
      SearchIndexOutboxStatus.DONE,
    );
  });

  it('removes deleted products from the search index', async () => {
    const product = await productRepository.create({
      name: 'Producto para eliminar',
      description: 'Descripción',
      price: 1000,
      category: 'Pruebas',
      images: [],
      stock: 1,
    });
    const productId = requireProductId(product);
    const worker = new SearchIndexOutboxWorker(products, outbox);

    await worker.processPendingOnce();
    await productRepository.delete(productId);
    await worker.processPendingOnce();

    expect(requests.map(({ method }) => method)).toEqual(['PUT', 'DELETE']);
    expect(requests[1]?.url).toBe(
      `http://search.test:3007/internal/search/products/${productId}`,
    );
  });

  it('retries failed index writes with an error recorded in the outbox', async () => {
    const product = await productRepository.create({
      name: 'Producto temporal',
      description: 'Descripción',
      price: 1000,
      category: 'Pruebas',
      images: [],
      stock: 1,
    });
    const productId = requireProductId(product);
    failSearchRequests = true;

    await new SearchIndexOutboxWorker(products, outbox).processPendingOnce();

    const event = await outbox.findOne({ productId }).lean().exec();
    expect(event).toMatchObject({
      status: SearchIndexOutboxStatus.PENDING,
      attempts: 1,
      lastError: 'Search service is unavailable',
    });
    expect(event?.nextAttemptAt.getTime()).toBeGreaterThan(Date.now());
  });

  it('backfills products that existed before the outbox was added', async () => {
    const [product] = await products.create([
      {
        name: 'Producto existente',
        description: 'Producto previo al outbox',
        price: 3000,
        category: 'Pruebas',
        images: [],
        stock: 2,
      },
    ]);
    if (!product) {
      throw new Error('No se pudo crear el producto de prueba.');
    }

    const worker = new SearchIndexOutboxWorker(products, outbox);
    await worker.onModuleInit();
    worker.onModuleDestroy();

    expect(requests).toHaveLength(1);
    expect(requests[0]?.url).toContain(
      `/internal/search/products/${product._id.toString()}`,
    );
    expect((await outbox.findOne({ productId: product._id.toString() }).lean().exec())?.status).toBe(
      SearchIndexOutboxStatus.DONE,
    );
  });
});

function requireProductId(product: Product): string {
  if (!product.id) {
    throw new Error('El producto de prueba no tiene identificador.');
  }
  return product.id;
}
