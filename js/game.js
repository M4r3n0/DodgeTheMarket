/**
 * Game Module
 * Manages game state, rounds, and win/loss conditions
 */

export class GameManager {
    constructor(chartManager, gridOverlay, bettingManager, priceGenerator) {
        this.chartManager = chartManager;
        this.gridOverlay = gridOverlay;
        this.bettingManager = bettingManager;
        this.priceGenerator = priceGenerator;

        this.gameMode = null;
        this.gameState = 'idle'; // idle, betting, active, complete
        this.roundDuration = 300000; // 5 minutes
        this.bettingPhase = 20000; // 20 seconds
        this.currentBet = null;

        this.roundStartTime = null;
        this.roundEndTime = null;
        this.timerInterval = null;
        this.collisionCheckInterval = null;

        this.survivalMultiplier = 1.0;
        this.survivalIncrement = 0.1; // 10% per second

        // DOM elements
        this.elements = {
            gameStatus: document.getElementById('gameStatus').querySelector('.status-indicator'),
            roundTimer: document.getElementById('roundTimer'),
            currentMode: document.getElementById('currentMode'),
            roundDuration: document.getElementById('roundDuration'),
            placeBetBtn: document.getElementById('placeBetBtn'),
            notification: document.getElementById('notification'),
            notificationIcon: document.getElementById('notificationIcon'),
            notificationTitle: document.getElementById('notificationTitle'),
            notificationMessage: document.getElementById('notificationMessage'),
            playAgainBtn: document.getElementById('playAgainBtn'),
        };

        this.initialize();
    }

    /**
     * Initialize game manager
     */
    initialize() {
        this.elements.placeBetBtn.addEventListener('click', () => this.onPlaceBet());
        this.elements.playAgainBtn.addEventListener('click', () => this.playAgain());

        this.updateDisplay();
    }

    /**
     * Start a new game with selected mode
     */
    startGame(mode) {
        this.gameMode = mode;
        this.gameState = 'idle';
        this.survivalMultiplier = 1.0;

        // Set mode-specific settings
        if (mode === 'classic') {
            this.roundDuration = 300000; // 5 mins
            this.bettingPhase = 20000;
        } else if (mode === 'survival') {
            this.roundDuration = 600000; // 10 mins
            this.bettingPhase = 30000;
        }

        this.gridOverlay.setRoundDuration(this.roundDuration);
        this.elements.currentMode.textContent = mode.charAt(0).toUpperCase() + mode.slice(1);
        this.elements.roundDuration.textContent = `${this.roundDuration / 1000}s`;

        this.bettingManager.setEnabled(true);
        this.updateDisplay();
    }

    /**
     * Handle place bet button click
     */
    onPlaceBet() {
        if (this.gameState !== 'idle') return;

        const bet = this.bettingManager.placeBet();
        if (!bet) return;

        this.currentBet = bet;
        this.startBettingPhase();
    }

    /**
     * Start betting phase countdown
     */
    startBettingPhase() {
        this.gameState = 'betting';
        this.bettingManager.setEnabled(false);
        this.updateDisplay();

        let timeLeft = this.bettingPhase;

        this.timerInterval = setInterval(() => {
            timeLeft -= 100;
            this.updateTimer(timeLeft);

            if (timeLeft <= 0) {
                clearInterval(this.timerInterval);
                this.startActivePhase();
            }
        }, 100);
    }

    /**
     * Start active round phase
     */
    startActivePhase() {
        this.gameState = 'active';
        this.roundStartTime = Date.now();
        this.roundEndTime = this.roundStartTime + this.roundDuration;
        this.updateDisplay();

        // Start collision detection
        this.collisionCheckInterval = setInterval(() => {
            this.checkCollision();
        }, 100);

        // Start timer
        this.timerInterval = setInterval(() => {
            const timeLeft = this.roundEndTime - Date.now();
            this.updateTimer(timeLeft);

            // Update survival multiplier
            if (this.gameMode === 'survival') {
                this.updateSurvivalMultiplier();
            }

            if (timeLeft <= 0) {
                this.handleWin();
            }
        }, 100);
    }

    /**
     * Check for collision with selected cells
     */
    checkCollision() {
        const currentPrice = this.chartManager.getCurrentPrice();
        const currentTime = Date.now() / 1000;

        const hitCell = this.gridOverlay.checkCollision(currentPrice, currentTime);

        if (hitCell) {
            console.log(`🎯 HIT! Price ${currentPrice.toFixed(2)} at ${new Date(currentTime * 1000).toLocaleTimeString()} entered cell ${hitCell.id}`);
            this.handleLoss(hitCell);
        }
    }

