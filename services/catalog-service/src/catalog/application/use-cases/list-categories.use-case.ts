import type { CategoryRepository } from '../ports/category.repository.js';

export class ListCategoriesUseCase {
  constructor(private readonly categories: CategoryRepository) {}

  execute(): Promise<string[]> {
    return this.categories.findAll();
  }
}
