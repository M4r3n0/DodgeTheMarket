/**
 * Betting Module
 * Manages betting interface and logic
 */

export class BettingManager {
    constructor(gridOverlay, probabilityEngine) {
        this.gridOverlay = gridOverlay;
        this.probabilityEngine = probabilityEngine;

        this.balance = 1000;
        this.betAmount = 10;
        this.selectedCells = [];

        // DOM elements
        this.elements = {
            balanceValue: document.getElementById('balanceValue'),
            betAmount: document.getElementById('betAmount'),
            selectedCellsList: document.getElementById('selectedCellsList'),
            totalMultiplier: document.getElementById('totalMultiplier'),
            potentialWin: document.getElementById('potentialWin'),
            selectedCount: document.getElementById('selectedCount'),
            placeBetBtn: document.getElementById('placeBetBtn'),
            clearSelectionBtn: document.getElementById('clearSelectionBtn'),
            cellTooltip: document.getElementById('cellTooltip'),
            tooltipProb: document.getElementById('tooltipProb'),
            tooltipMult: document.getElementById('tooltipMult'),
            tooltipRisk: document.getElementById('tooltipRisk'),
        };

        this.initialize();
    }

    /**
     * Initialize betting manager
     */
    initialize() {
        // Set up event listeners
        this.elements.betAmount.addEventListener('input', () => this.updateBetAmount());
        this.elements.clearSelectionBtn.addEventListener('click', () => this.clearSelection());

        // Quick bet buttons
        document.querySelectorAll('.quick-bet').forEach(btn => {
            btn.addEventListener('click', () => {
                const amount = parseInt(btn.dataset.amount);
                this.setBetAmount(amount);
            });
        });

        // Set grid overlay callbacks
        this.gridOverlay.onCellHover = (cell) => this.handleCellHover(cell);
        this.gridOverlay.onSelectionChange = (cells) => this.handleSelectionChange(cells);

        this.updateDisplay();
    }

    /**
     * Handle cell hover - show tooltip
     */
    handleCellHover(cell) {
        if (cell) {
            this.elements.tooltipProb.textContent = cell.displayProbability;
            this.elements.tooltipMult.textContent = `${cell.multiplier}x`;
            this.elements.tooltipRisk.textContent = cell.risk.toUpperCase();
            this.elements.tooltipRisk.style.color = this.probabilityEngine.getRiskColor(cell.risk);

            // Position tooltip near cursor
            this.elements.cellTooltip.classList.remove('hidden');
        } else {
            this.elements.cellTooltip.classList.add('hidden');
        }
    }

    /**
     * Handle selection change
     */
    handleSelectionChange(cells) {
        console.log('Selection changed, cell count:', cells.length);
        this.selectedCells = cells;
        this.updateDisplay();
    }

    /**
     * Update bet amount
     */
    updateBetAmount() {
        let amount = parseFloat(this.elements.betAmount.value);
        amount = Math.max(1, Math.min(amount, this.balance));
        this.betAmount = amount;
        this.elements.betAmount.value = amount;
        this.updateDisplay();
    }

    /**
     * Set bet amount
     */
    setBetAmount(amount) {
        this.betAmount = Math.max(1, Math.min(amount, this.balance));
        this.elements.betAmount.value = this.betAmount;
        console.log('Bet amount set to:', this.betAmount);
        this.updateDisplay();
    }

    /**
     * Clear selection
     */
    clearSelection() {
        this.gridOverlay.clearSelection();
    }

    /**
     * Calculate total multiplier
     */
    calculateTotalMultiplier() {
        if (this.selectedCells.length === 0) return 1.0;

        const multipliers = this.selectedCells.map(cell => cell.multiplier);
        return this.probabilityEngine.calculateTotalMultiplier(multipliers);
    }

    /**
     * Calculate potential win
     */
    calculatePotentialWin() {
        const multiplier = this.calculateTotalMultiplier();
        return this.betAmount * multiplier;
    }

    /**
     * Update display
     */
    updateDisplay() {
        // Balance
        this.elements.balanceValue.textContent = `$${this.balance.toFixed(2)}`;

        // Selected cells count
        this.elements.selectedCount.textContent = this.selectedCells.length;

        // Total multiplier
        const totalMultiplier = this.calculateTotalMultiplier();
        this.elements.totalMultiplier.textContent = `${totalMultiplier.toFixed(2)}x`;

        // Potential win
        const potentialWin = this.calculatePotentialWin();
        this.elements.potentialWin.textContent = `$${potentialWin.toFixed(2)}`;

        // Selected cells list
        this.updateSelectedCellsList();

        // Enable/disable place bet button
        const canPlaceBet = this.selectedCells.length > 0 && this.betAmount > 0 && this.betAmount <= this.balance;
        this.elements.placeBetBtn.disabled = !canPlaceBet;
    }

    /**
     * Update selected cells list
     */
    updateSelectedCellsList() {
        const list = this.elements.selectedCellsList;
        list.innerHTML = '';

        if (this.selectedCells.length === 0) {
            list.innerHTML = '<div class="empty-state">Click grid cells to select</div>';
            return;
        }

        this.selectedCells.forEach(cell => {
            const item = document.createElement('div');
            item.className = 'cell-item';
            item.innerHTML = `
                <span>Cell ${cell.id} (${cell.risk})</span>
                <span class="cell-mult">${cell.multiplier}x</span>
            `;
            list.appendChild(item);
        });
    }

    /**
     * Place bet
     */
    placeBet() {
        if (this.selectedCells.length === 0 || this.betAmount > this.balance) {
            return null;
        }

        // Deduct bet from balance
        this.balance -= this.betAmount;
        this.updateDisplay();

        return {
            amount: this.betAmount,
            cells: [...this.selectedCells],
            multiplier: this.calculateTotalMultiplier(),
            potentialWin: this.calculatePotentialWin(),
        };
    }

    /**
     * Handle bet win
     */
    handleWin(payout) {
        this.balance += payout;
        this.updateDisplay();
    }

    /**
     * Handle bet loss
     */
    handleLoss() {
        // Balance already deducted when bet was placed
        this.updateDisplay();
    }

    /**
     * Get balance
     */
    getBalance() {
        return this.balance;
    }

    /**
     * Set balance
     */
    setBalance(balance) {
        this.balance = balance;
        this.updateDisplay();
    }

    /**
     * Enable/disable betting
     */
    setEnabled(enabled) {
        this.elements.betAmount.disabled = !enabled;
        this.elements.clearSelectionBtn.disabled = !enabled;

        document.querySelectorAll('.quick-bet').forEach(btn => {
            btn.disabled = !enabled;
        });

        this.gridOverlay.setInteractive(enabled);
    }

    /**
     * Reset for new round
     */
    reset() {
        this.clearSelection();
        this.updateDisplay();
    }
}
