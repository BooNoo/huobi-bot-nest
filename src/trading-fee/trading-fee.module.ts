import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TradingFeeService } from 'src/trading-fee/trading-fee.service';
import { TradingFeeController } from 'src/trading-fee/trading-fee.controller';
import { TradingFee } from 'src/entities/trading-fee.entity';
import { HuobiModule } from 'src/huobi/huobi.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([TradingFee]),
    HuobiModule
],
  controllers: [TradingFeeController],
  providers: [TradingFeeService],
  exports: [TradingFeeService],
})
export class TradingFeeModule {}