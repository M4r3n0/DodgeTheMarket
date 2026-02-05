/**
 * Chart Module
 * Handles price chart visualization using Lightweight Charts
 */

export class ChartManager {
    constructor(containerId) {
        this.container = document.getElementById(containerId);
        this.chart = null;
        this.lineSeries = null;
        this.ghostSeries = null;
        this.currentPrice = 0;
        this.candles = [];
    }

    /**
     * Initialize the chart
     */
    initialize() {
        this.chart = LightweightCharts.createChart(this.container, {
            width: this.container.clientWidth,
            height: this.container.clientHeight,
            layout: {
                background: { color: '#12121a' },
                textColor: '#a0a0b0',
            },
            grid: {
                vertLines: { color: 'rgba(0, 243, 255, 0.1)' },
                horzLines: { color: 'rgba(0, 243, 255, 0.1)' },
            },
            crosshair: {
                mode: LightweightCharts.CrosshairMode.Normal,
                vertLine: {
                    color: '#00f3ff',
                    width: 1,
                    style: LightweightCharts.LineStyle.Dashed,
                },
                horzLine: {
                    color: '#00f3ff',
                    width: 1,
                    style: LightweightCharts.LineStyle.Dashed,
                },
            },
            rightPriceScale: {
                borderColor: 'rgba(0, 243, 255, 0.2)',
            },
            timeScale: {
                borderColor: 'rgba(0, 243, 255, 0.2)',
                timeVisible: true,
                secondsVisible: true,
            },
        });

        // Create line series
        this.lineSeries = this.chart.addLineSeries({
            color: '#00f3ff',
            lineWidth: 3,
            crosshairMarkerVisible: true,
            crosshairMarkerRadius: 6,
            crosshairMarkerBorderColor: '#00f3ff',
            crosshairMarkerBackgroundColor: '#0a0a0f',
            lastValueVisible: true,
            priceLineVisible: true,
        });

        // Create a hidden "ghost" series to force future time scale visibility
        this.ghostSeries = this.chart.addLineSeries({
            color: 'rgba(0,0,0,0)',
            lineWidth: 0,
            lastValueVisible: false,
            priceLineVisible: false,
            visible: true
        });

        // Disable chart dragging and scaling to prevent grid misalignment
        this.chart.applyOptions({
            handleScroll: false,
            handleScale: false,
            timeScale: {
                rightOffset: 150,
                shiftVisibleRangeOnNewBar: false,
            }
        });

        // Handle window resize
        window.addEventListener('resize', () => this.handleResize());
    }

    /**
     * Set historical data
     */
    setData(candles) {
        this.candles = candles;
        const lineData = candles.map(c => ({ time: c.time, value: c.close }));
        this.lineSeries.setData(lineData);
        if (candles.length > 0) {
            this.currentPrice = candles[candles.length - 1].close;
        }
    }

    /**
     * Update with new candle
     */
    updateCandle(candle) {
        this.lineSeries.update({ time: candle.time, value: candle.close });
        this.currentPrice = candle.close;

        const lastCandle = this.candles[this.candles.length - 1];
        if (lastCandle && lastCandle.time === candle.time) {
            this.candles[this.candles.length - 1] = candle;
        } else {
            this.candles.push(candle);
        }
    }

    /**
     * Get current price
     */
    getCurrentPrice() {
        return this.currentPrice;
    }

    /**
     * Get all candles
     */
    getCandles() {
        return this.candles;
    }

    /**
     * Get visible price range
     */
    getVisibleRange() {
        const timeScale = this.chart.timeScale();
        const visibleRange = timeScale.getVisibleRange();

        if (!visibleRange) return null;


        const visibleCandles = this.candles.filter(c =>
            c.time >= visibleRange.from && c.time <= visibleRange.to
        );

        let minPrice, maxPrice;

        if (visibleCandles.length > 0) {
            const prices = visibleCandles.flatMap(c => [c.high, c.low]);
            minPrice = Math.min(...prices);
            maxPrice = Math.max(...prices);
        } else {
            const basePrice = this.currentPrice || 50000;
            minPrice = basePrice * 0.95;
            maxPrice = basePrice * 1.05;
        }

        return {
            minPrice,
            maxPrice,
            minTime: visibleRange.from,
            maxTime: visibleRange.to,
        };
    }

    /**
     * Convert price to pixel coordinate
     */
    priceToPixel(price) {
        const priceScale = this.lineSeries.priceScale();
        return priceScale.priceToCoordinate(price);
    }

    /**
     * Convert time to pixel coordinate
     */
    timeToPixel(time) {
        const timeScale = this.chart.timeScale();
        return timeScale.timeToCoordinate(time);
    }

    /**
     * Convert pixel to price
     */
    pixelToPrice(pixel) {
        const priceScale = this.lineSeries.priceScale();
        return priceScale.coordinateToPrice(pixel);
    }

    /**
     * Convert pixel to time
     */
    pixelToTime(pixel) {
        const timeScale = this.chart.timeScale();
        return timeScale.coordinateToTime(pixel);
    }

    /**
     * Get chart dimensions
     */
    getDimensions() {
        return {
            width: this.container.clientWidth,
            height: this.container.clientHeight,
        };
    }

    /**
     * Handle window resize
     */
    handleResize() {
        if (this.chart) {
            this.chart.applyOptions({
                width: this.container.clientWidth,
                height: this.container.clientHeight,
            });
        }
    }

    /**
     * Fit content to view
     */
    fitContent() {
        if (this.chart) {
            this.chart.timeScale().fitContent();
        }
    }

    /**
     * Subscribe to crosshair move events
     */
    subscribeCrosshairMove(callback) {
        this.chart.subscribeCrosshairMove(callback);
    }

    /**
     * Clean up
     */
    destroy() {
        if (this.chart) {
            window.removeEventListener('resize', this.handleResize);
            this.chart.remove();
            this.chart = null;
        }
    }
}
