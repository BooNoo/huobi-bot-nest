import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import * as HuobiInterfaces from 'src/core/interfaces/huobi.interface';
import { HuobiApiService } from 'src/core/services/huobi-api.service';
import * as IndicatorUtils from 'src/utils/indicator-utils';
require('dotenv').config();

@Injectable()
export class HuobiService {
    constructor(private readonly huobiApiService: HuobiApiService) { }

    /**
     * Получение рыночных данных для указанной валютной пары.
     * @param symbol Торговая пара, например, "btcusdt".
     */
    async getMarketData(symbol: string): Promise<HuobiInterfaces.MarketDetailMergedResponse> {
        const path = '/market/detail/merged';
        const params = { symbol };
        return this.huobiApiService.apiCall('GET', path, params);
    }

    /**
     * Получение списка доступных торговых пар.
     */
    async getTradingPairs(): Promise<HuobiInterfaces.TradingPairsResponse> {
        const path = '/v2/settings/common/symbols';
        return this.huobiApiService.apiCall('GET', path);
    }

    /**
     * Получение списка всех аккаунтов пользователя.
     */
    async getAccounts(): Promise<HuobiInterfaces.AccountsResponse> {
        const path = '/v1/account/accounts';
        return this.huobiApiService.apiCall('GET', path);
    }

    /**
     * Получение баланса указанного аккаунта.
     * @param accountId Идентификатор аккаунта.
     */
    async getAccountBalance(accountId: string): Promise<HuobiInterfaces.AccountBalanceResponse> {
        const path = `/v1/account/accounts/${accountId}/balance`;
        return this.huobiApiService.apiCall('GET', path);
    }

    /**
     * Размещение нового ордера на бирже.
     * @param accountId Идентификатор аккаунта.
     * @param symbol Торговая пара, например, "btcusdt".
     * @param type Тип ордера, например, "buy-limit".
     * @param amount Количество монет.
     * @param price Цена ордера.
     */
    async placeOrder(accountId: string, symbol: string, type: string, amount: string, price: string): Promise<HuobiInterfaces.PlaceOrderResponse> {
        const path = '/v1/order/orders/place';
        const body = {
            'account-id': accountId,
            symbol,
            type,
            amount,
            price,
        };
        return this.huobiApiService.apiCall('POST', path, {}, body);
    }

    /**
     * Получение списка всех открытых ордеров.
     * @param accountId Идентификатор аккаунта.
     * @param symbol Торговая пара (опционально).
     * @param limit Максимальное количество ордеров (по умолчанию 50).
     */
    async getOpenOrders(accountId: string, symbol = '', limit = 50): Promise<HuobiInterfaces.OpenOrdersResponse> {
        const path = '/v1/order/openOrders';
        const params = {
            'account-id': accountId,
            symbol: symbol, // Валютная пара (опционально)
            size: limit,    // Максимальное количество ордеров
        };
        return this.huobiApiService.apiCall('GET', path, params);
    }

    /**
     * Получение деталей указанного ордера.
     * @param orderId Идентификатор ордера.
     */
    async getOrderDetails(orderId: string): Promise<HuobiInterfaces.OrderDetailsResponse> {
        const path = `/v1/order/orders/${orderId}`;
        return this.huobiApiService.apiCall('GET', path);
    }

    /**
     * Отмена указанного ордера.
     * @param orderId Идентификатор ордера.
     */
    async cancelOrder(orderId: string): Promise<HuobiInterfaces.CancelOrderResponse> {
        const path = `/v1/order/orders/${orderId}/submitcancel`;
        return this.huobiApiService.apiCall('POST', path);
    }

    /**
     * Получение исторических данных о свечах (candlesticks) для указанной торговой пары.
     * @param symbol Торговая пара, например, "btcusdt".
     * @param period Интервал времени для свечей, например, "1min", "5min", "1hour".
     * @param size Количество записей, например, 100.
     */
    async getCandlesticks(symbol: string, period: string, size: number): Promise<HuobiInterfaces.CandlestickResponse> {
        const endpoint = `/market/history/kline`;
        const params = { symbol, period, size };
        return this.huobiApiService.apiCall('GET', endpoint, params);
    }

    /**
     * Получение истории сделок для указанной торговой пары.
     * @param symbol Торговая пара, например, "btcusdt".
     * @param size Количество записей, например, 50.
     */
    async getTradeHistory(symbol: string, size: number): Promise<HuobiInterfaces.TradeHistoryResponse> {
        const endpoint = `/market/history/trade`;
        const params = { symbol, size };
        return this.huobiApiService.apiCall('GET', endpoint, params);
    }

    /**
 * Получение и фильтрация списка торговых пар.
 * @param baseCurrency Базовая валюта (например, "usdt").
 * @param minTradeVolume Минимальный объём торгов (опционально).
 * @returns TradingPairsResponse с фильтрованными парами.
 */
    async getFilteredTradingPairs(
        baseCurrency?: string,
        minTradeVolume?: number
    ): Promise<HuobiInterfaces.TradingPairsResponse> {
        const path = '/v1/common/symbols';
        const allPairs: HuobiInterfaces.TradingPairsResponse = await this.huobiApiService.apiCall('GET', path);

        const filteredPairs = allPairs.data.filter(pair => {
            const baseMatch = baseCurrency ? pair['base-currency'] === baseCurrency : true;
            const volumeMatch = minTradeVolume ? pair.minTradeLimit >= minTradeVolume : true;
            return baseMatch && volumeMatch;
        });

        return { status: allPairs.status, data: filteredPairs };
    }

