import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FakeAccount } from 'src/entities/fake-account.entity';
import { TradeLog } from 'src/entities/trade-log.entity';
import { HuobiService } from 'src/huobi/huobi.service';
import { PortfolioLog } from 'src/entities/portfolio_log.entity';
import { TradingFeeService } from 'src/trading-fee/trading-fee.service';
import { TradeResult } from 'src/trading-fee/trading-fee.interface';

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
        private readonly tradingFeeService: TradingFeeService,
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
     * @param orderType Тип ордера: "market" или "limit".
     */
    async fakeTrade(
        type: 'buy' | 'sell',
        symbol: string,
        amount: number,
        price: number,
        orderType: 'market' | 'limit' = 'market'
    ): Promise<TradeResult> {
        const account = await this.fakeAccountRepository.findOne({ where: { id: 1 } });

        if (!account) {
            throw new Error('Fake account not initialized.');
        }

        try {
            // Get trading fees
            const feeInfo = await this.tradingFeeService.getTradingFees(symbol);
            
            // Calculate fee
            const feeAmount = this.tradingFeeService.calculateFee(amount, price, feeInfo, orderType);
            
            // Calculate price slippage for market orders (simulate realistic trading)
            let executedPrice = price;
            let priceSlippage = 0;
            
            if (orderType === 'market') {
                // Simulate price slippage (0.1% to 0.3% for market orders)
                priceSlippage = (Math.random() * 0.002 + 0.001) * (type === 'buy' ? 1 : -1);
                executedPrice = price * (1 + priceSlippage);
            }
            
            const cost = amount * executedPrice;
            const totalCost = type === 'buy'
                ? cost + feeAmount
                : cost - feeAmount;

            if (type === 'buy') {
                if (account.usdt_limit >= totalCost && account.balance_usdt >= totalCost) {
                    account.balance_usdt -= totalCost;
                    account.usdt_limit -= totalCost;

                    if (symbol === 'btcusdt') {
                        account.balance_btc += amount;
                    } else if (symbol === 'tonusdt') {
                        account.balance_ton += amount;
                    } else if (symbol === 'trumpusdt') {
                        account.balance_trump += amount;
                    } else {
                        throw new Error(`Unsupported trading pair: ${symbol}`);
                    }

                    console.log(`Bought ${amount} ${symbol} for ${totalCost} USDT (including ${feeAmount} USDT fee).`);
                } else {
                    throw new Error('Not enough USDT balance or limit for purchase.');
                }
            } else if (type === 'sell') {
                let hasBalance = false;
                
                if (symbol === 'btcusdt' && account.balance_btc >= amount) {
                    account.balance_btc -= amount;
                    hasBalance = true;
                } else if (symbol === 'tonusdt' && account.balance_ton >= amount) {
                    account.balance_ton -= amount;
                    hasBalance = true;
                } else if (symbol === 'trumpusdt' && account.balance_trump >= amount) {
                    account.balance_trump -= amount;
                    hasBalance = true;
                }
                
                if (hasBalance) {
                    account.balance_usdt += totalCost;
                    account.usdt_limit += totalCost;
                    
                    if (account.usdt_limit > 100) {
                        account.usdt_limit = 100;
                    }
                    
                    console.log(`Sold ${amount} ${symbol} for ${totalCost} USDT (after ${feeAmount} USDT fee).`);
                } else {
                    throw new Error(`Not enough balance for sale or unsupported trading pair: ${symbol}`);
                }
            }

            // Save changes to balance
            await this.fakeAccountRepository.save(account);

            // Log the trade with fee information
            await this.tradeLogRepository.insert({
                symbol,
                type,
                price: executedPrice,
                amount,
                fee: feeAmount,
                orderType,
                priceSlippage,
                timestamp: new Date(),
            });

            return {
                success: true,
                fee: feeAmount,
                totalCost,
                executedPrice,
                executedAmount: amount,
            };
        } catch (error) {
            return {
                success: false,
                errorMessage: error.message
            };
        }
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
            balance_usdt: 100,
            balance_btc: 0.001847,
            balance_ton: 521,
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
