import { ConfigService } from '@nestjs/config';
import type { CatalogServicePort } from '../../../domain/ports/outbound/catalog-service.port.js';
import type { OrderRepository } from '../../../domain/ports/outbound/order-repository.port.js';
import type { PaymentServicePort } from '../../../domain/ports/outbound/payment-service.port.js';
import type { PaymentResult } from '../../../domain/ports/outbound/payment-service.port.js';
import { ExternalServiceUnavailableError } from '../../errors/external-service-unavailable.error.js';
import { InvalidOrderTransitionError } from '../../../domain/errors/invalid-order-transition.error.js';
import { OrderId } from '../../../domain/value-objects/order-id.js';
import { InvalidPaymentResultError } from '../../errors/invalid-payment-result.error.js';
import { OrderNotFoundError } from '../../errors/order-not-found.error.js';
import { callExternal } from '../../shared/external-call.js';

export type ApplyPaymentResultCommand = { result: PaymentResult };
export type ApplyPaymentResultOutput = {
  order: NonNullable<Awaited<ReturnType<OrderRepository['findById']>>>;
  duplicate: boolean;
};

export class ApplyPaymentResult {
  constructor(
    private readonly orders: OrderRepository,
    private readonly catalog: CatalogServicePort,
    private readonly payments: PaymentServicePort,
    private readonly config?: ConfigService,
  ) {}

  async execute(command: ApplyPaymentResultCommand): Promise<ApplyPaymentResultOutput> {
    const { result } = command;
    if (!result.eventId.trim() || !result.paymentId.trim()) {
      throw new InvalidPaymentResultError();
    }
    const existingOrder = await callExternal('Persistencia de órdenes', () =>
      this.orders.findById(new OrderId(result.orderId.value)),
    );
    if (!existingOrder) {
      throw new OrderNotFoundError();
    }

    const leaseUntil = new Date(Date.now() + this.paymentResultLeaseMs());
    const claimed = await callExternal('Persistencia de órdenes', () =>
      this.orders.claimForPaymentResult(existingOrder.id, leaseUntil),
    );
    if (!claimed) {
      throw new ExternalServiceUnavailableError(
        'procesamiento de la orden',
        new Error('Ya hay un resultado de pago en proceso para esta orden.'),
      );
    }

    try {
      const order = await callExternal('Persistencia de órdenes', () =>
        this.orders.findById(new OrderId(result.orderId.value)),
      );
      if (!order) {
        throw new OrderNotFoundError();
      }
      return await this.applyClaimedResult(order, result);
    } finally {
      await callExternal('Persistencia de órdenes', () =>
        this.orders.releasePaymentResultClaim(existingOrder.id, leaseUntil),
      );
    }
  }

