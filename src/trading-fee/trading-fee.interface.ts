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