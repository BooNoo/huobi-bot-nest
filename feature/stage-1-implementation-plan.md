# Stage 1 Implementation Plan: Trading Fees Integration

## Overview
This document outlines the detailed implementation plan for Stage 1 of the feature, which focuses on integrating trading fees into the fake trading system.

## Files to Create/Modify

### 1. New Entity: TradingFee
**File:** `src/entities/trading-fee.entity.ts`
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

@Entity()
@Index(['symbol']) // Add index for faster queries by symbol
export class TradingFee {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    symbol: string;

    @Column({ type: 'float' })
    makerFee: number;

    @Column({ type: 'float' })
    takerFee: number;

    @CreateDateColumn()
    lastUpdated: Date;
}
```

### 2. Extended TradeLog Entity
**File:** `src/entities/trade-log.entity.ts` (modify existing)
```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity()
export class TradeLog {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    symbol: string;

    @Column()
    type: string; // buy или sell

    @Column({ type: 'float' })
    price: number;

    @Column({ type: 'float' })
    amount: number;

    @Column({ type: 'float', nullable: true })
    fee: number; // Сумма комиссии

    @Column({ type: 'varchar', nullable: true })
    orderType: string; // market или limit

    @Column({ type: 'float', nullable: true })
    priceSlippage: number; // Проскальзывание цены для рыночных ордеров

    @CreateDateColumn()
    timestamp: Date;
}
```

### 3. Trading Fee Interfaces
**File:** `src/core/interfaces/trading-fee.interface.ts`
```typescript
// Interface for trading fee response from API
export interface TradingFeeResponse {
    symbol: string;
    makerFee: number;  // Комиссия для maker ордеров
    takerFee: number;  // Комиссия для taker ордеров
}

// Interface for fee calculation result
export interface FeeCalculationResult {
    feeAmount: number;
    totalCost: number;
    makerFee: number;
    takerFee: number;
}

// Interface for trade result with fee information
export interface TradeResult {
    success: boolean;
    orderId?: string;
    executedPrice?: number;
    executedAmount?: number;
    fee?: number;
    totalCost?: number;
    errorMessage?: string;
}
```

### 4. Trading Fee Service
**File:** `src/core/services/trading-fee.service.ts`
```typescript
import { Injectable, HttpException, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TradingFee } from 'src/entities/trading-fee.entity';
import { HuobiApiService } from './huobi-api.service';
import { TradingFeeResponse } from 'src/core/interfaces/trading-fee.interface';
import { Cron } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';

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
        const path = '/v1/fee/actual-fee-rate';
        const params = { symbol };
        
        try {
            const response = await this.huobiApiService.apiCall('GET', path, params);
            
            // Transform API response to our interface
            return {
                symbol,
                makerFee: response.data?.makerFeeRate || this.DEFAULT_MAKER_FEE,
                takerFee: response.data?.takerFeeRate || this.DEFAULT_TAKER_FEE,
            };
        } catch (error) {
            // If the specific endpoint doesn't exist, try alternative approach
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
    @Cron('0 */30 * * * *') // Every 30 minutes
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
```

### 5. Modified FakeAccountService
**File:** `src/account/fake-account.service.ts` (modify existing)
Key changes to the `fakeTrade` method:

```typescript
// Add these imports at the top
import { TradingFeeService } from 'src/core/services/trading-fee.service';
import { TradeResult } from 'src/core/interfaces/trading-fee.interface';

// Update the constructor
constructor(
    @InjectRepository(FakeAccount)
    private readonly fakeAccountRepository: Repository<FakeAccount>,
    @InjectRepository(TradeLog)
    private readonly tradeLogRepository: Repository<TradeLog>,
    @InjectRepository(PortfolioLog)
    private readonly portfolioLogRepository: Repository<PortfolioLog>,
    private readonly huobiService: HuobiService,
    private readonly tradingFeeService: TradingFeeService, // Add this
) { }

// Replace the existing fakeTrade method with this enhanced version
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
```

### 6. New Trading Fee Module
**File:** `src/trading-fee/trading-fee.module.ts`
```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TradingFeeService } from 'src/core/services/trading-fee.service';
import { TradingFee } from 'src/entities/trading-fee.entity';

