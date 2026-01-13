import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccountModule } from 'src/account/account.module';
import { PortfolioLog } from 'src/entities/portfolio_log.entity';
import { HuobiModule } from 'src/huobi/huobi.module';
import { TradingService } from 'src/trading/trading.service';

@Module({
    imports: [
        TypeOrmModule.forFeature([PortfolioLog]),
        HuobiModule,
        AccountModule
    ],
    providers: [TradingService],
})
export class TradingModule { }