  private async applyClaimedResult(
    order: NonNullable<Awaited<ReturnType<OrderRepository['findById']>>>,
    result: PaymentResult,
  ): Promise<ApplyPaymentResultOutput> {
    if (order.paymentId && order.paymentId !== result.paymentId) {
      throw new InvalidPaymentResultError();
    }
    if (!order.paymentId) {
      if (
        !['PENDING_PAYMENT', 'CANCELLED', 'PAYMENT_FAILED'].includes(
          order.status.value,
        )
      ) {
        throw new InvalidPaymentResultError(
          'No se puede asociar un pago a la orden en su estado actual.',
        );
      }
      order.setPaymentId(result.paymentId);
    }
    const existingEvent = await callExternal('Persistencia de órdenes', () =>
      this.orders.findPaymentEvent(result.eventId),
    );
    if (existingEvent) {
      if (
        existingEvent.orderId !== result.orderId.value ||
        existingEvent.paymentId !== result.paymentId ||
        existingEvent.result !== result.result
      ) {
        throw new InvalidPaymentResultError(
          'El evento de pago ya fue registrado con otros datos.',
        );
      }
      return { order, duplicate: true };
    }
    if (order.hasProcessedPaymentEvent(result.eventId)) {
      return { order, duplicate: true };
    }

    if (
      result.result === 'APPROVED' &&
      ['CANCELLED', 'PAYMENT_FAILED'].includes(order.status.value)
    ) {
      try {
        await callExternal('Pagos', () =>
          this.payments.cancelOrRefundPayment({
            paymentId: result.paymentId,
            orderId: order.id,
            idempotencyKey: `cancel-${order.id.value}`,
          }),
        );
        for (const reservationId of order.reservationIds) {
          await callExternal('Catálogo', () =>
            this.catalog.cancelStockReservation(reservationId),
          );
        }
      } catch (error) {
        order.markCompensationPending('REFUND_AND_RELEASE', error);
        await callExternal('Persistencia de órdenes', () => this.orders.save(order));
        throw error;
      }
      order.clearCompensation();
      order.recordPaymentEvent(result.eventId);
      const saved = await callExternal('Persistencia de órdenes', () =>
        this.orders.savePaymentResultOnce(order, result),
      );
      if (saved === 'conflict') {
        throw new InvalidPaymentResultError(
          'El evento de pago ya fue registrado con otros datos.',
        );
      }
      return { order, duplicate: saved === 'duplicate' };
    }

    const alreadySettled =
      (result.result === 'APPROVED' &&
        ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'].includes(order.status.value)) ||
      (result.result === 'REJECTED' &&
        ['PAYMENT_FAILED', 'CANCELLED'].includes(order.status.value)) ||
      (result.result === 'PENDING' && order.status.value !== 'PENDING_PAYMENT');
    if (alreadySettled) {
      order.recordPaymentEvent(result.eventId);
      const saved = await callExternal('Persistencia de órdenes', () =>
        this.orders.savePaymentResultOnce(order, result),
      );
      if (saved === 'conflict') {
        throw new InvalidPaymentResultError(
          'El evento de pago ya fue registrado con otros datos.',
        );
      }
      return { order, duplicate: true };
    }

    if (result.result === 'APPROVED') {
      if (!order.canTransitionTo('PAID')) {
        throw new InvalidOrderTransitionError(order.status.value, 'PAID');
      }
      try {
        for (const reservationId of order.reservationIds) {
          await callExternal('Catálogo', () =>
            this.catalog.commitStock(reservationId),
          );
        }
      } catch (error) {
        order.markCompensationPending('COMMIT_RESERVATIONS', error);
        await callExternal('Persistencia de órdenes', () => this.orders.save(order));
        throw error;
      }
      order.clearCompensation();
      order.markAsPaid();
    } else if (result.result === 'REJECTED') {
      if (!order.canTransitionTo('PAYMENT_FAILED')) {
        throw new InvalidOrderTransitionError(order.status.value, 'PAYMENT_FAILED');
      }
      try {
        for (const reservationId of order.reservationIds) {
          await callExternal('Catálogo', () =>
            this.catalog.releaseStock(reservationId),
          );
        }
      } catch (error) {
        order.markCompensationPending('RELEASE_RESERVATIONS', error);
        await callExternal('Persistencia de órdenes', () => this.orders.save(order));
        throw error;
      }
      order.clearCompensation();
      order.markPaymentFailed();
    }
    order.recordPaymentEvent(result.eventId);
    const saved = await callExternal('Persistencia de órdenes', () =>
      this.orders.savePaymentResultOnce(order, result),
    );
    if (saved === 'conflict') {
      throw new InvalidPaymentResultError(
        'El evento de pago ya fue registrado con otros datos.',
      );
    }
    return { order, duplicate: saved === 'duplicate' };
  }

  private paymentResultLeaseMs(): number {
    const configured =
      this.config?.get<string | number>('ORDERS_RECONCILIATION_LEASE_MS') ??
      process.env.ORDERS_RECONCILIATION_LEASE_MS;
    const parsed = Number(configured ?? 60_000);
    return Number.isInteger(parsed) && parsed > 0 ? parsed : 60_000;
  }
}