    /**
     * Update survival mode multiplier
     */
    updateSurvivalMultiplier() {
        const elapsed = (Date.now() - this.roundStartTime) / 1000;
        this.survivalMultiplier = 1.0 + (elapsed * this.survivalIncrement);
        this.bettingManager.elements.totalMultiplier.textContent =
            `${(this.currentBet.multiplier * this.survivalMultiplier).toFixed(2)}x`;
        this.bettingManager.elements.potentialWin.textContent =
            `$${(this.currentBet.amount * this.currentBet.multiplier * this.survivalMultiplier).toFixed(2)}`;
    }

    /**
     * Handle win condition
     */
    handleWin() {
        this.stopRound();
        this.gameState = 'complete';

        let finalMultiplier = this.currentBet.multiplier;
        if (this.gameMode === 'survival') {
            finalMultiplier *= this.survivalMultiplier;
        }

        const payout = this.currentBet.amount * finalMultiplier;
        this.bettingManager.handleWin(payout);

        this.showNotification(
            'win',
            '🎉',
            'YOU WIN!',
            `Payout: $${payout.toFixed(2)} (${finalMultiplier.toFixed(2)}x)`
        );

        this.createWinParticles();
    }

    /**
     * Handle loss condition
     */
    handleLoss(hitCell) {
        this.stopRound();
        this.gameState = 'complete';

        this.bettingManager.handleLoss();

        this.showNotification(
            'loss',
            '💥',
            'YOU LOSE!',
            `Price hit cell ${hitCell.id} - Better luck next time!`
        );
    }

    /**
     * Stop the round
     */
    stopRound() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }

        if (this.collisionCheckInterval) {
            clearInterval(this.collisionCheckInterval);
            this.collisionCheckInterval = null;
        }
    }

    /**
     * Update timer display
     */
    updateTimer(timeLeft) {
        const seconds = Math.max(0, Math.ceil(timeLeft / 1000));
        const minutes = Math.floor(seconds / 60);
        const secs = seconds % 60;

        this.elements.roundTimer.textContent =
            `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;

        // Add urgent class when < 10 seconds
        if (seconds < 10 && this.gameState === 'active') {
            this.elements.roundTimer.classList.add('urgent');
        } else {
            this.elements.roundTimer.classList.remove('urgent');
        }
    }

    /**
     * Update game display
     */
    updateDisplay() {
        // Update status indicator
        this.elements.gameStatus.className = 'status-indicator ' + this.gameState;

        const statusText = {
            idle: 'WAITING',
            betting: 'GET READY',
            active: 'ROUND ACTIVE',
            complete: 'COMPLETE'
        };

        this.elements.gameStatus.textContent = statusText[this.gameState] || 'WAITING';
    }

    /**
     * Show win/loss notification
     */
    showNotification(type, icon, title, message) {
        const notification = this.elements.notification;
        const content = notification.querySelector('.notification-content');

        content.className = `notification-content ${type}`;
        this.elements.notificationIcon.textContent = icon;
        this.elements.notificationTitle.textContent = title;
        this.elements.notificationMessage.textContent = message;

        notification.classList.remove('hidden');
        notification.classList.add('animate-fade-in');
    }

    /**
     * Hide notification
     */
    hideNotification() {
        this.elements.notification.classList.add('hidden');
        this.elements.notification.classList.remove('animate-fade-in');
    }

    /**
     * Play again
     */
    playAgain() {
        this.hideNotification();
        this.bettingManager.reset();
        this.gameState = 'idle';
        this.currentBet = null;
        this.survivalMultiplier = 1.0;
        this.bettingManager.setEnabled(true);
        this.updateDisplay();
    }

    /**
     * Create win particle effects
     */
    createWinParticles() {
        const notification = this.elements.notification;
        const particleCount = 30;

        for (let i = 0; i < particleCount; i++) {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.left = '50%';
            particle.style.top = '50%';
            particle.style.background = `hsl(${Math.random() * 60 + 160}, 100%, 60%)`;

            const angle = (Math.PI * 2 * i) / particleCount;
            const distance = 100 + Math.random() * 100;
            const tx = Math.cos(angle) * distance;
            const ty = Math.sin(angle) * distance;

            particle.style.setProperty('--tx', `${tx}px`);
            particle.style.setProperty('--ty', `${ty}px`);

            notification.appendChild(particle);

            setTimeout(() => particle.remove(), 1000);
        }
    }

    /**
     * Get game state
     */
    getGameState() {
        return this.gameState;
    }

    /**
     * Clean up
     */
    destroy() {
        this.stopRound();
    }
}
