import { Injectable } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { HuobiService } from 'src/huobi/huobi.service';
import { FakeAccountService } from 'src/account/fake-account.service';
import { PortfolioLog } from 'src/entities/portfolio_log.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { AccountService } from 'src/account/account.service';

@Injectable()
export class TradingService {
    constructor(
        private readonly huobiService: HuobiService,
        private readonly fakeAccountService: FakeAccountService,
        private readonly accountService: AccountService,
        @InjectRepository(PortfolioLog)
        private readonly portfolioLogRepository: Repository<PortfolioLog>,
    ) {}

    /**
     * Анализ рынка и выполнение псевдоторговли для указанной пары.
     * @param symbol Торговая пара, например, "btcusdt" или "tonusdt".
     * @param period Интервал времени для анализа, например, "1hour".
     * @param amount Количество для сделки.
     */
    async trade(symbol: string, period: string, amount: number): Promise<void> {
        const signal = await this.huobiService.analyzeMarket(symbol, period);
        const marketData = await this.huobiService.getMarketData(symbol);
        const price = marketData.tick.close;

        if (signal === 'buy') {
            console.log(`Signal for ${symbol}: BUY at price ${price}`);
            try {
                const result = await this.fakeAccountService.fakeTrade('buy', symbol, amount, price, 'market');
                if (result.success) {
                    console.log(`BUY executed successfully. Fee: ${result.fee}, Total cost: ${result.totalCost}`);
                } else {
                    console.error(`Failed to execute BUY for ${symbol}: ${result.errorMessage}`);
                }
            } catch (error) {
                console.error(`Failed to execute BUY for ${symbol}: ${error.message}`);
            }
        } else if (signal === 'sell') {
            console.log(`Signal for ${symbol}: SELL at price ${price}`);
            try {
                const result = await this.fakeAccountService.fakeTrade('sell', symbol, amount, price, 'market');
                if (result.success) {
                    console.log(`SELL executed successfully. Fee: ${result.fee}, Total received: ${result.totalCost}`);
                } else {
                    console.error(`Failed to execute SELL for ${symbol}: ${result.errorMessage}`);
                }
            } catch (error) {
                console.error(`Failed to execute SELL for ${symbol}: ${error.message}`);
            }
        } else {
            console.log(`Signal for ${symbol}: HOLD`);
        }
    }

    /**
     * Cron Job: Запуск анализа рынка и торговли каждые 1 минут.
     */
    @Cron('0 */1 * * * *')
    async runScheduledTrades(): Promise<void> {
        console.log('Running scheduled trades at:', new Date());

        // Параметры торговли
        const btcusdtAmount = 0.0001;
        const tonusdtAmount = 1;
        const trumpusdtAmount = 1;
        const period = '1min';

        // Торговля для BTC/USDT
        await this.trade('btcusdt', period, btcusdtAmount);

        // Торговля для TON/USDT
        await this.trade('tonusdt', period, tonusdtAmount);

        // Торговля для TRUMP/USDT
        await this.trade('trumpusdt', period, trumpusdtAmount);

        // Логируем данные
        await this.logPortfolioValue()
    }

    /**
     * Логирование текущей стоимости портфеля в USDT.
     */
    async logPortfolioValue(): Promise<void> {
        const portfolio = await this.fakeAccountService.calculatePortfolioValue();
        const totalUsdtValue = portfolio.total_usdt_value;

        await this.portfolioLogRepository.insert({
            timestamp: new Date().toISOString(), // Конвертируем в ISO 8601
            total_usdt_value: totalUsdtValue,
        });

        console.log(`Logged portfolio value: ${totalUsdtValue} USDT.`);
    }
}
