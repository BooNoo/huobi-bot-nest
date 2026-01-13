# Архитектура улучшенного сервиса с фейковой торговлей

## Общая архитектура

```mermaid
graph TB
    subgraph "API Layer"
        A[Trading Controller] --> B[Demo Account Controller]
        A --> C[Analytics Controller]
    end
    
    subgraph "Service Layer"
        D[Trading Service] --> E[Trading Provider Factory]
        F[Demo Account Service] --> G[Fake Trading Provider]
        H[Analytics Service] --> I[Statistics Calculator]
        J[Huobi API Service] --> K[Fee Service]
    end
    
    subgraph "Data Layer"
        L[(SQLite Database)]
        M[Trade Log Entity]
        N[Demo Account Entity]
        O[Trading Fee Entity]
        P[Portfolio Log Entity]
    end
    
    subgraph "External APIs"
        Q[Huobi API]
    end
    
    A --> D
    B --> F
    C --> H
    E --> G
    E --> R[Live Trading Provider]
    G --> L
    R --> Q
    J --> Q
    K --> Q
    L --> M
    L --> N
    L --> O
    L --> P
```

## Процесс фейковой торговли

```mermaid
sequenceDiagram
    participant Client
    participant TradingController
    participant TradingService
    participant TradingProviderFactory
    participant FakeTradingProvider
    participant FeeService
    participant HuobiApiService
    participant Database
    
    Client->>TradingController: Execute trade (symbol, amount, type)
    TradingController->>TradingService: executeTrade()
    TradingService->>TradingProviderFactory: createProvider('demo')
    TradingProviderFactory->>FakeTradingProvider: new instance
    TradingService->>FakeTradingProvider: executeTrade()
    
    FakeTradingProvider->>HuobiApiService: getMarketData(symbol)
    HuobiApiService-->>FakeTradingProvider: market data
    
    FakeTradingProvider->>FeeService: getTradingFee(symbol)
    FeeService->>HuobiApiService: getFeeInfo(symbol)
    HuobiApiService-->>FeeService: fee info
    FeeService-->>FakeTradingProvider: fee data
    
    FakeTradingProvider->>FakeTradingProvider: calculateFee()
    FakeTradingProvider->>FakeTradingProvider: updateBalance()
    FakeTradingProvider->>Database: saveTradeLog()
    Database-->>FakeTradingProvider: confirmation
    
    FakeTradingProvider-->>TradingService: trade result
    TradingService-->>TradingController: response
    TradingController-->>Client: trade result
```

## Управление демо счетами

```mermaid
graph LR
    subgraph "Demo Account Management"
        A[Create Demo Account] --> B[Configure Initial Balance]
        B --> C[Select Trading Pairs]
        C --> D[Choose Strategy]
        D --> E[Set Risk Level]
    end
    
    subgraph "Trading Simulation"
        F[Execute Trades] --> G[Apply Fees]
        G --> H[Update Balances]
        H --> I[Log Transactions]
    end
    
    subgraph "Analytics"
        J[Calculate Performance] --> K[Generate Reports]
        K --> L[Export Data]
    end
    
    E --> F
    I --> J
```

## Интеграция с API Huobi

```mermaid
graph TB
    subgraph "Huobi API Integration"
        A[Authentication] --> B[Market Data]
        A --> C[Trading Fees]
        A --> D[Account Info]
    end
    
    subgraph "Local Processing"
        E[Cache Market Data] --> F[Cache Fee Info]
        G[Calculate Indicators] --> H[Generate Trading Signals]
    end
    
    subgraph "Fake Trading"
        I[Simulate Orders] --> J[Apply Real Fees]
        J --> K[Update Local Balance]
    end
    
    B --> E
    C --> F
    E --> G
    F --> I
    G --> H
    H --> I
```

## Структура модулей

```mermaid
graph TB
    subgraph "App Module"
        A[App Module]
    end
    
    subgraph "Core Modules"
        B[Huobi Module]
        C[Trading Module]
        D[Account Module]
        E[Analytics Module]
    end
    
    subgraph "New Modules"
        F[Fake Trading Module]
        G[Demo Account Module]
        H[Fee Service Module]
    end
    
    subgraph "Shared Modules"
        I[Database Module]
        J[Config Module]
    end
    
    A --> B
    A --> C
    A --> D
    A --> E
    A --> F
    A --> G
    A --> H
    A --> I
    A --> J
    
    C --> F
    D --> G
    B --> H
    F --> I
    G --> I
    H --> I