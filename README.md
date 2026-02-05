# 🎮 DODGE THE MARKET - Real-Time Trading Chart Betting Game

A futuristic betting game where you wager on grid cells around a live trading chart. If the price enters your selected cells, you lose. Dodge all cells for the full round duration to win with probability-based multipliers!

![Game Header](https://img.shields.io/badge/Status-Complete-00ff88?style=for-the-badge)
![Tech](https://img.shields.io/badge/Tech-Vanilla_JS-00f3ff?style=for-the-badge)
![Version](https://img.shields.io/badge/Version-1.0-a855f7?style=for-the-badge)

---

## 🚀 Quick Start

1. **Open the game**: Simply open `index.html` in any modern browser
2. **Select mode**: Choose Classic or Survival
3. **Pick cells**: Click grid cells where you think the price WON'T go
4. **Place bet**: Set your wager and start the round
5. **Win big**: Survive the round to multiply your bet!

---

## ✨ Features

### 🎯 Core Gameplay
- **Real-time price chart** with candlestick visualization
- **Dynamic grid overlay** (10×15 cells) mapped to price-time zones
- **Probability engine** using ATR & Bollinger Bands
- **Collision detection** in real-time
- **Two game modes**: Classic & Survival

### 💡 Intelligent Multipliers
Each cell displays:
- **Hit Probability**: Statistical chance of price reaching that cell
- **Multiplier**: Inversely proportional to probability (1.05x - 100x)
- **Risk Level**: Visual classification (High/Medium/Low)

### 🎨 Futuristic UI
- **Neon aesthetic** with cyan, purple, and pink accents
- **Glassmorphism** panels with backdrop blur
- **Pulsing glow effects** on selected cells
- **Particle animations** on wins
- **Risk-based color coding**:
  - 🔴 Red = High risk (close to price)
  - 🟣 Purple = Medium risk
  - 🔵 Cyan = Low risk (far from price)

---

## 🎮 Game Modes

### Classic Mode
- **Duration**: 30 seconds
- **Multipliers**: Fixed for entire round
- **Strategy**: Risk vs. reward balance

### Survival Mode
- **Duration**: 60 seconds
- **Multipliers**: Increase +10% per second
- **Strategy**: The longer you survive, the bigger the payout!

---

## 🧠 How It Works

### Price Simulation
Uses **Geometric Brownian Motion** to generate realistic price movements:
```
price(t+1) = price(t) × (1 + drift×dt + volatility×√dt×Z)
```

### Probability Calculation
Each cell's hit probability is calculated using:
- Distance from current price
- ATR (Average True Range) for volatility
- Bollinger Band positions
- Time to expiry

### Multiplier Formula
```
multiplier = 0.95 / probability
totalMultiplier = ∏(all selected cell multipliers)
payout = betAmount × totalMultiplier
```

---

## 🗂️ Project Structure

```
dodge-the-market/
├── index.html              # Main entry point
├── README.md              # This file
├── css/
│   ├── main.css          # Design system & layout
│   └── animations.css    # Effects, transitions, particles
└── js/
    ├── main.js           # Application bootstrap
    ├── priceGenerator.js # GBM price simulation
    ├── probability.js    # ATR, BB, hit calculations
    ├── chart.js          # Lightweight Charts integration
    ├── grid.js           # Canvas grid overlay
    ├── betting.js        # Betting UI & balance
    └── game.js           # Round lifecycle & win/loss
```

---

## 🛠️ Tech Stack

- **Vanilla JavaScript** (ES6 Modules)
- **Lightweight Charts** (v4.1.0) - TradingView's charting library
- **HTML5 Canvas** - Grid overlay rendering
- **CSS3** - Animations & glassmorphism
- **No build tools required** - Just open and play!

---

## 🎲 Strategy Guide

### For Beginners
1. Start with **1-2 cells** far from the current price
2. Use **Classic mode** to learn mechanics
3. Watch price patterns for a few rounds before betting big

### Advanced Strategies
- **Volatility Trading**: During high volatility, select cells in expected extremes
- **Trend Following**: In strong trends, avoid cells in the trend direction
- **Bollinger Squeeze**: When bands narrow, expect expansion - select outer cells
- **Survival Grind**: In Survival mode, select very safe cells and let time build your multiplier

### Cell Selection Tips
- **1 cell**: Simple, lower multiplier (2x - 10x typically)
- **3-5 cells**: Balanced approach (10x - 50x range)
- **7+ cells**: High risk, extreme multipliers (100x+ possible)

---

## 📊 Technical Indicators

### ATR (Average True Range)
Measures market volatility over 14 periods. Higher ATR = larger price movements expected.

### Bollinger Bands
Shows price volatility envelope:
- **Upper Band**: 2 std deviations above SMA
- **Middle Band**: 20-period SMA
- **Lower Band**: 2 std deviations below SMA

Cells outside bands = lower probability = higher multipliers!

---

## 🎯 Win Conditions

### You WIN if:
✅ Price avoids ALL selected cells for full round duration  
✅ Timer reaches 00:00 without collision  
✅ Payout = Bet × Total Multiplier (×Survival Factor if applicable)

### You LOSE if:
❌ Price touches ANY selected cell  
❌ Instant round termination  
❌ Bet amount is lost

---

## 🔧 Configuration

Want to tweak the game? Edit these parameters in `js/main.js`:

```javascript
// Price Generator Settings
basePrice: 50000,      // Starting price
volatility: 0.015,     // Price volatility (1.5%)
drift: 0.0001,         // Trend direction
interval: 500,         // Update frequency (ms)

// Grid Settings (in grid.js)
gridRows: 10,          // Number of rows
gridCols: 15,          // Number of columns

// Game Settings (in game.js)
roundDuration: 30000,  // Classic mode duration (ms)
bettingPhase: 10000,   // Betting countdown (ms)
```

---

## 🌐 Browser Compatibility

✅ Chrome/Edge (Chromium)  
✅ Firefox  
✅ Safari (modern versions)  
✅ Opera

Requires ES6 module support (all modern browsers)

---

## 📝 License

This project is open source and free to use for personal or educational purposes.

---

## 🤝 Contributing

Ideas for future enhancements:
- [ ] Sound effects & music
- [ ] Leaderboard system
- [ ] Real market data integration (Binance, Coinbase APIs)
- [ ] Additional game modes (Time Attack, Progressive Jackpot)
- [ ] Multiplayer with WebSocket backend
- [ ] Mobile app version
- [ ] Achievement system

---

## 🎊 Credits

Built with:
- [Lightweight Charts](https://www.tradingview.com/lightweight-charts/) by TradingView
- [Google Fonts](https://fonts.google.com/) (Inter, Rajdhani)
- Mathematical concepts: Geometric Brownian Motion, Technical Analysis

---

## 🎮 Ready to Play?

Open `index.html` and start trading the grid!

**Starting Balance**: $1000  
**Goal**: Turn it into $10,000+

Good luck! 🍀

---

Made with 💙 by Antigravity AI
