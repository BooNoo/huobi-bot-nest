# Техническое задание: Улучшение сервиса с функцией фейковой торговли

## Обзор

Данный документ описывает требования к улучшению существующего сервиса huobi-bot-nest с добавлением расширенной функции фейковой торговли. Основная цель - создать полноценный демо режим, в котором бот использует реальные данные с API Huobi, но выполняет операции симуляции, фиксируя результаты в собственной базе данных с учетом комиссий.

## Текущее состояние

На данный момент сервис уже имеет базовую реализацию фейковой торговли:
- Использует реальные рыночные данные с API Huobi
- Симулирует торговые операции для пар BTC/USDT, TON/USDT, TRUMP/USDT
- Ведет учет балансов в локальной базе данных SQLite
- Логирует торговые операции и стоимость портфеля

## Основные требования к улучшению

### 1. Фейковая торговля с учетом комиссий

#### 1.1. Интеграция с API Huobi для получения данных о комиссиях
- Реализовать метод для получения актуальных ставок комиссий для различных торговых пар
- Создать локальный кэш для хранения информации о комиссиях с периодическим обновлением
- Учитывать различные типы комиссий (мейкер/тейкер)

#### 1.2. Модификация логики фейковой торговли
- Обновить [`FakeAccountService.fakeTrade()`](src/account/fake-account.service.ts:45) для учета комиссий при каждой операции
- Добавить поля для хранения суммы комиссии в [`TradeLog`](src/entities/trade-log.entity.ts:1)
- Реализовать корректный расчет баланса с вычетом комиссии

#### 1.3. Расширенная симуляция торгового счета
- Добавить возможность настройки начального баланса через конфигурацию
- Реализовать поддержку различных типов ордеров (market, limit)
- Добавить имитацию проскальзывания цены для рыночных ордеров

### 2. Демо режим работы бота

#### 2.1. Переключение между реальным и демо режимом
- Добавить параметр конфигурации `TRADING_MODE` (demo/live)
- Реализовать абстрактный интерфейс для торговых операций
- Создать адаптеры для реальной и фейковой торговли

#### 2.2. Визуализация результатов демо торговли
- Разработать API эндпоинты для получения статистики по демо торговле
- Создать механизм расчета эффективности торговой стратегии
- Добавить возможность экспорта истории сделок в различных форматах

#### 2.3. Управление демо счетом
- Реализовать API для создания и управления несколькими демо счетами
- Добавить возможность сброса демо счета с сохранением истории
- Создать механизм сравнения эффективности различных стратегий

### 3. Улучшение архитектуры

#### 3.1. Модульная структура
- Выделить логику фейковой торговли в отдельный модуль `FakeTradingModule`
- Создать общий интерфейс `ITradingProvider` для реальной и фейковой торговли
- Реализовать паттерн Стратегия для выбора режима торговли

#### 3.2. Расширение базы данных
- Добавить таблицу для хранения информации о комиссиях
- Создать таблицу для хранения конфигураций демо счетов
- Расширить [`TradeLog`](src/entities/trade-log.entity.ts:1) дополнительными полями

#### 3.3. Конфигурация
- Добавить возможность настройки параметров демо режима через переменные окружения
- Реализовать динамическое обновление конфигурации без перезапуска приложения

## Детальная реализация

### 1. API для работы с комиссиями

#### 1.1. Получение данных о комиссиях
```typescript
// Метод в HuobiApiService
async getTradingFees(symbol: string): Promise<TradingFeeResponse>

// Интерфейс ответа
interface TradingFeeResponse {
  symbol: string;
  makerFee: number;  // Комиссия для maker ордеров
  takerFee: number;  // Комиссия для taker ордеров
}
```

