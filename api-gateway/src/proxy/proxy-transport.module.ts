import { Module } from '@nestjs/common';
import { ProxyTransportService } from './proxy-transport.service.js';

@Module({
  providers: [ProxyTransportService],
  exports: [ProxyTransportService],
})
export class ProxyTransportModule {}
