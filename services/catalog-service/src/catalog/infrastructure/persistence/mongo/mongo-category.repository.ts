import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { CategoryRepository } from '../../../application/ports/category.repository.js';
import { ProductSchema, type ProductDocument } from './product.schema.js';
import { CategorySchema, type CategoryDocument } from './category.schema.js';

@Injectable()
export class MongoCategoryRepository implements CategoryRepository {
  constructor(
    @InjectModel(CategorySchema.name)
    private readonly categoryModel: Model<CategoryDocument>,
    @InjectModel(ProductSchema.name)
    private readonly productModel: Model<ProductDocument>,
  ) {}

  async findAll(): Promise<string[]> {
    const [categoryDocuments, productCategories] = await Promise.all([
      this.categoryModel.find().sort({ name: 1 }).lean().exec(),
      this.productModel.distinct('category').exec(),
    ]);
    return Array.from(
      new Set([
        ...categoryDocuments.map((category) => category.name),
        ...(productCategories as string[]),
      ]),
    ).sort((left, right) => left.localeCompare(right, 'es'));
  }

  async create(name: string): Promise<boolean> {
    const [categoryExists, productExists] = await Promise.all([
      this.categoryModel.exists({ name }).exec(),
      this.productModel.exists({ category: name }).exec(),
    ]);
    if (categoryExists || productExists) {
      return false;
    }

    const result = await this.categoryModel.updateOne(
      { name },
      { $setOnInsert: { name } },
      { upsert: true },
    );
    return result.upsertedCount === 1;
  }

  async delete(
    name: string,
  ): Promise<'deleted' | 'not-found' | 'in-use'> {
    const productExists = await this.productModel.exists({ category: name }).exec();
    if (productExists) {
      return 'in-use';
    }

    const result = await this.categoryModel.deleteOne({ name }).exec();
    return result.deletedCount === 1 ? 'deleted' : 'not-found';
  }
}
