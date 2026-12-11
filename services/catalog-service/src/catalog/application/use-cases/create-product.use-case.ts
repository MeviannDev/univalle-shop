import { Product, type CreateProductData } from '../../domain/product.js';
import type { ProductRepository } from '../ports/product.repository.js';
import type { TagRepository } from '../ports/tag.repository.js';
import { TagNotFoundError } from '../../domain/tag.js';

export class CreateProductUseCase {
  constructor(
    private readonly products: ProductRepository,
    private readonly tags?: TagRepository,
  ) {}

  async execute(data: CreateProductData) {
    await this.validateTags(data.tags);
    const product = new Product({
      name: data.name,
      description: data.description,
      price: data.price,
      category: data.category,
      tags: data.tags ?? [],
      images: data.images,
      stock: data.stock,
      active: data.active,
    });
    return this.products.create({
      name: product.name,
      description: product.description,
      price: product.price,
      category: product.category,
      tags: product.tags,
      images: product.images,
      stock: product.stock,
      active: product.active,
    });
  }

  private async validateTags(ids?: string[]): Promise<void> {
    if (!ids?.length || !this.tags) return;
    const tags = await this.tags.findByIds(ids);
    const foundIds = new Set(tags.map((tag) => tag.id));
    const missingId = ids.find((id) => !foundIds.has(id));
    if (missingId) {
      throw new TagNotFoundError(missingId);
    }
  }
}
