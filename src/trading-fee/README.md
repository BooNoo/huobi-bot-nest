# Trading Fee Module

Этот модуль предоставляет функциональность для работы с торговыми комиссиями на бирже Huobi.

## API Endpoints

### 1. Получение комиссии для конкретной пары

**GET** `/trading-fee/:symbol`

Возвращает информацию о комиссиях для указанной торговой пары.

**Параметры:**
- `symbol` (string): Символ торговой пары (например, "btcusdt")

**Пример ответа:**
```json
{
  "id": 1,
  "symbol": "BTCUSDT",
  "makerFee": 0.002,
  "takerFee": 0.004,
  "lastUpdated": "2023-01-01T00:00:00.000Z"
}
```

### 2. Получение всех кэшированных комиссий

**GET** `/trading-fee`

Возвращает все комиссии, которые actuellement кэшированы в памяти.

**Пример ответа:**
```json
{
  "fees": [
    {
      "id": 1,
      "symbol": "BTCUSDT",
      "makerFee": 0.002,
      "takerFee": 0.004,
      "lastUpdated": "2023-01-01T00:00:00.000Z"
    },
    {
      "id": 2,
      "symbol": "ETHUSDT",
      "makerFee": 0.002,
      "takerFee": 0.004,
      "lastUpdated": "2023-01-01T00:00:00.000Z"
    }
  ],
  "count": 2
}
```

### 3. Расчет комиссии для сделки

**GET** `/trading-fee/calculate/:symbol?amount=...&price=...&orderType=...`

Рассчитывает комиссию для указанной сделки.

**Параметры:**
- `symbol` (string): Символ торговой пары
- `amount` (number): Количество для покупки/продажи
- `price` (number): Цена сделки
- `orderType` (string, опционально): Тип ордера - "market" (по умолчанию) или "limit"

**Пример запроса:**
```
GET /trading-fee/calculate/btcusdt?amount=0.1&price=20000&orderType=limit
```

**Пример ответа:**
```json
{
  "feeAmount": 4.0,
  "totalCost": 2004.0,
  "makerFee": 0.002,
  "takerFee": 0.004
}
```

### 4. Очистка кэша комиссий

**GET** `/trading-fee/cache/clear`

Очищает кэш комиссий в памяти.

**Пример ответа:**
```json
{
  "message": "Fee cache cleared successfully"
}
```

## Особенности реализации

1. **Кэширование**: Модуль использует кэширование в памяти для быстрого доступа к данным о комиссиях.
2. **Автоматическое обновление**: Комиссии автоматически обновляются каждую минуту через cron-задачу.
3. **Обработка ошибок**: При ошибке получения данных с API используются значения по умолчанию.
4. **Расчет комиссий**: Поддерживается расчет комиссий для maker и taker ордеров.

## Использование в других модулях

Для использования сервиса комиссий в других модулях:

```typescript
import { TradingFeeService } from './trading-fee/trading-fee.service';

// В конструкторе вашего сервиса
constructor(private readonly tradingFeeService: TradingFeeService) {}

// Получение комиссий
const fees = await this.tradingFeeService.getTradingFees('BTCUSDT');

// Расчет комиссии
const feeAmount = this.tradingFeeService.calculateFee(
  amount,
  price,
  fees,
  'market'
);