import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TradingFee } from 'src/entities/trading-fee.entity';
import { HuobiApiService } from '../core/services/huobi-api.service';
import { TradingFeeResponse } from 'src/trading-fee/trading-fee.interface';
import { Cron } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { error } from 'console';

@Injectable()
export class TradingFeeService {
    private feeCache = new Map<string, TradingFee>();
    private readonly DEFAULT_MAKER_FEE = 0.002; // 0.2%
    private readonly DEFAULT_TAKER_FEE = 0.004; // 0.4%

    constructor(
        @InjectRepository(TradingFee)
        private readonly tradingFeeRepository: Repository<TradingFee>,
        private readonly huobiApiService: HuobiApiService,
        private readonly configService: ConfigService,
    ) {}

    /**
     * Get trading fees for a specific symbol
     */
    async getTradingFees(symbol: string): Promise<TradingFee> {
        // Check cache first
        if (this.feeCache.has(symbol)) {
            const cachedFee = this.feeCache.get(symbol);
            const cacheAge = Date.now() - cachedFee.lastUpdated.getTime();
            const cacheValidityMinutes = this.configService.get<number>('FEE_CACHE_VALIDITY_MINUTES', 60);
            
            if (cacheAge < cacheValidityMinutes * 60 * 1000) {
                return cachedFee;
            }
        }

        // Try to get from database
        const dbFee = await this.tradingFeeRepository.findOne({ where: { symbol } });
        if (dbFee) {
            const dbAge = Date.now() - dbFee.lastUpdated.getTime();
            const updateIntervalMinutes = this.configService.get<number>('FEE_UPDATE_INTERVAL', 60);
            
            if (dbAge < updateIntervalMinutes * 60 * 1000) {
                this.feeCache.set(symbol, dbFee);
                return dbFee;
            }
        }

        // Fetch from API
        try {
            const apiFee = await this.fetchTradingFeesFromAPI(symbol);
            const tradingFee = this.tradingFeeRepository.create({
                symbol,
                makerFee: apiFee.makerFee,
                takerFee: apiFee.takerFee,
            });
            
            await this.tradingFeeRepository.save(tradingFee);
            this.feeCache.set(symbol, tradingFee);
            
            return tradingFee;
        } catch (error) {
            // If API fails, use default fees
            console.warn(`Failed to fetch fees for ${symbol}, using default fees:`, error.message);
            const defaultFee = this.tradingFeeRepository.create({
                symbol,
                makerFee: this.DEFAULT_MAKER_FEE,
                takerFee: this.DEFAULT_TAKER_FEE,
            });
            
            return defaultFee;
        }
    }

    /**
     * Fetch trading fees from Huobi API
     */
    private async fetchTradingFeesFromAPI(symbol: string): Promise<TradingFeeResponse> {
        // Huobi API endpoint for trading fees
        // Note: This is a common pattern, actual endpoint may vary
        const path = '/v2/reference/transact-fee-rate';
        const params = { symbols: symbol };
        
        try {
            const response = await this.huobiApiService.apiCall('GET', path, params);
            // console.log(`fetchTradingFeesFromAPI response for ${symbol}:`, response);
            // Transform API response to our interface
            return {
                symbol,
                makerFee: response.data?.makerFeeRate || this.DEFAULT_MAKER_FEE,
                takerFee: response.data?.takerFeeRate || this.DEFAULT_TAKER_FEE,
            };
        } catch (error) {
            // console.log(`fetchTradingFeesFromAPI error for ${symbol}:`, error.message);
            // If the specific endpoint does not exist, try alternative approach
            // Some exchanges include fee info in trading pairs endpoint
            const pairsPath = '/v1/common/symbols';
            const pairsResponse = await this.huobiApiService.apiCall('GET', pairsPath);
            const symbolInfo = pairsResponse.data.find(pair => pair.symbol === symbol);
            
            if (symbolInfo) {
                return {
                    symbol,
                    makerFee: symbolInfo['maker-fee'] || this.DEFAULT_MAKER_FEE,
                    takerFee: symbolInfo['taker-fee'] || this.DEFAULT_TAKER_FEE,
                };
            }
            
            throw error;
        }
    }

    /**
     * Calculate fee for a trade
     */
    calculateFee(
        amount: number, 
        price: number, 
        feeInfo: TradingFee, 
        orderType: 'market' | 'limit'
    ): number {
        const tradeValue = amount * price;
        const feeRate = orderType === 'market' ? feeInfo.takerFee : feeInfo.makerFee;
        return tradeValue * feeRate;
    }

    /**
     * Update fees for all symbols periodically
     */
    @Cron('0 */1 * * * *') // Every 30 minutes
    async updateAllFees(): Promise<void> {
        console.log('Updating trading fees...');
        
        try {
            // Get all trading pairs
            const pairsPath = '/v1/common/symbols';
            const pairsResponse = await this.huobiApiService.apiCall('GET', pairsPath);
            
            // Update fees for each symbol
            for (const pair of pairsResponse.data) {
                try {
                    await this.getTradingFees(pair.symbol);
                } catch (error) {
                    console.error(`Failed to update fees for ${pair.symbol}:`, error.message);
                }
            }
            
            console.log('Trading fees update completed');
        } catch (error) {
            console.error('Failed to update trading fees:', error.message);
        }
    }

    /**
     * Get cached fees for all symbols
     */
    getCachedFees(): Map<string, TradingFee> {
        return new Map(this.feeCache);
    }

    /**
     * Clear fee cache
     */
    clearCache(): void {
        this.feeCache.clear();
    }
}