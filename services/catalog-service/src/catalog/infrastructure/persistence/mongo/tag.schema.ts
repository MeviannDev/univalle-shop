import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type TagDocument = HydratedDocument<TagSchema>;

@Schema({ timestamps: true, collection: 'tags' })
export class TagSchema {
  @Prop({ required: true, trim: true })
  name!: string;

  @Prop({ required: true, unique: true, index: true })
  slug!: string;

  createdAt!: Date;
  updatedAt!: Date;
}

export const TagMongoSchema = SchemaFactory.createForClass(TagSchema);
