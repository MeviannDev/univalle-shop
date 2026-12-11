import { Module } from '@nestjs/common';
import { ConfigModule } from '../config/config.module.js';
import { ProxyTransportModule } from './proxy-transport.module.js';
import { UsersProxyController } from './users-proxy.controller.js';

@Module({
  imports: [ConfigModule, ProxyTransportModule],
  controllers: [UsersProxyController],
})
export class UsersProxyModule {}
