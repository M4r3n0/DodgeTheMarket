/**
 * Probability Engine Module - BALANCED VERSION
 * Calculates hit probabilities and multipliers for grid cells
 */

export class ProbabilityEngine {
    constructor(priceGenerator) {
        this.priceGenerator = priceGenerator;
        this.atrPeriod = 14;
        this.bbPeriod = 20;
        this.bbStdDev = 2;
    }

    /**
     * Calculate Average True Range (ATR)
     */
    calculateATR(candles, period = this.atrPeriod) {
        if (candles.length < period) return 100; // Default fallback

        const recentCandles = candles.slice(-period);
        const trueRanges = [];

        for (let i = 1; i < recentCandles.length; i++) {
            const high = recentCandles[i].high;
            const low = recentCandles[i].low;
            const prevClose = recentCandles[i - 1].close;

            const tr = Math.max(
                high - low,
                Math.abs(high - prevClose),
                Math.abs(low - prevClose)
            );

            trueRanges.push(tr);
        }

        return trueRanges.reduce((sum, tr) => sum + tr, 0) / trueRanges.length;
    }

    /**
     * Calculate Bollinger Bands
     */
    calculateBollingerBands(candles, period = this.bbPeriod, stdDev = this.bbStdDev) {
        if (candles.length < period) {
            return {
                upper: 51000,
                middle: 50000,
                lower: 49000,
                bandwidth: 2000
            };
        }

        const recentCandles = candles.slice(-period);
        const closes = recentCandles.map(c => c.close);

        const sma = closes.reduce((sum, price) => sum + price, 0) / closes.length;
        const variance = closes.reduce((sum, price) => sum + Math.pow(price - sma, 2), 0) / closes.length;
        const std = Math.sqrt(variance);

        return {
            upper: sma + (std * stdDev),
            middle: sma,
            lower: sma - (std * stdDev),
            bandwidth: (std * stdDev * 2)
        };
    }

    /**
     * Get cell metadata with GAUSSIAN time-scaled probabilities
     */
    getCellMetadata(targetPrice, currentPrice, cellTime, currentTime, candles) {
        const atr = this.calculateATR(candles);

        // 1. Calculate time exposure (seconds from now)
        const timeElapsed = Math.max(5, cellTime - currentTime);

        // 2. Calculate Standard Deviation (scales by sqrt of time)
        // We use 30 seconds as the normalization factor for ATR
        const sensitivity = 0.8; // Tune this to make game harder/easier
        const sigma = atr * sensitivity * Math.sqrt(timeElapsed / 30);

        // 3. Normalized distance
        const distance = Math.abs(targetPrice - currentPrice);

        // 4. Hit Probability (Gaussian curve: 1.0 at distance 0, decays outward)
        // P_hit = exp(-D^2 / (2 * sigma^2))
        let pHit = Math.exp(-Math.pow(distance, 2) / (2 * Math.pow(sigma, 2)));

        // Clamp hit probability to avoid 0x or Infinity
        pHit = Math.max(0.01, Math.min(0.95, pHit));

        // 5. Win Probability (1 - pHit)
        const pWin = 1 - pHit;

        // 6. Multiplier (1 / pWin)
        const rawMultiplier = 1 / pWin;

        // Multiplier CAPPING: 1.05x min, 20x max
        const multiplier = Math.max(1.05, Math.min(20, rawMultiplier));

        // Risk level for display
        let risk;
        if (pHit > 0.6) risk = 'high';
        else if (pHit > 0.3) risk = 'medium';
        else risk = 'low';

        return {
            probability: pWin,
            pHit,
            displayProbability: `${(pWin * 100).toFixed(1)}%`,
            multiplier: parseFloat(multiplier.toFixed(2)),
            risk,
            atr,
            distance: distance / atr,
            sigma
        };
    }

    /**
     * Calculate total multiplier - USES AVERAGE NOT MULTIPLICATION!
     */
    calculateTotalMultiplier(multipliers) {
        if (multipliers.length === 0) return 1.0;

        // CRITICAL: Use average, not multiplication!
        const sum = multipliers.reduce((total, m) => total + m, 0);
        const average = sum / multipliers.length;

        // Small bonus for multiple selections
        const selectionBonus = 1 + ((multipliers.length - 1) * 0.2); // 20% per extra cell

        const total = average * selectionBonus;

        // HARD CAP at 30x total
        return Math.min(30, parseFloat(total.toFixed(2)));
    }

    /**
     * Get color for risk level
     */
    getRiskColor(risk) {
        const colors = {
            high: '#ff0055',    // Red
            medium: '#a855f7',  // Purple
            low: '#00f3ff'      // Cyan
        };
        return colors[risk] || colors.low;
    }
}
