import {
  Product,
  ProductNotFoundError,
  type UpdateProductData,
} from '../../domain/product.js';
import type { ProductRepository } from '../ports/product.repository.js';
import type { TagRepository } from '../ports/tag.repository.js';
import { TagNotFoundError } from '../../domain/tag.js';

export class UpdateProductUseCase {
  constructor(
    private readonly products: ProductRepository,
    private readonly tags?: TagRepository,
  ) {}

  async execute(id: string, data: UpdateProductData) {
    const currentProduct = await this.products.findById(id);
    if (!currentProduct) {
      throw new ProductNotFoundError(id);
    }
    await this.validateTags(data.tags);

    const updatedProduct = new Product({
      id: currentProduct.id,
      name: data.name ?? currentProduct.name,
      description: data.description ?? currentProduct.description,
      price: data.price ?? currentProduct.price,
      category: data.category ?? currentProduct.category,
      tags: data.tags ?? currentProduct.tags,
      images: data.images ?? currentProduct.images,
      stock: data.stock ?? currentProduct.stock,
      active: data.active ?? currentProduct.active,
      createdAt: currentProduct.createdAt,
      updatedAt: currentProduct.updatedAt,
    });
    const product = await this.products.update(id, {
      name: updatedProduct.name,
      description: updatedProduct.description,
      price: updatedProduct.price,
      category: updatedProduct.category,
      tags: updatedProduct.tags,
      images: updatedProduct.images,
      stock: updatedProduct.stock,
      active: updatedProduct.active,
    });
    if (!product) {
      throw new ProductNotFoundError(id);
    }
    return product;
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
