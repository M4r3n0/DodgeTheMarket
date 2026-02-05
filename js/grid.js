/**
 * Grid Overlay Module - STRICTLY FUTURE GRID
 */

export class GridOverlay {
    constructor(canvasId, chartManager, probabilityEngine) {
        this.canvas = document.getElementById(canvasId);
        this.ctx = this.canvas.getContext('2d');
        this.chartManager = chartManager;
        this.probabilityEngine = probabilityEngine;

        this.cells = [];
        this.selectedCells = new Map();
        this.hoveredCell = null;

        this.gridRows = 10;
        this.gridCols = 12; // INCREASED columns for wider area
        this.roundDuration = 30000;

        this.handleMouseMove = this.handleMouseMove.bind(this);
        this.handleClick = this.handleClick.bind(this);
        this.handleResize = this.handleResize.bind(this);

        this.initialize();
    }

    initialize() {
        this.resizeCanvas();
        this.canvas.addEventListener('mousemove', this.handleMouseMove);
        this.canvas.addEventListener('click', this.handleClick);
        window.addEventListener('resize', this.handleResize);

        setTimeout(() => {
            this.generateCells();
            this.draw();
        }, 500);
    }

    resizeCanvas() {
        const rect = this.canvas.getBoundingClientRect();
        this.canvas.width = rect.width;
        this.canvas.height = rect.height;
    }

    generateCells() {
        const visibleRange = this.chartManager.getVisibleRange();
        if (!visibleRange) {
            console.log('⚠️ No visible range yet');
            return;
        }

        const candles = this.chartManager.getCandles();
        if (candles.length === 0) return;

        const lastCandle = candles[candles.length - 1];
        const lastCandleTime = lastCandle.time;

        // We only care about the range from the last candle to the end of the visible range
        const { minPrice, maxPrice, maxTime } = visibleRange;
        const minTime = lastCandleTime; // Grid starts STRICTLY after the present

        const currentPrice = this.chartManager.getCurrentPrice();

        this.cells = [];

        // Calculate grid boundaries in pixels
        const startX = this.chartManager.timeToPixel(minTime);
        const endX = this.chartManager.timeToPixel(maxTime);
        const gridWidth = endX - startX;

        if (gridWidth <= 0 || startX === null || endX === null) {
            return;
        }

        const cellWidth = gridWidth / this.gridCols;
        const cellHeight = this.canvas.height / this.gridRows;

        const priceStep = (maxPrice - minPrice) / this.gridRows;
        const timeStep = (maxTime - minTime) / this.gridCols;

        for (let row = 0; row < this.gridRows; row++) {
            for (let col = 0; col < this.gridCols; col++) {
                const x = startX + (col * cellWidth);
                const y = row * cellHeight;

                const cellMinPrice = minPrice + (this.gridRows - row - 1) * priceStep;
                const cellMaxPrice = minPrice + (this.gridRows - row) * priceStep;
                const cellCenterPrice = (cellMinPrice + cellMaxPrice) / 2;

                const cellMinTime = minTime + col * timeStep;
                const cellMaxTime = minTime + (col + 1) * timeStep;

                const currentTime = Date.now() / 1000;
                const cellCenterTime = (cellMinTime + cellMaxTime) / 2;

                const metadata = this.probabilityEngine.getCellMetadata(
                    cellCenterPrice,
                    currentPrice,
                    cellCenterTime,
                    currentTime,
                    candles
                );

                const cell = {
                    id: `${row}-${col}`,
                    x, y,
                    width: cellWidth,
                    height: cellHeight,
                    row, col,
                    minPrice: cellMinPrice,
                    maxPrice: cellMaxPrice,
                    centerPrice: cellCenterPrice,
                    minTime: cellMinTime,
                    maxTime: cellMaxTime,
                    ...metadata
                };

                this.cells.push(cell);
            }
        }

        console.log(`✅ Generated ${this.cells.length} future-only cells`);
    }