#### 1.2. Локальное хранение информации о комиссиях
```typescript
// Новая сущность
@Entity()
export class TradingFee {
  @PrimaryGeneratedColumn()
  id: number;
  
  @Column()
  symbol: string;
  
  @Column({ type: 'float' })
  makerFee: number;
  
  @Column({ type: 'float' })
  takerFee: number;
  
  @Column({ type: 'datetime' })
  lastUpdated: Date;
}
```

### 2. Улучшенная логика фейковой торговли

#### 2.1. Модификация метода fakeTrade
```typescript
async fakeTrade(
  type: 'buy' | 'sell', 
  symbol: string, 
  amount: number, 
  price: number,
  orderType: 'market' | 'limit' = 'market'
): Promise<TradeResult> {
  // Получение информации о комиссиях
  const feeInfo = await this.getTradingFee(symbol);
  
  // Расчет комиссии
  const feeAmount = this.calculateFee(amount, price, feeInfo, orderType);
  
  // Расчет итоговой стоимости с учетом комиссии
  const totalCost = type === 'buy' 
    ? (amount * price) + feeAmount 
    : (amount * price) - feeAmount;
  
  // Обновление баланса с учетом комиссии
  // ...
  
  // Логирование операции с информацией о комиссии
  await this.tradeLogRepository.insert({
    symbol,
    type,
    price,
    amount,
    fee: feeAmount,
    orderType,
    timestamp: new Date(),
  });
  
  return { success: true, fee: feeAmount, totalCost };
}
```

#### 2.2. Расчет комиссии
```typescript
private calculateFee(
  amount: number, 
  price: number, 
  feeInfo: TradingFee, 
  orderType: 'market' | 'limit'
): number {
  const tradeValue = amount * price;
  const feeRate = orderType === 'market' ? feeInfo.takerFee : feeInfo.makerFee;
  return tradeValue * feeRate;
}
```

### 3. Расширение сущности TradeLog

```typescript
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

### 4. Интерфейс для торговых провайдеров

```typescript
interface ITradingProvider {
  // Выполнение торговой операции
  executeTrade(
    type: 'buy' | 'sell',
    symbol: string,
    amount: number,
    price?: number,
    orderType?: 'market' | 'limit'
  ): Promise<TradeResult>;
  
  // Получение баланса
  getBalance(): Promise<AccountBalance>;
  
  // Получение истории сделок
  getTradeHistory(symbol?: string, limit?: number): Promise<TradeLog[]>;
}

interface TradeResult {
  success: boolean;
  orderId?: string;
  executedPrice?: number;
  executedAmount?: number;
  fee?: number;
  errorMessage?: string;
}
```

### 5. Фабрика торговых провайдеров

```typescript
@Injectable()
export class TradingProviderFactory {
  constructor(
    private readonly huobiService: HuobiService,
    private readonly fakeAccountService: FakeAccountService,
  ) {}

  createProvider(mode: 'demo' | 'live'): ITradingProvider {
    if (mode === 'demo') {
      return new FakeTradingProvider(this.fakeAccountService);
    } else {
      return new HuobiTradingProvider(this.huobiService);
    }
  }
}
```

### 6. Управление демо счетами

#### 6.1. Новая сущность для демо счетов
```typescript
@Entity()
export class DemoAccount {
  @PrimaryGeneratedColumn()
  id: number;
  
  @Column()
  name: string;
  
  @Column({ type: 'float' })
  initialBalance: number;
  
  @Column({ type: 'json' })
  balances: Record<string, number>; // { usdt: 1000, btc: 0.1, ... }
  
  @Column({ type: 'datetime' })
  createdAt: Date;
  
  @Column({ type: 'datetime', nullable: true })
  lastActive: Date;
  
  @Column({ type: 'json' })
  configuration: DemoAccountConfig;
}

interface DemoAccountConfig {
  tradingPairs: string[];
  strategy: string;
  riskLevel: 'low' | 'medium' | 'high';
}
```

#### 6.2. Сервис для управления демо счетами
```typescript
@Injectable()
export class DemoAccountService {
  // Создание нового демо счета
  async createDemoAccount(name: string, initialBalance: number): Promise<DemoAccount>
  