@Module({
  imports: [TypeOrmModule.forFeature([TradingFee])],
  providers: [TradingFeeService],
  exports: [TradingFeeService],
})
export class TradingFeeModule {}
```

### 7. Updated App Module
**File:** `src/app.module.ts` (modify existing)
Add TradingFeeModule to imports:

```typescript
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HuobiModule } from './huobi/huobi.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { TradingModule } from './trading/trading.module';
import { TradingFeeModule } from './trading-fee/trading-fee.module'; // Add this
import { ClientsModule, Transport } from '@nestjs/microservices';

@Module({
  imports: [
    TypeOrmModule.forRoot({
        type: 'sqlite',
        database: 'fake_trading.db',
        autoLoadEntities: true,
        synchronize: true,
    }),
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    ScheduleModule.forRoot(),
    HuobiModule,
    TradingModule,
    TradingFeeModule, // Add this
  ],

  providers: [],
  exports: [],
})
export class AppModule {}
```

### 8. Updated Account Module
**File:** `src/account/account.module.ts` (modify existing)
Add TradingFeeModule to imports:

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccountService } from './account.service';
import { AccountController } from './account.controller';
import { FakeAccountService } from './fake-account.service';
import { FakeAccount } from 'src/entities/fake-account.entity';
import { TradeLog } from 'src/entities/trade-log.entity';
import { PortfolioLog } from 'src/entities/portfolio_log.entity';
import { TradingFeeModule } from '../trading-fee/trading-fee.module'; // Add this

@Module({
  imports: [
    TypeOrmModule.forFeature([FakeAccount, TradeLog, PortfolioLog]),
    TradingFeeModule, // Add this
  ],
  providers: [AccountService, FakeAccountService],
  controllers: [AccountController],
})
export class AccountModule {}
```

### 9. Environment Configuration
**File:** `.env` (add these lines)
```
# Fee cache validity in minutes
FEE_CACHE_VALIDITY_MINUTES=60

# Fee update interval in minutes
FEE_UPDATE_INTERVAL=60

# Default trading fees (if API fails)
DEFAULT_MAKER_FEE=0.002
DEFAULT_TAKER_FEE=0.004
```

## Implementation Steps

1. **Create the TradingFee entity** - New database table for storing fee information
2. **Extend TradeLog entity** - Add fee-related fields to track commissions
3. **Create trading fee interfaces** - Define TypeScript interfaces for type safety
4. **Implement TradingFeeService** - Core service for fee management with caching
5. **Modify FakeAccountService** - Update fake trading logic to include fees
6. **Create TradingFeeModule** - New module for fee-related functionality
7. **Update module dependencies** - Wire up the new services and modules
8. **Add configuration options** - Environment variables for fee management
9. **Test the implementation** - Verify fee calculation and integration

## Key Features Implemented

- **Fee Caching**: In-memory cache with configurable validity period
- **API Integration**: Fetches real fees from Huobi API with fallback to defaults
- **Periodic Updates**: Automatic fee updates using cron jobs
- **Price Slippage**: Realistic simulation for market orders
- **Comprehensive Logging**: Detailed trade logs with fee information
- **Error Handling**: Graceful fallbacks when API calls fail
- **Configuration**: Environment-based configuration for all parameters

## Next Steps

After implementing Stage 1, the system will have:
- Realistic fee calculation for fake trading
- Cached fee information for performance
- Automatic fee updates from the API
- Enhanced trade logging with fee details
- Support for different order types (market/limit)

This foundation will enable the implementation of subsequent stages, including the trading provider interface and demo account management.