    handleMouseMove(event) {
        const rect = this.canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        const cell = this.getCellAtPosition(x, y);

        if (cell !== this.hoveredCell) {
            this.hoveredCell = cell;
            this.onCellHover(cell);
            this.draw();
        }
    }

    handleClick(event) {
        event.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;

        const cell = this.getCellAtPosition(x, y);

        if (cell) {
            // Already filtered to future in generateCells, but double check
            const candles = this.chartManager.getCandles();
            const lastCandleTime = candles.length > 0 ? candles[candles.length - 1].time : 0;

            if (cell.minTime >= lastCandleTime) {
                console.log(`✅ Future cell: ${cell.id}, mult: ${cell.multiplier}x`);
                this.toggleCellSelection(cell);
            } else {
                console.log(`🚫 Past cell rejected: ${cell.id}`);
            }
        }
    }

    handleResize() {
        this.resizeCanvas();
        this.generateCells();
        this.draw();
    }

    getCellAtPosition(x, y) {
        return this.cells.find(cell =>
            x >= cell.x && x < cell.x + cell.width &&
            y >= cell.y && y < cell.y + cell.height
        );
    }

    toggleCellSelection(cell) {
        if (this.selectedCells.has(cell.id)) {
            this.selectedCells.delete(cell.id);
        } else {
            this.selectedCells.set(cell.id, cell);
        }

        this.onSelectionChange(Array.from(this.selectedCells.values()));
        this.draw();
    }

    clearSelection() {
        this.selectedCells.clear();
        this.onSelectionChange([]);
        this.draw();
    }

    getSelectedCells() {
        return Array.from(this.selectedCells.values());
    }

    checkCollision(price, time) {
        for (const cell of this.selectedCells.values()) {
            const priceHit = price >= cell.minPrice && price <= cell.maxPrice;
            const timeHit = time >= cell.minTime && time <= cell.maxTime;

            if (priceHit && timeHit) {
                return cell;
            }
        }
        return null;
    }

    draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        for (const cell of this.cells) {
            const isSelected = this.selectedCells.has(cell.id);
            const isHovered = this.hoveredCell && this.hoveredCell.id === cell.id;

            this.drawCell(cell, isSelected, isHovered);
        }
    }

    drawCell(cell, isSelected, isHovered) {
        const ctx = this.ctx;
        const color = this.probabilityEngine.getRiskColor(cell.risk);

        // Background
        if (isSelected) {
            ctx.fillStyle = color + '60';
        } else if (isHovered) {
            ctx.fillStyle = color + '30';
        } else {
            ctx.fillStyle = color + '10'; // Subtle background for available cells
        }

        ctx.fillRect(cell.x, cell.y, cell.width, cell.height);

        // Border
        ctx.strokeStyle = isSelected ? color : (isHovered ? color + 'CC' : color + '40');
        ctx.lineWidth = isSelected ? 3 : (isHovered ? 2 : 1);

        if (isHovered || isSelected) {
            ctx.shadowColor = color;
            ctx.shadowBlur = 10;
        }

        ctx.strokeRect(cell.x, cell.y, cell.width, cell.height);
        ctx.shadowBlur = 0;

        // Multiplier Text
        ctx.fillStyle = isHovered || isSelected ? '#fff' : color;
        ctx.font = isSelected ? 'bold 15px Rajdhani' : '500 13px Rajdhani';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${cell.multiplier}x`, cell.x + cell.width / 2, cell.y + cell.height / 2);
    }

    setRoundDuration(duration) {
        this.roundDuration = duration;
    }

    onCellHover(cell) { }
    onSelectionChange(selectedCells) { }

    setInteractive(interactive) {
        this.canvas.style.pointerEvents = interactive ? 'all' : 'none';
    }

    destroy() {
        this.canvas.removeEventListener('mousemove', this.handleMouseMove);
        this.canvas.removeEventListener('click', this.handleClick);
        window.removeEventListener('resize', this.handleResize);
    }
}
