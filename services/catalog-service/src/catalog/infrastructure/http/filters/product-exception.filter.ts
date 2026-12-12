import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ConflictException,
  ExceptionFilter,
  NotFoundException,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import {
  InvalidProductError,
  ProductHasActiveReservationsError,
  ProductNotFoundError,
} from '../../../domain/product.js';
import {
  InsufficientStockError,
  InventoryReservationConflictError,
  InventoryReservationNotFoundError,
} from '../../../domain/inventory-reservation.js';
import {
  CategoryAlreadyExistsError,
  CategoryInUseError,
  CategoryNotFoundError,
  InvalidCategoryError,
} from '../../../domain/category.js';

@Catch(
  ProductNotFoundError,
  InvalidProductError,
  ProductHasActiveReservationsError,
  InsufficientStockError,
  InventoryReservationConflictError,
  InventoryReservationNotFoundError,
  InvalidCategoryError,
  CategoryAlreadyExistsError,
  CategoryNotFoundError,
  CategoryInUseError,
)
export class ProductExceptionFilter implements ExceptionFilter {
  catch(
    exception:
      | ProductNotFoundError
      | InvalidProductError
      | ProductHasActiveReservationsError
      | InsufficientStockError
      | InventoryReservationConflictError
      | InventoryReservationNotFoundError
      | InvalidCategoryError
      | CategoryAlreadyExistsError
      | CategoryNotFoundError
      | CategoryInUseError,
    host: ArgumentsHost,
  ): void {
    const response = host.switchToHttp().getResponse<Response>();
    const request = host.switchToHttp().getRequest<Request>();
    const httpException =
      exception instanceof ProductNotFoundError ||
      exception instanceof InventoryReservationNotFoundError ||
      exception instanceof CategoryNotFoundError
        ? new NotFoundException(exception.message)
        : exception instanceof ProductHasActiveReservationsError ||
            exception instanceof InsufficientStockError ||
            exception instanceof InventoryReservationConflictError ||
            exception instanceof CategoryAlreadyExistsError ||
            exception instanceof CategoryInUseError
          ? new ConflictException(exception.message)
          : new BadRequestException(exception.message);

    response.status(httpException.getStatus()).json({
      statusCode: httpException.getStatus(),
      message: exception.message,
      path: request.url,
    });
  }
}
