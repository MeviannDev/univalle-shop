import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import type { HydratedDocument } from 'mongoose';

export enum SearchIndexOutboxStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  DONE = 'DONE',
}

@Schema({
  collection: 'search_index_outbox',
  timestamps: true,
  versionKey: false,
})
export class SearchIndexOutboxSchema {
  @Prop({ required: true, type: String })
  productId!: string;

  @Prop({
    required: true,
    enum: Object.values(SearchIndexOutboxStatus),
    default: SearchIndexOutboxStatus.PENDING,
    type: String,
  })
  status!: SearchIndexOutboxStatus;

  @Prop({ required: true, default: 0, min: 0, type: Number })
  generation!: number;

  @Prop({ required: true, default: 0, min: 0, type: Number })
  attempts!: number;

  @Prop({ required: true, default: Date.now, type: Date })
  nextAttemptAt!: Date;

  @Prop({ default: null, type: Date })
  lockedAt!: Date | null;

  @Prop({ default: null, type: String })
  lastError!: string | null;

  createdAt!: Date;
  updatedAt!: Date;
}

export type SearchIndexOutboxDocument =
  HydratedDocument<SearchIndexOutboxSchema>;

export const SearchIndexOutboxMongoSchema = SchemaFactory.createForClass(
  SearchIndexOutboxSchema,
);

SearchIndexOutboxMongoSchema.index({ productId: 1 }, { unique: true });
SearchIndexOutboxMongoSchema.index({
  status: 1,
  nextAttemptAt: 1,
  createdAt: 1,
});
