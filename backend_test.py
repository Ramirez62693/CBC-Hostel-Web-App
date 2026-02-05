#!/usr/bin/env python3
"""
CoinTijuana Backend API Test Suite
Tests all backend endpoints with authentication
"""

import requests
import json
import sys
from datetime import datetime

# Test configuration
BASE_URL = "https://tijuana-coin-game.preview.emergentagent.com/api"
SESSION_TOKEN = "test_session_1770260210608"
USER_ID = "user_1770260210608"

# Headers for authenticated requests
AUTH_HEADERS = {
    "Authorization": f"Bearer {SESSION_TOKEN}",
    "Content-Type": "application/json"
}

def test_health_endpoints():
    """Test health and root endpoints"""
    print("🔍 Testing Health Endpoints...")
    
    success = True
    
    # Test root endpoint
    try:
        response = requests.get(f"{BASE_URL}/")
        print(f"  ✓ GET /api/ - Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"    Response: {data}")
        else:
            print(f"    Error: {response.text}")
            success = False
    except Exception as e:
        print(f"  ❌ GET /api/ - Error: {e}")
        success = False
    
    # Test health endpoint
    try:
        response = requests.get(f"{BASE_URL}/health")
        print(f"  ✓ GET /api/health - Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"    Response: {data}")
        else:
            print(f"    Error: {response.text}")
            success = False
    except Exception as e:
        print(f"  ❌ GET /api/health - Error: {e}")
        success = False
    
    return success

def test_auth_endpoints():
    """Test authentication endpoints"""
    print("\n🔐 Testing Auth Endpoints...")
    
    # Test /auth/me endpoint
    try:
        response = requests.get(f"{BASE_URL}/auth/me", headers=AUTH_HEADERS)
        print(f"  ✓ GET /api/auth/me - Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"    User ID: {data.get('user_id')}")
            print(f"    Email: {data.get('email')}")
            print(f"    Name: {data.get('name')}")
            return True
        else:
            print(f"    Error: {response.text}")
            return False
    except Exception as e:
        print(f"  ❌ GET /api/auth/me - Error: {e}")
        return False

def test_game_endpoints():
    """Test game progress and tap endpoints"""
    print("\n🎮 Testing Game Endpoints...")
    
    # Test game progress
    try:
        response = requests.get(f"{BASE_URL}/game/progress", headers=AUTH_HEADERS)
        print(f"  ✓ GET /api/game/progress - Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"    Coins: {data.get('coins')}")
            print(f"    Level: {data.get('level')}")
            print(f"    Total Taps: {data.get('total_taps')}")
            print(f"    Coins per Tap: {data.get('coins_per_tap')}")
            initial_coins = data.get('coins', 0)
        else:
            print(f"    Error: {response.text}")
            return False
    except Exception as e:
        print(f"  ❌ GET /api/game/progress - Error: {e}")
        return False
    
    # Test tap endpoint
    try:
        tap_data = {"tap_count": 10}
        response = requests.post(f"{BASE_URL}/game/tap", 
                               headers=AUTH_HEADERS, 
                               json=tap_data)
        print(f"  ✓ POST /api/game/tap - Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"    Coins Earned: {data.get('coins_earned')}")
            print(f"    Total Coins: {data.get('total_coins')}")
            print(f"    Level: {data.get('level')}")
            print(f"    Level Up: {data.get('level_up')}")
            return True
        else:
            print(f"    Error: {response.text}")
            return False
    except Exception as e:
        print(f"  ❌ POST /api/game/tap - Error: {e}")
        return False

def test_boosts_endpoints():
    """Test boosts endpoints"""
    print("\n⚡ Testing Boosts Endpoints...")
    
    # Test get boosts
    try:
        response = requests.get(f"{BASE_URL}/boosts", headers=AUTH_HEADERS)
        print(f"  ✓ GET /api/boosts - Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"    Available Boosts: {len(data)}")
            for boost in data[:3]:  # Show first 3 boosts
                print(f"      - {boost.get('name')}: {boost.get('cost')} coins")
        else:
            print(f"    Error: {response.text}")
            return False
    except Exception as e:
        print(f"  ❌ GET /api/boosts - Error: {e}")
        return False
    
    # Test purchase boost (double_coins)
    try:
        response = requests.post(f"{BASE_URL}/boosts/purchase/double_coins", 
                               headers=AUTH_HEADERS)
        print(f"  ✓ POST /api/boosts/purchase/double_coins - Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"    Purchase Success: {data.get('success')}")
            print(f"    New Coins: {data.get('new_coins')}")
            return True
        elif response.status_code == 400:
            print(f"    Expected error (not enough coins): {response.json().get('detail')}")
            return True
        else:
            print(f"    Error: {response.text}")
            return False
    except Exception as e:
        print(f"  ❌ POST /api/boosts/purchase/double_coins - Error: {e}")
        return False

def test_missions_endpoints():
    """Test missions endpoints"""
    print("\n🎯 Testing Missions Endpoints...")
    
    # Test get missions
    try:
        response = requests.get(f"{BASE_URL}/missions", headers=AUTH_HEADERS)
        print(f"  ✓ GET /api/missions - Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"    Active Missions: {len(data)}")
            for mission in data:
                print(f"      - {mission.get('description')}: {mission.get('progress')}/{mission.get('target')}")
                print(f"        Completed: {mission.get('completed')}, Claimed: {mission.get('claimed')}")
            return True
        else:
            print(f"    Error: {response.text}")
            return False
    except Exception as e:
        print(f"  ❌ GET /api/missions - Error: {e}")
        return False

def test_leaderboard_endpoints():
    """Test leaderboard endpoints"""
    print("\n🏆 Testing Leaderboard Endpoints...")
    
    # Test get leaderboard
    try:
        response = requests.get(f"{BASE_URL}/leaderboard", headers=AUTH_HEADERS)
        print(f"  ✓ GET /api/leaderboard - Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"    Leaderboard Entries: {len(data)}")
            for entry in data[:3]:  # Show top 3
                print(f"      #{entry.get('rank')}: {entry.get('name')} - {entry.get('coins')} coins")
        else:
            print(f"    Error: {response.text}")
            return False
    except Exception as e:
        print(f"  ❌ GET /api/leaderboard - Error: {e}")
        return False
    
    # Test get my rank
    try:
        response = requests.get(f"{BASE_URL}/leaderboard/me", headers=AUTH_HEADERS)
        print(f"  ✓ GET /api/leaderboard/me - Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"    My Rank: #{data.get('rank')}")
            print(f"    My Coins: {data.get('coins')}")
            print(f"    My Level: {data.get('level')}")
            return True
        else:
            print(f"    Error: {response.text}")
            return False
    except Exception as e:
        print(f"  ❌ GET /api/leaderboard/me - Error: {e}")
        return False

def test_ads_endpoints():
    """Test ad reward endpoints"""
    print("\n📺 Testing Ads Endpoints...")
    
    # Test rewarded ad for coins
    try:
        ad_data = {"ad_type": "coins"}
        response = requests.post(f"{BASE_URL}/ads/rewarded", 
                               headers=AUTH_HEADERS, 
                               json=ad_data)
        print(f"  ✓ POST /api/ads/rewarded (coins) - Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"    Reward Type: {data.get('reward_type')}")
            print(f"    Amount: {data.get('amount')}")
        else:
            print(f"    Error: {response.text}")
            return False
    except Exception as e:
        print(f"  ❌ POST /api/ads/rewarded (coins) - Error: {e}")
        return False
    
    # Test rewarded ad for boost
    try:
        ad_data = {"ad_type": "boost"}
        response = requests.post(f"{BASE_URL}/ads/rewarded", 
                               headers=AUTH_HEADERS, 
                               json=ad_data)
        print(f"  ✓ POST /api/ads/rewarded (boost) - Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"    Reward Type: {data.get('reward_type')}")
            print(f"    Boost Name: {data.get('boost_name')}")
        else:
            print(f"    Error: {response.text}")
            return False
    except Exception as e:
        print(f"  ❌ POST /api/ads/rewarded (boost) - Error: {e}")
        return False
    
    # Test interstitial ad
    try:
        response = requests.post(f"{BASE_URL}/ads/interstitial", headers=AUTH_HEADERS)
        print(f"  ✓ POST /api/ads/interstitial - Status: {response.status_code}")
        if response.status_code == 200:
            data = response.json()
            print(f"    Bonus Coins: {data.get('bonus_coins')}")
            return True
        else:
            print(f"    Error: {response.text}")
            return False
    except Exception as e:
        print(f"  ❌ POST /api/ads/interstitial - Error: {e}")
        return False

def main():
    """Run all tests"""
    print("🚀 Starting CoinTijuana Backend API Tests")
    print(f"📍 Base URL: {BASE_URL}")
    print(f"🔑 Session Token: {SESSION_TOKEN}")
    print(f"👤 User ID: {USER_ID}")
    print("=" * 60)
    
    # Track test results
    test_results = []
    
    # Run all test suites
    test_results.append(("Health Endpoints", test_health_endpoints()))
    test_results.append(("Auth Endpoints", test_auth_endpoints()))
    test_results.append(("Game Endpoints", test_game_endpoints()))
    test_results.append(("Boosts Endpoints", test_boosts_endpoints()))
    test_results.append(("Missions Endpoints", test_missions_endpoints()))
    test_results.append(("Leaderboard Endpoints", test_leaderboard_endpoints()))
    test_results.append(("Ads Endpoints", test_ads_endpoints()))
    
    # Print summary
    print("\n" + "=" * 60)
    print("📊 TEST SUMMARY")
    print("=" * 60)
    
    passed = 0
    total = len(test_results)
    
    for test_name, result in test_results:
        status = "✅ PASS" if result else "❌ FAIL"
        print(f"{status} {test_name}")
        if result:
            passed += 1
    
    print(f"\n🎯 Results: {passed}/{total} test suites passed")
    
    if passed == total:
        print("🎉 All tests passed! Backend API is working correctly.")
        return 0
    else:
        print("⚠️  Some tests failed. Check the output above for details.")
        return 1

if __name__ == "__main__":
    sys.exit(main())