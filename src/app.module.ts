import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HuobiModule } from './huobi/huobi.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { TradingModule } from './trading/trading.module';
import { TradingFeeModule } from './trading-fee/trading-fee.module';
import { ClientsModule, Transport } from '@nestjs/microservices';

@Module({
  imports: [
    TypeOrmModule.forRoot({
        type: 'sqlite',
        database: 'fake_trading.db',
        autoLoadEntities: true, // Автоматически загружает сущности
        synchronize: true,     // Автоматически синхронизирует таблицы (только для разработки)
    }),
    ConfigModule.forRoot({
      isGlobal: true, // Делает ConfigModule доступным во всем приложении
    }),
    ScheduleModule.forRoot(),
    HuobiModule,
    TradingModule,
    TradingFeeModule
  ],

  providers: [],
  exports: [],
})
export class AppModule {}
