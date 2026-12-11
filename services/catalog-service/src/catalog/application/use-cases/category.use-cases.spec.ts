import { describe, expect, it, vi } from 'vitest';
import {
  CategoryAlreadyExistsError,
  CategoryInUseError,
  CategoryNotFoundError,
} from '../../domain/category.js';
import type { CategoryRepository } from '../ports/category.repository.js';
import { CreateCategoryUseCase } from './create-category.use-case.js';
import { DeleteCategoryUseCase } from './delete-category.use-case.js';

function createRepository(
  overrides: Partial<CategoryRepository> = {},
): CategoryRepository {
  return {
    findAll: vi.fn(),
    create: vi.fn().mockResolvedValue(true),
    delete: vi.fn().mockResolvedValue('deleted'),
    ...overrides,
  };
}

describe('category use cases', () => {
  it('normalizes a category before creating it', async () => {
    const create = vi.fn().mockResolvedValue(true);
    const categories = createRepository({ create });

    await expect(
      new CreateCategoryUseCase(categories).execute('  Tecnología   y Libros '),
    ).resolves.toEqual({ name: 'tecnología y libros' });
    expect(create).toHaveBeenCalledWith('tecnología y libros');
  });

  it('rejects an existing category', async () => {
    const categories = createRepository({
      create: vi.fn().mockResolvedValue(false),
    });

    await expect(
      new CreateCategoryUseCase(categories).execute('Tecnología'),
    ).rejects.toBeInstanceOf(CategoryAlreadyExistsError);
  });

  it('rejects deleting a category associated with products', async () => {
    const categories = createRepository({
      delete: vi.fn().mockResolvedValue('in-use'),
    });

    await expect(
      new DeleteCategoryUseCase(categories).execute('Tecnología'),
    ).rejects.toBeInstanceOf(CategoryInUseError);
  });

  it('rejects deleting a category that does not exist', async () => {
    const categories = createRepository({
      delete: vi.fn().mockResolvedValue('not-found'),
    });

    await expect(
      new DeleteCategoryUseCase(categories).execute('Tecnología'),
    ).rejects.toBeInstanceOf(CategoryNotFoundError);
  });
});
