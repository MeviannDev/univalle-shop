import type { Tag } from '../../domain/tag.js';
import type { TagRepository } from '../ports/tag.repository.js';

export class ListTagsUseCase {
  constructor(private readonly tags: TagRepository) {}

  execute(): Promise<Tag[]> {
    return this.tags.findAll();
  }
}
