import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FakeAccount } from 'src/entities/fake-account.entity';
import { TradeLog } from 'src/entities/trade-log.entity';
import { HuobiService } from 'src/huobi/huobi.service';
import { PortfolioLog } from 'src/entities/portfolio_log.entity';

@Injectable()
export class FakeAccountService {
    constructor(
        @InjectRepository(FakeAccount)
        private readonly fakeAccountRepository: Repository<FakeAccount>,
        @InjectRepository(TradeLog)
        private readonly tradeLogRepository: Repository<TradeLog>,
        @InjectRepository(PortfolioLog)
        private readonly portfolioLogRepository: Repository<PortfolioLog>,
        private readonly huobiService: HuobiService,
    ) { }

    async initializeAccount(): Promise<void> {
        const account = await this.fakeAccountRepository.findOne({ where: { id: 1 } });
        if (!account) {
            const newAccount = this.fakeAccountRepository.create({
                id: 1,
                balance_usdt: 1000,
                balance_btc: 0,
                balance_ton: 100,
                usdt_limit: 100, // Инициализация лимита
            });
            await this.fakeAccountRepository.save(newAccount);
            console.log('Fake account initialized with default values.');
        } else {
            console.log('Fake account already exists.');
        }
    }

    /**
     * Выполнение псевдоторговли для любой валютной пары.
     * @param type Тип сделки: "buy" или "sell".
     * @param symbol Символ валютной пары, например, "btcusdt" или "tonusdt".
     * @param amount Количество актива для сделки.
     * @param price Рыночная цена актива.
     */
    async fakeTrade(type: string, symbol: string, amount: number, price: number): Promise<void> {
        const account = await this.fakeAccountRepository.findOne({ where: { id: 1 } });

        if (!account) {
            throw new Error('Fake account not initialized.');
        }

        const cost = amount * price;

        if (type === 'buy') {
            if (account.usdt_limit >= cost && account.balance_usdt >= cost) {
                account.balance_usdt -= cost;
                account.usdt_limit -= cost;

                if (symbol === 'btcusdt') {
                    account.balance_btc += amount;
                } else if (symbol === 'tonusdt') {
                    account.balance_ton += amount;
                } else if (symbol === 'trumpusdt') { // Добавляем поддержку TRUMP/USDT
                    account.balance_trump += amount; // Предполагается, что balance_trump есть в таблице
                } else {
                    throw new Error(`Unsupported trading pair: ${symbol}`);
                }

                console.log(`Bought ${amount} ${symbol} for ${cost} USDT.`);
            } else {
                throw new Error('Not enough USDT balance or limit for purchase.');
            }
        } else if (type === 'sell') {
            if (symbol === 'btcusdt' && account.balance_btc >= amount) {
                account.balance_btc -= amount;
                account.balance_usdt += cost;
                account.usdt_limit += cost;
            } else if (symbol === 'tonusdt' && account.balance_ton >= amount) {
                account.balance_ton -= amount;
                account.balance_usdt += cost;
                account.usdt_limit += cost;
            } else if (symbol === 'trumpusdt' && account.balance_trump >= amount) { // Для TRUMP/USDT
                account.balance_trump -= amount; // Списываем количество
                account.balance_usdt += cost;   // Добавляем в USDT
                account.usdt_limit += cost;
            } else {
                throw new Error(`Not enough balance for sale or unsupported trading pair: ${symbol}`);
            }

            if (account.usdt_limit > 100) {
                account.usdt_limit = 100; // Лимит не может превышать 100
            }

            console.log(`Sold ${amount} ${symbol} for ${cost} USDT.`);
        }

        // Сохраняем изменения в балансе
        await this.fakeAccountRepository.save(account);

        // Логируем сделку
        await this.tradeLogRepository.insert({
            symbol,
            type,
            price,
            amount,
            timestamp: new Date(),
        });
    }

    /**
     * Сбрасывает состояние базы данных.
     * Удаляет все записи из таблиц и создаёт начальный баланс.
     */
    async resetDatabase(): Promise<void> {
        console.log('Resetting database...');

        // Удаляем все записи из таблиц
        await this.tradeLogRepository.clear();
        await this.fakeAccountRepository.clear();
        await this.portfolioLogRepository.clear();

        // Создаём начальный баланс
        await this.fakeAccountRepository.save({
            id: 1,
            balance_usdt: 150,
            balance_btc: 0.00164,
            balance_ton: 570,
            balance_trump: 10,
            usdt_limit: 100, // Инициализация лимита
        });

        console.log('Database has been reset to initial state.');
    }

    /**
     * Калькуляция текущего состояния кошелька на основе рыночной цены.
     */
    async calculatePortfolioValue(): Promise<{ balance_usdt: number; balance_btc: number; balance_ton: number; balance_trump: number; total_usdt_value: number }> {
        const account = await this.fakeAccountRepository.findOne({ where: { id: 1 } });

        if (!account) {
            throw new Error('Fake account not initialized.');
        }

        // Получаем рыночные цены
        const btcMarketData = await this.huobiService.getMarketData('btcusdt');
        const tonMarketData = await this.huobiService.getMarketData('tonusdt');
        const trumpMarketData = await this.huobiService.getMarketData('trumpusdt');

        const btcPrice = btcMarketData.tick.close;
        const tonPrice = tonMarketData.tick.close;
        const trumpPrice = trumpMarketData.tick.close;

        // Калькуляция общего баланса в USDT
        const btcValue = account.balance_btc * btcPrice;
        const tonValue = account.balance_ton * tonPrice;
        const trumpValue = account.balance_trump * trumpPrice;
        const totalUsdtValue = account.balance_usdt + btcValue + tonValue + trumpValue;

        return {
            balance_usdt: account.balance_usdt,
            balance_btc: account.balance_btc,
            balance_ton: account.balance_ton,
            balance_trump: account.balance_trump,
            total_usdt_value: totalUsdtValue,
        };
    }
}
