import { Module, OnModuleInit } from '@nestjs/common';
import { FakeAccountService } from './fake-account.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FakeAccount } from 'src/entities/fake-account.entity';
import { TradeLog } from 'src/entities/trade-log.entity';
import { HuobiModule } from 'src/huobi/huobi.module';
import { AccountService } from './account.service';
import { AccountController } from './account.controller';
import { PortfolioLog } from 'src/entities/portfolio_log.entity';
import { TradingFeeModule } from '../trading-fee/trading-fee.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([FakeAccount, TradeLog, PortfolioLog]),
        HuobiModule,
        TradingFeeModule
    ],
    providers: [FakeAccountService, AccountService],
    exports: [FakeAccountService, AccountService],
    controllers: [AccountController]
})
export class AccountModule implements OnModuleInit {
    constructor(private readonly fakeAccountService: FakeAccountService) {}

    async onModuleInit(): Promise<void> {
        console.log('AccountModule initialized.');
        await this.fakeAccountService.initializeAccount();
        // // Тестирование сделок
        // await fakeAccountService.testFakeTrades();
        // Сбрасываем базу данных
        // await this.fakeAccountService.resetDatabase();
    }
}
