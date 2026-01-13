import { Controller, Get, Post, Query, Param, Body } from '@nestjs/common';
import * as HuobiInterfaces from 'src/core/interfaces/huobi.interface';
import { HuobiService } from './huobi.service';

@Controller('huobi')
export class HuobiController {
    constructor(private readonly huobiService: HuobiService) { }

    @Get('market-data')
    async getMarketData(@Query('symbol') symbol: string): Promise<HuobiInterfaces.MarketDetailMergedResponse> {
        return this.huobiService.getMarketData(symbol);
    }

    @Get('trading-pairs')
    async getTradingPairs(): Promise<HuobiInterfaces.TradingPairsResponse> {
        return this.huobiService.getTradingPairs();
    }

    @Get('accounts')
    async getAccounts(): Promise<HuobiInterfaces.AccountsResponse> {
        return this.huobiService.getAccounts();
    }

    @Get('accounts/:accountId/balance')
    async getAccountBalance(@Param('accountId') accountId: string): Promise<HuobiInterfaces.AccountBalanceResponse> {
        return this.huobiService.getAccountBalance(accountId);
    }

    @Post('orders')
    async placeOrder(
        @Body() order: { accountId: string; symbol: string; type: string; amount: string; price: string }
    ): Promise<HuobiInterfaces.PlaceOrderResponse> {
        const { accountId, symbol, type, amount, price } = order;
        return this.huobiService.placeOrder(accountId, symbol, type, amount, price);
    }

    @Get('orders/open')
    async getOpenOrders(
        @Query('accountId') accountId: string,
        @Query('symbol') symbol = '',
        @Query('limit') limit = 50
    ): Promise<HuobiInterfaces.OpenOrdersResponse> {
        return this.huobiService.getOpenOrders(accountId, symbol, limit);
    }

    @Get('orders/:orderId')
    async getOrderDetails(@Param('orderId') orderId: string): Promise<HuobiInterfaces.OrderDetailsResponse> {
        return this.huobiService.getOrderDetails(orderId);
    }

    @Post('orders/:orderId/cancel')
    async cancelOrder(@Param('orderId') orderId: string): Promise<HuobiInterfaces.CancelOrderResponse> {
        return this.huobiService.cancelOrder(orderId);
    }

    @Get('candlesticks')
    async getCandlesticks(
        @Query('symbol') symbol: string,
        @Query('period') period: string,
        @Query('size') size: number
    ): Promise<HuobiInterfaces.CandlestickResponse> {
        return this.huobiService.getCandlesticks(symbol, period, size);
    }

    @Get('trade-history')
    async getTradeHistory(
        @Query('symbol') symbol: string,
        @Query('size') size: number
    ): Promise<HuobiInterfaces.TradeHistoryResponse> {
        return this.huobiService.getTradeHistory(symbol, size);
    }

    @Get('trading-pairs/filtered')
    async getFilteredTradingPairs(
        @Query('baseCurrency') baseCurrency?: string,
        @Query('minTradeVolume') minTradeVolume?: number
    ): Promise<HuobiInterfaces.TradingPairsResponse> {
        return this.huobiService.getFilteredTradingPairs(baseCurrency, minTradeVolume);
    }

    @Get('indicators/sma')
    async calculateSMA(
        @Query('symbol') symbol: string,
        @Query('period') period: string,
        @Query('length') length: number
    ): Promise<number[]> {
        return this.huobiService.calculateSMA(symbol, period, length);
    }

    @Get('indicators/ema')
    async calculateEMA(
        @Query('symbol') symbol: string,
        @Query('period') period: string,
        @Query('length') length: number
    ): Promise<number[]> {
        return this.huobiService.calculateEMA(symbol, period, length);
    }

    @Get('indicators/rsi')
    async calculateRSI(
        @Query('symbol') symbol: string,
        @Query('period') period: string,
        @Query('length') length: number
    ): Promise<number[]> {
        return this.huobiService.calculateRSI(symbol, period, length);
    }

    @Get('analyze-market')
    async analyzeMarket(
        @Query('symbol') symbol: string,
        @Query('period') period: string,
        @Query('rsiLength') rsiLength = 14
    ): Promise<string> {
        return this.huobiService.analyzeMarket(symbol, period);
    }

    @Post('execute-trade')
    async executeTrade(
        @Body('signal') signal: string,
        @Body('symbol') symbol: string,
        @Body('amount') amount: string
    ): Promise<void> {
        await this.huobiService.executeTrade(signal, symbol, amount);
    }
}
