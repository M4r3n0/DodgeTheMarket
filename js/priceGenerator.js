/**
 * Price Generator Module
 * Generates realistic simulated price data using Geometric Brownian Motion
 */

export class PriceGenerator {
    constructor(config = {}) {
        this.basePrice = config.basePrice || 50000;
        this.volatility = config.volatility || 0.02;
        this.drift = config.drift || 0.0001;
        this.currentPrice = this.basePrice;
        this.interval = config.interval || 1000; // ms
        this.history = [];
        this.callback = null;
        this.timerId = null;
    }

    /**
     * Generate a single price tick using Geometric Brownian Motion
     */
    generateTick() {
        // Random walk with drift and volatility
        const dt = this.interval / 1000; // Convert to seconds
        const randomShock = this.gaussianRandom() * Math.sqrt(dt);
        const drift = this.drift * dt;
        const change = this.volatility * randomShock + drift;
        
        // Update price
        this.currentPrice = this.currentPrice * (1 + change);
        
        // Ensure price doesn't go negative or too extreme
        this.currentPrice = Math.max(this.currentPrice, this.basePrice * 0.5);
        this.currentPrice = Math.min(this.currentPrice, this.basePrice * 2);
        
        const tick = {
            time: Date.now() / 1000, // Unix timestamp in seconds
            price: this.currentPrice,
            change: change
        };
        
        this.history.push(tick);
        
        // Keep only last 500 ticks
        if (this.history.length > 500) {
            this.history.shift();
        }
        
        return tick;
    }

    /**
     * Generate candlestick data
     */
    generateCandle(duration = 60000) { // 1 minute default
        const numTicks = Math.floor(duration / this.interval);
        const ticks = [];
        
        for (let i = 0; i < numTicks; i++) {
            ticks.push(this.generateTick());
        }
        
        if (ticks.length === 0) return null;
        
        const open = ticks[0].price;
        const close = ticks[ticks.length - 1].price;
        const high = Math.max(...ticks.map(t => t.price));
        const low = Math.min(...ticks.map(t => t.price));
        const time = ticks[ticks.length - 1].time;
        
        return { time, open, high, low, close };
    }

    /**
     * Generate historical candlestick data
     */
    generateHistoricalData(numCandles = 100, candleDuration = 60) {
        const candles = [];
        const now = Date.now() / 1000;
        
        for (let i = numCandles - 1; i >= 0; i--) {
            const time = now - (i * candleDuration);
            
            // Generate some random price movement
            const change = (this.gaussianRandom() * this.volatility * 0.5);
            this.currentPrice = this.currentPrice * (1 + change);
            
            const basePrice = this.currentPrice;
            const open = basePrice;
            const close = basePrice * (1 + this.gaussianRandom() * this.volatility * 0.3);
            const high = Math.max(open, close) * (1 + Math.abs(this.gaussianRandom()) * this.volatility * 0.2);
            const low = Math.min(open, close) * (1 - Math.abs(this.gaussianRandom()) * this.volatility * 0.2);
            
            candles.push({ time, open, high, low, close });
            this.currentPrice = close;
        }
        
        return candles;
    }

    /**
     * Start generating real-time price updates
     */
    start(callback) {
        this.callback = callback;
        this.timerId = setInterval(() => {
            const tick = this.generateTick();
            if (this.callback) {
                this.callback(tick);
            }
        }, this.interval);
    }

    /**
     * Stop generating price updates
     */
    stop() {
        if (this.timerId) {
            clearInterval(this.timerId);
            this.timerId = null;
        }
    }

    /**
     * Get recent price history
     */
    getHistory(count = 50) {
        return this.history.slice(-count);
    }

    /**
     * Calculate recent volatility
     */
    getRecentVolatility(periods = 20) {
        if (this.history.length < periods) {
            return this.volatility;
        }
        
        const recentHistory = this.history.slice(-periods);
        const returns = [];
        
        for (let i = 1; i < recentHistory.length; i++) {
            const ret = Math.log(recentHistory[i].price / recentHistory[i - 1].price);
            returns.push(ret);
        }
        
        const mean = returns.reduce((sum, r) => sum + r, 0) / returns.length;
        const variance = returns.reduce((sum, r) => sum + Math.pow(r - mean, 2), 0) / returns.length;
        
        return Math.sqrt(variance);
    }

    /**
     * Box-Muller transform for Gaussian random numbers
     */
    gaussianRandom() {
        let u = 0, v = 0;
        while (u === 0) u = Math.random();
        while (v === 0) v = Math.random();
        return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
    }

    /**
     * Reset to initial state
     */
    reset() {
        this.stop();
        this.currentPrice = this.basePrice;
        this.history = [];
    }
}
