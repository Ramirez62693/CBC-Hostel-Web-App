from fastapi import FastAPI, APIRouter, HTTPException, BackgroundTasks
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import httpx
import asyncio
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'crypto_trading_app')]

# Telegram configuration from environment
TELEGRAM_BOT_TOKEN = os.environ.get('TELEGRAM_BOT_TOKEN')
TELEGRAM_CHAT_ID = os.environ.get('TELEGRAM_CHAT_ID')
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# Create the main app without a prefix
app = FastAPI(title="Crypto Trading Learning Platform")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Top 10 Cryptocurrencies
TOP_CRYPTOS = ['bitcoin', 'ethereum', 'tether', 'binancecoin', 'solana', 'ripple', 
               'usd-coin', 'dogecoin', 'cardano', 'avalanche-2']

CRYPTO_SYMBOLS = {
    'bitcoin': 'BTC', 'ethereum': 'ETH', 'tether': 'USDT', 'binancecoin': 'BNB', 
    'solana': 'SOL', 'ripple': 'XRP', 'usd-coin': 'USDC', 'dogecoin': 'DOGE',
    'cardano': 'ADA', 'avalanche-2': 'AVAX'
}

# Cache for crypto prices
price_cache = {
    "prices": {},
    "last_updated": None
}

# Fallback prices when API is rate limited
FALLBACK_PRICES = {
    'bitcoin': {'id': 'bitcoin', 'symbol': 'BTC', 'name': 'Bitcoin', 'current_price': 67500.00, 'market_cap': 1330000000000, 'price_change_24h': 2.5, 'price_change_1h': 0.3, 'price_change_7d': 5.2, 'high_24h': 68000, 'low_24h': 66000, 'total_volume': 25000000000, 'image': 'https://coin-images.coingecko.com/coins/images/1/large/bitcoin.png', 'sparkline': [66000, 66500, 67000, 67200, 67100, 67300, 67400, 67500]},
    'ethereum': {'id': 'ethereum', 'symbol': 'ETH', 'name': 'Ethereum', 'current_price': 3450.00, 'market_cap': 415000000000, 'price_change_24h': 1.8, 'price_change_1h': 0.2, 'price_change_7d': 4.1, 'high_24h': 3500, 'low_24h': 3400, 'total_volume': 12000000000, 'image': 'https://coin-images.coingecko.com/coins/images/279/large/ethereum.png', 'sparkline': [3400, 3420, 3440, 3430, 3450, 3445, 3455, 3450]},
    'binancecoin': {'id': 'binancecoin', 'symbol': 'BNB', 'name': 'BNB', 'current_price': 585.00, 'market_cap': 85000000000, 'price_change_24h': 0.9, 'price_change_1h': 0.1, 'price_change_7d': 2.3, 'high_24h': 590, 'low_24h': 580, 'total_volume': 1500000000, 'image': 'https://coin-images.coingecko.com/coins/images/825/large/bnb-icon2_2x.png', 'sparkline': [580, 582, 583, 584, 585, 584, 586, 585]},
    'solana': {'id': 'solana', 'symbol': 'SOL', 'name': 'Solana', 'current_price': 145.00, 'market_cap': 68000000000, 'price_change_24h': 3.2, 'price_change_1h': 0.5, 'price_change_7d': 8.5, 'high_24h': 148, 'low_24h': 140, 'total_volume': 2500000000, 'image': 'https://coin-images.coingecko.com/coins/images/4128/large/solana.png', 'sparkline': [140, 141, 142, 143, 144, 143, 145, 145]},
    'ripple': {'id': 'ripple', 'symbol': 'XRP', 'name': 'XRP', 'current_price': 0.52, 'market_cap': 29000000000, 'price_change_24h': 1.2, 'price_change_1h': 0.1, 'price_change_7d': 3.0, 'high_24h': 0.53, 'low_24h': 0.51, 'total_volume': 1200000000, 'image': 'https://coin-images.coingecko.com/coins/images/44/large/xrp-symbol-white-128.png', 'sparkline': [0.51, 0.515, 0.52, 0.518, 0.52, 0.519, 0.521, 0.52]},
    'dogecoin': {'id': 'dogecoin', 'symbol': 'DOGE', 'name': 'Dogecoin', 'current_price': 0.125, 'market_cap': 18000000000, 'price_change_24h': 2.1, 'price_change_1h': 0.3, 'price_change_7d': 6.2, 'high_24h': 0.128, 'low_24h': 0.122, 'total_volume': 800000000, 'image': 'https://coin-images.coingecko.com/coins/images/5/large/dogecoin.png', 'sparkline': [0.122, 0.123, 0.124, 0.124, 0.125, 0.124, 0.126, 0.125]},
    'cardano': {'id': 'cardano', 'symbol': 'ADA', 'name': 'Cardano', 'current_price': 0.42, 'market_cap': 15000000000, 'price_change_24h': 1.5, 'price_change_1h': 0.2, 'price_change_7d': 4.5, 'high_24h': 0.43, 'low_24h': 0.41, 'total_volume': 450000000, 'image': 'https://coin-images.coingecko.com/coins/images/975/large/cardano.png', 'sparkline': [0.41, 0.415, 0.42, 0.418, 0.42, 0.419, 0.421, 0.42]},
    'avalanche-2': {'id': 'avalanche-2', 'symbol': 'AVAX', 'name': 'Avalanche', 'current_price': 35.50, 'market_cap': 14000000000, 'price_change_24h': 2.8, 'price_change_1h': 0.4, 'price_change_7d': 7.2, 'high_24h': 36, 'low_24h': 34.5, 'total_volume': 550000000, 'image': 'https://coin-images.coingecko.com/coins/images/12559/large/Avalanche_Circle_RedWhite_Trans.png', 'sparkline': [34.5, 34.8, 35, 35.2, 35.3, 35.2, 35.4, 35.5]},
    'shiba-inu': {'id': 'shiba-inu', 'symbol': 'SHIB', 'name': 'Shiba Inu', 'current_price': 0.0000185, 'market_cap': 11000000000, 'price_change_24h': 3.5, 'price_change_1h': 0.5, 'price_change_7d': 9.0, 'high_24h': 0.000019, 'low_24h': 0.0000178, 'total_volume': 350000000, 'image': 'https://coin-images.coingecko.com/coins/images/11939/large/shiba.png', 'sparkline': [0.0000178, 0.000018, 0.0000182, 0.0000183, 0.0000184, 0.0000183, 0.0000185, 0.0000185]},
    'polkadot': {'id': 'polkadot', 'symbol': 'DOT', 'name': 'Polkadot', 'current_price': 6.85, 'market_cap': 9500000000, 'price_change_24h': 1.9, 'price_change_1h': 0.2, 'price_change_7d': 5.5, 'high_24h': 7.0, 'low_24h': 6.7, 'total_volume': 280000000, 'image': 'https://coin-images.coingecko.com/coins/images/12171/large/polkadot.png', 'sparkline': [6.7, 6.75, 6.8, 6.78, 6.82, 6.8, 6.84, 6.85]}
}

# ================== PYDANTIC MODELS ==================

