import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { normalizeCategory } from '../../../domain/product.js';
import type { ProductDocument } from './product.schema.js';
import { ProductSchema } from './product.schema.js';
import {
  SearchIndexOutboxSchema,
  SearchIndexOutboxStatus,
  type SearchIndexOutboxDocument,
} from './search-index-outbox.schema.js';

const POLL_INTERVAL_MS = 1000;
const LOCK_TIMEOUT_MS = 30_000;
const MAX_RETRY_DELAY_MS = 5 * 60_000;

@Injectable()
export class SearchIndexOutboxWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SearchIndexOutboxWorker.name);
  private readonly searchServiceUrl = this.loadSearchServiceUrl();
  private poller: NodeJS.Timeout | undefined;
  private processing = false;

  constructor(
    @InjectModel(ProductSchema.name)
    private readonly products: Model<ProductDocument>,
    @InjectModel(SearchIndexOutboxSchema.name)
    private readonly outbox: Model<SearchIndexOutboxDocument>,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.enqueueProductsMissingFromOutbox();
    await this.processPendingOnce();

    this.poller = setInterval(() => {
      void this.processPendingOnce();
    }, POLL_INTERVAL_MS);
    this.poller.unref();
  }

  onModuleDestroy(): void {
    if (this.poller) {
      clearInterval(this.poller);
    }
  }

  async processPendingOnce(): Promise<void> {
    if (this.processing) {
      return;
    }

    this.processing = true;
    let event: SearchIndexOutboxDocument | null = null;
    try {
      const now = new Date();
      event = await this.outbox
        .findOneAndUpdate(
          {
            $or: [
              {
                status: SearchIndexOutboxStatus.PENDING,
                nextAttemptAt: { $lte: now },
              },
              {
                status: SearchIndexOutboxStatus.PROCESSING,
                lockedAt: { $lte: new Date(now.getTime() - LOCK_TIMEOUT_MS) },
              },
            ],
          },
          {
            $set: {
              status: SearchIndexOutboxStatus.PROCESSING,
              lockedAt: now,
            },
            $inc: { attempts: 1 },
          },
          {
            sort: { nextAttemptAt: 1, createdAt: 1 },
            returnDocument: 'after',
          },
        )
        .exec();

      if (!event) {
        return;
      }

      await this.synchronizeProduct(event.productId);
      await this.outbox
        .updateOne(
          {
            _id: event._id,
            generation: event.generation,
            status: SearchIndexOutboxStatus.PROCESSING,
          },
          {
            $set: {
              status: SearchIndexOutboxStatus.DONE,
              lockedAt: null,
              lastError: null,
            },
          },
        )
        .exec();
    } catch (error) {
      const message = this.errorMessage(error);
      if (event) {
        await this.scheduleRetry(event, message);
      } else {
        this.logger.error(
          `Could not claim a search-index outbox event: ${message}`,
          error instanceof Error ? error.stack : undefined,
        );
      }
    } finally {
      this.processing = false;
    }
  }

  private async enqueueProductsMissingFromOutbox(): Promise<void> {
    const cursor = this.products.find({}, { _id: 1 }).lean().cursor();

    for await (const product of cursor) {
      const productId = product._id.toString();
      await this.outbox
        .updateOne(
          { productId },
          {
            $setOnInsert: {
              productId,
              status: SearchIndexOutboxStatus.PENDING,
              generation: 1,
              attempts: 0,
              nextAttemptAt: new Date(),
              lockedAt: null,
              lastError: null,
            },
          },
          { upsert: true },
        )
        .exec();
    }
  }

  private async synchronizeProduct(productId: string): Promise<void> {
    const product = await this.products.findById(productId).lean().exec();
    const url = new URL(
      `/internal/search/products/${encodeURIComponent(productId)}`,
      this.searchServiceUrl,
    );
    const response = await fetch(url, product
      ? {
          method: 'PUT',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            name: product.name,
            description: product.description,
            category: normalizeCategory(product.category),
            price: product.price,
            ...(product.images[0] ? { imageUrl: product.images[0] } : {}),
            isActive: product.active,
          }),
          signal: AbortSignal.timeout(10_000),
        }
      : {
          method: 'DELETE',
          signal: AbortSignal.timeout(10_000),
        });

    if (!response.ok) {
      const details = await response.text();
      throw new Error(
        `Search service responded ${response.status}${details ? `: ${details}` : ''}`,
      );
    }
  }

  private async scheduleRetry(
    event: SearchIndexOutboxDocument,
    message: string,
  ): Promise<void> {
    const exponent = Math.min(Math.max(event.attempts - 1, 0), 16);
    const delay = Math.min(1000 * 2 ** exponent, MAX_RETRY_DELAY_MS);

    try {
      await this.outbox
        .updateOne(
          {
            _id: event._id,
            generation: event.generation,
            status: SearchIndexOutboxStatus.PROCESSING,
          },
          {
            $set: {
              status: SearchIndexOutboxStatus.PENDING,
              nextAttemptAt: new Date(Date.now() + delay),
              lockedAt: null,
              lastError: message.slice(0, 2000),
            },
          },
        )
        .exec();
      this.logger.warn(
        `Search index update for product ${event.productId} failed; retry scheduled: ${message}`,
      );
    } catch (retryError) {
      this.logger.error(
        `Could not schedule search-index retry for product ${event.productId}: ${this.errorMessage(retryError)}`,
        retryError instanceof Error ? retryError.stack : undefined,
      );
    }
  }

  private loadSearchServiceUrl(): URL {
    const url = new URL(
      process.env.SEARCH_SERVICE_URL ?? 'http://localhost:3007',
    );
    if (!['http:', 'https:'].includes(url.protocol)) {
      throw new Error('SEARCH_SERVICE_URL must use HTTP or HTTPS.');
    }
    return url;
  }

  private errorMessage(error: unknown): string {
    return error instanceof Error ? error.message : String(error);
  }
}
