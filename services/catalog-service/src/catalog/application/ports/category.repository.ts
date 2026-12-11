export const CATEGORY_REPOSITORY = Symbol('CATEGORY_REPOSITORY');

export interface CategoryRepository {
  findAll(): Promise<string[]>;
  create(name: string): Promise<boolean>;
  delete(name: string): Promise<'deleted' | 'not-found' | 'in-use'>;
}
