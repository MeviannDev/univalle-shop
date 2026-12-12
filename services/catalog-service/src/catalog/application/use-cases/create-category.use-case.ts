import {
  CategoryAlreadyExistsError,
  createCategoryName,
} from '../../domain/category.js';
import type { CategoryRepository } from '../ports/category.repository.js';

export class CreateCategoryUseCase {
  constructor(private readonly categories: CategoryRepository) {}

  async execute(name: string): Promise<{ name: string }> {
    const category = createCategoryName(name);
    const created = await this.categories.create(category);
    if (!created) {
      throw new CategoryAlreadyExistsError(category);
    }
    return { name: category };
  }
}
