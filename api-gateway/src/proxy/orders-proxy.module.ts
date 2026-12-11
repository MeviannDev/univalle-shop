import { Module } from '@nestjs/common';
import { ConfigModule } from '../config/config.module.js';
import { OrdersProxyController } from './orders-proxy.controller.js';
import { ProxyTransportModule } from './proxy-transport.module.js';

@Module({
  imports: [ConfigModule, ProxyTransportModule],
  controllers: [OrdersProxyController],
})
export class OrdersProxyModule {}
