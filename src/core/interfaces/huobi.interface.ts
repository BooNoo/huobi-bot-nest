// Общий интерфейс для всех ответов
export interface ApiResponse<T> {
    status: string;
    data: T;
}

// Интерфейс для аккаунта
export interface Account {
    id: number;
    type: string;
    subtype: string;
    state: string;
}

// Тип для ответа метода /v1/account/accounts
export type AccountsResponse = ApiResponse<Account[]>;


// Общий интерфейс для API ответов с тиком
export interface MarketDetailMergedResponse {
    ch: string;               // Канал (напр. "market.tonusdt.detail.merged")
    status: string;           // Статус ответа ("ok" или "error")
    ts: number;               // Таймштамп
    tick: MarketTick;         // Объект с деталями рынка
}

// Детали рынка (tick)
export interface MarketTick {
    id: number;               // ID тикера
    version: number;          // Версия данных
    open: number;             // Цена открытия
    close: number;            // Цена закрытия
    low: number;              // Минимальная цена
    high: number;             // Максимальная цена
    amount: number;           // Общий объем торгов
    vol: number;              // Общий объем в валюте
    count: number;            // Количество сделок
    bid: [number, number];    // Лучший бид (цена и объем)
    ask: [number, number];    // Лучший аск (цена и объем)
}

// Общий интерфейс для баланса аккаунта
export interface AccountBalanceResponse {
    status: string;       // "ok" или "error"
    data: AccountBalance; // Данные о балансе аккаунта
}

// Данные о балансе аккаунта
export interface AccountBalance {
    id: number;          // ID аккаунта
    type: string;        // Тип аккаунта ("spot", "otc" и т.д.)
    state: string;       // Состояние аккаунта ("working" и т.д.)
    list: AccountAsset[]; // Список активов
}

// Активы аккаунта
export interface AccountAsset {
    currency: string;   // Валюта (например, "ioi")
    type: string;       // Тип актива ("trade", "frozen" и т.д.)
    balance: string;    // Общий баланс
    available: string;  // Доступный баланс
    debt: string;       // Задолженность
    'seq-num': string;  // Последовательный номер
}

// Общий интерфейс для ответа создания ордера
export interface PlaceOrderResponse {
    status: string;   // "ok" или "error"
    data: string;     // ID созданного ордера
    clientOrderId: string; // Клиентский ID ордера (если был передан)
}

// Интерфейс для детальной информации об ордере
export interface OrderDetailsResponse {
    status: string;  // "ok" или "error"
    data: OrderDetails; // Детали ордера
}

// Интерфейс для деталей ордера
export interface OrderDetails {
    id: number;                  // ID ордера
    symbol: string;              // Валютная пара
    'account-id': number;        // ID аккаунта
    'client-order-id': string;   // Клиентский ID ордера
    amount: string;              // Количество
    'market-amount': string;     // Рыночное количество
    'ice-amount': string;        // Iceberg количество
    'is-ice': boolean;           // Является ли iceberg ордером
    price: string;               // Цена
    'created-at': number;        // Время создания (в миллисекундах)
    type: string;                // Тип ордера (например, "sell-limit")
    'field-amount': string;      // Исполненное количество
    'field-cash-amount': string; // Исполненная сумма
    'field-fees': string;        // Комиссия
    'finished-at': number;       // Время завершения (в миллисекундах)
    'updated-at': number;        // Время обновления (в миллисекундах)
    source: string;              // Источник (например, "spot-api")
    state: string;               // Состояние ордера (например, "submitted")
    'canceled-at': number;       // Время отмены (в миллисекундах)
    'canceled-source': string | null; // Источник отмены
    'canceled-source-desc': string | null; // Описание источника отмены
    role: string;                // Роль ордера (например, "none")
}


// Интерфейс для ответа метода получения открытых ордеров
export interface OpenOrdersResponse {
    status: string;       // "ok" или "error"
    data: OpenOrder[];    // Массив открытых ордеров
}

// Интерфейс для деталей одного открытого ордера
export interface OpenOrder {
    symbol: string;                // Валютная пара (например, "tonusdt")
    source: string;                // Источник ордера (например, "api")
    'ice-amount': string;          // Iceberg количество
    amount: string;                // Общее количество
    'account-id': number;          // ID аккаунта
    'created-at': number;          // Время создания (в миллисекундах)
    'filled-cash-amount': string;  // Исполненная сумма
    'filled-fees': string;         // Комиссия
    'client-order-id': string;     // Клиентский ID ордера (если указан)
    price: string;                 // Цена
    'filled-amount': string;       // Исполненное количество
    id: number;                    // ID ордера
    state: string;                 // Состояние ордера (например, "submitted")
    type: string;                  // Тип ордера (например, "sell-limit")
}

// Интерфейс для ответа метода отмены ордера
export interface CancelOrderResponse {
    status: string; // "ok" или "error"
    data: string;   // ID отмененного ордера
}

// Интерфейс для одной торговой пары
export interface TradingPair {
    'base-currency': string;   // Базовая валюта
    'quote-currency': string;  // Котируемая валюта
    'price-precision': number; // Точность цены
    'amount-precision': number; // Точность количества
    'symbol-partition': string; // Категория символа (например, "main")
    'minTradeLimit': number; 
}

// Интерфейс для ответа с торговыми парами
export interface TradingPairsResponse {
    status: string;       // "ok" или "error"
    data: TradingPair[];  // Массив торговых пар
}

export interface Candlestick {
    id: number;         // Временная метка свечи
    open: number;       // Цена открытия
    close: number;      // Цена закрытия
    low: number;        // Минимальная цена
    high: number;       // Максимальная цена
    amount: number;     // Количество монет
    vol: number;        // Объём торгов в валюте
    count: number;      // Количество сделок
  }
  
  export interface CandlestickResponse {
    status: string;      // Статус ответа (например, "ok")
    ts: number;          // Время ответа сервера
    data: Candlestick[]; // Массив свечей
  }
  
  export interface Trade {
    id: number;         // ID сделки
    price: number;      // Цена сделки
    amount: number;     // Количество монет
    direction: 'buy' | 'sell'; // Направление сделки
    ts: number;         // Время сделки
  }
  
  export interface TradeHistoryResponse {
    status: string;      // Статус ответа (например, "ok")
    ts: number;          // Время ответа сервера
    data: {
      id: number;        // ID записи
      ts: number;        // Время записи
      data: Trade[];     // Массив сделок
    }[];
  }

