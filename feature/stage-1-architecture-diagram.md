# Stage 1 Architecture Diagram

## System Architecture Overview

```mermaid
graph TB
    subgraph "External API"
        HUOBI[Huobi API]
    end
    
    subgraph "Configuration"
        ENV[.env File]
    end
    
    subgraph "NestJS Application"
        subgraph "Modules"
            APP[App Module]
            HUOBI_MODULE[Huobi Module]
            TRADING_MODULE[Trading Module]
            ACCOUNT_MODULE[Account Module]
            FEE_MODULE[Trading Fee Module]
        end
        
        subgraph "Services"
            HUOBI_SERVICE[Huobi Service]
            HUOBI_API[Huobi API Service]
            TRADING_SERVICE[Trading Service]
            ACCOUNT_SERVICE[Account Service]
            FAKE_ACCOUNT[Fake Account Service]
            FEE_SERVICE[Trading Fee Service]
        end
        
        subgraph "Entities"
            FAKE_ACCOUNT_ENTITY[Fake Account Entity]
            TRADE_LOG[Trade Log Entity]
            PORTFOLIO_LOG[Portfolio Log Entity]
            TRADING_FEE[Trading Fee Entity]
        end
        
        subgraph "Interfaces"
            HUOBI_INTERFACES[Huobi Interfaces]
            FEE_INTERFACES[Trading Fee Interfaces]
        end
    end
    
    subgraph "Database"
        SQLITE[(SQLite Database)]
    end
    
    %% Connections
    HUOBI --> HUOBI_API
    ENV --> FEE_SERVICE
    ENV --> APP
    
    %% Module Dependencies
    APP --> HUOBI_MODULE
    APP --> TRADING_MODULE
    APP --> ACCOUNT_MODULE
    APP --> FEE_MODULE
    
    %% Service Dependencies
    HUOBI_SERVICE --> HUOBI_API
    TRADING_SERVICE --> HUOBI_SERVICE
    TRADING_SERVICE --> FAKE_ACCOUNT
    FAKE_ACCOUNT --> FEE_SERVICE
    FAKE_ACCOUNT --> HUOBI_SERVICE
    FEE_SERVICE --> HUOBI_API
    
    %% Entity Relationships
    FAKE_ACCOUNT --> FAKE_ACCOUNT_ENTITY
    FAKE_ACCOUNT --> TRADE_LOG
    FAKE_ACCOUNT --> PORTFOLIO_LOG
    FEE_SERVICE --> TRADING_FEE
    
    %% Database Connections
    FAKE_ACCOUNT_ENTITY --> SQLITE
    TRADE_LOG --> SQLITE
    PORTFOLIO_LOG --> SQLITE
    TRADING_FEE --> SQLITE
    
    %% Interface Dependencies
    HUOBI_API --> HUOBI_INTERFACES
    FEE_SERVICE --> FEE_INTERFACES
```

## Detailed Component Interactions

### 1. Trading Fee Flow

```mermaid
sequenceDiagram
    participant FS as FakeAccountService
    participant TFS as TradingFeeService
    participant HA as HuobiApiService
    participant DB as Database
    participant Cache as In-Memory Cache
    
    FS->>TFS: getTradingFees(symbol)
    TFS->>Cache: Check cache for symbol
    alt Cache hit and valid
        Cache-->>TFS: Return cached fee
    else Cache miss or expired
        TFS->>DB: Query TradingFee entity
        alt DB has recent fee
            DB-->>TFS: Return fee from DB
            TFS->>Cache: Update cache
        else DB fee missing or expired
            TFS->>HA: fetchTradingFeesFromAPI(symbol)
            HA-->>TFS: API response with fees
            TFS->>DB: Save new fee data
            TFS->>Cache: Update cache
        end
    end
    TFS-->>FS: Return TradingFee object
```

### 2. Enhanced Fake Trading Flow

