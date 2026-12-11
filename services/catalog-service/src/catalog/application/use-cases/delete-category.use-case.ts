import {
  CategoryInUseError,
  CategoryNotFoundError,
  createCategoryName,
} from '../../domain/category.js';
import type { CategoryRepository } from '../ports/category.repository.js';

export class DeleteCategoryUseCase {
  constructor(private readonly categories: CategoryRepository) {}

  async execute(name: string): Promise<void> {
    const category = createCategoryName(name);
    const result = await this.categories.delete(category);
    if (result === 'not-found') {
      throw new CategoryNotFoundError(category);
    }
    if (result === 'in-use') {
      throw new CategoryInUseError(category);
    }
  }
}
