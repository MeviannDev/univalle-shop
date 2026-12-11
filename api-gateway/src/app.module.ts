import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { runtimeConfig } from './config/runtime-config.js';
import { HealthModule } from './health/health.module.js';
import { CatalogSearchProxyModule } from './proxy/catalog-search-proxy.module.js';
import { OrdersProxyModule } from './proxy/orders-proxy.module.js';
import { RecommendationsProxyModule } from './proxy/recommendations-proxy.module.js';
import { UsersProxyModule } from './proxy/users-proxy.module.js';

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    HealthModule,
    CatalogSearchProxyModule,
    OrdersProxyModule,
    RecommendationsProxyModule,
    UsersProxyModule,
    ...(runtimeConfig.observe
      ? [
          ObserveModule.forRoot({
            ...runtimeConfig.observe,
            serviceId: 'api-gateway',
          }),
        ]
      : []),
  ],
})
export class AppModule {}