```mermaid
sequenceDiagram
    participant TS as TradingService
    participant FAS as FakeAccountService
    participant TFS as TradingFeeService
    participant DB as Database
    
    TS->>FAS: fakeTrade(type, symbol, amount, price, orderType)
    FAS->>TFS: getTradingFees(symbol)
    TFS-->>FAS: Return fee information
    FAS->>FAS: Calculate fee amount
    FAS->>FAS: Calculate price slippage (if market order)
    FAS->>FAS: Update account balances
    FAS->>DB: Save account changes
    FAS->>DB: Log trade with fee details
    FAS-->>TS: Return TradeResult with fee info
```

### 3. Periodic Fee Update Flow

```mermaid
sequenceDiagram
    participant Scheduler as Cron Scheduler
    participant TFS as TradingFeeService
    participant HA as HuobiApiService
    participant DB as Database
    
    Scheduler->>TFS: updateAllFees() (every 30 minutes)
    TFS->>HA: Get all trading pairs
    HA-->>TFS: Return trading pairs list
    loop For each trading pair
        TFS->>HA: fetchTradingFeesFromAPI(symbol)
        HA-->>TFS: Return fee data
        TFS->>DB: Update TradingFee entity
        TFS->>TFS: Update in-memory cache
    end
    TFS->>TFS: Log completion
```

## Data Model Relationships

```mermaid
erDiagram
    FakeAccount {
        int id PK
        float balance_usdt
        float balance_btc
        float balance_ton
        float balance_trump
        float usdt_limit
    }
    
    TradeLog {
        int id PK
        string symbol
        string type
        float price
        float amount
        float fee
        string orderType
        float priceSlippage
        datetime timestamp
    }
    
    TradingFee {
        int id PK
        string symbol
        float makerFee
        float takerFee
        datetime lastUpdated
    }
    
    PortfolioLog {
        int id PK
        string timestamp
        float total_usdt_value
    }
    
    FakeAccount ||--o{ TradeLog : generates
    FakeAccount ||--o{ PortfolioLog : generates
    TradingFee ||--o{ TradeLog : applies_to
```

## Key Implementation Details

### 1. Fee Caching Strategy
- **In-Memory Cache**: Map<string, TradingFee> for O(1) lookups
- **Cache Validity**: Configurable (default 60 minutes)
- **Fallback Mechanism**: Database cache if API fails
- **Default Values**: Predefined maker/taker fees as ultimate fallback

### 2. Error Handling
- **API Failures**: Graceful degradation to default fees
- **Database Errors**: Continue with in-memory cache
- **Invalid Symbols**: Skip and log errors during batch updates

### 3. Performance Optimizations
- **Database Indexing**: Index on symbol field for faster queries
- **Batch Updates**: Single cron job for all fee updates
- **Lazy Loading**: Fees fetched only when needed

### 4. Configuration Management
- **Environment Variables**: All timeouts and rates configurable
- **Default Values**: Sensible defaults for all configurations
- **Runtime Updates**: Configuration changes without restart

## Integration Points

### 1. Existing System Integration
- **Minimal Changes**: Only modifies FakeAccountService
- **Backward Compatibility**: Existing API calls remain unchanged
- **Database Migration**: Automatic schema synchronization

### 2. Future Extensibility
- **Trading Provider Interface**: Foundation for Stage 2
- **Demo Account Support**: Ready for multi-account implementation
- **Analytics Ready**: Enhanced logging for performance metrics

## Security Considerations

### 1. API Key Management
- **Existing Security**: Reuses current Huobi API authentication
- **Rate Limiting**: Respects API rate limits with caching
- **Error Logging**: No sensitive data in logs

### 2. Data Validation
- **Input Validation**: All trade parameters validated
- **Fee Limits**: Reasonable bounds on fee calculations
- **Balance Checks**: Prevents negative balances

## Monitoring and Observability

### 1. Logging Strategy
- **Fee Updates**: Log all fee update operations
- **Cache Operations**: Track cache hits/misses
- **Trade Execution**: Detailed trade logs with fee breakdown

### 2. Metrics Collection
- **API Response Times**: Monitor Huobi API performance
- **Cache Efficiency**: Track cache hit ratios
- **Fee Calculation Accuracy**: Verify fee calculations

This architecture provides a solid foundation for implementing realistic trading fees while maintaining system performance and reliability.