import { TagNotFoundError } from '../../domain/tag.js';
import type { TagRepository } from '../ports/tag.repository.js';

export class DeleteTagUseCase {
  constructor(private readonly tags: TagRepository) {}

  async execute(id: string): Promise<void> {
    const deleted = await this.tags.delete(id);
    if (!deleted) {
      throw new TagNotFoundError(id);
    }
  }
}