  // Получение списка демо счетов
  async getDemoAccounts(): Promise<DemoAccount[]>
  
  // Сброс демо счета
  async resetDemoAccount(accountId: number): Promise<void>
  
  // Получение статистики по демо счету
  async getAccountStatistics(accountId: number): Promise<AccountStatistics>
}

interface AccountStatistics {
  totalTrades: number;
  profitableTrades: number;
  losingTrades: number;
  totalProfit: number;
  totalLoss: number;
  profitFactor: number;
  maxDrawdown: number;
  currentBalance: number;
  returnPercentage: number;
}
```

## План реализации

### Этап 1: Подготовка (1-2 дня)
1. Изучение документации Huobi API для получения информации о комиссиях
2. Создание новой структуры модулей
3. Расширение существующих сущностей базы данных

### Этап 2: Реализация логики комиссий (2-3 дня)
1. Интеграция с API для получения ставок комиссий
2. Реализация кэширования информации о комиссиях
3. Модификация логики фейковой торговли с учетом комиссий

### Этап 3: Рефакторинг архитектуры (3-4 дня)
1. Создание интерфейса ITradingProvider
2. Реализация фабрики торговых провайдеров
3. Рефакторинг существующего кода для использования новой архитектуры

### Этап 4: Управление демо счетами (2-3 дня)
1. Реализация сущности DemoAccount
2. Создание DemoAccountService
3. Разработка API эндпоинтов для управления демо счетами

### Этап 5: Аналитика и отчетность (2-3 дня)
1. Реализация расчета статистики торговли
2. Создание API для получения аналитических данных
3. Разработка механизма экспорта истории сделок

### Этап 6: Тестирование и отладка (2-3 дня)
1. Написание unit-тестов для новой функциональности
2. Интеграционное тестирование всего процесса
3. Тестирование производительности и нагрузочное тестирование

## API эндпоинты

### Управление демо счетами
- `POST /api/demo/accounts` - Создание нового демо счета
- `GET /api/demo/accounts` - Получение списка демо счетов
- `GET /api/demo/accounts/:id` - Получение информации о демо счете
- `PUT /api/demo/accounts/:id/reset` - Сброс демо счета
- `DELETE /api/demo/accounts/:id` - Удаление демо счета

### Аналитика и статистика
- `GET /api/demo/accounts/:id/statistics` - Получение статистики по демо счету
- `GET /api/demo/accounts/:id/trades` - Получение истории сделок
- `GET /api/demo/accounts/:id/performance` - Получение графика производительности
- `GET /api/demo/accounts/:id/export` - Экспорт истории сделок

### Управление торговлей
- `POST /api/trading/execute` - Выполнение торговой операции
- `GET /api/trading/status` - Получение текущего статуса торговли
- `POST /api/trading/stop` - Остановка автоматической торговли
- `POST /api/trading/start` - Запуск автоматической торговли

## Конфигурация

### Переменные окружения
```
# Режим торговли (demo/live)
TRADING_MODE=demo

# Начальный баланс для демо счета
DEMO_INITIAL_BALANCE=1000

# Период обновления информации о комиссиях (в минутах)
FEE_UPDATE_INTERVAL=60

# Торговые пары для демо режима
DEMO_TRADING_PAIRS=btcusdt,tonusdt,trumpusdt

# Стратегия по умолчанию
DEFAULT_STRATEGY=ema_rsi

# Уровень риска по умолчанию (low/medium/high)
DEFAULT_RISK_LEVEL=medium
```

## Заключение

Реализация данного технического задания позволит значительно улучшить функциональность сервиса, предоставив пользователям полноценный демо режим для тестирования торговых стратегий без риска реальных средств. Учет комиссий сделает симуляцию более реалистичной, а расширенная аналитика поможет оценить эффективность различных подходов к торговле.