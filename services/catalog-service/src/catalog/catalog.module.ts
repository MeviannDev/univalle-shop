import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  PRODUCT_REPOSITORY,
  type ProductRepository,
} from './application/ports/product.repository.js';
import {
  INVENTORY_RESERVATION_REPOSITORY,
  type InventoryReservationRepository,
} from './application/ports/inventory-reservation.repository.js';
import { CommitStockReservationUseCase } from './application/use-cases/commit-stock-reservation.use-case.js';
import { CreateProductUseCase } from './application/use-cases/create-product.use-case.js';
import { DeleteProductUseCase } from './application/use-cases/delete-product.use-case.js';
import { GetProductUseCase } from './application/use-cases/get-product.use-case.js';
import { ListProductsUseCase } from './application/use-cases/list-products.use-case.js';
import { ReleaseStockReservationUseCase } from './application/use-cases/release-stock-reservation.use-case.js';
import { CancelStockReservationUseCase } from './application/use-cases/cancel-stock-reservation.use-case.js';
import { FulfillStockReservationUseCase } from './application/use-cases/fulfill-stock-reservation.use-case.js';
import { ReserveStockUseCase } from './application/use-cases/reserve-stock.use-case.js';
import { UpdateProductUseCase } from './application/use-cases/update-product.use-case.js';
import { InventoryReservationsController } from './infrastructure/http/inventory-reservations.controller.js';
import { ProductsController } from './infrastructure/http/products.controller.js';
import { ProductExceptionFilter } from './infrastructure/http/filters/product-exception.filter.js';
import { InternalApiKeyGuard } from './infrastructure/http/internal-api-key.guard.js';
import { AdminJwtGuard } from './infrastructure/http/admin-jwt.guard.js';
import {
  InventoryReservationMongoSchema,
  InventoryReservationSchema,
} from './infrastructure/persistence/mongo/inventory-reservation.schema.js';
import { MongoInventoryReservationRepository } from './infrastructure/persistence/mongo/mongo-inventory-reservation.repository.js';
import { MongoProductRepository } from './infrastructure/persistence/mongo/mongo-product.repository.js';
import {
  ProductMongoSchema,
  ProductSchema,
} from './infrastructure/persistence/mongo/product.schema.js';
import {
  SearchIndexOutboxMongoSchema,
  SearchIndexOutboxSchema,
} from './infrastructure/persistence/mongo/search-index-outbox.schema.js';
import { SearchIndexOutboxWorker } from './infrastructure/persistence/mongo/search-index-outbox.worker.js';
import { CreateTagUseCase } from './application/use-cases/create-tag.use-case.js';
import { DeleteTagUseCase } from './application/use-cases/delete-tag.use-case.js';
import { ListTagsUseCase } from './application/use-cases/list-tags.use-case.js';
import { ResetTagsUseCase } from './application/use-cases/reset-tags.use-case.js';
import {
  TAG_REPOSITORY,
  type TagRepository,
} from './application/ports/tag.repository.js';
import { TagsController } from './infrastructure/http/tags.controller.js';
import { MongoTagRepository } from './infrastructure/persistence/mongo/mongo-tag.repository.js';
import {
  TagMongoSchema,
  TagSchema,
} from './infrastructure/persistence/mongo/tag.schema.js';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: ProductSchema.name, schema: ProductMongoSchema },
      {
        name: InventoryReservationSchema.name,
        schema: InventoryReservationMongoSchema,
      },
      {
        name: SearchIndexOutboxSchema.name,
        schema: SearchIndexOutboxMongoSchema,
      },
      { name: TagSchema.name, schema: TagMongoSchema },
    ]),
  ],
  controllers: [
    ProductsController,
    InventoryReservationsController,
    TagsController,
  ],
  providers: [
    InternalApiKeyGuard,
    AdminJwtGuard,
    ProductExceptionFilter,
    SearchIndexOutboxWorker,
    { provide: PRODUCT_REPOSITORY, useClass: MongoProductRepository },
    { provide: TAG_REPOSITORY, useClass: MongoTagRepository },
    {
      provide: INVENTORY_RESERVATION_REPOSITORY,
      useClass: MongoInventoryReservationRepository,
    },
    {
      provide: ReserveStockUseCase,
      useFactory: (reservations: InventoryReservationRepository) =>
        new ReserveStockUseCase(reservations),
      inject: [INVENTORY_RESERVATION_REPOSITORY],
    },
    {
      provide: CommitStockReservationUseCase,
      useFactory: (reservations: InventoryReservationRepository) =>
        new CommitStockReservationUseCase(reservations),
      inject: [INVENTORY_RESERVATION_REPOSITORY],
    },
    {
      provide: ReleaseStockReservationUseCase,
      useFactory: (reservations: InventoryReservationRepository) =>
        new ReleaseStockReservationUseCase(reservations),
      inject: [INVENTORY_RESERVATION_REPOSITORY],
    },
    {
      provide: CancelStockReservationUseCase,
      useFactory: (reservations: InventoryReservationRepository) =>
        new CancelStockReservationUseCase(reservations),
      inject: [INVENTORY_RESERVATION_REPOSITORY],
    },
    {
      provide: FulfillStockReservationUseCase,
      useFactory: (reservations: InventoryReservationRepository) =>
        new FulfillStockReservationUseCase(reservations),
      inject: [INVENTORY_RESERVATION_REPOSITORY],
    },
    {
      provide: CreateProductUseCase,
      useFactory: (
        products: ProductRepository,
        tags: TagRepository,
      ) => new CreateProductUseCase(products, tags),
      inject: [PRODUCT_REPOSITORY, TAG_REPOSITORY],
    },
    {
      provide: ListProductsUseCase,
      useFactory: (products: ProductRepository) =>
        new ListProductsUseCase(products),
      inject: [PRODUCT_REPOSITORY],
    },
    {
      provide: GetProductUseCase,
      useFactory: (products: ProductRepository) =>
        new GetProductUseCase(products),
      inject: [PRODUCT_REPOSITORY],
    },
    {
      provide: UpdateProductUseCase,
      useFactory: (
        products: ProductRepository,
        tags: TagRepository,
      ) => new UpdateProductUseCase(products, tags),
      inject: [PRODUCT_REPOSITORY, TAG_REPOSITORY],
    },
    {
      provide: DeleteProductUseCase,
      useFactory: (products: ProductRepository) =>
        new DeleteProductUseCase(products),
      inject: [PRODUCT_REPOSITORY],
    },
    {
      provide: CreateTagUseCase,
      useFactory: (tags: TagRepository) => new CreateTagUseCase(tags),
      inject: [TAG_REPOSITORY],
    },
    {
      provide: ListTagsUseCase,
      useFactory: (tags: TagRepository) => new ListTagsUseCase(tags),
      inject: [TAG_REPOSITORY],
    },
    {
      provide: DeleteTagUseCase,
      useFactory: (tags: TagRepository) => new DeleteTagUseCase(tags),
      inject: [TAG_REPOSITORY],
    },
    {
      provide: ResetTagsUseCase,
      useFactory: (tags: TagRepository) => new ResetTagsUseCase(tags),
      inject: [TAG_REPOSITORY],
    },
  ],
})
export class CatalogModule {}
