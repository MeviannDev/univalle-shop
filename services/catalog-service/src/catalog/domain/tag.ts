export interface TagProps {
  id?: string;
  name: string;
  slug: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export class InvalidTagError extends Error {
  constructor(message: string) {
    super(message);
    this.name = InvalidTagError.name;
  }
}

export class TagNotFoundError extends Error {
  constructor(id: string) {
    super(`No se encontró la etiqueta con id "${id}".`);
    this.name = TagNotFoundError.name;
  }
}

export class TagAlreadyExistsError extends Error {
  constructor(name: string) {
    super(`Ya existe una etiqueta con el nombre "${name}".`);
    this.name = TagAlreadyExistsError.name;
  }
}

export function normalizeTagName(name: string): string {
  return name.trim().replace(/\s+/g, ' ').toLocaleLowerCase('es');
}

export class Tag {
  readonly id?: string;
  readonly name: string;
  readonly slug: string;
  readonly createdAt?: Date;
  readonly updatedAt?: Date;

  constructor(props: TagProps) {
    const name = normalizeTagName(props.name);
    if (!name) {
      throw new InvalidTagError('El nombre de la etiqueta es obligatorio.');
    }

    this.id = props.id;
    this.name = name;
    this.slug = props.slug;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
  }
}
