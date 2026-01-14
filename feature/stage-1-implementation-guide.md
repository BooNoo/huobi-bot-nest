# Stage 1 Implementation Guide

## Overview
This guide provides step-by-step instructions for implementing Stage 1 of the trading fees integration feature. Follow these steps in order to ensure proper implementation and testing.

## Prerequisites

1. **Node.js and npm** installed
2. **Existing huobi-bot-nest project** set up
3. **Access to Huobi API** with valid credentials
4. **SQLite database** already configured

## Implementation Steps

### Step 1: Create Trading Fee Entity

Create the file `src/entities/trading-fee.entity.ts`:

```bash
touch src/entities/trading-fee.entity.ts
```

Add the following content:

```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, Index } from 'typeorm';

@Entity()
@Index(['symbol'])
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

### Step 2: Create Trading Fee Interfaces

Create the file `src/core/interfaces/trading-fee.interface.ts`:

```bash
mkdir -p src/core/interfaces
touch src/core/interfaces/trading-fee.interface.ts
```

Add the following content:

```typescript
export interface TradingFeeResponse {
    symbol: string;
    makerFee: number;
    takerFee: number;
}

export interface FeeCalculationResult {
    feeAmount: number;
    totalCost: number;
    makerFee: number;
    takerFee: number;
}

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

### Step 3: Create Trading Fee Service

Create the file `src/core/services/trading-fee.service.ts`:

```bash
touch src/core/services/trading-fee.service.ts
```

Add the complete TradingFeeService implementation (see implementation plan for full code).

### Step 4: Create Trading Fee Module

Create the directory and file:

```bash
mkdir -p src/trading-fee
touch src/trading-fee/trading-fee.module.ts
```

Add the following content:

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

### Step 5: Extend TradeLog Entity

Modify `src/entities/trade-log.entity.ts` to add fee-related fields:

```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity()
export class TradeLog {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    symbol: string;

    @Column()
    type: string;

    @Column({ type: 'float' })
    price: number;

    @Column({ type: 'float' })
    amount: number;

    @Column({ type: 'float', nullable: true })
    fee: number;

    @Column({ type: 'varchar', nullable: true })
    orderType: string;

    @Column({ type: 'float', nullable: true })
    priceSlippage: number;

    @CreateDateColumn()
    timestamp: Date;
}
```

### Step 6: Update FakeAccountService

Modify `src/account/fake-account.service.ts`:

1. Add the import for TradingFeeService:
```typescript
import { TradingFeeService } from 'src/core/services/trading-fee.service';
import { TradeResult } from 'src/core/interfaces/trading-fee.interface';
```

2. Update the constructor to inject TradingFeeService:
```typescript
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
```

3. Replace the fakeTrade method with the enhanced version (see implementation plan).

### Step 7: Update Module Dependencies

#### Update App Module

Modify `src/app.module.ts` to import TradingFeeModule:

```typescript
import { TradingFeeModule } from './trading-fee/trading-fee.module';

@Module({
  imports: [
    // ... existing imports
    TradingFeeModule,
  ],
  // ... rest of the module
})
```

#### Update Account Module

Modify `src/account/account.module.ts`:

```typescript
import { TradingFeeModule } from '../trading-fee/trading-fee.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([FakeAccount, TradeLog, PortfolioLog]),
    TradingFeeModule,
  ],
  // ... rest of the module
})
```

### Step 8: Update Environment Configuration

Add these lines to your `.env` file:

```bash
# Fee cache validity in minutes
FEE_CACHE_VALIDITY_MINUTES=60

# Fee update interval in minutes
FEE_UPDATE_INTERVAL=60

# Default trading fees (if API fails)
DEFAULT_MAKER_FEE=0.002
DEFAULT_TAKER_FEE=0.004
```

### Step 9: Install Dependencies

If any new dependencies are needed, install them:

```bash
npm install
```

### Step 10: Database Migration

The database schema will be automatically updated when you start the application due to the `synchronize: true` setting in TypeORM configuration.

## Testing the Implementation

### 1. Start the Application

```bash
npm run start:dev
```

### 2. Verify Database Schema

Check that the new `trading_fee` table and updated `trade_log` table are created:

```bash
sqlite3 fake_trading.db ".schema trading_fee"
sqlite3 fake_trading.db ".schema trade_log"
```

### 3. Test Fee Service

Create a simple test to verify the fee service is working:

```typescript
// In your controller or service
constructor(private readonly tradingFeeService: TradingFeeService) {}

async testFeeService() {
    const fees = await this.tradingFeeService.getTradingFees('btcusdt');
    console.log('Trading fees for BTC/USDT:', fees);
}
```

### 4. Test Enhanced Fake Trading

Execute a fake trade to verify fee calculation:

```typescript
// Test the enhanced fakeTrade method
const result = await this.fakeAccountService.fakeTrade(
    'buy', 
    'btcusdt', 
    0.001, 
    50000, 
    'market'
);
console.log('Trade result with fees:', result);
```

### 5. Verify Logging

Check that trades are logged with fee information:

```bash
sqlite3 fake_trading.db "SELECT symbol, type, price, amount, fee, orderType FROM trade_log ORDER BY timestamp DESC LIMIT 5;"
```

## Troubleshooting

### Common Issues

1. **Database Schema Not Updating**
   - Ensure `synchronize: true` is set in app.module.ts
   - Restart the application after making entity changes

2. **API Calls Failing**
   - Verify Huobi API credentials in .env file
   - Check network connectivity
   - Review API rate limits

3. **Cache Not Working**
   - Ensure TradingFeeService is properly injected
   - Check configuration values in .env file

4. **Module Import Errors**
   - Verify all module paths are correct
   - Ensure all dependencies are properly exported

### Debugging Tips

1. **Enable Detailed Logging**
   ```typescript
   console.log('Fee cache status:', this.feeCache.size);
   console.log('Database fees:', await this.tradingFeeRepository.find());
   ```

2. **Check API Responses**
   ```typescript
   console.log('API response:', await this.huobiApiService.apiCall('GET', path, params));
   ```

3. **Verify Database Operations**
   ```bash
   sqlite3 fake_trading.db "SELECT * FROM trading_fee;"
   sqlite3 fake_trading.db "SELECT * FROM trade_log WHERE fee IS NOT NULL;"
   ```

## Performance Monitoring

### 1. Cache Hit Ratio

Add logging to track cache performance:

```typescript
// In TradingFeeService
console.log(`Cache hit ratio: ${hits}/${totalRequests} (${(hits/totalRequests*100).toFixed(2)}%)`);
```

### 2. API Call Frequency

Monitor API usage to ensure caching is effective:

```typescript
// Add counter for API calls
private apiCallCount = 0;

// Increment on each API call
this.apiCallCount++;
console.log(`Total API calls: ${this.apiCallCount}`);
```

### 3. Fee Update Performance

Track the time taken for periodic updates:

```typescript
// In updateAllFees method
const startTime = Date.now();
// ... update logic
const duration = Date.now() - startTime;
console.log(`Fee update completed in ${duration}ms`);
```

## Next Steps

After completing Stage 1 implementation:

1. **Run Comprehensive Tests** - Verify all functionality works as expected
2. **Performance Testing** - Test under load to ensure caching is effective
3. **Documentation** - Update API documentation with new fee-related features
4. **Stage 2 Preparation** - Begin planning for trading provider interface implementation

## Rollback Plan

If issues arise during implementation:

1. **Database Rollback**
   ```bash
   # Remove new tables
   sqlite3 fake_trading.db "DROP TABLE IF EXISTS trading_fee;"
   
   # Restore original trade_log schema (backup first)
   ```

2. **Code Rollback**
   ```bash
   git checkout -- src/entities/trade-log.entity.ts
   git checkout -- src/account/fake-account.service.ts
   # Remove new files
   rm src/entities/trading-fee.entity.ts
   rm src/core/interfaces/trading-fee.interface.ts
   rm src/core/services/trading-fee.service.ts
   rm -rf src/trading-fee/
   ```

3. **Configuration Rollback**
   - Remove new environment variables from .env file
   - Restore original module imports

This implementation guide provides a complete roadmap for successfully implementing Stage 1 of the trading fees integration feature.