    // const VALID_PERIODS = ['1min', '5min', '15min', '30min', '60min', '4hour', '1day', '1week'];
    /**
     * Расчёт индикатора SMA (Simple Moving Average) для указанной торговой пары.
     * @param symbol Торговая пара, например, "btcusdt".
     * @param period Интервал времени для свечей, например, "1min", "5min", "1hour".
     * @param length Длина окна для расчёта SMA.
     */
    async calculateSMA(symbol: string, period: string, length: number): Promise<number[]> {
        const candlesticks = await this.getCandlesticks(symbol, period, length + 1);
        const closingPrices = candlesticks.data.map(candle => candle.close);
        return IndicatorUtils.calculateSMA(closingPrices, length);
    }

    /**
     * Расчёт индикатора EMA (Exponential Moving Average) для указанной торговой пары.
     * @param symbol Торговая пара, например, "btcusdt".
     * @param period Интервал времени для свечей, например, "1min", "5min", "1hour".
     * @param length Длина окна для расчёта EMA.
     */
    async calculateEMA(symbol: string, period: string, length: number): Promise<number[]> {
        const candlesticks = await this.getCandlesticks(symbol, period, length + 1);
        const closingPrices = candlesticks.data.map(candle => candle.close);
        return IndicatorUtils.calculateEMA(closingPrices, length);
    }

    /**
     * Расчёт индикатора RSI (Relative Strength Index) для указанной торговой пары.
     * @param symbol Торговая пара, например, "btcusdt".
     * @param period Интервал времени для свечей, например, "1min", "5min", "1hour".
     * @param length Длина окна для расчёта RSI.
     */
    async calculateRSI(symbol: string, period: string, length: number): Promise<number[]> {
        const candlesticks = await this.getCandlesticks(symbol, period, length + 1);
        const closingPrices = candlesticks.data.map(candle => candle.close);
        return IndicatorUtils.calculateRSI(closingPrices, length);
    }

    /**
     * Анализ рынка и принятие решения о покупке или продаже.
     * @param symbol Торговая пара, например, "btcusdt".
     * @param period Интервал времени для свечей, например, "1min", "5min", "1hour".
     * @param rsiLength Длина окна для расчёта RSI (по умолчанию 14).
     * @returns Результат анализа: сигнал "buy", "sell" или "hold".
     */
    async analyzeMarket(symbol: string, period: string): Promise<'buy' | 'sell' | 'hold'> {
    // Получаем данные о свечах
    const candlesticks = await this.getCandlesticks(symbol, period, 50); // Последние 50 свечей
    const closingPrices = candlesticks.data.map(c => c.close);

    // Расчёт RSI
    const rsi = IndicatorUtils.calculateRSI(closingPrices, 14); // Период RSI = 14
    const lastRSI = rsi[rsi.length - 1];

    // Расчёт EMA (или SMA)
    const ema = IndicatorUtils.calculateEMA(closingPrices, 20); // Период EMA = 20
    const lastEMA = ema[ema.length - 1];

    // Получаем текущую цену
    const marketData = await this.getMarketData(symbol);
    const currentPrice = marketData.tick.close;

    // Определяем тренд
    const trend = currentPrice > lastEMA ? 'uptrend' : 'downtrend';

    console.log(`Market analysis for ${symbol} - RSI: ${lastRSI}, EMA: ${lastEMA}, Price: ${currentPrice}, Trend: ${trend}`);

    // Решение на основе тренда и RSI
    if (trend === 'uptrend' && lastRSI < 30) {
        return 'buy'; // Покупка только в восходящем тренде при перепроданности
    } else if (trend === 'downtrend' && lastRSI > 70) {
        return 'sell'; // Продажа только в нисходящем тренде при перекупленности
    } else {
        return 'hold'; // В остальных случаях удержание
    }
}


    /**
     * Выполнение торговой операции на основе сигнала.
     * @param signal Сигнал "buy", "sell" или "hold".
     * @param symbol Торговая пара, например, "btcusdt".
     * @param amount Количество для сделки.
     */
    async executeTrade(signal: string, symbol: string, amount: string): Promise<void> {
        const accounts = await this.getAccounts();
        const accountId = accounts.data.find(acc => acc.type === 'spot')?.id.toString();

        if (!accountId) {
            throw new HttpException('Spot account not found', HttpStatus.BAD_REQUEST);
        }

        if (signal === 'buy') {
            await this.placeOrder(accountId, symbol, 'buy-market', amount, '');
        } else if (signal === 'sell') {
            await this.placeOrder(accountId, symbol, 'sell-market', amount, '');
        } else {
            console.log('No trade executed, signal is hold.');
        }
    }
}


