import { Product, type CreateProductData } from '../../domain/product.js';
import type { ProductRepository } from '../ports/product.repository.js';

export class CreateProductUseCase {
  constructor(private readonly products: ProductRepository) {}

  execute(data: CreateProductData) {
    const product = new Product({
      name: data.name,
      description: data.description,
      price: data.price,
      category: data.category,
      images: data.images,
      stock: data.stock,
      active: data.active,
    });
    return this.products.create({
      name: product.name,
      description: product.description,
      price: product.price,
      category: product.category,
      images: product.images,
      stock: product.stock,
      active: product.active,
    });
  }
}
