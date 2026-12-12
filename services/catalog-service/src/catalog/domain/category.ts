import { normalizeCategory } from './product.js';

export class InvalidCategoryError extends Error {
  constructor(message: string) {
    super(message);
    this.name = InvalidCategoryError.name;
  }
}

export class CategoryAlreadyExistsError extends Error {
  constructor(category: string) {
    super(`La etiqueta "${category}" ya existe.`);
    this.name = CategoryAlreadyExistsError.name;
  }
}

export class CategoryNotFoundError extends Error {
  constructor(category: string) {
    super(`No se encontró la etiqueta "${category}".`);
    this.name = CategoryNotFoundError.name;
  }
}

export class CategoryInUseError extends Error {
  constructor(category: string) {
    super(
      `No se puede eliminar la etiqueta "${category}" porque está asociada a productos.`,
    );
    this.name = CategoryInUseError.name;
  }
}

export function createCategoryName(value: string): string {
  const category = normalizeCategory(value);
  if (!category) {
    throw new InvalidCategoryError('El nombre de la etiqueta es obligatorio.');
  }
  if (category.length > 80) {
    throw new InvalidCategoryError(
      'El nombre de la etiqueta no puede superar 80 caracteres.',
    );
  }
  return category;
}
