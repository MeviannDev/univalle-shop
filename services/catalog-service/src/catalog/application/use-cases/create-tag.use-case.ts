import {
  Tag,
  TagAlreadyExistsError,
  normalizeTagName,
} from '../../domain/tag.js';
import type { TagRepository } from '../ports/tag.repository.js';

export class CreateTagUseCase {
  constructor(private readonly tags: TagRepository) {}

  async execute(name: string): Promise<Tag> {
    const normalizedName = normalizeTagName(name);
    const existing = await this.tags.findByName(normalizedName);
    if (existing) {
      throw new TagAlreadyExistsError(normalizedName);
    }
    return this.tags.create(normalizedName);
  }
}
