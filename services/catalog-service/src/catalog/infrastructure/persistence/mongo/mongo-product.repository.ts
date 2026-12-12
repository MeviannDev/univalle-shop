import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import type { ClientSession, Connection, Model } from 'mongoose';
import {
  Product,
  ProductHasActiveReservationsError,
  type CreateProductData,
  type UpdateProductData,
} from '../../../domain/product.js';
import type { ProductRepository } from '../../../application/ports/product.repository.js';
import { ProductSchema, type ProductDocument } from './product.schema.js';
import {
  InventoryReservationSchema,
  type InventoryReservationDocument,
} from './inventory-reservation.schema.js';
import {
  SearchIndexOutboxSchema,
  SearchIndexOutboxStatus,
  type SearchIndexOutboxDocument,
} from './search-index-outbox.schema.js';
import { CategorySchema, type CategoryDocument } from './category.schema.js';

@Injectable()
export class MongoProductRepository implements ProductRepository {
  constructor(
    @InjectModel(ProductSchema.name)
    private readonly productModel: Model<ProductDocument>,
    @InjectModel(InventoryReservationSchema.name)
    private readonly reservationModel: Model<InventoryReservationDocument>,
    @InjectModel(SearchIndexOutboxSchema.name)
    private readonly searchIndexOutboxModel: Model<SearchIndexOutboxDocument>,
    @InjectModel(CategorySchema.name)
    private readonly categoryModel: Model<CategoryDocument>,
    @InjectConnection()
    private readonly connection: Connection,
  ) {}

  async create(data: CreateProductData): Promise<Product> {
    const session = await this.connection.startSession();
    let document: ProductDocument | undefined;

    try {
      await session.withTransaction(async () => {
        const [created] = await this.productModel.create([data], { session });
        if (!created) {
          throw new Error('Catalog no pudo registrar el producto.');
        }

        await this.categoryModel.updateOne(
          { name: data.category },
          { $setOnInsert: { name: data.category } },
          { upsert: true, session },
        );
        await this.enqueueSearchSync(created._id.toString(), session);
        document = created;
      });

      if (!document) {
        throw new Error('Catalog no devolvió el producto creado.');
      }

      return this.toDomain(document);
    } finally {
      await session.endSession();
    }
  }

  async findAll(): Promise<Product[]> {
    const documents = await this.productModel
      .find()
      .sort({ createdAt: -1 })
      .exec();
    return documents.map((document) => this.toDomain(document));
  }

  async findById(id: string): Promise<Product | null> {
    const document = await this.productModel.findById(id).exec();
    return document ? this.toDomain(document) : null;
  }

  async update(id: string, data: UpdateProductData): Promise<Product | null> {
    const session = await this.connection.startSession();
    let document: ProductDocument | null = null;

    try {
      await session.withTransaction(async () => {
        document = await this.productModel
          .findByIdAndUpdate(
            id,
            { $set: data },
            { new: true, runValidators: true, session },
          )
          .exec();

        if (document) {
          if (data.category) {
            await this.categoryModel.updateOne(
              { name: data.category },
              { $setOnInsert: { name: data.category } },
              { upsert: true, session },
            );
          }
          await this.enqueueSearchSync(id, session);
        }
      });

      return document ? this.toDomain(document) : null;
    } finally {
      await session.endSession();
    }
  }

  async delete(id: string): Promise<boolean> {
    const session = await this.connection.startSession();
    let deleted = false;

    try {
      await session.withTransaction(async () => {
        const hasActiveReservation = await this.reservationModel
          .exists({
            productId: id,
            status: { $in: ['RESERVED', 'COMMITTED'] },
          })
          .session(session)
          .exec();
        if (hasActiveReservation) {
          throw new ProductHasActiveReservationsError();
        }

        const result = await this.productModel
          .deleteOne(
            { _id: id, reservedStock: { $in: [0, null] } },
            { session },
          )
          .exec();
        deleted = result.deletedCount === 1;

        if (deleted) {
          await this.enqueueSearchSync(id, session);
        }
      });

      return deleted;
    } finally {
      await session.endSession();
    }
  }

  private async enqueueSearchSync(
    productId: string,
    session: ClientSession,
  ): Promise<void> {
    await this.searchIndexOutboxModel
      .updateOne(
        { productId },
        {
          $set: {
            status: SearchIndexOutboxStatus.PENDING,
            attempts: 0,
            nextAttemptAt: new Date(),
            lockedAt: null,
            lastError: null,
          },
          $inc: { generation: 1 },
          $setOnInsert: { productId },
        },
        { upsert: true, session },
      )
      .exec();
  }

  private toDomain(document: ProductDocument): Product {
    return new Product({
      id: document._id.toString(),
      name: document.name,
      description: document.description,
      price: document.price,
      category: document.category,
      images: document.images,
      stock: document.stock,
      active: document.active,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    });
  }
}
