import type { TagRepository } from '../ports/tag.repository.js';

export class ResetTagsUseCase {
  constructor(private readonly tags: TagRepository) {}

  execute(): Promise<void> {
    return this.tags.reset();
  }
}
