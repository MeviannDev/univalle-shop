import { Module } from '@nestjs/common';
import { APP_CONFIG } from './app-config.js';
import { runtimeConfig } from './runtime-config.js';

@Module({
  providers: [
    {
      provide: APP_CONFIG,
      useValue: runtimeConfig,
    },
  ],
  exports: [APP_CONFIG],
})
export class ConfigModule {}
