import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type CategoryDocument = HydratedDocument<CategorySchema>;

@Schema({ timestamps: true, collection: 'categories' })
export class CategorySchema {
  @Prop({ required: true, unique: true, trim: true })
  name!: string;
}

export const CategoryMongoSchema = SchemaFactory.createForClass(CategorySchema);
