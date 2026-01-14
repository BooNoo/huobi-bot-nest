import { Controller, Get, Param, Query, HttpException, HttpStatus } from '@nestjs/common';
import { TradingFeeService } from './trading-fee.service';
import { TradingFee } from 'src/entities/trading-fee.entity';
import { FeeCalculationResult } from './trading-fee.interface';

@Controller('trading-fee')
export class TradingFeeController {
    constructor(private readonly tradingFeeService: TradingFeeService) {}

    /**
     * Get trading fees for a specific symbol
     * GET /trading-fee/:symbol
     */
    @Get(':symbol')
    async getFeeForSymbol(@Param('symbol') symbol: string): Promise<TradingFee> {
        try {
            return await this.tradingFeeService.getTradingFees(symbol.toUpperCase());
        } catch (error) {
            throw new HttpException(
                `Failed to get trading fees for symbol ${symbol}: ${error.message}`,
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    /**
     * Get all cached trading fees
     * GET /trading-fee
     */
    @Get()
    async getAllFees(): Promise<{ fees: TradingFee[]; count: number }> {
        try {
            const cachedFees = this.tradingFeeService.getCachedFees();
            const feesArray = Array.from(cachedFees.values());
            
            return {
                fees: feesArray,
                count: feesArray.length,
            };
        } catch (error) {
            throw new HttpException(
                `Failed to get trading fees: ${error.message}`,
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    /**
     * Calculate fee for a specific trade
     * GET /trading-fee/calculate/:symbol?amount=...&price=...&orderType=...
     */
    @Get('calculate/:symbol')
    async calculateFee(
        @Param('symbol') symbol: string,
        @Query('amount') amount: string,
        @Query('price') price: string,
        @Query('orderType') orderType: 'market' | 'limit' = 'market',
    ): Promise<FeeCalculationResult> {
        try {
            const tradeAmount = parseFloat(amount);
            const tradePrice = parseFloat(price);
            
            if (isNaN(tradeAmount) || isNaN(tradePrice)) {
                throw new HttpException(
                    'Invalid amount or price parameter',
                    HttpStatus.BAD_REQUEST,
                );
            }
            
            if (tradeAmount <= 0 || tradePrice <= 0) {
                throw new HttpException(
                    'Amount and price must be positive numbers',
                    HttpStatus.BAD_REQUEST,
                );
            }
            
            const feeInfo = await this.tradingFeeService.getTradingFees(symbol.toUpperCase());
            const feeAmount = this.tradingFeeService.calculateFee(
                tradeAmount,
                tradePrice,
                feeInfo,
                orderType,
            );
            
            const tradeValue = tradeAmount * tradePrice;
            
            return {
                feeAmount,
                totalCost: tradeValue + feeAmount,
                makerFee: feeInfo.makerFee,
                takerFee: feeInfo.takerFee,
            };
        } catch (error) {
            if (error instanceof HttpException) {
                throw error;
            }
            
            throw new HttpException(
                `Failed to calculate fee: ${error.message}`,
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }

    /**
     * Clear the fee cache
     * GET /trading-fee/cache/clear
     */
    @Get('cache/clear')
    async clearCache(): Promise<{ message: string }> {
        try {
            this.tradingFeeService.clearCache();
            return { message: 'Fee cache cleared successfully' };
        } catch (error) {
            throw new HttpException(
                `Failed to clear fee cache: ${error.message}`,
                HttpStatus.INTERNAL_SERVER_ERROR,
            );
        }
    }
}