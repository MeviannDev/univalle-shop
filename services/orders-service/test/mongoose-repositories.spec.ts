import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { createConnection, type Connection, type Model } from 'mongoose';
import { MongooseCartRepository } from '../src/infrastructure/persistence/repositories/mongoose-cart.repository.js';
import { MongooseOrderRepository } from '../src/infrastructure/persistence/repositories/mongoose-order.repository.js';
import { CartMongooseSchema, CartSchema } from '../src/infrastructure/persistence/schemas/cart.schema.js';
import { OrderMongooseSchema, OrderSchema } from '../src/infrastructure/persistence/schemas/order.schema.js';
import {
  PaymentEventMongooseSchema,
  PaymentEventSchema,
} from '../src/infrastructure/persistence/schemas/payment-event.schema.js';
import { Cart } from '../src/domain/entities/cart.js';
import { CartItem } from '../src/domain/entities/cart-item.js';
import { Order } from '../src/domain/entities/order.js';
import { CartId } from '../src/domain/value-objects/cart-id.js';
import { Money } from '../src/domain/value-objects/money.js';
import { OrderId } from '../src/domain/value-objects/order-id.js';
import { ProductId } from '../src/domain/value-objects/product-id.js';
import { Quantity } from '../src/domain/value-objects/quantity.js';
import { UserId } from '../src/domain/value-objects/user-id.js';

