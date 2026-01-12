# CryptoTrader - Crypto Trading Learning Platform

## Overview
A comprehensive web application for learning cryptocurrency trading through paper trading with virtual money, education modules, and portfolio management.

## Features

### 1. Dashboard
- Portfolio summary (Total Value, Cash Balance, Holdings Value, P&L)
- Real-time Top 10 cryptocurrency prices with 7-day sparkline charts
- Price change indicators (1h, 24h, 7d percentages)
- Auto-refresh every 30 seconds

### 2. Paper Trading
- Virtual $10,000 starting balance
- Buy/Sell functionality for Top 10 cryptos
- Quick percentage buttons (25%, 50%, 75%, 100%)
- Real-time price display
- Trade execution with portfolio updates

### 3. Portfolio Management
- Holdings overview with current values
- Trade history with timestamps
- P&L tracking (absolute and percentage)
- Reset portfolio functionality

### 4. Price Alerts
- Create alerts for price above/below targets
- Active alerts list with status
- Delete functionality

### 5. Trading Journal
- Create journal entries with title and content
- Market mood selection (Bullish/Neutral/Bearish)
- Lessons learned section
- View and delete entries

### 6. Education Modules
- 5 comprehensive trading lessons:
  - What is Cryptocurrency? (beginner)
  - Understanding Market Orders (beginner)
  - Reading Candlestick Charts (intermediate)
  - Risk Management Basics (intermediate)
  - Technical Indicators (intermediate)
- Interactive quizzes with scoring

### 7. Settings
- Telegram Bot configuration (for future price alerts)
- Coinbase API configuration (for future real portfolio tracking)
- Step-by-step setup instructions

## Tech Stack

### Backend
- **Framework**: FastAPI (Python)
- **Database**: MongoDB
- **API**: CoinGecko for live crypto prices (with fallback data)

### Frontend
- **Framework**: React 19
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI
- **Notifications**: Sonner toast
- **Routing**: React Router DOM
- **HTTP Client**: Axios

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/prices` | GET | Get all crypto prices |
| `/api/portfolio` | GET | Get user portfolio |
| `/api/trade` | POST | Execute paper trade |
| `/api/trades` | GET | Get trade history |
| `/api/alerts` | GET/POST | Manage price alerts |
| `/api/alerts/{id}` | DELETE | Delete alert |
| `/api/journal` | GET/POST | Manage journal entries |
| `/api/journal/{id}` | DELETE | Delete entry |
| `/api/education` | GET | Get education modules |
| `/api/reset-portfolio` | POST | Reset to $10,000 |
| `/api/telegram/configure` | POST | Configure Telegram |
| `/api/coinbase/configure` | POST | Configure Coinbase |

## Supported Cryptocurrencies
1. Bitcoin (BTC)
2. Ethereum (ETH)
3. BNB (BNB)
4. Solana (SOL)
5. XRP (XRP)
6. Dogecoin (DOGE)
7. Cardano (ADA)
8. Avalanche (AVAX)
9. Shiba Inu (SHIB)
10. Polkadot (DOT)

## Future Enhancements
- [ ] Active Telegram bot notifications
- [ ] Coinbase portfolio sync (read-only)
- [ ] More education modules
- [ ] Chart visualizations
- [ ] Social trading features
- [ ] Leaderboard for paper trading

## Notes
- CoinGecko API has rate limits; fallback mock data is used when rate limited
- Telegram bot notifications are configured but not yet sending (placeholder)
- Coinbase integration stores credentials but doesn't fetch real data yet
