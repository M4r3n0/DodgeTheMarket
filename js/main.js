/**
 * Main Application - WITH FUTURE TIME RANGE
 */

import { PriceGenerator } from './priceGenerator.js';
import { ProbabilityEngine } from './probability.js';
import { ChartManager } from './chart.js';
import { GridOverlay } from './grid.js';
import { BettingManager } from './betting.js';
import { GameManager } from './game.js';

class Application {
    constructor() {
        this.priceGenerator = null;
        this.probabilityEngine = null;
        this.chartManager = null;
        this.gridOverlay = null;
        this.bettingManager = null;
        this.gameManager = null;

        this.currentMode = null;
        this.gridUpdateInterval = null;

        this.modeSelector = document.getElementById('modeSelector');
        this.gameArea = document.getElementById('gameArea');
        this.currentPriceDisplay = document.getElementById('currentPrice');
        this.exitGameBtn = document.getElementById('exitGameBtn');

        this.initialize();
    }

    async initialize() {
        console.log('🎮 Initializing Dodge the Market...');

        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const mode = btn.dataset.mode;
                this.startGame(mode);
            });
        });

        this.exitGameBtn.addEventListener('click', () => this.exitGame());

        console.log('✅ Application ready!');
    }

    startGame(mode) {
        console.log(`🚀 Starting game in ${mode} mode...`);

        this.currentMode = mode;
        this.modeSelector.classList.add('hidden');
        this.gameArea.classList.remove('hidden');

        this.initializeGameSystems();
        this.setupPriceGeneration();
        this.gameManager.startGame(mode);

        this.gridUpdateInterval = setInterval(() => {
            if (this.gameManager.gameState === 'idle') {
                this.gridOverlay.generateCells();
                this.gridOverlay.draw();
            }
        }, 5000);
    }

    initializeGameSystems() {
        this.priceGenerator = new PriceGenerator({
            basePrice: 50000,
            volatility: 0.015,
            drift: 0.0001,
            interval: 500,
        });

        this.probabilityEngine = new ProbabilityEngine(this.priceGenerator);

        this.chartManager = new ChartManager('chart');
        this.chartManager.initialize();

        const historicalData = this.priceGenerator.generateHistoricalData(100, 30);

        // CRITICAL FIX: Generate dummy future bars so the chart has indices/space
        const lastCandle = historicalData[historicalData.length - 1];
        const lastTime = lastCandle.time;
        const futureBars = [];
        const barInterval = 30; // 30s bars

        // ADD 10 dummy bars (5 minutes of future: 10 * 30s)
        for (let i = 1; i <= 10; i++) {
            futureBars.push({
                time: lastTime + (i * barInterval),
                value: null
            });
        }

        this.chartManager.setData(historicalData); // Store real candles

        // CRITICAL FIX: Put dummy bars in GHOST series, not the main line series
        // This prevents the "Cannot update oldest data" error when the live price ticks
        const ghostPoints = futureBars.map(bar => ({
            time: bar.time,
            value: lastCandle.close
        }));
        this.chartManager.ghostSeries.setData(ghostPoints);

        const futureTime = lastTime + (10 * barInterval);

        // Show 2 mins history, 5 mins future
        this.chartManager.chart.timeScale().setVisibleRange({
            from: lastTime - (4 * barInterval),
            to: futureTime
        });

        console.log(`🚀 Future zone forced to: ${new Date(futureTime * 1000).toLocaleTimeString()}`);

        console.log(`📅 Last candle time: ${new Date(lastTime * 1000).toLocaleTimeString()}`);
        console.log(`📅 Future zone extends to: ${new Date(futureTime * 1000).toLocaleTimeString()}`);
        console.log(`⏰ Current real time: ${new Date().toLocaleTimeString()}`);

        this.gridOverlay = new GridOverlay('gridCanvas', this.chartManager, this.probabilityEngine);
        this.bettingManager = new BettingManager(this.gridOverlay, this.probabilityEngine);
        this.gameManager = new GameManager(
            this.chartManager,
            this.gridOverlay,
            this.bettingManager,
            this.priceGenerator
        );

        console.log('✅ All systems initialized');
        console.log(`📊 Grid: ${this.gridOverlay.cells.length} cells`);
        console.log(`💰 Balance: $${this.bettingManager.balance}`);
    }

    setupPriceGeneration() {
        let currentCandleStart = Date.now() / 1000;
        let candleData = {
            time: currentCandleStart,
            open: this.priceGenerator.currentPrice,
            high: this.priceGenerator.currentPrice,
            low: this.priceGenerator.currentPrice,
            close: this.priceGenerator.currentPrice,
        };

        this.priceGenerator.start((tick) => {
            const currentTime = tick.time;

            candleData.close = tick.price;
            candleData.high = Math.max(candleData.high, tick.price);
            candleData.low = Math.min(candleData.low, tick.price);

            this.chartManager.updateCandle({ ...candleData });
            this.updatePriceDisplay(tick.price, tick.change);
            this.gridOverlay.draw();

            if (currentTime - currentCandleStart >= 30) {
                currentCandleStart = currentTime;
                candleData = {
                    time: currentCandleStart,
                    open: tick.price,
                    high: tick.price,
                    low: tick.price,
                    close: tick.price,
                };
            }
        });
    }

    updatePriceDisplay(price, change) {
        this.currentPriceDisplay.textContent = `$${price.toFixed(2)}`;

        if (change > 0) {
            this.currentPriceDisplay.style.color = '#00ff88';
        } else if (change < 0) {
            this.currentPriceDisplay.style.color = '#ff0055';
        } else {
            this.currentPriceDisplay.style.color = '#00f3ff';
        }
    }

    exitGame() {
        if (this.gridUpdateInterval) {
            clearInterval(this.gridUpdateInterval);
        }

        if (this.priceGenerator) {
            this.priceGenerator.stop();
        }

        if (this.gameManager) {
            this.gameManager.destroy();
        }

        if (this.chartManager) {
            this.chartManager.destroy();
        }

        if (this.gridOverlay) {
            this.gridOverlay.destroy();
        }

        this.priceGenerator = null;
        this.probabilityEngine = null;
        this.chartManager = null;
        this.gridOverlay = null;
        this.bettingManager = null;
        this.gameManager = null;

        this.gameArea.classList.add('hidden');
        this.modeSelector.classList.remove('hidden');
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        window.app = new Application();
    });
} else {
    window.app = new Application();
}
