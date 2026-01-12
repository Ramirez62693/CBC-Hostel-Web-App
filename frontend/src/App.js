import { useState, useEffect, useCallback } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Link, useLocation } from "react-router-dom";
import axios from "axios";
import { Toaster, toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Format currency
const formatCurrency = (num) => {
  if (num === undefined || num === null) return "$0.00";
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: num < 1 ? 6 : 2
  }).format(num);
};

// Format percentage
const formatPercent = (num) => {
  if (num === undefined || num === null) return "0.00%";
  const sign = num >= 0 ? "+" : "";
  return `${sign}${num.toFixed(2)}%`;
};

// Sparkline Component
const Sparkline = ({ data, color }) => {
  if (!data || data.length === 0) return null;
  
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  
  const points = data.map((val, i) => {
    const x = (i / (data.length - 1)) * 100;
    const y = 100 - ((val - min) / range) * 100;
    return `${x},${y}`;
  }).join(' ');
  
  return (
    <svg className="w-24 h-8" viewBox="0 0 100 100" preserveAspectRatio="none">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2"
        points={points}
      />
    </svg>
  );
};

// Navigation Component
const Navigation = () => {
  const location = useLocation();
  
  const navItems = [
    { path: "/", label: "Dashboard", icon: "📊" },
    { path: "/trade", label: "Trade", icon: "💹" },
    { path: "/portfolio", label: "Portfolio", icon: "💼" },
    { path: "/alerts", label: "Alerts", icon: "🔔" },
    { path: "/journal", label: "Journal", icon: "📝" },
    { path: "/learn", label: "Learn", icon: "📚" },
    { path: "/settings", label: "Settings", icon: "⚙️" },
  ];
  
  return (
    <nav className="bg-gray-900 border-b border-gray-800" data-testid="main-navigation">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center space-x-2">
            <span className="text-2xl">🚀</span>
            <span className="text-xl font-bold text-white">CryptoTrader</span>
            <span className="text-xs bg-green-600 text-white px-2 py-0.5 rounded-full">PAPER</span>
          </div>
          <div className="flex space-x-1">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                data-testid={`nav-${item.label.toLowerCase()}`}
                className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  location.pathname === item.path
                    ? "bg-indigo-600 text-white"
                    : "text-gray-300 hover:bg-gray-800 hover:text-white"
                }`}
              >
                <span className="mr-1">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </nav>
  );
};

// Dashboard Page
const Dashboard = ({ prices, portfolio, loading }) => {
  return (
    <div className="space-y-6" data-testid="dashboard-page">
      {/* Portfolio Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <p className="text-gray-400 text-sm">Total Portfolio Value</p>
          <p className="text-2xl font-bold text-white" data-testid="total-value">
            {formatCurrency(portfolio?.total_portfolio_value)}
          </p>
        </div>
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <p className="text-gray-400 text-sm">Cash Balance</p>
          <p className="text-2xl font-bold text-green-400" data-testid="cash-balance">
            {formatCurrency(portfolio?.cash_balance)}
          </p>
        </div>
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <p className="text-gray-400 text-sm">Holdings Value</p>
          <p className="text-2xl font-bold text-blue-400" data-testid="holdings-value">
            {formatCurrency(portfolio?.total_holdings_value)}
          </p>
        </div>
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <p className="text-gray-400 text-sm">Total P&L</p>
          <p className={`text-2xl font-bold ${(portfolio?.total_pnl || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`} data-testid="total-pnl">
            {formatCurrency(portfolio?.total_pnl)} ({formatPercent(portfolio?.total_pnl_percentage)})
          </p>
        </div>
      </div>
      
      {/* Price Table */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
        <div className="p-4 border-b border-gray-700">
          <h2 className="text-lg font-semibold text-white">Top 10 Cryptocurrencies</h2>
        </div>
        {loading ? (
          <div className="p-8 text-center text-gray-400">Loading prices...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full" data-testid="prices-table">
              <thead className="bg-gray-900">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">#</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">Coin</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase">Price</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase">1h %</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase">24h %</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase">7d %</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase">24h Volume</th>
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-400 uppercase">7d Chart</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {prices.map((coin, idx) => (
                  <tr key={coin.id} className="hover:bg-gray-700/50" data-testid={`price-row-${coin.symbol}`}>
                    <td className="px-4 py-4 text-gray-400">{idx + 1}</td>
                    <td className="px-4 py-4">
                      <div className="flex items-center space-x-3">
                        <img src={coin.image} alt={coin.name} className="w-8 h-8 rounded-full" />
                        <div>
                          <p className="font-medium text-white">{coin.name}</p>
                          <p className="text-sm text-gray-400">{coin.symbol}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right font-medium text-white">
                      {formatCurrency(coin.current_price)}
                    </td>
                    <td className={`px-4 py-4 text-right ${(coin.price_change_1h || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {formatPercent(coin.price_change_1h)}
                    </td>
                    <td className={`px-4 py-4 text-right ${(coin.price_change_24h || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {formatPercent(coin.price_change_24h)}
                    </td>
                    <td className={`px-4 py-4 text-right ${(coin.price_change_7d || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                      {formatPercent(coin.price_change_7d)}
                    </td>
                    <td className="px-4 py-4 text-right text-gray-300">
                      {formatCurrency(coin.total_volume)}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex justify-center">
                        <Sparkline 
                          data={coin.sparkline} 
                          color={(coin.price_change_7d || 0) >= 0 ? '#22c55e' : '#ef4444'}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

// Trade Page
const TradePage = ({ prices, portfolio, onTrade }) => {
  const [selectedCrypto, setSelectedCrypto] = useState(null);
  const [tradeType, setTradeType] = useState('buy');
  const [quantity, setQuantity] = useState('');
  const [loading, setLoading] = useState(false);
  
  const selectedPrice = prices.find(p => p.id === selectedCrypto);
  const totalValue = selectedPrice ? parseFloat(quantity || 0) * selectedPrice.current_price : 0;
  const maxBuy = selectedPrice && portfolio ? portfolio.cash_balance / selectedPrice.current_price : 0;
  const holding = portfolio?.holdings?.find(h => h.crypto_id === selectedCrypto);
  const maxSell = holding?.quantity || 0;
  
  const handleTrade = async () => {
    if (!selectedCrypto || !quantity || parseFloat(quantity) <= 0) {
      toast.error('Please select a crypto and enter a valid quantity');
      return;
    }
    
    setLoading(true);
    try {
      await axios.post(`${API}/trade`, {
        crypto_id: selectedCrypto,
        trade_type: tradeType,
        quantity: parseFloat(quantity)
      });
      toast.success(`Successfully ${tradeType === 'buy' ? 'bought' : 'sold'} ${quantity} ${selectedPrice?.symbol}`);
      setQuantity('');
      onTrade();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Trade failed');
    }
    setLoading(false);
  };
  
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" data-testid="trade-page">
      {/* Crypto Selection */}
      <div className="lg:col-span-2 bg-gray-800 rounded-xl border border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Select Cryptocurrency</h2>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {prices.map((coin) => (
            <button
              key={coin.id}
              onClick={() => setSelectedCrypto(coin.id)}
              data-testid={`select-${coin.symbol}`}
              className={`p-4 rounded-lg border transition-all ${
                selectedCrypto === coin.id
                  ? 'border-indigo-500 bg-indigo-500/20'
                  : 'border-gray-700 bg-gray-900 hover:border-gray-600'
              }`}
            >
              <img src={coin.image} alt={coin.name} className="w-8 h-8 mx-auto mb-2" />
              <p className="font-medium text-white text-sm">{coin.symbol}</p>
              <p className="text-xs text-gray-400">{formatCurrency(coin.current_price)}</p>
            </button>
          ))}
        </div>
      </div>
      
      {/* Trade Form */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Place Order</h2>
        
        {/* Buy/Sell Toggle */}
        <div className="flex space-x-2 mb-6">
          <button
            onClick={() => setTradeType('buy')}
            data-testid="buy-button"
            className={`flex-1 py-3 rounded-lg font-medium transition-all ${
              tradeType === 'buy'
                ? 'bg-green-600 text-white'
                : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
            }`}
          >
            Buy
          </button>
          <button
            onClick={() => setTradeType('sell')}
            data-testid="sell-button"
            className={`flex-1 py-3 rounded-lg font-medium transition-all ${
              tradeType === 'sell'
                ? 'bg-red-600 text-white'
                : 'bg-gray-700 text-gray-400 hover:bg-gray-600'
            }`}
          >
            Sell
          </button>
        </div>
        
        {selectedPrice ? (
          <>
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400">Current Price</span>
                <span className="text-white font-medium">{formatCurrency(selectedPrice.current_price)}</span>
              </div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-gray-400">Available</span>
                <span className="text-white font-medium">
                  {tradeType === 'buy' 
                    ? formatCurrency(portfolio?.cash_balance)
                    : `${maxSell.toFixed(6)} ${selectedPrice.symbol}`
                  }
                </span>
              </div>
            </div>
            
            <div className="mb-4">
              <label className="block text-gray-400 text-sm mb-2">Quantity ({selectedPrice.symbol})</label>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="0.00"
                data-testid="quantity-input"
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-indigo-500"
              />
              <div className="flex space-x-2 mt-2">
                {[25, 50, 75, 100].map((pct) => (
                  <button
                    key={pct}
                    onClick={() => {
                      const max = tradeType === 'buy' ? maxBuy : maxSell;
                      setQuantity((max * pct / 100).toFixed(6));
                    }}
                    className="flex-1 py-1 text-xs bg-gray-700 text-gray-300 rounded hover:bg-gray-600"
                  >
                    {pct}%
                  </button>
                ))}
              </div>
            </div>
            
            <div className="mb-6 p-4 bg-gray-900 rounded-lg">
              <div className="flex justify-between">
                <span className="text-gray-400">Total</span>
                <span className="text-white font-bold text-lg">{formatCurrency(totalValue)}</span>
              </div>
            </div>
            
            <button
              onClick={handleTrade}
              disabled={loading || !quantity || parseFloat(quantity) <= 0}
              data-testid="execute-trade-button"
              className={`w-full py-4 rounded-lg font-semibold transition-all ${
                tradeType === 'buy'
                  ? 'bg-green-600 hover:bg-green-700 text-white'
                  : 'bg-red-600 hover:bg-red-700 text-white'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              {loading ? 'Processing...' : `${tradeType === 'buy' ? 'Buy' : 'Sell'} ${selectedPrice.symbol}`}
            </button>
          </>
        ) : (
          <p className="text-gray-400 text-center py-8">Select a cryptocurrency to trade</p>
        )}
      </div>
    </div>
  );
};

// Portfolio Page
const PortfolioPage = ({ portfolio, trades, onReset }) => {
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  
  return (
    <div className="space-y-6" data-testid="portfolio-page">
      {/* Portfolio Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl p-6">
          <p className="text-indigo-200 text-sm">Total Portfolio Value</p>
          <p className="text-3xl font-bold text-white mt-1">
            {formatCurrency(portfolio?.total_portfolio_value)}
          </p>
          <p className={`text-sm mt-2 ${(portfolio?.total_pnl || 0) >= 0 ? 'text-green-300' : 'text-red-300'}`}>
            {formatCurrency(portfolio?.total_pnl)} ({formatPercent(portfolio?.total_pnl_percentage)}) all time
          </p>
        </div>
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <p className="text-gray-400 text-sm">Cash Available</p>
          <p className="text-2xl font-bold text-green-400 mt-1">
            {formatCurrency(portfolio?.cash_balance)}
          </p>
        </div>
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
          <p className="text-gray-400 text-sm">Holdings Value</p>
          <p className="text-2xl font-bold text-blue-400 mt-1">
            {formatCurrency(portfolio?.total_holdings_value)}
          </p>
        </div>
      </div>
      
      {/* Holdings Table */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
        <div className="p-4 border-b border-gray-700 flex justify-between items-center">
          <h2 className="text-lg font-semibold text-white">Your Holdings</h2>
          <button
            onClick={() => setShowResetConfirm(true)}
            data-testid="reset-portfolio-button"
            className="px-4 py-2 bg-red-600/20 text-red-400 rounded-lg hover:bg-red-600/30 text-sm"
          >
            Reset Portfolio
          </button>
        </div>
        
        {portfolio?.holdings?.length > 0 ? (
          <table className="w-full" data-testid="holdings-table">
            <thead className="bg-gray-900">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">Asset</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase">Quantity</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase">Current Price</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase">Value</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase">24h Change</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {portfolio.holdings.map((holding) => (
                <tr key={holding.crypto_id} className="hover:bg-gray-700/50">
                  <td className="px-4 py-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-gray-700 rounded-full flex items-center justify-center text-sm font-bold text-white">
                        {holding.symbol?.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium text-white">{holding.name}</p>
                        <p className="text-sm text-gray-400">{holding.symbol}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-right text-white">{holding.quantity?.toFixed(6)}</td>
                  <td className="px-4 py-4 text-right text-white">{formatCurrency(holding.current_price)}</td>
                  <td className="px-4 py-4 text-right text-white font-medium">{formatCurrency(holding.value)}</td>
                  <td className={`px-4 py-4 text-right ${(holding.price_change_24h || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {formatPercent(holding.price_change_24h)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="p-8 text-center text-gray-400">
            No holdings yet. Start trading to build your portfolio!
          </div>
        )}
      </div>
      
      {/* Trade History */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
        <div className="p-4 border-b border-gray-700">
          <h2 className="text-lg font-semibold text-white">Recent Trades</h2>
        </div>
        {trades?.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full" data-testid="trades-table">
              <thead className="bg-gray-900">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">Date</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">Type</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase">Asset</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase">Quantity</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase">Price</th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-400 uppercase">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                {trades.slice(0, 10).map((trade) => (
                  <tr key={trade.id} className="hover:bg-gray-700/50">
                    <td className="px-4 py-4 text-gray-300 text-sm">
                      {new Date(trade.timestamp).toLocaleString()}
                    </td>
                    <td className="px-4 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        trade.trade_type === 'buy' 
                          ? 'bg-green-600/20 text-green-400' 
                          : 'bg-red-600/20 text-red-400'
                      }`}>
                        {trade.trade_type.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-white font-medium">{trade.symbol}</td>
                    <td className="px-4 py-4 text-right text-white">{trade.quantity?.toFixed(6)}</td>
                    <td className="px-4 py-4 text-right text-gray-300">{formatCurrency(trade.price_at_trade)}</td>
                    <td className="px-4 py-4 text-right text-white font-medium">{formatCurrency(trade.total_value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-8 text-center text-gray-400">
            No trades yet. Start trading!
          </div>
        )}
      </div>
      
      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-gray-800 rounded-xl p-6 max-w-md w-full mx-4 border border-gray-700">
            <h3 className="text-xl font-bold text-white mb-4">Reset Portfolio?</h3>
            <p className="text-gray-400 mb-6">
              This will reset your portfolio back to $10,000 and delete all trade history. This action cannot be undone.
            </p>
            <div className="flex space-x-3">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 py-3 bg-gray-700 text-white rounded-lg hover:bg-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  onReset();
                  setShowResetConfirm(false);
                }}
                data-testid="confirm-reset-button"
                className="flex-1 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700"
              >
                Reset Portfolio
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Alerts Page
const AlertsPage = ({ prices }) => {
  const [alerts, setAlerts] = useState([]);
  const [selectedCrypto, setSelectedCrypto] = useState('');
  const [targetPrice, setTargetPrice] = useState('');
  const [condition, setCondition] = useState('above');
  const [loading, setLoading] = useState(false);
  
  const fetchAlerts = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/alerts`);
      setAlerts(res.data.alerts);
    } catch (error) {
      console.error('Error fetching alerts:', error);
    }
  }, []);
  
  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);
  
  const createAlert = async () => {
    if (!selectedCrypto || !targetPrice) {
      toast.error('Please fill all fields');
      return;
    }
    
    setLoading(true);
    try {
      await axios.post(`${API}/alerts`, {
        crypto_id: selectedCrypto,
        target_price: parseFloat(targetPrice),
        condition
      });
      toast.success('Alert created!');
      setTargetPrice('');
      fetchAlerts();
    } catch (error) {
      toast.error('Failed to create alert');
    }
    setLoading(false);
  };
  
  const deleteAlert = async (alertId) => {
    try {
      await axios.delete(`${API}/alerts/${alertId}`);
      toast.success('Alert deleted');
      fetchAlerts();
    } catch (error) {
      toast.error('Failed to delete alert');
    }
  };
  
  const selectedPrice = prices.find(p => p.id === selectedCrypto);
  
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" data-testid="alerts-page">
      {/* Create Alert */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-white mb-4">Create Price Alert</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-gray-400 text-sm mb-2">Cryptocurrency</label>
            <select
              value={selectedCrypto}
              onChange={(e) => setSelectedCrypto(e.target.value)}
              data-testid="alert-crypto-select"
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="">Select crypto...</option>
              {prices.map((coin) => (
                <option key={coin.id} value={coin.id}>
                  {coin.symbol} - {coin.name}
                </option>
              ))}
            </select>
          </div>
          
          {selectedPrice && (
            <div className="p-3 bg-gray-900 rounded-lg">
              <p className="text-gray-400 text-sm">Current Price</p>
              <p className="text-white font-medium">{formatCurrency(selectedPrice.current_price)}</p>
            </div>
          )}
          
          <div>
            <label className="block text-gray-400 text-sm mb-2">Alert Condition</label>
            <div className="flex space-x-2">
              <button
                onClick={() => setCondition('above')}
                className={`flex-1 py-2 rounded-lg text-sm font-medium ${
                  condition === 'above'
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-700 text-gray-400'
                }`}
              >
                Price Goes Above
              </button>
              <button
                onClick={() => setCondition('below')}
                className={`flex-1 py-2 rounded-lg text-sm font-medium ${
                  condition === 'below'
                    ? 'bg-red-600 text-white'
                    : 'bg-gray-700 text-gray-400'
                }`}
              >
                Price Goes Below
              </button>
            </div>
          </div>
          
          <div>
            <label className="block text-gray-400 text-sm mb-2">Target Price (USD)</label>
            <input
              type="number"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
              placeholder="Enter target price"
              data-testid="alert-price-input"
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          
          <button
            onClick={createAlert}
            disabled={loading}
            data-testid="create-alert-button"
            className="w-full py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? 'Creating...' : 'Create Alert'}
          </button>
        </div>
      </div>
      
      {/* Alerts List */}
      <div className="lg:col-span-2 bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
        <div className="p-4 border-b border-gray-700">
          <h2 className="text-lg font-semibold text-white">Your Alerts</h2>
        </div>
        
        {alerts.length > 0 ? (
          <div className="divide-y divide-gray-700">
            {alerts.map((alert) => (
              <div key={alert.id} className="p-4 flex items-center justify-between hover:bg-gray-700/50">
                <div className="flex items-center space-x-4">
                  <div className={`w-3 h-3 rounded-full ${alert.is_active ? 'bg-green-500' : 'bg-gray-500'}`}></div>
                  <div>
                    <p className="text-white font-medium">
                      {alert.symbol} {alert.condition === 'above' ? '↑' : '↓'} {formatCurrency(alert.target_price)}
                    </p>
                    <p className="text-gray-400 text-sm">
                      {alert.triggered ? 'Triggered' : alert.is_active ? 'Active' : 'Inactive'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => deleteAlert(alert.id)}
                  className="text-red-400 hover:text-red-300"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-gray-400">
            No alerts yet. Create your first alert!
          </div>
        )}
      </div>
    </div>
  );
};

// Journal Page
const JournalPage = () => {
  const [entries, setEntries] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState('neutral');
  const [lessons, setLessons] = useState('');
  const [loading, setLoading] = useState(false);
  
  const fetchEntries = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/journal`);
      setEntries(res.data.entries);
    } catch (error) {
      console.error('Error fetching journal:', error);
    }
  }, []);
  
  useEffect(() => {
    fetchEntries();
  }, [fetchEntries]);
  
  const createEntry = async () => {
    if (!title || !content) {
      toast.error('Please fill title and content');
      return;
    }
    
    setLoading(true);
    try {
      await axios.post(`${API}/journal`, {
        title,
        content,
        mood,
        lessons_learned: lessons || null
      });
      toast.success('Journal entry added!');
      setTitle('');
      setContent('');
      setLessons('');
      fetchEntries();
    } catch (error) {
      toast.error('Failed to add entry');
    }
    setLoading(false);
  };
  
  const deleteEntry = async (entryId) => {
    try {
      await axios.delete(`${API}/journal/${entryId}`);
      toast.success('Entry deleted');
      fetchEntries();
    } catch (error) {
      toast.error('Failed to delete entry');
    }
  };
  
  const moodEmoji = { bullish: '🐂', bearish: '🐻', neutral: '😐' };
  
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" data-testid="journal-page">
      {/* Create Entry */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-white mb-4">New Journal Entry</h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-gray-400 text-sm mb-2">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., My first BTC trade"
              data-testid="journal-title-input"
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          
          <div>
            <label className="block text-gray-400 text-sm mb-2">Market Mood</label>
            <div className="flex space-x-2">
              {['bullish', 'neutral', 'bearish'].map((m) => (
                <button
                  key={m}
                  onClick={() => setMood(m)}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium ${
                    mood === m
                      ? m === 'bullish' ? 'bg-green-600 text-white'
                        : m === 'bearish' ? 'bg-red-600 text-white'
                        : 'bg-gray-600 text-white'
                      : 'bg-gray-700 text-gray-400'
                  }`}
                >
                  {moodEmoji[m]} {m.charAt(0).toUpperCase() + m.slice(1)}
                </button>
              ))}
            </div>
          </div>
          
          <div>
            <label className="block text-gray-400 text-sm mb-2">Your Thoughts</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="What did you observe? What was your strategy?"
              rows={4}
              data-testid="journal-content-input"
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-indigo-500 resize-none"
            />
          </div>
          
          <div>
            <label className="block text-gray-400 text-sm mb-2">Lessons Learned (optional)</label>
            <textarea
              value={lessons}
              onChange={(e) => setLessons(e.target.value)}
              placeholder="What did you learn from this?"
              rows={2}
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-indigo-500 resize-none"
            />
          </div>
          
          <button
            onClick={createEntry}
            disabled={loading}
            data-testid="create-journal-button"
            className="w-full py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? 'Saving...' : 'Save Entry'}
          </button>
        </div>
      </div>
      
      {/* Journal Entries */}
      <div className="lg:col-span-2 space-y-4">
        <h2 className="text-lg font-semibold text-white">Your Journal ({entries.length} entries)</h2>
        
        {entries.length > 0 ? (
          entries.map((entry) => (
            <div key={entry.id} className="bg-gray-800 rounded-xl border border-gray-700 p-6">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="text-white font-medium text-lg">{entry.title}</h3>
                  <p className="text-gray-400 text-sm">
                    {new Date(entry.created_at).toLocaleDateString()} • {moodEmoji[entry.mood]} {entry.mood}
                  </p>
                </div>
                <button
                  onClick={() => deleteEntry(entry.id)}
                  className="text-red-400 hover:text-red-300 text-sm"
                >
                  Delete
                </button>
              </div>
              <p className="text-gray-300 whitespace-pre-wrap">{entry.content}</p>
              {entry.lessons_learned && (
                <div className="mt-4 p-3 bg-indigo-600/20 rounded-lg border border-indigo-500/30">
                  <p className="text-indigo-300 text-sm font-medium">💡 Lessons Learned</p>
                  <p className="text-gray-300 text-sm mt-1">{entry.lessons_learned}</p>
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-8 text-center text-gray-400">
            No journal entries yet. Document your trading journey!
          </div>
        )}
      </div>
    </div>
  );
};

// Learn Page
const LearnPage = () => {
  const [modules, setModules] = useState([]);
  const [selectedModule, setSelectedModule] = useState(null);
  const [quizAnswers, setQuizAnswers] = useState({});
  const [showResults, setShowResults] = useState(false);
  
  useEffect(() => {
    const fetchModules = async () => {
      try {
        const res = await axios.get(`${API}/education`);
        setModules(res.data.modules);
      } catch (error) {
        console.error('Error fetching modules:', error);
      }
    };
    fetchModules();
  }, []);
  
  const handleQuizAnswer = (questionIdx, answerIdx) => {
    setQuizAnswers(prev => ({ ...prev, [questionIdx]: answerIdx }));
  };
  
  const checkAnswers = () => {
    setShowResults(true);
  };
  
  const levelColors = {
    beginner: 'bg-green-600/20 text-green-400 border-green-500/30',
    intermediate: 'bg-yellow-600/20 text-yellow-400 border-yellow-500/30',
    advanced: 'bg-red-600/20 text-red-400 border-red-500/30'
  };
  
  return (
    <div className="space-y-6" data-testid="learn-page">
      {!selectedModule ? (
        <>
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">Trading Education</h1>
            <p className="text-gray-400">Learn the fundamentals of crypto trading</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {modules.map((module) => (
              <button
                key={module.id}
                onClick={() => {
                  setSelectedModule(module);
                  setQuizAnswers({});
                  setShowResults(false);
                }}
                data-testid={`module-${module.id}`}
                className="bg-gray-800 rounded-xl border border-gray-700 p-6 text-left hover:border-indigo-500 transition-colors"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className={`px-2 py-1 rounded text-xs font-medium border ${levelColors[module.level]}`}>
                    {module.level}
                  </span>
                  <span className="text-gray-400 text-sm">{module.duration}</span>
                </div>
                <h3 className="text-white font-semibold text-lg mb-2">{module.title}</h3>
                <p className="text-gray-400 text-sm">Click to start learning</p>
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => setSelectedModule(null)}
            className="text-indigo-400 hover:text-indigo-300 mb-4 flex items-center"
          >
            ← Back to modules
          </button>
          
          <div className="bg-gray-800 rounded-xl border border-gray-700 p-8">
            <div className="flex items-center justify-between mb-6">
              <h1 className="text-2xl font-bold text-white">{selectedModule.title}</h1>
              <span className={`px-3 py-1 rounded text-sm font-medium border ${levelColors[selectedModule.level]}`}>
                {selectedModule.level}
              </span>
            </div>
            
            <div className="prose prose-invert max-w-none mb-8">
              <div className="text-gray-300 whitespace-pre-wrap leading-relaxed">
                {selectedModule.content}
              </div>
            </div>
            
            {/* Quiz Section */}
            {selectedModule.quiz && (
              <div className="border-t border-gray-700 pt-8">
                <h2 className="text-xl font-semibold text-white mb-6">📝 Quick Quiz</h2>
                
                {selectedModule.quiz.map((q, qIdx) => (
                  <div key={qIdx} className="mb-6">
                    <p className="text-white font-medium mb-3">{qIdx + 1}. {q.question}</p>
                    <div className="space-y-2">
                      {q.options.map((option, oIdx) => (
                        <button
                          key={oIdx}
                          onClick={() => !showResults && handleQuizAnswer(qIdx, oIdx)}
                          className={`w-full text-left px-4 py-3 rounded-lg border transition-all ${
                            showResults
                              ? oIdx === q.answer
                                ? 'bg-green-600/20 border-green-500 text-green-400'
                                : quizAnswers[qIdx] === oIdx
                                  ? 'bg-red-600/20 border-red-500 text-red-400'
                                  : 'bg-gray-900 border-gray-700 text-gray-400'
                              : quizAnswers[qIdx] === oIdx
                                ? 'bg-indigo-600/20 border-indigo-500 text-white'
                                : 'bg-gray-900 border-gray-700 text-gray-300 hover:border-gray-600'
                          }`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                
                {!showResults ? (
                  <button
                    onClick={checkAnswers}
                    disabled={Object.keys(quizAnswers).length !== selectedModule.quiz.length}
                    className="px-6 py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Check Answers
                  </button>
                ) : (
                  <div className="p-4 bg-gray-900 rounded-lg">
                    <p className="text-white font-medium">
                      Score: {selectedModule.quiz.filter((q, idx) => quizAnswers[idx] === q.answer).length} / {selectedModule.quiz.length}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// Settings Page
const SettingsPage = () => {
  const [telegramToken, setTelegramToken] = useState('');
  const [telegramChatId, setTelegramChatId] = useState('');
  const [telegramStatus, setTelegramStatus] = useState({ is_configured: false });
  const [coinbaseKey, setCoinbaseKey] = useState('');
  const [coinbaseSecret, setCoinbaseSecret] = useState('');
  const [coinbaseStatus, setCoinbaseStatus] = useState({ is_configured: false });
  const [loading, setLoading] = useState({ telegram: false, coinbase: false, test: false, portfolio: false, prices: false, report: false, bigMoves: false });
  
  useEffect(() => {
    const fetchStatuses = async () => {
      try {
        const [telegramRes, coinbaseRes] = await Promise.all([
          axios.get(`${API}/telegram/status`),
          axios.get(`${API}/coinbase/status`)
        ]);
        setTelegramStatus(telegramRes.data);
        setCoinbaseStatus(coinbaseRes.data);
      } catch (error) {
        console.error('Error fetching statuses:', error);
      }
    };
    fetchStatuses();
  }, []);
  
  const configureTelegram = async () => {
    if (!telegramToken || !telegramChatId) {
      toast.error('Please fill both fields');
      return;
    }
    setLoading(prev => ({ ...prev, telegram: true }));
    try {
      await axios.post(`${API}/telegram/configure`, {
        bot_token: telegramToken,
        chat_id: telegramChatId
      });
      toast.success('Telegram configured!');
      setTelegramStatus({ is_configured: true });
      setTelegramToken('');
      setTelegramChatId('');
    } catch (error) {
      toast.error('Failed to configure Telegram');
    }
    setLoading(prev => ({ ...prev, telegram: false }));
  };
  
  const testTelegram = async () => {
    setLoading(prev => ({ ...prev, test: true }));
    try {
      await axios.post(`${API}/telegram/test`);
      toast.success('Test message sent! Check your Telegram 📱');
    } catch (error) {
      toast.error('Failed to send test message');
    }
    setLoading(prev => ({ ...prev, test: false }));
  };
  
  const sendPortfolioToTelegram = async () => {
    setLoading(prev => ({ ...prev, portfolio: true }));
    try {
      await axios.post(`${API}/telegram/portfolio`);
      toast.success('Portfolio sent to Telegram! 📊');
    } catch (error) {
      toast.error('Failed to send portfolio');
    }
    setLoading(prev => ({ ...prev, portfolio: false }));
  };
  
  const sendPricesToTelegram = async () => {
    setLoading(prev => ({ ...prev, prices: true }));
    try {
      await axios.post(`${API}/telegram/prices`);
      toast.success('Prices sent to Telegram! 📈');
    } catch (error) {
      toast.error('Failed to send prices');
    }
    setLoading(prev => ({ ...prev, prices: false }));
  };
  
  const sendMarketReport = async () => {
    setLoading(prev => ({ ...prev, report: true }));
    try {
      await axios.post(`${API}/telegram/market-report`);
      toast.success('Market report sent! 📊');
    } catch (error) {
      toast.error('Failed to send report');
    }
    setLoading(prev => ({ ...prev, report: false }));
  };
  
  const sendBigMoves = async () => {
    setLoading(prev => ({ ...prev, bigMoves: true }));
    try {
      await axios.post(`${API}/telegram/big-moves`);
      toast.success('Big moves alert sent! 🚨');
    } catch (error) {
      toast.error('Failed to send alert');
    }
    setLoading(prev => ({ ...prev, bigMoves: false }));
  };
  
  const configureCoinbase = async () => {
    if (!coinbaseKey || !coinbaseSecret) {
      toast.error('Please fill both fields');
      return;
    }
    setLoading(prev => ({ ...prev, coinbase: true }));
    try {
      await axios.post(`${API}/coinbase/configure`, {
        api_key: coinbaseKey,
        api_secret: coinbaseSecret
      });
      toast.success('Coinbase configured!');
      setCoinbaseStatus({ is_configured: true });
      setCoinbaseKey('');
      setCoinbaseSecret('');
    } catch (error) {
      toast.error('Failed to configure Coinbase');
    }
    setLoading(prev => ({ ...prev, coinbase: false }));
  };
  
  return (
    <div className="max-w-2xl mx-auto space-y-6" data-testid="settings-page">
      <h1 className="text-2xl font-bold text-white">Settings</h1>
      
      {/* Telegram Quick Actions */}
      <div className="bg-gradient-to-br from-blue-600/20 to-indigo-600/20 rounded-xl border border-blue-500/30 p-6">
        <h2 className="text-lg font-semibold text-white mb-2">📱 Telegram Alerts</h2>
        <p className="text-gray-300 text-sm mb-4">
          Envía actualizaciones a tu Telegram al instante
        </p>
        <div className="grid grid-cols-2 gap-3 mb-3">
          <button
            onClick={sendMarketReport}
            disabled={loading.report}
            className="py-3 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg font-medium hover:from-purple-700 hover:to-indigo-700 disabled:opacity-50 text-sm"
          >
            {loading.report ? '...' : '📊 Reporte Completo'}
          </button>
          <button
            onClick={sendBigMoves}
            disabled={loading.bigMoves}
            className="py-3 bg-gradient-to-r from-red-600 to-orange-600 text-white rounded-lg font-medium hover:from-red-700 hover:to-orange-700 disabled:opacity-50 text-sm"
          >
            {loading.bigMoves ? '...' : '🚨 Big Moves'}
          </button>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <button
            onClick={testTelegram}
            disabled={loading.test}
            data-testid="test-telegram-button"
            className="py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 text-sm"
          >
            {loading.test ? '...' : '🔔 Test'}
          </button>
          <button
            onClick={sendPortfolioToTelegram}
            disabled={loading.portfolio}
            data-testid="send-portfolio-telegram-button"
            className="py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 text-sm"
          >
            {loading.portfolio ? '...' : '💼 Portfolio'}
          </button>
          <button
            onClick={sendPricesToTelegram}
            disabled={loading.prices}
            data-testid="send-prices-telegram-button"
            className="py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 disabled:opacity-50 text-sm"
          >
            {loading.prices ? '...' : '📈 Precios'}
          </button>
        </div>
      </div>
      
      {/* Telegram Setup */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">📱 Telegram Bot Configuration</h2>
          <span className={`px-2 py-1 rounded text-xs font-medium ${
            telegramStatus.is_configured 
              ? 'bg-green-600/20 text-green-400' 
              : 'bg-gray-600/20 text-gray-400'
          }`}>
            {telegramStatus.is_configured ? 'Connected' : 'Not Connected'}
          </span>
        </div>
        
        <p className="text-gray-400 text-sm mb-4">
          Update your Telegram bot settings if needed.
        </p>
        
        <div className="space-y-4">
          <div>
            <label className="block text-gray-400 text-sm mb-2">Bot Token (from @BotFather)</label>
            <input
              type="password"
              value={telegramToken}
              onChange={(e) => setTelegramToken(e.target.value)}
              placeholder="123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
              data-testid="telegram-token-input"
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-gray-400 text-sm mb-2">Your Chat ID</label>
            <input
              type="text"
              value={telegramChatId}
              onChange={(e) => setTelegramChatId(e.target.value)}
              placeholder="123456789"
              data-testid="telegram-chatid-input"
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-indigo-500"
            />
            <p className="text-gray-500 text-xs mt-1">Message @userinfobot on Telegram to get your chat ID</p>
          </div>
          <button
            onClick={configureTelegram}
            disabled={loading.telegram}
            data-testid="save-telegram-button"
            className="w-full py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading.telegram ? 'Saving...' : 'Save Telegram Settings'}
          </button>
        </div>
      </div>
      
      {/* Coinbase Setup */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">🪙 Coinbase API</h2>
          <span className={`px-2 py-1 rounded text-xs font-medium ${
            coinbaseStatus.is_configured 
              ? 'bg-green-600/20 text-green-400' 
              : 'bg-gray-600/20 text-gray-400'
          }`}>
            {coinbaseStatus.is_configured ? 'Connected' : 'Not Connected'}
          </span>
        </div>
        
        <p className="text-gray-400 text-sm mb-4">
          Connect your Coinbase account to track your real portfolio (read-only).
        </p>
        
        <div className="space-y-4">
          <div>
            <label className="block text-gray-400 text-sm mb-2">API Key</label>
            <input
              type="text"
              value={coinbaseKey}
              onChange={(e) => setCoinbaseKey(e.target.value)}
              placeholder="Your Coinbase API Key"
              data-testid="coinbase-key-input"
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-gray-400 text-sm mb-2">API Secret</label>
            <input
              type="password"
              value={coinbaseSecret}
              onChange={(e) => setCoinbaseSecret(e.target.value)}
              placeholder="Your Coinbase API Secret"
              data-testid="coinbase-secret-input"
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <button
            onClick={configureCoinbase}
            disabled={loading.coinbase}
            data-testid="save-coinbase-button"
            className="w-full py-3 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading.coinbase ? 'Saving...' : 'Save Coinbase Settings'}
          </button>
        </div>
      </div>
      
      {/* How to Get API Keys */}
      <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
        <h2 className="text-lg font-semibold text-white mb-4">📖 How to Get Your API Keys</h2>
        
        <div className="space-y-4">
          <div>
            <h3 className="text-white font-medium">Telegram Bot Token:</h3>
            <ol className="text-gray-400 text-sm list-decimal list-inside space-y-1 mt-2">
              <li>Open Telegram and search for @BotFather</li>
              <li>Send /newbot command</li>
              <li>Choose a name and username for your bot</li>
              <li>Copy the token provided</li>
            </ol>
          </div>
          
          <div>
            <h3 className="text-white font-medium">Coinbase API Key:</h3>
            <ol className="text-gray-400 text-sm list-decimal list-inside space-y-1 mt-2">
              <li>Go to coinbase.com and log in</li>
              <li>Click Profile → Settings → API</li>
              <li>Click "+ New API Key"</li>
              <li>Select READ-ONLY permissions for safety</li>
              <li>Complete verification and copy both keys</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
};

// Main App Component
function App() {
  const [prices, setPrices] = useState([]);
  const [portfolio, setPortfolio] = useState(null);
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const fetchData = useCallback(async () => {
    try {
      const [pricesRes, portfolioRes, tradesRes] = await Promise.all([
        axios.get(`${API}/prices`),
        axios.get(`${API}/portfolio`),
        axios.get(`${API}/trades`)
      ]);
      setPrices(pricesRes.data.prices);
      setPortfolio(portfolioRes.data);
      setTrades(tradesRes.data.trades);
    } catch (error) {
      console.error('Error fetching data:', error);
    }
    setLoading(false);
  }, []);
  
  useEffect(() => {
    fetchData();
    // Refresh prices every 30 seconds
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);
  
  const handleReset = async () => {
    try {
      await axios.post(`${API}/reset-portfolio`);
      toast.success('Portfolio reset to $10,000');
      fetchData();
    } catch (error) {
      toast.error('Failed to reset portfolio');
    }
  };
  
  return (
    <div className="min-h-screen bg-gray-950">
      <Toaster position="top-right" theme="dark" />
      <BrowserRouter>
        <Navigation />
        <main className="max-w-7xl mx-auto px-4 py-8">
          <Routes>
            <Route path="/" element={<Dashboard prices={prices} portfolio={portfolio} loading={loading} />} />
            <Route path="/trade" element={<TradePage prices={prices} portfolio={portfolio} onTrade={fetchData} />} />
            <Route path="/portfolio" element={<PortfolioPage portfolio={portfolio} trades={trades} onReset={handleReset} />} />
            <Route path="/alerts" element={<AlertsPage prices={prices} />} />
            <Route path="/journal" element={<JournalPage />} />
            <Route path="/learn" element={<LearnPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Routes>
        </main>
      </BrowserRouter>
    </div>
  );
}

export default App;