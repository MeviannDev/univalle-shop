import { Module } from '@nestjs/common';
import { ConfigModule } from '../config/config.module.js';
import { ProxyTransportModule } from './proxy-transport.module.js';
import { RecommendationsProxyController } from './recommendations-proxy.controller.js';

@Module({
  imports: [ConfigModule, ProxyTransportModule],
  controllers: [RecommendationsProxyController],
})
export class RecommendationsProxyModule {}
