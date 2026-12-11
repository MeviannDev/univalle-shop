import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module.js';
import { runtimeConfig } from './config/runtime-config.js';

async function bootstrap() {
  const app = await NestFactory.create(
    AppModule,
    runtimeConfig.observe ? { instrument: ObserveInstrument } : {},
  );
  await app.listen(runtimeConfig.port);
}
await bootstrap();
