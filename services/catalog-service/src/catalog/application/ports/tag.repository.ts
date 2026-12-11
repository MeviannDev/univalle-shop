import type { Tag } from '../../domain/tag.js';

export const TAG_REPOSITORY = Symbol('TAG_REPOSITORY');

export interface TagRepository {
  create(name: string): Promise<Tag>;
  findAll(): Promise<Tag[]>;
  findByName(name: string): Promise<Tag | null>;
  findByIds(ids: string[]): Promise<Tag[]>;
  delete(id: string): Promise<boolean>;
  reset(): Promise<void>;
}