describe('Mongoose repositories against MongoDB replica set', () => {
  let replicaSet: MongoMemoryReplSet;
  let connection: Connection;
  let cartRepository: MongooseCartRepository;
  let orderRepository: MongooseOrderRepository;
  let cartModel: Model<CartSchema>;
  let orderModel: Model<OrderSchema>;
  let eventModel: Model<PaymentEventSchema>;

  beforeAll(async () => {
    replicaSet = await MongoMemoryReplSet.create({
      replSet: { count: 1, storageEngine: 'wiredTiger' },
    });
    connection = await createConnection(replicaSet.getUri(), {
      dbName: 'orders_repository_tests',
    }).asPromise();
    cartModel = connection.model(CartSchema.name, CartMongooseSchema);
    orderModel = connection.model(OrderSchema.name, OrderMongooseSchema);
    eventModel = connection.model(PaymentEventSchema.name, PaymentEventMongooseSchema);
    await Promise.all([cartModel.init(), orderModel.init(), eventModel.init()]);
    cartRepository = new MongooseCartRepository(cartModel);
    orderRepository = new MongooseOrderRepository(orderModel, eventModel, connection);
  }, 120_000);

  afterAll(async () => {
    await connection?.close();
    await replicaSet?.stop();
  });

  beforeEach(async () => {
    await Promise.all([
      cartModel.deleteMany({}),
      orderModel.deleteMany({}),
      eventModel.deleteMany({}),
    ]);
  });

  it('mantiene un solo carrito por usuario', async () => {
    const userId = new UserId('customer-1');
    await cartRepository.save(new Cart(new CartId('cart-1'), userId));
    await cartRepository.save(new Cart(new CartId('cart-2'), userId));
    expect(await cartModel.countDocuments({ userId: userId.value })).toBe(1);
    expect((await cartRepository.findActiveByUserId(userId))?.id.value).toBe('cart-1');
  });

  it('garantiza una orden para una clave idempotente bajo solicitudes concurrentes', async () => {
    const userId = new UserId('customer-1');
    const order1 = Order.createFromCart(
      new OrderId('order-1'),
      cartFor(userId),
      new Date('2026-03-01T10:00:00.000Z'),
    );
    const order2 = Order.createFromCart(
      new OrderId('order-2'),
      cartFor(userId),
      new Date('2026-03-01T10:00:01.000Z'),
    );
    const results = await Promise.all([
      orderRepository.saveIfAbsentByIdempotencyKey(order1, 'same-key'),
      orderRepository.saveIfAbsentByIdempotencyKey(order2, 'same-key'),
    ]);
    expect(results.filter((result) => result.created)).toHaveLength(1);
    expect(await orderModel.countDocuments({ userId: userId.value })).toBe(1);
    expect(await orderRepository.findByIdempotencyKey(userId, 'same-key')).not.toBeNull();
  });

  it('solo permite que una instancia reclame una orden bajo lease', async () => {
    const userId = new UserId('customer-reconciliation-lease');
    const order = Order.createFromCart(
      new OrderId('order-reconciliation-lease'),
      cartFor(userId),
    );
    await orderRepository.save(order);
    await orderModel.updateOne(
      { _id: order.id.value },
      { $set: { updatedAt: new Date(Date.now() - 60_000) } },
    );

    const secondRepository = new MongooseOrderRepository(
      orderModel,
      eventModel,
      connection,
    );
    const claimArguments: [Date, number, number, Date] = [
      new Date(Date.now() - 30_000),
      10,
      50,
      new Date(Date.now() + 60_000),
    ];
    const [firstClaims, secondClaims] = await Promise.all([
      orderRepository.claimForReconciliation(...claimArguments),
      secondRepository.claimForReconciliation(...claimArguments),
    ]);

    expect(firstClaims.length + secondClaims.length).toBe(1);
    expect(await orderModel.findById(order.id.value).lean()).toMatchObject({
      reconciliationLockedUntil: expect.any(Date),
    });
  });

  it('solo permite que una instancia aplique callbacks de pago para una orden', async () => {
    const userId = new UserId('customer-payment-lease');
    const order = Order.createFromCart(
      new OrderId('order-payment-lease'),
      cartFor(userId),
    );
    await orderRepository.save(order);

    const secondRepository = new MongooseOrderRepository(
      orderModel,
      eventModel,
      connection,
    );
    const leaseUntil = new Date(Date.now() + 60_000);
    const claims = await Promise.all([
      orderRepository.claimForPaymentResult(order.id, leaseUntil),
      secondRepository.claimForPaymentResult(order.id, leaseUntil),
    ]);

    expect(claims.filter(Boolean)).toHaveLength(1);
    await orderRepository.releasePaymentResultClaim(order.id, leaseUntil);
    expect(
      await secondRepository.claimForPaymentResult(
        order.id,
        new Date(Date.now() + 60_000),
      ),
    ).toBe(true);
  });

  it('deduplica eventId de pago con índice único y transacción', async () => {
    const userId = new UserId('customer-1');
    const order = Order.createFromCart(new OrderId('order-payment'), cartFor(userId));
    order.setPaymentId('payment-1');
    order.markAsPaid();
    order.recordPaymentEvent('event-1');
    await orderRepository.save(order);

    const event = {
      eventId: 'event-1',
      paymentId: 'payment-1',
      result: 'APPROVED' as const,
    };
    expect(await orderRepository.savePaymentResultOnce(order, event)).toBe('saved');
    expect(await orderRepository.savePaymentResultOnce(order, event)).toBe('duplicate');
    expect(
      await orderRepository.savePaymentResultOnce(order, {
        ...event,
        result: 'REJECTED',
      }),
    ).toBe('conflict');
    expect(await eventModel.countDocuments({ eventId: 'event-1' })).toBe(1);
  });

  it('revierte el evento si falla la actualización de la orden en la transacción', async () => {
    const userId = new UserId('customer-transaction-failure');
    const missingOrder = Order.createFromCart(
      new OrderId('order-does-not-exist'),
      cartFor(userId),
    );
    const event = {
      eventId: 'event-rollback',
      paymentId: 'payment-rollback',
      result: 'APPROVED' as const,
    };

    await expect(
      orderRepository.savePaymentResultOnce(missingOrder, event),
    ).rejects.toThrow('La orden dejó de existir al guardar el resultado de pago');
    expect(await eventModel.countDocuments({ eventId: event.eventId })).toBe(0);
  });

  it('pagina resultados y aplica filtro de estado y usuario', async () => {
    const firstUser = new UserId('customer-1');
    const secondUser = new UserId('customer-2');
    const first = Order.createFromCart(
      new OrderId('order-first'),
      cartFor(firstUser),
      new Date('2026-03-01T10:00:00.000Z'),
    );
    const second = Order.createFromCart(
      new OrderId('order-second'),
      cartFor(firstUser),
      new Date('2026-03-02T10:00:00.000Z'),
    );
    const third = Order.createFromCart(
      new OrderId('order-third'),
      cartFor(secondUser),
      new Date('2026-03-03T10:00:00.000Z'),
    );
    second.markAsPaid();
    await Promise.all([orderRepository.save(first), orderRepository.save(second), orderRepository.save(third)]);

    const page = await orderRepository.listByUser(
      firstUser,
      { status: 'PENDING_PAYMENT' },
      { page: 1, limit: 1 },
    );
    expect(page.items).toHaveLength(1);
    expect(page.items[0]?.id.value).toBe(first.id.value);
    expect(page.totalItems).toBe(1);
    const all = await orderRepository.listAll({}, { page: 1, limit: 2 });
    expect(all.items).toHaveLength(2);
    expect(all.totalItems).toBe(3);
    expect(all.totalPages).toBe(2);
  });
});

function cartFor(userId: UserId): Cart {
  return new Cart(new CartId(`cart-${userId.value}`), userId, [
    new CartItem(
      new ProductId('demo-notebook'),
      'Cuaderno Univalle',
      new Money(125_000, 'COP'),
      new Quantity(1),
    ),
  ]);
}
