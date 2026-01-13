// Как выбрать правильное значение для length
// Выбор значения зависит от вашей стратегии и стиля анализа рынка:

// Краткосрочные трейдеры:
// Используют маленький length, например, 5 или 9, для большей чувствительности к изменениям.
// Это помогает быстро реагировать на изменения трендов.
// Долгосрочные трейдеры:
// Используют более высокий length, например, 20, 50 или даже 200, чтобы сгладить краткосрочные колебания и фокусироваться на долгосрочных трендах.
// Стандартные значения:
// Для SMA/EMA: Обычно используют 10, 20, или 50 для среднесрочного анализа, а также 100 или 200 для долгосрочных трендов.
// Для RSI: Чаще всего используется стандартное значение 14, предложенное автором метода Дж. Уэллсом Уайлдером.

// Примеры использования
// SMA для 20 периодов:
// Подходит для анализа средней цены в краткосрочном периоде.
// EMA для 50 периодов:
// Чувствительнее к изменениям тренда и подходит для среднесрочного анализа.
// RSI для 14 периодов:
// Используется для оценки состояния перекупленности (>70) или перепроданности (<30).

/**
 * Расчёт SMA (Simple Moving Average).
 * SMA вычисляет простое среднее значение цен за определённый период.
 * Например, SMA с длиной 5 для цен [1, 2, 3, 4, 5] будет (1+2+3+4+5)/5 = 3.
 * @param prices Массив цен закрытия.
 * @param length Длина окна для расчёта SMA.
 * @returns Массив значений SMA.
 */
export function calculateSMA(prices: number[], length: number): number[] {
    const smaValues: number[] = [];

    for (let i = 0; i <= prices.length - length; i++) {
        const window = prices.slice(i, i + length);
        const sum = window.reduce((acc, price) => acc + price, 0);
        smaValues.push(sum / length);
    }

    return smaValues;
}

/**
 * Расчёт EMA (Exponential Moving Average).
 * EMA придаёт больший вес последним ценам, что делает его более чувствительным к недавним изменениям цен.
 * Например, EMA использует коэффициент сглаживания (multiplier) для постепенного уменьшения влияния старых данных.
 * @param prices Массив цен закрытия.
 * @param length Длина окна для расчёта EMA.
 * @returns Массив значений EMA.
 */
export function calculateEMA(prices: number[], length: number): number[] {
    const emaValues: number[] = [];
    const multiplier = 2 / (length + 1);

    prices.forEach((price, index) => {
        if (index === 0) {
            emaValues.push(price); // Первое значение EMA = первая цена
        } else {
            const prevEMA = emaValues[index - 1];
            emaValues.push((price - prevEMA) * multiplier + prevEMA);
        }
    });

    return emaValues;
}

/**
 * Расчёт RSI (Relative Strength Index).
 * RSI измеряет скорость и изменение цен. Значения RSI находятся в диапазоне от 0 до 100.
 * RSI > 70 указывает на перекупленность рынка, RSI < 30 — на перепроданность.
 * Рассчитывается на основе среднего прироста и среднего убытка за определённый период.
 * @param prices Массив цен закрытия.
 * @param length Длина окна для расчёта RSI.
 * @returns Массив значений RSI.
 */
export function calculateRSI(prices: number[], length: number): number[] {
    const rsiValues: number[] = [];

    for (let i = length; i < prices.length; i++) {
        const window = prices.slice(i - length, i);
        const gains = window.map((price, index, arr) => (index > 0 && price > arr[index - 1] ? price - arr[index - 1] : 0));
        const losses = window.map((price, index, arr) => (index > 0 && price < arr[index - 1] ? arr[index - 1] - price : 0));

        const avgGain = gains.reduce((acc, gain) => acc + gain, 0) / length;
        const avgLoss = losses.reduce((acc, loss) => acc + loss, 0) / length;

        const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
        const rsi = 100 - 100 / (1 + rs);

        rsiValues.push(rsi);
    }

    return rsiValues;
}