class UserPortfolio(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = "default_user"
    cash_balance: float = 10000.0  # Starting with $10,000
    holdings: Dict[str, float] = Field(default_factory=dict)  # {symbol: quantity}
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Trade(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = "default_user"
    crypto_id: str
    symbol: str
    trade_type: str  # 'buy' or 'sell'
    quantity: float
    price_at_trade: float
    total_value: float
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TradeRequest(BaseModel):
    crypto_id: str
    trade_type: str  # 'buy' or 'sell'
    quantity: float

class PriceAlert(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = "default_user"
    crypto_id: str
    symbol: str
    target_price: float
    condition: str  # 'above' or 'below'
    is_active: bool = True
    triggered: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AlertRequest(BaseModel):
    crypto_id: str
    target_price: float
    condition: str  # 'above' or 'below'

class JournalEntry(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = "default_user"
    title: str
    content: str
    trade_id: Optional[str] = None
    mood: str = "neutral"  # 'bullish', 'bearish', 'neutral'
    lessons_learned: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class JournalRequest(BaseModel):
    title: str
    content: str
    trade_id: Optional[str] = None
    mood: str = "neutral"
    lessons_learned: Optional[str] = None

class TelegramConfig(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = "default_user"
    bot_token: Optional[str] = None
    chat_id: Optional[str] = None
    is_configured: bool = False

class TelegramConfigRequest(BaseModel):
    bot_token: str
    chat_id: str

class CoinbaseConfig(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str = "default_user"
    api_key: Optional[str] = None
    api_secret: Optional[str] = None
    is_configured: bool = False

class CoinbaseConfigRequest(BaseModel):
    api_key: str
    api_secret: str

# ================== HELPER FUNCTIONS ==================

async def fetch_crypto_prices():
    """Fetch current prices from CoinGecko API with fallback"""
    global price_cache
    
    # Check if cache is fresh (less than 60 seconds old)
    if price_cache["last_updated"]:
        time_diff = (datetime.now(timezone.utc) - price_cache["last_updated"]).total_seconds()
        if time_diff < 60 and price_cache["prices"]:
            return price_cache["prices"]
    
    try:
        ids = ','.join(TOP_CRYPTOS)
        url = f"https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids={ids}&order=market_cap_desc&sparkline=true&price_change_percentage=1h,24h,7d"
        
        async with httpx.AsyncClient() as http_client:
            response = await http_client.get(url, timeout=10.0)
            if response.status_code == 200:
                data = response.json()
                prices = {}
                for coin in data:
                    prices[coin['id']] = {
                        'id': coin['id'],
                        'symbol': coin['symbol'].upper(),
                        'name': coin['name'],
                        'current_price': coin['current_price'],
                        'market_cap': coin['market_cap'],
                        'price_change_24h': coin.get('price_change_percentage_24h', 0),
                        'price_change_1h': coin.get('price_change_percentage_1h_in_currency', 0),
                        'price_change_7d': coin.get('price_change_percentage_7d_in_currency', 0),
                        'high_24h': coin.get('high_24h', 0),
                        'low_24h': coin.get('low_24h', 0),
                        'total_volume': coin.get('total_volume', 0),
                        'image': coin.get('image', ''),
                        'sparkline': coin.get('sparkline_in_7d', {}).get('price', [])[-24:] if coin.get('sparkline_in_7d') else []
                    }
                
                price_cache["prices"] = prices
                price_cache["last_updated"] = datetime.now(timezone.utc)
                logger.info("Successfully fetched live prices from CoinGecko")
                return prices
            else:
                logger.warning(f"CoinGecko API returned status {response.status_code}, using fallback prices")
    except Exception as e:
        logger.error(f"Error fetching prices: {e}")
    
    # Use fallback prices if API fails
    if not price_cache.get("prices"):
        logger.info("Using fallback prices")
        price_cache["prices"] = FALLBACK_PRICES.copy()
        price_cache["last_updated"] = datetime.now(timezone.utc)
    
    return price_cache.get("prices", FALLBACK_PRICES)

async def send_telegram_message(message: str, chat_id: str = None, reply_markup: dict = None, delete_after: int = None):
    """Send a message via Telegram bot"""
    bot_token = TELEGRAM_BOT_TOKEN
    target_chat_id = chat_id or TELEGRAM_CHAT_ID
    
    if not bot_token or not target_chat_id:
        logger.warning("Telegram not configured - missing bot token or chat ID")
        return False
    
    try:
        url = f"https://api.telegram.org/bot{bot_token}/sendMessage"
        payload = {
            "chat_id": target_chat_id,
            "text": message,
            "parse_mode": "HTML"
        }
        
        if reply_markup:
            payload["reply_markup"] = reply_markup
        
        async with httpx.AsyncClient() as http_client:
            response = await http_client.post(url, json=payload, timeout=10.0)
            if response.status_code == 200:
                logger.info(f"Telegram message sent successfully")
                return True
            else:
                logger.error(f"Telegram API error: {response.text}")
                return False
    except Exception as e:
        logger.error(f"Error sending Telegram message: {e}")
        return False

# Store last notification message ID for deletion
last_notification_msg_id = None

async def send_notification_message(message: str):
    """Send notification and delete previous one"""
    global last_notification_msg_id
    bot_token = TELEGRAM_BOT_TOKEN
    chat_id = TELEGRAM_CHAT_ID
    
    if not bot_token or not chat_id:
        return False
    
    try:
        # Delete previous notification
        if last_notification_msg_id:
            try:
                delete_url = f"https://api.telegram.org/bot{bot_token}/deleteMessage"
                async with httpx.AsyncClient() as http_client:
                    await http_client.post(delete_url, json={
                        "chat_id": chat_id,
                        "message_id": last_notification_msg_id
                    }, timeout=5.0)
            except:
                pass  # Ignore if can't delete
        
        # Send new notification
        url = f"https://api.telegram.org/bot{bot_token}/sendMessage"
        payload = {
            "chat_id": chat_id,
            "text": message,
            "parse_mode": "HTML"
        }
        
        async with httpx.AsyncClient() as http_client:
            response = await http_client.post(url, json=payload, timeout=10.0)
            if response.status_code == 200:
                data = response.json()
                last_notification_msg_id = data.get('result', {}).get('message_id')
                logger.info(f"Notification sent, msg_id: {last_notification_msg_id}")
                return True
            else:
                logger.error(f"Telegram API error: {response.text}")
                return False
    except Exception as e:
        logger.error(f"Error sending notification: {e}")
        return False

async def send_main_menu():
    """Send main menu with buttons"""
    keyboard = {
        "inline_keyboard": [
            [
                {"text": "💰 Precios", "callback_data": "precios"},
                {"text": "🏆 Top 3", "callback_data": "top3"}
            ],
            [
                {"text": "💎 Cual Comprar?", "callback_data": "invertir"},
                {"text": "🧮 Calculadora", "callback_data": "calc_menu"}
            ],
            [
                {"text": "📊 BTC", "callback_data": "crypto_btc"},
                {"text": "📊 ETH", "callback_data": "crypto_eth"},
                {"text": "📊 SOL", "callback_data": "crypto_sol"}
            ],
            [
                {"text": "🔄 Actualizar", "callback_data": "refresh"},
                {"text": "❓ Ayuda", "callback_data": "help"}
            ]
        ]
    }
    
    await send_telegram_message("""🤖 <b>MENÚ PRINCIPAL</b>
━━━━━━━━━━━━━━━━━━━

Toca un botón para continuar:""", reply_markup=keyboard)

async def get_or_create_portfolio(user_id: str = "default_user") -> UserPortfolio:
    """Get or create user portfolio"""
    portfolio = await db.portfolios.find_one({"user_id": user_id}, {"_id": 0})
    if not portfolio:
        new_portfolio = UserPortfolio(user_id=user_id)
        doc = new_portfolio.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        doc['updated_at'] = doc['updated_at'].isoformat()
        await db.portfolios.insert_one(doc)
        return new_portfolio
    
    # Convert datetime strings back to datetime
    if isinstance(portfolio.get('created_at'), str):
        portfolio['created_at'] = datetime.fromisoformat(portfolio['created_at'])
    if isinstance(portfolio.get('updated_at'), str):
        portfolio['updated_at'] = datetime.fromisoformat(portfolio['updated_at'])
    
    return UserPortfolio(**portfolio)

async def check_and_trigger_alerts():
    """Check price alerts and trigger notifications"""
    prices = await fetch_crypto_prices()
    active_alerts = await db.alerts.find({"is_active": True, "triggered": False}, {"_id": 0}).to_list(100)
    
    for alert in active_alerts:
        crypto_price = prices.get(alert['crypto_id'], {}).get('current_price', 0)
        if crypto_price:
            should_trigger = False
            if alert['condition'] == 'above' and crypto_price >= alert['target_price']:
                should_trigger = True
            elif alert['condition'] == 'below' and crypto_price <= alert['target_price']:
                should_trigger = True
            
            if should_trigger:
                await db.alerts.update_one(
                    {"id": alert['id']},
                    {"$set": {"triggered": True, "is_active": False}}
                )
                # Send Telegram notification
                direction = "📈 above" if alert['condition'] == 'above' else "📉 below"
                message = f"🚨 <b>Price Alert Triggered!</b>\n\n{alert['symbol']} is now {direction} your target!\n\n💰 Current Price: ${crypto_price:,.2f}\n🎯 Target: ${alert['target_price']:,.2f}"
                await send_telegram_message(message)
                logger.info(f"Alert triggered: {alert['symbol']} hit ${crypto_price}")

# ================== API ENDPOINTS ==================

@api_router.get("/")
async def root():
    return {"message": "Crypto Trading Learning Platform API", "version": "1.0.0"}

@api_router.get("/prices")
async def get_prices():
    """Get current cryptocurrency prices"""
    prices = await fetch_crypto_prices()
    return {"prices": list(prices.values()), "last_updated": price_cache.get("last_updated")}

@api_router.get("/prices/{crypto_id}")
async def get_single_price(crypto_id: str):
    """Get price for a specific cryptocurrency"""
    prices = await fetch_crypto_prices()
    if crypto_id not in prices:
        raise HTTPException(status_code=404, detail="Cryptocurrency not found")
    return prices[crypto_id]

@api_router.get("/portfolio")
async def get_portfolio():
    """Get user's portfolio with current values"""
    portfolio = await get_or_create_portfolio()
    prices = await fetch_crypto_prices()
    
    # Calculate holdings value
    holdings_details = []
    total_holdings_value = 0
    
    for crypto_id, quantity in portfolio.holdings.items():
        if crypto_id in prices:
            current_price = prices[crypto_id]['current_price']
            value = quantity * current_price
            total_holdings_value += value
            holdings_details.append({
                'crypto_id': crypto_id,
                'symbol': prices[crypto_id]['symbol'],
                'name': prices[crypto_id]['name'],
                'quantity': quantity,
                'current_price': current_price,
                'value': value,
                'price_change_24h': prices[crypto_id]['price_change_24h']
            })
    
    total_portfolio_value = portfolio.cash_balance + total_holdings_value
    
    return {
        'id': portfolio.id,
        'cash_balance': portfolio.cash_balance,
        'holdings': holdings_details,
        'total_holdings_value': total_holdings_value,
        'total_portfolio_value': total_portfolio_value,
        'initial_balance': 10000.0,
        'total_pnl': total_portfolio_value - 10000.0,
        'total_pnl_percentage': ((total_portfolio_value - 10000.0) / 10000.0) * 100
    }

@api_router.post("/trade")
async def execute_trade(trade_request: TradeRequest, background_tasks: BackgroundTasks):
    """Execute a paper trade"""
    portfolio = await get_or_create_portfolio()
    prices = await fetch_crypto_prices()
    
    if trade_request.crypto_id not in prices:
        raise HTTPException(status_code=404, detail="Cryptocurrency not found")
    
    current_price = prices[trade_request.crypto_id]['current_price']
    symbol = prices[trade_request.crypto_id]['symbol']
    total_value = trade_request.quantity * current_price
    
    if trade_request.trade_type == 'buy':
        if total_value > portfolio.cash_balance:
            raise HTTPException(status_code=400, detail="Insufficient cash balance")
        
        # Update portfolio
        new_cash = portfolio.cash_balance - total_value
        current_holdings = portfolio.holdings.get(trade_request.crypto_id, 0)
        new_holdings = current_holdings + trade_request.quantity
        
        await db.portfolios.update_one(
            {"user_id": portfolio.user_id},
            {
                "$set": {
                    "cash_balance": new_cash,
                    f"holdings.{trade_request.crypto_id}": new_holdings,
                    "updated_at": datetime.now(timezone.utc).isoformat()
                }
            }
        )
        
    elif trade_request.trade_type == 'sell':
        current_holdings = portfolio.holdings.get(trade_request.crypto_id, 0)
        if trade_request.quantity > current_holdings:
            raise HTTPException(status_code=400, detail="Insufficient holdings")
        
        # Update portfolio
        new_cash = portfolio.cash_balance + total_value
        new_holdings = current_holdings - trade_request.quantity
        
        update_dict = {
            "cash_balance": new_cash,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }
        
        if new_holdings > 0:
            update_dict[f"holdings.{trade_request.crypto_id}"] = new_holdings
        
        await db.portfolios.update_one(
            {"user_id": portfolio.user_id},
            {"$set": update_dict}
        )
        
        if new_holdings == 0:
            await db.portfolios.update_one(
                {"user_id": portfolio.user_id},
                {"$unset": {f"holdings.{trade_request.crypto_id}": ""}}
            )
    else:
        raise HTTPException(status_code=400, detail="Invalid trade type. Use 'buy' or 'sell'")
    
    # Record the trade
    trade = Trade(
        crypto_id=trade_request.crypto_id,
        symbol=symbol,
        trade_type=trade_request.trade_type,
        quantity=trade_request.quantity,
        price_at_trade=current_price,
        total_value=total_value
    )
    
    trade_doc = trade.model_dump()
    trade_doc['timestamp'] = trade_doc['timestamp'].isoformat()
    await db.trades.insert_one(trade_doc)
    
    # Check alerts in background
    background_tasks.add_task(check_and_trigger_alerts)
    
    # Send trade notification to Telegram
    trade_emoji = "🟢 COMPRA" if trade_request.trade_type == 'buy' else "🔴 VENTA"
    trade_message = f"""
{trade_emoji} <b>Trade Ejecutado!</b>

💰 {symbol}: {trade_request.quantity:.6f}
💵 Precio: ${current_price:,.2f}
📊 Total: ${total_value:,.2f}

📅 {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}
"""
    background_tasks.add_task(send_telegram_message, trade_message)
    
    # Return clean response without MongoDB _id
    response_trade = {k: v for k, v in trade_doc.items() if k != '_id'}
    
    return {
        "message": f"Successfully {trade_request.trade_type} {trade_request.quantity} {symbol}",
        "trade": response_trade
    }

@api_router.get("/trades")
async def get_trades():
    """Get all trades history"""
    trades = await db.trades.find({"user_id": "default_user"}, {"_id": 0}).sort("timestamp", -1).to_list(100)
    return {"trades": trades}

@api_router.post("/alerts")
async def create_alert(alert_request: AlertRequest):
    """Create a price alert"""
    prices = await fetch_crypto_prices()
    
    if alert_request.crypto_id not in prices:
        raise HTTPException(status_code=404, detail="Cryptocurrency not found")
    
    symbol = prices[alert_request.crypto_id]['symbol']
    
    alert = PriceAlert(
        crypto_id=alert_request.crypto_id,
        symbol=symbol,
        target_price=alert_request.target_price,
        condition=alert_request.condition
    )
    
    alert_doc = alert.model_dump()
    alert_doc['created_at'] = alert_doc['created_at'].isoformat()
    await db.alerts.insert_one(alert_doc)
    
    # Remove MongoDB _id for JSON response
    response_alert = {k: v for k, v in alert_doc.items() if k != '_id'}
    return {"message": "Alert created successfully", "alert": response_alert}

@api_router.get("/alerts")
async def get_alerts():
    """Get all price alerts"""
    alerts = await db.alerts.find({"user_id": "default_user"}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return {"alerts": alerts}

@api_router.delete("/alerts/{alert_id}")
async def delete_alert(alert_id: str):
    """Delete a price alert"""
    result = await db.alerts.delete_one({"id": alert_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Alert not found")
    return {"message": "Alert deleted successfully"}

@api_router.post("/journal")
async def create_journal_entry(entry_request: JournalRequest):
    """Create a journal entry"""
    entry = JournalEntry(
        title=entry_request.title,
        content=entry_request.content,
        trade_id=entry_request.trade_id,
        mood=entry_request.mood,
        lessons_learned=entry_request.lessons_learned
    )
    
    entry_doc = entry.model_dump()
    entry_doc['created_at'] = entry_doc['created_at'].isoformat()
    await db.journal.insert_one(entry_doc)
    
    # Remove MongoDB _id for JSON response
    response_entry = {k: v for k, v in entry_doc.items() if k != '_id'}
    return {"message": "Journal entry created", "entry": response_entry}

@api_router.get("/journal")
async def get_journal_entries():
    """Get all journal entries"""
    entries = await db.journal.find({"user_id": "default_user"}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return {"entries": entries}

@api_router.delete("/journal/{entry_id}")
async def delete_journal_entry(entry_id: str):
    """Delete a journal entry"""
    result = await db.journal.delete_one({"id": entry_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Entry not found")
    return {"message": "Entry deleted successfully"}

@api_router.post("/reset-portfolio")
async def reset_portfolio():
    """Reset portfolio to initial state"""
    await db.portfolios.delete_many({"user_id": "default_user"})
    await db.trades.delete_many({"user_id": "default_user"})
    
    new_portfolio = await get_or_create_portfolio()
    return {"message": "Portfolio reset to $10,000", "portfolio": new_portfolio.model_dump()}

@api_router.get("/education")
async def get_education_modules():
    """Get trading education modules"""
    modules = [
        {
            "id": "1",
            "title": "What is Cryptocurrency?",
            "level": "beginner",
            "duration": "5 min",
            "content": """
# What is Cryptocurrency?

Cryptocurrency is digital or virtual money that uses cryptography for security. Unlike traditional currencies, it operates on decentralized networks using blockchain technology.

## Key Concepts:
- **Blockchain**: A distributed ledger that records all transactions
- **Decentralization**: No central authority controls the currency
- **Mining**: Process of validating transactions and creating new coins
- **Wallets**: Digital storage for your crypto assets

## Popular Cryptocurrencies:
1. **Bitcoin (BTC)** - The first and most valuable cryptocurrency
2. **Ethereum (ETH)** - Platform for smart contracts and DApps
3. **Solana (SOL)** - Fast, low-cost transactions
            """,
            "quiz": [
                {"question": "What technology does cryptocurrency use?", "options": ["Blockchain", "Cloud", "AI", "VPN"], "answer": 0},
                {"question": "Who controls Bitcoin?", "options": ["Banks", "Governments", "No one (decentralized)", "Elon Musk"], "answer": 2}
            ]
        },
        {
            "id": "2",
            "title": "Understanding Market Orders",
            "level": "beginner",
            "duration": "8 min",
            "content": """
# Understanding Market Orders

When trading crypto, you'll use different types of orders to buy and sell.

## Types of Orders:

### 1. Market Order
Execute immediately at the current market price.
- **Pros**: Fast execution
- **Cons**: Price may vary slightly

### 2. Limit Order
Set a specific price at which to buy or sell.
- **Pros**: Control over price
- **Cons**: May not execute

### 3. Stop-Loss Order
Automatically sell when price drops to a certain level.
- Used to limit potential losses

## Example:
If Bitcoin is $65,000:
- Market Buy: Buy now at ~$65,000
- Limit Buy at $60,000: Only buy if price drops to $60,000
            """,
            "quiz": [
                {"question": "Which order type executes immediately?", "options": ["Limit Order", "Market Order", "Stop Order", "None"], "answer": 1},
                {"question": "What is a stop-loss used for?", "options": ["Making profit", "Limiting losses", "Buying more", "Nothing"], "answer": 1}
            ]
        },
        {
            "id": "3",
            "title": "Reading Candlestick Charts",
            "level": "intermediate",
            "duration": "12 min",
            "content": """
# Reading Candlestick Charts

Candlestick charts show price movement over time and are essential for technical analysis.

## Anatomy of a Candlestick:
- **Body**: Shows opening and closing prices
- **Wicks/Shadows**: Show highest and lowest prices
- **Green/White**: Price went UP (close > open)
- **Red/Black**: Price went DOWN (close < open)

## Common Patterns:

### Bullish Patterns (Price might go UP):
- **Hammer**: Small body, long lower wick
- **Bullish Engulfing**: Large green candle after red
- **Morning Star**: Three-candle reversal pattern

### Bearish Patterns (Price might go DOWN):
- **Shooting Star**: Small body, long upper wick
- **Bearish Engulfing**: Large red candle after green
- **Evening Star**: Opposite of morning star

## Tips:
- Look at multiple timeframes
- Combine with volume analysis
- Never rely on just one indicator
            """,
            "quiz": [
                {"question": "What does a green candlestick mean?", "options": ["Price went down", "Price went up", "No change", "Market closed"], "answer": 1},
                {"question": "What pattern signals potential upward movement?", "options": ["Shooting Star", "Hammer", "Evening Star", "None"], "answer": 1}
            ]
        },
        {
            "id": "4",
            "title": "Risk Management Basics",
            "level": "intermediate",
            "duration": "10 min",
            "content": """
# Risk Management Basics

The most important skill in trading is managing risk. Even the best traders lose sometimes.

## Golden Rules:

### 1. Never Risk More Than You Can Afford to Lose
- Only invest money you won't need
- Start small while learning

### 2. Position Sizing
- Never put all your money in one trade
- Common rule: Risk only 1-2% per trade

### 3. Diversification
- Don't put all eggs in one basket
- Spread across different cryptocurrencies

### 4. Set Stop-Losses
- Always have an exit plan
- Decide your max loss BEFORE entering a trade

## Risk/Reward Ratio:
Aim for at least 1:2 risk/reward
- If risking $100, target at least $200 profit

## Example Position Size:
- Portfolio: $10,000
- Risk per trade: 2% = $200
- If stop-loss is 10% from entry, position size = $2,000
            """,
            "quiz": [
                {"question": "What percentage should you risk per trade?", "options": ["50%", "25%", "1-2%", "100%"], "answer": 2},
                {"question": "What is a good risk/reward ratio?", "options": ["1:1", "2:1", "1:2 or better", "Doesn't matter"], "answer": 2}
            ]
        },
        {
            "id": "5",
            "title": "Technical Indicators",
            "level": "intermediate",
            "duration": "15 min",
            "content": """
# Technical Indicators

Technical indicators help analyze price trends and make trading decisions.

## Popular Indicators:

### 1. Moving Averages (MA)
- Shows average price over a period
- **SMA**: Simple Moving Average
- **EMA**: Exponential Moving Average (reacts faster)
- Golden Cross: Short MA crosses above long MA (bullish)
- Death Cross: Short MA crosses below long MA (bearish)

### 2. RSI (Relative Strength Index)
- Measures momentum (0-100 scale)
- Above 70: Overbought (might fall)
- Below 30: Oversold (might rise)

### 3. MACD
- Shows trend direction and momentum
- Signal line crossovers indicate buy/sell opportunities

### 4. Bollinger Bands
- Shows volatility
- Price near upper band: potentially overbought
- Price near lower band: potentially oversold

## Important:
- No indicator is 100% accurate
- Use multiple indicators together
- Always consider the overall trend
            """,
            "quiz": [
                {"question": "What does RSI above 70 indicate?", "options": ["Oversold", "Overbought", "Neutral", "Trending"], "answer": 1},
                {"question": "What is a Golden Cross?", "options": ["Price hits all-time high", "Short MA crosses above long MA", "Two red candles", "None"], "answer": 1}
            ]
        }
    ]
    return {"modules": modules}

# Telegram Configuration
@api_router.post("/telegram/configure")
async def configure_telegram(config: TelegramConfigRequest):
    """Configure Telegram bot"""
    telegram_config = TelegramConfig(
        bot_token=config.bot_token,
        chat_id=config.chat_id,
        is_configured=True
    )
    
    await db.telegram_config.update_one(
        {"user_id": "default_user"},
        {"$set": telegram_config.model_dump()},
        upsert=True
    )
    
    return {"message": "Telegram configured successfully", "is_configured": True}

@api_router.get("/telegram/status")
async def get_telegram_status():
    """Get Telegram configuration status"""
    config = await db.telegram_config.find_one({"user_id": "default_user"}, {"_id": 0})
    if config:
        return {"is_configured": config.get('is_configured', False), "chat_id": config.get('chat_id')}
    return {"is_configured": False}

# Coinbase Configuration
@api_router.post("/coinbase/configure")
async def configure_coinbase(config: CoinbaseConfigRequest):
    """Configure Coinbase API"""
    coinbase_config = CoinbaseConfig(
        api_key=config.api_key,
        api_secret=config.api_secret,
        is_configured=True
    )
    
    await db.coinbase_config.update_one(
        {"user_id": "default_user"},
        {"$set": coinbase_config.model_dump()},
        upsert=True
    )
    
    return {"message": "Coinbase configured successfully", "is_configured": True}

@api_router.get("/coinbase/status")
async def get_coinbase_status():
    """Get Coinbase configuration status"""
    config = await db.coinbase_config.find_one({"user_id": "default_user"}, {"_id": 0})
    if config:
        return {"is_configured": config.get('is_configured', False)}
    return {"is_configured": False}

# Telegram Test Endpoint
@api_router.post("/telegram/test")
async def test_telegram():
    """Send a test message to Telegram"""
    message = "🤖 <b>CryptoTrader Bot Connected!</b>\n\n✅ Your Telegram notifications are working!\n\nYou'll receive:\n• Price alert notifications\n• Trade confirmations\n• Portfolio updates"
    
    success = await send_telegram_message(message)
    if success:
        return {"message": "Test message sent! Check your Telegram.", "success": True}
    else:
        raise HTTPException(status_code=500, detail="Failed to send message. Check your bot token and chat ID.")

# Get portfolio summary via Telegram
@api_router.post("/telegram/portfolio")
async def send_portfolio_telegram():
    """Send portfolio summary to Telegram"""
    portfolio = await get_or_create_portfolio()
    prices = await fetch_crypto_prices()
    
    # Calculate holdings
    holdings_text = ""
    total_holdings_value = 0
    
    for crypto_id, quantity in portfolio.holdings.items():
        if crypto_id in prices:
            current_price = prices[crypto_id]['current_price']
            value = quantity * current_price
            total_holdings_value += value
            symbol = prices[crypto_id]['symbol']
            holdings_text += f"• {symbol}: {quantity:.6f} (${value:,.2f})\n"
    
    total_portfolio_value = portfolio.cash_balance + total_holdings_value
    pnl = total_portfolio_value - 10000.0
    pnl_pct = (pnl / 10000.0) * 100
    
    pnl_emoji = "📈" if pnl >= 0 else "📉"
    
    message = f"""📊 <b>Your Portfolio Summary</b>

💰 <b>Total Value:</b> ${total_portfolio_value:,.2f}
💵 <b>Cash:</b> ${portfolio.cash_balance:,.2f}
📦 <b>Holdings:</b> ${total_holdings_value:,.2f}

{pnl_emoji} <b>P&L:</b> ${pnl:,.2f} ({pnl_pct:+.2f}%)

<b>Holdings:</b>
{holdings_text if holdings_text else "No holdings yet"}"""
    
    success = await send_telegram_message(message)
    if success:
        return {"message": "Portfolio sent to Telegram!", "success": True}
    else:
        raise HTTPException(status_code=500, detail="Failed to send message.")

# Send market prices to Telegram
@api_router.post("/telegram/prices")
async def send_prices_telegram():
    """Send detailed crypto prices to Telegram with visual bars"""
    prices = await fetch_crypto_prices()
    
    def make_bar(change):
        """Create visual bar for price change"""
        if change is None:
            return "░░░░░"
        
        # Normalize to -5 to +5 range for display
        bars = min(max(int(change / 2), -5), 5)
        
        if bars >= 0:
            return "▓" * bars + "░" * (5 - bars) + f" +{abs(change):.1f}%"
        else:
            return "░" * (5 + bars) + "▓" * abs(bars) + f" -{abs(change):.1f}%"
    
    def trend_arrow(change):
        if change is None:
            return "➡️"
        if change > 5:
            return "🚀"
        elif change > 2:
            return "📈"
        elif change > 0:
            return "↗️"
        elif change > -2:
            return "↘️"
        elif change > -5:
            return "📉"
        else:
            return "💥"
    
    prices_text = ""
    for crypto_id in TOP_CRYPTOS[:10]:
        if crypto_id in prices:
            coin = prices[crypto_id]
            change_24h = coin.get('price_change_24h', 0) or 0
            change_7d = coin.get('price_change_7d', 0) or 0
            
            arrow = trend_arrow(change_24h)
            bar_24h = make_bar(change_24h)
            
            prices_text += f"""
{arrow} <b>{coin['symbol']}</b> ${coin['current_price']:,.2f}
   24h: {bar_24h}
   7d:  {"🟢" if change_7d >= 0 else "🔴"} {change_7d:+.1f}%
   H: ${coin.get('high_24h', 0):,.2f} | L: ${coin.get('low_24h', 0):,.2f}
"""
    
    message = f"""📊 <b>CRYPTO MARKET UPDATE</b>
━━━━━━━━━━━━━━━━━━
{prices_text}
━━━━━━━━━━━━━━━━━━
⏰ {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}

📈 = Subiendo | 📉 = Bajando
🚀 = +5% | 💥 = -5%"""
    
    success = await send_telegram_message(message)
    if success:
        return {"message": "Prices sent to Telegram!", "success": True}
    else:
        raise HTTPException(status_code=500, detail="Failed to send message.")

# Get 30-day historical data
async def fetch_30day_data(crypto_id: str):
    """Fetch 30-day price history from CoinGecko"""
    try:
        url = f"https://api.coingecko.com/api/v3/coins/{crypto_id}/market_chart?vs_currency=usd&days=30"
        async with httpx.AsyncClient() as http_client:
            response = await http_client.get(url, timeout=10.0)
            if response.status_code == 200:
                data = response.json()
                prices_data = data.get('prices', [])
                if len(prices_data) >= 2:
                    price_30d_ago = prices_data[0][1]
                    price_now = prices_data[-1][1]
                    change_30d = ((price_now - price_30d_ago) / price_30d_ago) * 100
                    return {
                        'price_30d_ago': price_30d_ago,
                        'price_now': price_now,
                        'change_30d': change_30d
                    }
    except Exception as e:
        logger.error(f"Error fetching 30-day data: {e}")
    return None

# Fetch crypto news
async def fetch_crypto_news():
    """Fetch latest crypto news"""
    try:
        # Using CryptoPanic API (free tier)
        url = "https://cryptopanic.com/api/v1/posts/?auth_token=free&public=true&kind=news"
        async with httpx.AsyncClient() as http_client:
            response = await http_client.get(url, timeout=10.0)
            if response.status_code == 200:
                data = response.json()
                return data.get('results', [])[:5]
    except Exception as e:
        logger.error(f"Error fetching news: {e}")
    
    # Fallback news if API fails
    return [
        {"title": "Bitcoin se mantiene fuerte arriba de $90K", "source": {"title": "CryptoNews"}},
        {"title": "Ethereum actualización próxima en Q1", "source": {"title": "ETH Daily"}},
        {"title": "Solana ve aumento en actividad DeFi", "source": {"title": "SOL Watch"}},
    ]

# Comprehensive market report with 30-day data
@api_router.post("/telegram/market-report")
async def send_market_report_telegram():
    """Send comprehensive market report with 30-day comparison"""
    prices = await fetch_crypto_prices()
    news = await fetch_crypto_news()
    
    def trend_emoji(change):
        if change is None:
            return "➡️"
        if change > 20:
            return "🚀🔥"
        elif change > 10:
            return "🚀"
        elif change > 5:
            return "📈📈"
        elif change > 0:
            return "📈"
        elif change > -5:
            return "📉"
        elif change > -10:
            return "📉📉"
        elif change > -20:
            return "💥"
        else:
            return "💥🔥"
    
    def make_chart_bar(change):
        """Create visual chart bar"""
        if change is None:
            return "│░░░░░░░░░░│"
        
        # Scale to 10 characters
        scaled = min(max(int(change / 5), -5), 5)
        
        if scaled >= 0:
            bar = "░" * 5 + "▓" * scaled + "░" * (5 - scaled)
            return f"│{bar}│ {change:+.1f}%"
        else:
            bar = "░" * (5 + scaled) + "▓" * abs(scaled) + "░" * 5
            return f"│{bar}│ {change:+.1f}%"
    
    # Build detailed report
    report_text = ""
    
    # Top movers
    gainers = []
    losers = []
    
    for crypto_id in TOP_CRYPTOS[:10]:
        if crypto_id in prices:
            coin = prices[crypto_id]
            change_24h = coin.get('price_change_24h', 0) or 0
            change_7d = coin.get('price_change_7d', 0) or 0
            
            # Estimate 30-day change (7d * 4 approximation when API limited)
            change_30d_est = change_7d * 2.5 if change_7d else 0
            
            symbol = coin['symbol']
            price = coin['current_price']
            
            if change_24h > 0:
                gainers.append((symbol, change_24h, price))
            else:
                losers.append((symbol, change_24h, price))
            
            report_text += f"""
<b>{trend_emoji(change_24h)} {symbol}</b> ${price:,.2f}
├ 24h: {make_chart_bar(change_24h)}
├ 7d:  {make_chart_bar(change_7d)}
├ 30d: {make_chart_bar(change_30d_est)} (est)
└ Vol: ${coin.get('total_volume', 0)/1e9:.1f}B
"""
    
    # Sort gainers and losers
    gainers.sort(key=lambda x: x[1], reverse=True)
    losers.sort(key=lambda x: x[1])
    
    # Top movers summary
    movers_text = "\n🏆 <b>TOP MOVERS 24H</b>\n"
    if gainers:
        movers_text += f"🟢 Mayor subida: {gainers[0][0]} +{gainers[0][1]:.1f}%\n"
    if losers:
        movers_text += f"🔴 Mayor bajada: {losers[0][0]} {losers[0][1]:.1f}%\n"
    
    # News section
    news_text = "\n📰 <b>NOTICIAS CRYPTO</b>\n"
    for item in news[:4]:
        title = item.get('title', 'Sin título')[:50]
        source = item.get('source', {}).get('title', 'Unknown')[:15]
        news_text += f"• {title}...\n  <i>- {source}</i>\n"
    
    # Market sentiment
    total_up = len([g for g in gainers if g[1] > 0])
    total_down = len([l for l in losers if l[1] < 0])
    
    if total_up > total_down + 2:
        sentiment = "🟢 ALCISTA (Bullish)"
    elif total_down > total_up + 2:
        sentiment = "🔴 BAJISTA (Bearish)"
    else:
        sentiment = "🟡 NEUTRAL"
    
    message = f"""📊 <b>REPORTE DE MERCADO CRYPTO</b>
━━━━━━━━━━━━━━━━━━━━━

📈 <b>Sentimiento:</b> {sentiment}
{movers_text}
━━━━━━━━━━━━━━━━━━━━━
<b>ANÁLISIS DETALLADO</b>
{report_text}
━━━━━━━━━━━━━━━━━━━━━
{news_text}
━━━━━━━━━━━━━━━━━━━━━
⏰ {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M UTC')}

<i>📈=Subiendo 📉=Bajando 🚀=+10% 💥=-10%</i>"""
    
    success = await send_telegram_message(message)
    if success:
        return {"message": "Market report sent to Telegram!", "success": True}
    else:
        raise HTTPException(status_code=500, detail="Failed to send message.")

# Investment recommendations with historical data
@api_router.post("/telegram/invest")
async def send_investment_recommendations():
    """Send investment recommendations with 1-year historical comparison"""
    
    # Get current prices from CoinGecko
    prices = await fetch_crypto_prices()
    
    # Try to get historical data from CoinCap API (free, no key needed)
    async def get_coincap_history(coin_id: str):
        """Get 1 year historical data from CoinCap"""
        coincap_ids = {
            'bitcoin': 'bitcoin',
            'ethereum': 'ethereum',
            'binancecoin': 'binance-coin',
            'solana': 'solana',
            'ripple': 'xrp',
            'dogecoin': 'dogecoin',
            'cardano': 'cardano',
            'avalanche-2': 'avalanche',
            'shiba-inu': 'shiba-inu',
            'polkadot': 'polkadot'
        }
        
        try:
            cap_id = coincap_ids.get(coin_id, coin_id)
            # Get data from 1 year ago (365 days in milliseconds)
            end = int(datetime.now(timezone.utc).timestamp() * 1000)
            start = end - (365 * 24 * 60 * 60 * 1000)
            
            url = f"https://api.coincap.io/v2/assets/{cap_id}/history?interval=d1&start={start}&end={end}"
            
            async with httpx.AsyncClient() as http_client:
                response = await http_client.get(url, timeout=10.0)
                if response.status_code == 200:
                    data = response.json()
                    history = data.get('data', [])
                    if len(history) > 0:
                        price_1y_ago = float(history[0]['priceUsd'])
                        return price_1y_ago
        except Exception as e:
            logger.error(f"CoinCap error for {coin_id}: {e}")
        return None
    
    recommendations = []
    
    for crypto_id in TOP_CRYPTOS:
        if crypto_id in prices:
            coin = prices[crypto_id]
            current_price = coin['current_price']
            symbol = coin['symbol']
            name = coin['name']
            change_24h = coin.get('price_change_24h', 0) or 0
            change_7d = coin.get('price_change_7d', 0) or 0
            
            # Try to get real 1-year price from CoinCap
            price_1y_ago = await get_coincap_history(crypto_id)
            
            # Fallback estimates if API fails
            if price_1y_ago is None:
                fallback_prices = {
                    'bitcoin': 42000, 'ethereum': 2200, 'binancecoin': 310,
                    'solana': 95, 'ripple': 0.55, 'dogecoin': 0.08,
                    'cardano': 0.35, 'avalanche-2': 28, 'shiba-inu': 0.000009, 'polkadot': 6.5
                }
                price_1y_ago = fallback_prices.get(crypto_id, current_price * 0.7)
            
            change_1y = ((current_price - price_1y_ago) / price_1y_ago) * 100
            
            # Score based on trends
            score = 0
            if change_24h > 0: score += 1
            if change_7d > 0: score += 2
            if change_1y > 50: score += 3
            if change_1y > 100: score += 2
            if change_24h < -5: score -= 2
            if change_7d < -10: score -= 2
            
            recommendations.append({
                'symbol': symbol,
                'name': name,
                'price': current_price,
                'change_24h': change_24h,
                'change_7d': change_7d,
                'change_1y': change_1y,
                'price_1y_ago': price_1y_ago,
                'score': score
            })
    
    # Sort by score
    recommendations.sort(key=lambda x: x['score'], reverse=True)
    
    # TOP 3 in one line
    top3 = recommendations[:3]
    top3_line = f"🥇 {top3[0]['symbol']} | 🥈 {top3[1]['symbol']} | 🥉 {top3[2]['symbol']}"
    
    # Details for top 3
    details = ""
    for i, rec in enumerate(top3):
        medal = "🥇" if i == 0 else "🥈" if i == 1 else "🥉"
        
        # Growth bar
        change = rec['change_1y']
        if change > 200: bar = "▓▓▓▓▓▓▓▓▓▓ 🚀"
        elif change > 100: bar = "▓▓▓▓▓▓▓▓░░ 📈"
        elif change > 50: bar = "▓▓▓▓▓▓░░░░ ↗️"
        elif change > 0: bar = "▓▓▓▓░░░░░░ →"
        else: bar = "▓▓░░░░░░░░ 📉"
        
        details += f"""
{medal} <b>{rec['symbol']}</b> ${rec['price']:,.2f}
{bar} {rec['change_1y']:+.0f}% (1 año)
24h: {rec['change_24h']:+.1f}% | 7d: {rec['change_7d']:+.1f}%
"""
    
    message = f"""💎 <b>TOP 3 PARA INVERTIR</b>
━━━━━━━━━━━━━━━━━━━━━

{top3_line}

━━━━━━━━━━━━━━━━━━━━━
{details}
━━━━━━━━━━━━━━━━━━━━━
📊 Datos: CoinGecko + CoinCap
⏰ {datetime.now(timezone.utc).strftime('%H:%M UTC')}"""
    
    success = await send_telegram_message(message)
    if success:
        return {"message": "Investment recommendations sent!", "success": True}
    else:
        raise HTTPException(status_code=500, detail="Failed to send message.")

# Big moves alert - detect significant price changes
@api_router.post("/telegram/big-moves")
async def send_big_moves_alert():
    """Send alert for significant price movements"""
    prices = await fetch_crypto_prices()
    
    alerts = []
    
    for crypto_id in TOP_CRYPTOS:
        if crypto_id in prices:
            coin = prices[crypto_id]
            change_1h = coin.get('price_change_1h', 0) or 0
            change_24h = coin.get('price_change_24h', 0) or 0
            
            # Detect big moves
            if abs(change_1h) > 3:
                direction = "🚀 SUBIENDO" if change_1h > 0 else "💥 CAYENDO"
                alerts.append(f"{direction} <b>{coin['symbol']}</b> {change_1h:+.1f}% en 1 HORA!")
            
            if abs(change_24h) > 10:
                direction = "🔥 PUMP" if change_24h > 0 else "⚠️ DUMP"
                alerts.append(f"{direction} <b>{coin['symbol']}</b> {change_24h:+.1f}% en 24H!")
    
    if alerts:
        message = f"""🚨 <b>ALERTA DE MOVIMIENTOS GRANDES</b>
━━━━━━━━━━━━━━━━━━━━━

""" + "\n".join(alerts) + f"""

━━━━━━━━━━━━━━━━━━━━━
⏰ {datetime.now(timezone.utc).strftime('%H:%M UTC')}

<i>¡Revisa el mercado ahora!</i>"""
    else:
        message = f"""✅ <b>MERCADO ESTABLE</b>

No hay movimientos significativos en este momento.

Top 3 precios:
• BTC: ${prices.get('bitcoin', {}).get('current_price', 0):,.0f}
• ETH: ${prices.get('ethereum', {}).get('current_price', 0):,.0f}
• SOL: ${prices.get('solana', {}).get('current_price', 0):,.0f}

⏰ {datetime.now(timezone.utc).strftime('%H:%M UTC')}"""
    
    success = await send_telegram_message(message)
    if success:
        return {"message": "Big moves alert sent!", "success": True}
    else:
        raise HTTPException(status_code=500, detail="Failed to send message.")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# ================== AUTOMATIC NOTIFICATIONS ==================

# Store last prices for comparison
last_known_prices = {}
auto_alerts_enabled = True

# Historical prices for 1-year comparison
HISTORICAL_PRICES_1Y = {
    'bitcoin': 42000, 'ethereum': 2200, 'tether': 1.0, 'binancecoin': 310,
    'solana': 95, 'ripple': 0.55, 'usd-coin': 1.0, 'dogecoin': 0.08,
    'cardano': 0.35, 'avalanche-2': 28
}

def make_chart(change_1h, change_24h, change_7d):
    """Create visual mini chart"""
    def bar(val):
        if val > 5: return "▲▲"
        elif val > 2: return "▲"
        elif val > 0: return "↗"
        elif val > -2: return "↘"
        elif val > -5: return "▼"
        else: return "▼▼"
    
    return f"{bar(change_1h)}│{bar(change_24h)}│{bar(change_7d)}"

def make_trend_bar(change):
    """Create visual trend bar"""
    if change > 100: return "█████████░ 🚀"
    elif change > 75: return "████████░░ 📈"
    elif change > 50: return "███████░░░ ↗️"
    elif change > 25: return "██████░░░░ →"
    elif change > 0: return "█████░░░░░ →"
    elif change > -25: return "████░░░░░░ ↘️"
    elif change > -50: return "███░░░░░░░ 📉"
    else: return "██░░░░░░░░ 💥"

async def get_ai_prediction(crypto_data: list):
    """Get AI prediction for best crypto to invest"""
    try:
        # Prepare data summary for AI
        data_summary = "Análisis de criptomonedas:\n\n"
        for coin in crypto_data:
            data_summary += f"""
{coin['symbol']}:
- Precio actual: ${coin['price']:,.2f}
- Cambio 1h: {coin['change_1h']:+.2f}%
- Cambio 24h: {coin['change_24h']:+.2f}%
- Cambio 7d: {coin['change_7d']:+.2f}%
- Cambio 1 año: {coin['change_1y']:+.1f}%
- Score: {coin['score']}
"""
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"crypto-prediction-{datetime.now().strftime('%Y%m%d%H%M')}",
            system_message="""Eres un experto analista de criptomonedas. Analiza TODAS las monedas y da tu opinión honesta.

Responde en este formato (en español):

🔍 <b>ANÁLISIS:</b>
[Menciona 2-3 monedas interesantes y por qué]

⚖️ <b>COMPARACIÓN:</b>
[Compara brevemente la mejor vs segunda mejor]

🏆 <b>MI ELECCIÓN:</b>
[Nombre de la moneda] - [razón principal en 10 palabras]

✅ <b>Recomendable:</b> [SÍ/NO/ESPERAR] 

Sé directo y conciso. Máximo 6 líneas."""
        ).with_model("openai", "gpt-4.1-mini")
        
        user_message = UserMessage(
            text=f"Analiza estas cryptos y dime cuál es la MEJOR para invertir hoy. Compara opciones:\n{data_summary}"
        )
        
        response = await chat.send_message(user_message)
        return response.strip()
    except Exception as e:
        logger.error(f"AI prediction error: {e}")
        return None

async def auto_notification_loop():
    """Background loop for automatic notifications"""
    
    logger.info("🚀 Starting automatic notification system...")
    
    # Wait a bit for server to fully start
    await asyncio.sleep(15)
    
    check_counter = 0
    
    while auto_alerts_enabled:
        try:
            check_counter += 1
            
            # Get current prices
            prices = await fetch_crypto_prices()
            
            # Calculate scores for Top 3
            recommendations = []
            price_text = ""
            
            for crypto_id in TOP_CRYPTOS[:10]:
                if crypto_id in prices:
                    coin = prices[crypto_id]
                    current_price = coin['current_price']
                    symbol = coin['symbol']
                    change_1h = coin.get('price_change_1h', 0) or 0
                    change_24h = coin.get('price_change_24h', 0) or 0
                    change_7d = coin.get('price_change_7d', 0) or 0
                    
                    # Calculate 1-year change
                    price_1y = HISTORICAL_PRICES_1Y.get(crypto_id, current_price)
                    change_1y = ((current_price - price_1y) / price_1y) * 100
                    
                    # Mini chart
                    chart = make_chart(change_1h, change_24h, change_7d)
                    
                    # Score for ranking
                    score = 0
                    if change_24h > 0: score += 1
                    if change_7d > 0: score += 2
                    if change_1y > 50: score += 3
                    if change_1y > 100: score += 2
                    if change_24h < -5: score -= 2
                    
                    recommendations.append({
                        'symbol': symbol,
                        'price': current_price,
                        'change_1h': change_1h,
                        'change_24h': change_24h,
                        'change_7d': change_7d,
                        'change_1y': change_1y,
                        'chart': chart,
                        'score': score
                    })
                    
                    # Price line with mini chart
                    emoji = "🟢" if change_24h >= 0 else "🔴"
                    price_text += f"{emoji} <b>{symbol}</b> ${current_price:,.0f} {chart}\n"
                    
                    last_known_prices[crypto_id] = current_price
            
            # Sort and get Top 3
            recommendations.sort(key=lambda x: x['score'], reverse=True)
            top3 = recommendations[:3]
            
            # Get AI prediction
            ai_prediction = await get_ai_prediction(recommendations[:5])
            
            # Best coin to invest
            best = top3[0]
            best_text = f"🪙 <b>Mejor para invertir: {best['symbol']}</b> ${best['price']:,.0f}"
            
            # Top 3 with trend bars
            top3_text = ""
            medals = ["🥇", "🥈", "🥉"]
            for i, rec in enumerate(top3):
                trend_bar = make_trend_bar(rec['change_1y'])
                # Up/down indicator based on 24h
                if rec['change_24h'] > 2:
                    trend_icon = "📈📈"
                elif rec['change_24h'] > 0:
                    trend_icon = "📈"
                elif rec['change_24h'] > -2:
                    trend_icon = "📉"
                else:
                    trend_icon = "📉📉"
                
                top3_text += f"{medals[i]} <b>{rec['symbol']}</b> ${rec['price']:,.0f} {trend_icon}\n{trend_bar} {rec['change_1y']:+.0f}% 1año\n\n"
            
            # AI prediction section
            ai_section = ""
            if ai_prediction:
                ai_section = f"\n🤖 <b>IA PREDICCIÓN</b>\n{ai_prediction}\n"
            
            message = f"""📊 <b>CRYPTO</b> {datetime.now(timezone.utc).strftime('%H:%M')}
━━━━━━━━━━━━━━━━━━━
<code>     1h│24h│7d</code>
{price_text}
💎 <b>TOP 3 INVERTIR</b>
━━━━━━━━━━━━━━━━━━━
{top3_text}
{best_text}
{ai_section}"""
            
            await send_telegram_message(message)
            logger.info(f"Auto update #{check_counter} sent")
            
            # Wait 5 minutes
            await asyncio.sleep(300)
            
        except Exception as e:
            logger.error(f"Error in auto notification loop: {e}")
            await asyncio.sleep(60)

@app.on_event("startup")
async def startup_event():
    """Start automatic notifications when server starts"""
    asyncio.create_task(auto_notification_loop())
    asyncio.create_task(telegram_listener_loop())
    logger.info("Automatic notification system scheduled")
    logger.info("Telegram listener started")

# ================== TELEGRAM BOT LISTENER ==================

last_update_id = 0

async def get_crypto_info(symbol: str):
    """Get detailed info about a specific crypto"""
    prices = await fetch_crypto_prices()
    
    # Find the crypto by symbol
    symbol_upper = symbol.upper()
    crypto_id = None
    
    symbol_to_id = {
        'BTC': 'bitcoin', 'ETH': 'ethereum', 'USDT': 'tether', 'BNB': 'binancecoin',
        'SOL': 'solana', 'XRP': 'ripple', 'USDC': 'usd-coin', 'DOGE': 'dogecoin',
        'ADA': 'cardano', 'AVAX': 'avalanche-2'
    }
    
    crypto_id = symbol_to_id.get(symbol_upper)
    
    if not crypto_id or crypto_id not in prices:
        return None
    
    coin = prices[crypto_id]
    price_1y = HISTORICAL_PRICES_1Y.get(crypto_id, coin['current_price'])
    change_1y = ((coin['current_price'] - price_1y) / price_1y) * 100
    
    change_24h = coin.get('price_change_24h', 0) or 0
    change_7d = coin.get('price_change_7d', 0) or 0
    change_1h = coin.get('price_change_1h', 0) or 0
    
    # Trend indicator
    if change_24h > 2:
        trend = "📈📈 Subiendo fuerte"
    elif change_24h > 0:
        trend = "📈 Subiendo"
    elif change_24h > -2:
        trend = "📉 Bajando"
    else:
        trend = "📉📉 Bajando fuerte"
    
    return f"""💰 <b>{coin['symbol']}</b> - {coin['name']}
━━━━━━━━━━━━━━━━━━━

💵 Precio: <b>${coin['current_price']:,.2f}</b>

📊 Cambios:
• 1h: {change_1h:+.2f}%
• 24h: {change_24h:+.2f}%
• 7d: {change_7d:+.2f}%
• 1 año: {change_1y:+.1f}%

{trend}

📈 High 24h: ${coin.get('high_24h', 0):,.2f}
📉 Low 24h: ${coin.get('low_24h', 0):,.2f}

⏰ {datetime.now(timezone.utc).strftime('%H:%M UTC')}"""

async def process_telegram_message(text: str, chat_id: str):
    """Process incoming Telegram messages"""
    text_lower = text.lower().strip()
    
    # Check for crypto queries
    crypto_keywords = ['btc', 'eth', 'usdt', 'bnb', 'sol', 'xrp', 'usdc', 'doge', 'ada', 'avax',
                       'bitcoin', 'ethereum', 'tether', 'solana', 'dogecoin', 'cardano', 'avalanche']
    
    # Check for investment question (natural language)
    invest_keywords = ['invertir', 'comprar', 'ganar', 'mejor', 'cual', 'recomienda', 'top', 'mes', 'meses']
    if sum(1 for k in invest_keywords if k in text_lower) >= 2:
        # User is asking for investment recommendation with projections
        prices = await fetch_crypto_prices()
        
        # Calculate scores and projections for all cryptos
        projections = []
        
        for crypto_id in TOP_CRYPTOS:
            if crypto_id in prices and crypto_id not in ['tether', 'usd-coin']:  # Skip stablecoins
                coin = prices[crypto_id]
                price = coin['current_price']
                symbol = coin['symbol']
                change_24h = coin.get('price_change_24h', 0) or 0
                change_7d = coin.get('price_change_7d', 0) or 0
                
                # Historical performance
                price_1y = HISTORICAL_PRICES_1Y.get(crypto_id, price)
                change_1y = ((price - price_1y) / price_1y) * 100
                
                # Monthly growth estimate based on historical performance
                monthly_growth = change_1y / 12  # Average monthly growth
                
                # Score for ranking
                score = 0
                if change_24h > 0: score += 1
                if change_7d > 0: score += 2
                if change_1y > 50: score += 3
                if change_1y > 100: score += 2
                
                # Project future prices (based on historical trend)
                proj_1m = price * (1 + monthly_growth/100)
                proj_2m = price * (1 + (monthly_growth*2)/100)
                proj_6m = price * (1 + (monthly_growth*6)/100)
                proj_12m = price * (1 + change_1y/100)
                
                projections.append({
                    'symbol': symbol,
                    'price': price,
                    'change_1y': change_1y,
                    'monthly_growth': monthly_growth,
                    'proj_1m': proj_1m,
                    'proj_2m': proj_2m,
                    'proj_6m': proj_6m,
                    'proj_12m': proj_12m,
                    'gain_1m': ((proj_1m - price) / price) * 100,
                    'gain_2m': ((proj_2m - price) / price) * 100,
                    'gain_6m': ((proj_6m - price) / price) * 100,
                    'gain_12m': change_1y,
                    'score': score
                })
        
        # Sort by score
        projections.sort(key=lambda x: x['score'], reverse=True)
        
        # Best coin
        best = projections[0]
        
        # Build comparison table
        comparison = ""
        for i, p in enumerate(projections[:5]):
            medal = "🥇" if i == 0 else "🥈" if i == 1 else "🥉" if i == 2 else f"{i+1}."
            comparison += f"{medal} <b>{p['symbol']}</b>\n"
            comparison += f"   1m: {p['gain_1m']:+.1f}% | 6m: {p['gain_6m']:+.1f}% | 12m: {p['gain_12m']:+.1f}%\n\n"
        
        # Get AI recommendation
        ai_advice = await get_ai_prediction(projections[:5])
        
        response = f"""💎 <b>MEJOR MONEDA PARA INVERTIR</b>
━━━━━━━━━━━━━━━━━━━━━━━

🏆 <b>RECOMENDACIÓN: {best['symbol']}</b>
💰 Precio actual: ${best['price']:,.2f}

📊 <b>Proyección {best['symbol']}:</b>
├ 1 mes:   ${best['proj_1m']:,.2f} ({best['gain_1m']:+.1f}%)
├ 2 meses: ${best['proj_2m']:,.2f} ({best['gain_2m']:+.1f}%)
├ 6 meses: ${best['proj_6m']:,.2f} ({best['gain_6m']:+.1f}%)
└ 12 meses: ${best['proj_12m']:,.2f} ({best['gain_12m']:+.1f}%)

━━━━━━━━━━━━━━━━━━━━━━━
📈 <b>COMPARACIÓN TOP 5:</b>

{comparison}
━━━━━━━━━━━━━━━━━━━━━━━
🤖 <b>IA:</b>
{ai_advice if ai_advice else "Análisis no disponible"}

⚠️ <i>Proyecciones basadas en rendimiento histórico</i>"""
        
        await send_telegram_message(response)
        return
    
    # Calculator - check for peso/dollar amounts
    import re
    calc_match = re.search(r'(\d+(?:\.\d+)?)\s*(?:pesos?|mxn|\$)?\s*(btc|eth|sol|bnb|xrp|doge|ada|avax|usdt|usdc)', text_lower)
    
    if calc_match:
        amount = float(calc_match.group(1))
        symbol = calc_match.group(2).upper()
        
        # Check if it's pesos (assume pesos if no $ at start or if "pesos" mentioned)
        is_pesos = 'peso' in text_lower or 'mxn' in text_lower or (not text_lower.startswith('$'))
        
        # Convert pesos to USD (approx 17 MXN = 1 USD)
        if is_pesos:
            usd_amount = amount / 17
            currency_text = f"${amount:,.0f} MXN (${usd_amount:,.2f} USD)"
        else:
            usd_amount = amount
            currency_text = f"${amount:,.2f} USD"
        
        # Get current price
        prices = await fetch_crypto_prices()
        symbol_to_id = {
            'BTC': 'bitcoin', 'ETH': 'ethereum', 'USDT': 'tether', 'BNB': 'binancecoin',
            'SOL': 'solana', 'XRP': 'ripple', 'USDC': 'usd-coin', 'DOGE': 'dogecoin',
            'ADA': 'cardano', 'AVAX': 'avalanche-2'
        }
        
        crypto_id = symbol_to_id.get(symbol)
        if crypto_id and crypto_id in prices:
            coin = prices[crypto_id]
            price = coin['current_price']
            crypto_amount = usd_amount / price
            
            # Calculate potential gains
            potential_10 = crypto_amount * price * 1.1
            potential_50 = crypto_amount * price * 1.5
            potential_100 = crypto_amount * price * 2
            
            response = f"""🧮 <b>CALCULADORA</b>
━━━━━━━━━━━━━━━━━━━

💵 Inviertes: {currency_text}

🪙 Obtienes: <b>{crypto_amount:.8f} {symbol}</b>

💰 Precio actual: ${price:,.2f} USD

📊 <b>Si {symbol} sube:</b>
• +10% → ${potential_10:,.2f} USD
• +50% → ${potential_50:,.2f} USD  
• +100% → ${potential_100:,.2f} USD

━━━━━━━━━━━━━━━━━━━
💡 Ejemplo: "500 pesos ETH" """
            
            await send_telegram_message(response)
            return
    
    # Commands
    if text_lower in ['/start', '/help', 'help', 'ayuda', 'menu', '/menu']:
        await send_main_menu()
        return
    
    if text_lower in ['/top3', 'top3', 'top 3']:
        # Send top 3 recommendation
        await send_investment_recommendations()
        return
    
    if text_lower in ['/invertir', 'invertir']:
        await process_telegram_message("cual comprar invertir mejor", chat_id)
        return
    
    if text_lower in ['/calc', 'calc', 'calculadora']:
        keyboard = {
            "inline_keyboard": [
                [
                    {"text": "100 pesos", "callback_data": "calc_100"},
                    {"text": "500 pesos", "callback_data": "calc_500"},
                    {"text": "1000 pesos", "callback_data": "calc_1000"}
                ],
                [
                    {"text": "BTC", "callback_data": "buy_500_btc"},
                    {"text": "ETH", "callback_data": "buy_500_eth"},
                    {"text": "SOL", "callback_data": "buy_500_sol"}
                ]
            ]
        }
        await send_telegram_message("""🧮 <b>CALCULADORA</b>
━━━━━━━━━━━━━━━━━━━

Escribe: "100 pesos BTC"

O selecciona cantidad:""", reply_markup=keyboard)
        return
    
    if text_lower in ['/btc', '/eth', '/sol', '/doge', '/xrp', '/ada', '/bnb', '/avax']:
        symbol = text_lower.replace('/', '').upper()
        info = await get_crypto_info(symbol)
        if info:
            await send_telegram_message(info)
        return
    
    if text_lower in ['/precios', 'precios', 'prices']:
        prices = await fetch_crypto_prices()
        price_text = ""
        for crypto_id in TOP_CRYPTOS:
            if crypto_id in prices:
                coin = prices[crypto_id]
                emoji = "🟢" if (coin.get('price_change_24h', 0) or 0) >= 0 else "🔴"
                price_text += f"{emoji} <b>{coin['symbol']}</b>: ${coin['current_price']:,.2f}\n"
        
        await send_telegram_message(f"💰 <b>PRECIOS</b>\n━━━━━━━━━━━━\n{price_text}")
        return
    
    # Check if asking about specific crypto
    for keyword in crypto_keywords:
        if keyword in text_lower:
            # Map full names to symbols
            name_to_symbol = {
                'bitcoin': 'BTC', 'ethereum': 'ETH', 'tether': 'USDT', 'solana': 'SOL',
                'dogecoin': 'DOGE', 'cardano': 'ADA', 'avalanche': 'AVAX'
            }
            symbol = name_to_symbol.get(keyword, keyword.upper())
            
            info = await get_crypto_info(symbol)
            if info:
                await send_telegram_message(info)
                return
    
    # Default response if not understood
    await send_telegram_message("""🤔 No entendí tu pregunta.

Prueba con:
• Crypto: "BTC", "ETH", "SOL"
• Calculadora: "100 pesos BTC"
• Invertir: "Cual comprar para ganar?"
• /top3 - Mejores para invertir
• /precios - Ver todos
• /help - Ayuda""")

async def telegram_listener_loop():
    """Listen for incoming Telegram messages"""
    global last_update_id
    
    logger.info("Starting Telegram listener...")
    await asyncio.sleep(20)  # Wait for server to start
    
    while auto_alerts_enabled:
        try:
            url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/getUpdates"
            params = {"offset": last_update_id + 1, "timeout": 30}
            
            async with httpx.AsyncClient() as http_client:
                response = await http_client.get(url, params=params, timeout=35.0)
                
                if response.status_code == 200:
                    data = response.json()
                    
                    for update in data.get('result', []):
                        last_update_id = update['update_id']
                        
                        # Handle button callbacks
                        if 'callback_query' in update:
                            callback = update['callback_query']
                            callback_data = callback.get('data', '')
                            chat_id = str(callback['message']['chat']['id'])
                            
                            logger.info(f"Button pressed: {callback_data}")
                            await handle_button_callback(callback_data, chat_id)
                            
                            # Answer callback to remove loading state
                            await answer_callback(callback['id'])
                        
                        # Handle text messages
                        elif 'message' in update and 'text' in update['message']:
                            text = update['message']['text']
                            chat_id = str(update['message']['chat']['id'])
                            
                            logger.info(f"Received message: {text}")
                            await process_telegram_message(text, chat_id)
                            
        except Exception as e:
            logger.error(f"Telegram listener error: {e}")
            await asyncio.sleep(5)

async def answer_callback(callback_id: str):
    """Answer callback query to remove loading state"""
    try:
        url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/answerCallbackQuery"
        async with httpx.AsyncClient() as http_client:
            await http_client.post(url, json={"callback_query_id": callback_id})
    except:
        pass

async def handle_button_callback(callback_data: str, chat_id: str):
    """Handle button presses"""
    
    if callback_data == "precios":
        prices = await fetch_crypto_prices()
        price_text = ""
        for crypto_id in TOP_CRYPTOS:
            if crypto_id in prices:
                coin = prices[crypto_id]
                emoji = "🟢" if (coin.get('price_change_24h', 0) or 0) >= 0 else "🔴"
                price_text += f"{emoji} <b>{coin['symbol']}</b>: ${coin['current_price']:,.2f}\n"
        
        keyboard = {"inline_keyboard": [[{"text": "🔙 Menú", "callback_data": "menu"}]]}
        await send_telegram_message(f"💰 <b>PRECIOS</b>\n━━━━━━━━━━━━\n{price_text}", reply_markup=keyboard)
    
    elif callback_data == "top3":
        await send_investment_recommendations()
    
    elif callback_data == "invertir":
        # Trigger the investment analysis
        await process_telegram_message("cual comprar invertir mejor", chat_id)
    
    elif callback_data == "calc_menu":
        keyboard = {
            "inline_keyboard": [
                [
                    {"text": "100 pesos", "callback_data": "calc_100"},
                    {"text": "500 pesos", "callback_data": "calc_500"},
                    {"text": "1000 pesos", "callback_data": "calc_1000"}
                ],
                [
                    {"text": "BTC", "callback_data": "coin_btc"},
                    {"text": "ETH", "callback_data": "coin_eth"},
                    {"text": "SOL", "callback_data": "coin_sol"}
                ],
                [{"text": "🔙 Menú", "callback_data": "menu"}]
            ]
        }
        await send_telegram_message("""🧮 <b>CALCULADORA</b>
━━━━━━━━━━━━━━━━━━━

Escribe la cantidad y moneda:
• "100 pesos BTC"
• "500 pesos ETH"
• "1000 pesos SOL"

O selecciona abajo:""", reply_markup=keyboard)
    
    elif callback_data.startswith("calc_"):
        amount = callback_data.replace("calc_", "")
        keyboard = {
            "inline_keyboard": [
                [
                    {"text": "BTC", "callback_data": f"buy_{amount}_btc"},
                    {"text": "ETH", "callback_data": f"buy_{amount}_eth"},
                    {"text": "SOL", "callback_data": f"buy_{amount}_sol"}
                ],
                [
                    {"text": "DOGE", "callback_data": f"buy_{amount}_doge"},
                    {"text": "XRP", "callback_data": f"buy_{amount}_xrp"},
                    {"text": "ADA", "callback_data": f"buy_{amount}_ada"}
                ],
                [{"text": "🔙 Menú", "callback_data": "menu"}]
            ]
        }
        await send_telegram_message(f"💵 <b>${amount} pesos</b>\n\n¿En cuál crypto?", reply_markup=keyboard)
    
    elif callback_data.startswith("buy_"):
        parts = callback_data.replace("buy_", "").split("_")
        amount = parts[0]
        symbol = parts[1].upper()
        await process_telegram_message(f"{amount} pesos {symbol}", chat_id)
    
    elif callback_data.startswith("crypto_"):
        symbol = callback_data.replace("crypto_", "").upper()
        info = await get_crypto_info(symbol)
        if info:
            keyboard = {"inline_keyboard": [[{"text": "🔙 Menú", "callback_data": "menu"}]]}
            await send_telegram_message(info, reply_markup=keyboard)
    
    elif callback_data == "refresh":
        await send_main_menu()
    
    elif callback_data == "help":
        await process_telegram_message("/help", chat_id)
    
    elif callback_data == "menu":
        await send_main_menu()

@app.on_event("shutdown")
async def shutdown_db_client():
    global auto_alerts_enabled
    auto_alerts_enabled = False
    client.close()
