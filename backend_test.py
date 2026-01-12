#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime
from typing import Dict, Any

class CryptoTradingAPITester:
    def __init__(self, base_url="https://telegram-trade-truth.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name: str, success: bool, details: str = "", response_data: Any = None):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
        
        result = {
            "test_name": name,
            "success": success,
            "details": details,
            "response_data": response_data
        }
        self.test_results.append(result)
        
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} - {name}")
        if details:
            print(f"    {details}")
        if not success and response_data:
            print(f"    Response: {response_data}")

    def run_test(self, name: str, method: str, endpoint: str, expected_status: int, data: Dict = None) -> tuple:
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)
            else:
                self.log_test(name, False, f"Unsupported method: {method}")
                return False, {}

            success = response.status_code == expected_status
            response_data = {}
            
            try:
                response_data = response.json()
            except:
                response_data = {"raw_response": response.text}

            if success:
                self.log_test(name, True, f"Status: {response.status_code}", response_data)
            else:
                self.log_test(name, False, f"Expected {expected_status}, got {response.status_code}", response_data)

            return success, response_data

        except Exception as e:
            self.log_test(name, False, f"Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root API Endpoint", "GET", "", 200)

    def test_get_prices(self):
        """Test getting crypto prices"""
        success, data = self.run_test("Get Crypto Prices", "GET", "prices", 200)
        if success and data:
            prices = data.get('prices', [])
            if len(prices) >= 10:
                self.log_test("Prices Count Check", True, f"Found {len(prices)} cryptocurrencies")
                # Check if required cryptos are present
                symbols = [p.get('symbol', '').upper() for p in prices]
                required_symbols = ['BTC', 'ETH', 'BNB', 'SOL', 'XRP', 'DOGE', 'ADA', 'AVAX', 'SHIB', 'DOT']
                missing = [s for s in required_symbols if s not in symbols]
                if not missing:
                    self.log_test("Required Cryptos Present", True, "All top 10 cryptos found")
                else:
                    self.log_test("Required Cryptos Present", False, f"Missing: {missing}")
            else:
                self.log_test("Prices Count Check", False, f"Expected 10+ cryptos, got {len(prices)}")
        return success, data

    def test_get_single_price(self):
        """Test getting single crypto price"""
        return self.run_test("Get Bitcoin Price", "GET", "prices/bitcoin", 200)

    def test_get_portfolio(self):
        """Test getting user portfolio"""
        success, data = self.run_test("Get Portfolio", "GET", "portfolio", 200)
        if success and data:
            # Check portfolio structure
            required_fields = ['cash_balance', 'total_portfolio_value', 'holdings', 'total_pnl']
            missing_fields = [f for f in required_fields if f not in data]
            if not missing_fields:
                self.log_test("Portfolio Structure", True, "All required fields present")
                # Check initial balance
                if data.get('cash_balance') == 10000.0:
                    self.log_test("Initial Cash Balance", True, "$10,000 starting balance correct")
                else:
                    self.log_test("Initial Cash Balance", False, f"Expected $10,000, got ${data.get('cash_balance')}")
            else:
                self.log_test("Portfolio Structure", False, f"Missing fields: {missing_fields}")
        return success, data

    def test_trading_workflow(self):
        """Test complete trading workflow"""
        # Test buy order
        buy_data = {
            "crypto_id": "bitcoin",
            "trade_type": "buy",
            "quantity": 0.001
        }
        buy_success, buy_response = self.run_test("Execute Buy Trade", "POST", "trade", 200, buy_data)
        
        if buy_success:
            # Check portfolio after buy
            portfolio_success, portfolio_data = self.run_test("Portfolio After Buy", "GET", "portfolio", 200)
            if portfolio_success:
                holdings = portfolio_data.get('holdings', [])
                btc_holding = next((h for h in holdings if h.get('crypto_id') == 'bitcoin'), None)
                if btc_holding and btc_holding.get('quantity', 0) >= 0.001:
                    self.log_test("BTC Holding Added", True, f"BTC quantity: {btc_holding.get('quantity')}")
                else:
                    self.log_test("BTC Holding Added", False, "BTC not found in holdings or incorrect quantity")
            
            # Test sell order (partial)
            sell_data = {
                "crypto_id": "bitcoin",
                "trade_type": "sell",
                "quantity": 0.0005
            }
            sell_success, sell_response = self.run_test("Execute Sell Trade", "POST", "trade", 200, sell_data)
            
            if sell_success:
                # Check portfolio after sell
                portfolio_success, portfolio_data = self.run_test("Portfolio After Sell", "GET", "portfolio", 200)
                if portfolio_success:
                    holdings = portfolio_data.get('holdings', [])
                    btc_holding = next((h for h in holdings if h.get('crypto_id') == 'bitcoin'), None)
                    if btc_holding and btc_holding.get('quantity', 0) >= 0.0005:
                        self.log_test("BTC Holding Updated", True, f"Remaining BTC: {btc_holding.get('quantity')}")
                    else:
                        self.log_test("BTC Holding Updated", False, "BTC holding not properly updated after sell")

    def test_get_trades(self):
        """Test getting trade history"""
        success, data = self.run_test("Get Trade History", "GET", "trades", 200)
        if success and data:
            trades = data.get('trades', [])
            self.log_test("Trade History Structure", True, f"Found {len(trades)} trades")
        return success, data

    def test_alerts_workflow(self):
        """Test price alerts functionality"""
        # Create alert
        alert_data = {
            "crypto_id": "bitcoin",
            "target_price": 100000.0,
            "condition": "above"
        }
        create_success, create_response = self.run_test("Create Price Alert", "POST", "alerts", 200, alert_data)
        
        if create_success:
            # Get alerts
            get_success, get_response = self.run_test("Get Price Alerts", "GET", "alerts", 200)
            if get_success and get_response:
                alerts = get_response.get('alerts', [])
                if alerts:
                    alert_id = alerts[0].get('id')
                    self.log_test("Alert Created Successfully", True, f"Alert ID: {alert_id}")
                    
                    # Delete alert
                    if alert_id:
                        delete_success, delete_response = self.run_test("Delete Price Alert", "DELETE", f"alerts/{alert_id}", 200)
                        return delete_success
                else:
                    self.log_test("Alert Created Successfully", False, "No alerts found after creation")
        return False

    def test_journal_workflow(self):
        """Test journal functionality"""
        # Create journal entry
        journal_data = {
            "title": "Test Trading Entry",
            "content": "This is a test journal entry for my trading experience.",
            "mood": "bullish",
            "lessons_learned": "Always test your APIs!"
        }
        create_success, create_response = self.run_test("Create Journal Entry", "POST", "journal", 200, journal_data)
        
        if create_success:
            # Get journal entries
            get_success, get_response = self.run_test("Get Journal Entries", "GET", "journal", 200)
            if get_success and get_response:
                entries = get_response.get('entries', [])
                if entries:
                    entry_id = entries[0].get('id')
                    self.log_test("Journal Entry Created", True, f"Entry ID: {entry_id}")
                    
                    # Delete journal entry
                    if entry_id:
                        delete_success, delete_response = self.run_test("Delete Journal Entry", "DELETE", f"journal/{entry_id}", 200)
                        return delete_success
                else:
                    self.log_test("Journal Entry Created", False, "No entries found after creation")
        return False

    def test_education_modules(self):
        """Test education modules"""
        success, data = self.run_test("Get Education Modules", "GET", "education", 200)
        if success and data:
            modules = data.get('modules', [])
            if len(modules) >= 5:
                self.log_test("Education Modules Count", True, f"Found {len(modules)} modules")
                # Check module structure
                first_module = modules[0]
                required_fields = ['id', 'title', 'level', 'content', 'quiz']
                missing_fields = [f for f in required_fields if f not in first_module]
                if not missing_fields:
                    self.log_test("Module Structure", True, "All required fields present")
                else:
                    self.log_test("Module Structure", False, f"Missing fields: {missing_fields}")
            else:
                self.log_test("Education Modules Count", False, f"Expected 5+ modules, got {len(modules)}")
        return success, data

    def test_telegram_config(self):
        """Test Telegram configuration"""
        # Get status
        status_success, status_data = self.run_test("Get Telegram Status", "GET", "telegram/status", 200)
        
        # Configure Telegram
        config_data = {
            "bot_token": "test_token_123",
            "chat_id": "test_chat_456"
        }
        config_success, config_response = self.run_test("Configure Telegram", "POST", "telegram/configure", 200, config_data)
        
        return status_success and config_success

    def test_coinbase_config(self):
        """Test Coinbase configuration"""
        # Get status
        status_success, status_data = self.run_test("Get Coinbase Status", "GET", "coinbase/status", 200)
        
        # Configure Coinbase
        config_data = {
            "api_key": "test_api_key",
            "api_secret": "test_api_secret"
        }
        config_success, config_response = self.run_test("Configure Coinbase", "POST", "coinbase/configure", 200, config_data)
        
        return status_success and config_success

    def test_portfolio_reset(self):
        """Test portfolio reset functionality"""
        success, data = self.run_test("Reset Portfolio", "POST", "reset-portfolio", 200)
        if success:
            # Verify reset worked
            portfolio_success, portfolio_data = self.run_test("Portfolio After Reset", "GET", "portfolio", 200)
            if portfolio_success and portfolio_data:
                cash_balance = portfolio_data.get('cash_balance', 0)
                holdings = portfolio_data.get('holdings', [])
                if cash_balance == 10000.0 and len(holdings) == 0:
                    self.log_test("Portfolio Reset Verification", True, "Portfolio reset to $10,000 with no holdings")
                else:
                    self.log_test("Portfolio Reset Verification", False, f"Cash: ${cash_balance}, Holdings: {len(holdings)}")
        return success

    def test_error_handling(self):
        """Test API error handling"""
        # Test invalid crypto ID
        invalid_crypto_success, _ = self.run_test("Invalid Crypto Price", "GET", "prices/invalid_crypto", 404)
        
        # Test invalid trade
        invalid_trade_data = {
            "crypto_id": "invalid_crypto",
            "trade_type": "buy",
            "quantity": 1.0
        }
        invalid_trade_success, _ = self.run_test("Invalid Crypto Trade", "POST", "trade", 404, invalid_trade_data)
        
        # Test insufficient funds
        large_trade_data = {
            "crypto_id": "bitcoin",
            "trade_type": "buy",
            "quantity": 1000.0  # Way more than $10,000 can buy
        }
        insufficient_funds_success, _ = self.run_test("Insufficient Funds Trade", "POST", "trade", 400, large_trade_data)
        
        return invalid_crypto_success and invalid_trade_success and insufficient_funds_success

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Crypto Trading Platform API Tests")
        print("=" * 60)
        
        # Basic API tests
        self.test_root_endpoint()
        self.test_get_prices()
        self.test_get_single_price()
        self.test_get_portfolio()
        
        # Trading workflow
        print("\n📈 Testing Trading Workflow...")
        self.test_trading_workflow()
        self.test_get_trades()
        
        # Features tests
        print("\n🔔 Testing Alerts...")
        self.test_alerts_workflow()
        
        print("\n📝 Testing Journal...")
        self.test_journal_workflow()
        
        print("\n📚 Testing Education...")
        self.test_education_modules()
        
        print("\n⚙️ Testing Configuration...")
        self.test_telegram_config()
        self.test_coinbase_config()
        
        print("\n🔄 Testing Portfolio Reset...")
        self.test_portfolio_reset()
        
        print("\n❌ Testing Error Handling...")
        self.test_error_handling()
        
        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        success_rate = (self.tests_passed / self.tests_run) * 100 if self.tests_run > 0 else 0
        print(f"✨ Success Rate: {success_rate:.1f}%")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed! API is working correctly.")
            return 0
        else:
            print("⚠️  Some tests failed. Check the details above.")
            return 1

def main():
    tester = CryptoTradingAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())