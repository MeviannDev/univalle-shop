import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import type { Connection, Model } from 'mongoose';
import type { TagRepository } from '../../../application/ports/tag.repository.js';
import { Tag, TagAlreadyExistsError } from '../../../domain/tag.js';
import { ProductSchema, type ProductDocument } from './product.schema.js';
import { TagSchema, type TagDocument } from './tag.schema.js';

@Injectable()
export class MongoTagRepository implements TagRepository {
  constructor(
    @InjectModel(TagSchema.name)
    private readonly tagModel: Model<TagDocument>,
    @InjectModel(ProductSchema.name)
    private readonly productModel: Model<ProductDocument>,
    @InjectConnection()
    private readonly connection: Connection,
  ) {}

  async create(name: string): Promise<Tag> {
    const slug = this.toSlug(name);
    try {
      const document = await this.tagModel.create({ name, slug });
      return this.toDomain(document);
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw new TagAlreadyExistsError(name);
      }
      throw error;
    }
  }

  async findAll(): Promise<Tag[]> {
    const documents = await this.tagModel.find().sort({ name: 1 }).exec();
    return documents.map((document) => this.toDomain(document));
  }

  async findByName(name: string): Promise<Tag | null> {
    const document = await this.tagModel.findOne({ name }).exec();
    return document ? this.toDomain(document) : null;
  }

  async findByIds(ids: string[]): Promise<Tag[]> {
    if (ids.length === 0) {
      return this.findAll();
    }
    const documents = await this.tagModel.find({ _id: { $in: ids } }).exec();
    return documents.map((document) => this.toDomain(document));
  }

  async delete(id: string): Promise<boolean> {
    const session = await this.connection.startSession();
    let deleted = false;

    try {
      await session.withTransaction(async () => {
        const document = await this.tagModel.findByIdAndDelete(id, { session });
        deleted = Boolean(document);
        if (document) {
          await this.productModel
            .updateMany(
              { tags: document._id.toString() },
              { $pull: { tags: document._id.toString() } },
              { session },
            )
            .exec();
        }
      });
      return deleted;
    } finally {
      await session.endSession();
    }
  }

  async reset(): Promise<void> {
    const session = await this.connection.startSession();
    try {
      await session.withTransaction(async () => {
        await this.tagModel.deleteMany({}, { session }).exec();
        await this.productModel
          .updateMany({}, { $set: { tags: [] } }, { session })
          .exec();
      });
    } finally {
      await session.endSession();
    }
  }

  private toSlug(name: string): string {
    return name
      .toLocaleLowerCase('es')
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-/g, '')
      .replace(/-$/g, '');
  }

  private isDuplicateKeyError(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 11000
    );
  }

  private toDomain(document: TagDocument): Tag {
    return new Tag({
      id: document._id.toString(),
      name: document.name,
      slug: document.slug,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
    });
  }
}
