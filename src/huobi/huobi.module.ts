import { Module } from '@nestjs/common';
import { HuobiService } from './huobi.service';
import { ConfigModule } from '@nestjs/config';
import { HuobiController } from './huobi.controller';
import { HuobiApiService } from 'src/core/services/huobi-api.service';

@Module({
  imports: [
    ConfigModule
],
  providers: [
    HuobiService,
    HuobiApiService
],
  exports: [
    HuobiService,
    HuobiApiService
],
  controllers: [HuobiController],
})
export class HuobiModule {}
