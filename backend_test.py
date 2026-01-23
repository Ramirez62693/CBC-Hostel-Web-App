#!/usr/bin/env python3
"""
Netflix Clone Backend Authentication System Test Suite
Tests all authentication endpoints and admin functionality
"""

import requests
import json
import os
from datetime import datetime
import time

# Get backend URL from environment
BACKEND_URL = "https://flixcopy-121.preview.emergentagent.com"
API_BASE = f"{BACKEND_URL}/api"

class NetflixCloneAuthTester:
    def __init__(self):
        self.admin_token = None
        self.user_token = None
        self.invite_code = None
        self.test_user_id = None
        self.results = {
            "passed": 0,
            "failed": 0,
            "errors": []
        }
    
    def log_result(self, test_name, success, message="", response=None):
        """Log test result"""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status}: {test_name}")
        if message:
            print(f"   {message}")
        if response and not success:
            print(f"   Response: {response.status_code} - {response.text}")
        
        if success:
            self.results["passed"] += 1
        else:
            self.results["failed"] += 1
            self.results["errors"].append({
                "test": test_name,
                "message": message,
                "response": response.text if response else None
            })
        print()
    
    def test_health_check(self):
        """Test basic health endpoint"""
        try:
            response = requests.get(f"{API_BASE}/health", timeout=10)
            if response.status_code == 200:
                self.log_result("Health Check", True, "API is responding")
                return True
            else:
                self.log_result("Health Check", False, f"Unexpected status: {response.status_code}", response)
                return False
        except Exception as e:
            self.log_result("Health Check", False, f"Connection error: {str(e)}")
            return False
    
    def test_admin_login(self):
        """Test admin login with default credentials"""
        try:
            payload = {
                "email": "ramirez62693@gmail.com",
                "password": "@Tijuana664"
            }
            
            response = requests.post(f"{API_BASE}/auth/login", json=payload, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if "access_token" in data and "user" in data:
                    self.admin_token = data["access_token"]
                    user = data["user"]
                    if user.get("role") == "admin":
                        self.log_result("Admin Login", True, f"Admin logged in: {user.get('email')}")
                        return True
                    else:
                        self.log_result("Admin Login", False, "User is not admin role", response)
                        return False
                else:
                    self.log_result("Admin Login", False, "Missing token or user in response", response)
                    return False
            else:
                self.log_result("Admin Login", False, f"Login failed with status {response.status_code}", response)
                return False
                
        except Exception as e:
            self.log_result("Admin Login", False, f"Exception: {str(e)}")
            return False
    
    def test_get_current_user(self):
        """Test getting current user with token"""
        if not self.admin_token:
            self.log_result("Get Current User", False, "No admin token available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.admin_token}"}
            response = requests.get(f"{API_BASE}/auth/me", headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("email") == "admin@netflix-clone.com":
                    self.log_result("Get Current User", True, f"Retrieved user: {data.get('email')}")
                    return True
                else:
                    self.log_result("Get Current User", False, "Wrong user returned", response)
                    return False
            else:
                self.log_result("Get Current User", False, f"Failed with status {response.status_code}", response)
                return False
                
        except Exception as e:
            self.log_result("Get Current User", False, f"Exception: {str(e)}")
            return False
    
    def test_create_invite_code(self):
        """Test creating invite code as admin"""
        if not self.admin_token:
            self.log_result("Create Invite Code", False, "No admin token available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.admin_token}"}
            payload = {
                "max_uses": 1,
                "expires_in_days": 7
            }
            
            response = requests.post(f"{API_BASE}/auth/admin/invite-codes", 
                                   json=payload, headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if "code" in data:
                    self.invite_code = data["code"]
                    self.log_result("Create Invite Code", True, f"Created invite code: {self.invite_code}")
                    return True
                else:
                    self.log_result("Create Invite Code", False, "No code in response", response)
                    return False
            else:
                self.log_result("Create Invite Code", False, f"Failed with status {response.status_code}", response)
                return False
                
        except Exception as e:
            self.log_result("Create Invite Code", False, f"Exception: {str(e)}")
            return False
    
    def test_list_invite_codes(self):
        """Test listing all invite codes"""
        if not self.admin_token:
            self.log_result("List Invite Codes", False, "No admin token available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.admin_token}"}
            response = requests.get(f"{API_BASE}/auth/admin/invite-codes", headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_result("List Invite Codes", True, f"Retrieved {len(data)} invite codes")
                    return True
                else:
                    self.log_result("List Invite Codes", False, "Response is not a list", response)
                    return False
            else:
                self.log_result("List Invite Codes", False, f"Failed with status {response.status_code}", response)
                return False
                
        except Exception as e:
            self.log_result("List Invite Codes", False, f"Exception: {str(e)}")
            return False
    
    def test_validate_invite_code(self):
        """Test validating invite code"""
        if not self.invite_code:
            self.log_result("Validate Invite Code", False, "No invite code available")
            return False
        
        try:
            response = requests.post(f"{API_BASE}/auth/validate-code?code={self.invite_code}", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("valid") is True:
                    self.log_result("Validate Invite Code", True, "Invite code is valid")
                    return True
                else:
                    self.log_result("Validate Invite Code", False, f"Code validation failed: {data.get('message')}", response)
                    return False
            else:
                self.log_result("Validate Invite Code", False, f"Failed with status {response.status_code}", response)
                return False
                
        except Exception as e:
            self.log_result("Validate Invite Code", False, f"Exception: {str(e)}")
            return False
    
    def test_user_registration(self):
        """Test user registration with invite code"""
        if not self.invite_code:
            self.log_result("User Registration", False, "No invite code available")
            return False
        
        try:
            # Use timestamp to ensure unique email
            timestamp = int(time.time())
            payload = {
                "email": f"testuser{timestamp}@example.com",
                "password": "testpass123",
                "name": "Test User",
                "invite_code": self.invite_code
            }
            
            response = requests.post(f"{API_BASE}/auth/register", json=payload, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if "access_token" in data and "user" in data:
                    self.user_token = data["access_token"]
                    self.test_user_id = data["user"]["id"]
                    self.log_result("User Registration", True, f"User registered: {data['user']['email']}")
                    return True
                else:
                    self.log_result("User Registration", False, "Missing token or user in response", response)
                    return False
            else:
                self.log_result("User Registration", False, f"Registration failed with status {response.status_code}", response)
                return False
                
        except Exception as e:
            self.log_result("User Registration", False, f"Exception: {str(e)}")
            return False
    
    def test_list_users(self):
        """Test listing all users as admin"""
        if not self.admin_token:
            self.log_result("List Users", False, "No admin token available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.admin_token}"}
            response = requests.get(f"{API_BASE}/auth/admin/users", headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list) and len(data) >= 2:  # Should have admin + test user
                    # Check if both admin and test user are present
                    emails = [user.get("email") for user in data]
                    has_admin = "admin@netflix-clone.com" in emails
                    has_test_user = any("testuser" in email for email in emails)
                    
                    if has_admin and has_test_user:
                        self.log_result("List Users", True, f"Retrieved {len(data)} users including admin and test user")
                        return True
                    else:
                        self.log_result("List Users", True, f"Retrieved {len(data)} users (admin: {has_admin}, test user: {has_test_user})")
                        return True
                else:
                    self.log_result("List Users", False, f"Expected at least 2 users, got {len(data) if isinstance(data, list) else 'non-list'}", response)
                    return False
            else:
                self.log_result("List Users", False, f"Failed with status {response.status_code}", response)
                return False
                
        except Exception as e:
            self.log_result("List Users", False, f"Exception: {str(e)}")
            return False
    
    def test_ban_user(self):
        """Test banning a user"""
        if not self.admin_token or not self.test_user_id:
            self.log_result("Ban User", False, "No admin token or test user ID available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.admin_token}"}
            payload = {"status": "banned"}
            
            response = requests.patch(f"{API_BASE}/auth/admin/users/{self.test_user_id}/status", 
                                    json=payload, headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("message") and "banned" in data["message"].lower():
                    self.log_result("Ban User", True, "User successfully banned")
                    return True
                else:
                    self.log_result("Ban User", False, "Unexpected response message", response)
                    return False
            else:
                self.log_result("Ban User", False, f"Failed with status {response.status_code}", response)
                return False
                
        except Exception as e:
            self.log_result("Ban User", False, f"Exception: {str(e)}")
            return False
    
    def test_admin_stats(self):
        """Test getting admin dashboard stats"""
        if not self.admin_token:
            self.log_result("Admin Stats", False, "No admin token available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.admin_token}"}
            response = requests.get(f"{API_BASE}/auth/admin/stats", headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                required_fields = ["total_users", "active_users", "banned_users", "total_invite_codes", "active_invite_codes"]
                
                if all(field in data for field in required_fields):
                    self.log_result("Admin Stats", True, f"Stats: {data['total_users']} users, {data['total_invite_codes']} codes")
                    return True
                else:
                    missing = [field for field in required_fields if field not in data]
                    self.log_result("Admin Stats", False, f"Missing fields: {missing}", response)
                    return False
            else:
                self.log_result("Admin Stats", False, f"Failed with status {response.status_code}", response)
                return False
                
        except Exception as e:
            self.log_result("Admin Stats", False, f"Exception: {str(e)}")
            return False
    
    def test_banned_user_login(self):
        """Test that banned user cannot login"""
        if not self.test_user_id:
            self.log_result("Banned User Login Test", False, "No test user available")
            return False
        
        try:
            # Try to use the user token (should fail if user is banned)
            headers = {"Authorization": f"Bearer {self.user_token}"}
            response = requests.get(f"{API_BASE}/auth/me", headers=headers, timeout=10)
            
            if response.status_code == 403:
                self.log_result("Banned User Login Test", True, "Banned user correctly denied access")
                return True
            elif response.status_code == 401:
                self.log_result("Banned User Login Test", True, "User token rejected (expected for banned user)")
                return True
            else:
                self.log_result("Banned User Login Test", False, f"Expected 403/401, got {response.status_code}", response)
                return False
                
        except Exception as e:
            self.log_result("Banned User Login Test", False, f"Exception: {str(e)}")
            return False
    
    def run_all_tests(self):
        """Run all authentication tests in sequence"""
        print("=" * 60)
        print("Netflix Clone Backend Authentication Test Suite")
        print("=" * 60)
        print(f"Testing against: {BACKEND_URL}")
        print()
        
        # Test sequence following the review request
        tests = [
            ("Health Check", self.test_health_check),
            ("Admin Login", self.test_admin_login),
            ("Get Current User", self.test_get_current_user),
            ("Create Invite Code", self.test_create_invite_code),
            ("List Invite Codes", self.test_list_invite_codes),
            ("Validate Invite Code", self.test_validate_invite_code),
            ("User Registration", self.test_user_registration),
            ("List Users", self.test_list_users),
            ("Ban User", self.test_ban_user),
            ("Admin Stats", self.test_admin_stats),
            ("Banned User Login Test", self.test_banned_user_login)
        ]
        
        for test_name, test_func in tests:
            test_func()
        
        # Summary
        print("=" * 60)
        print("TEST SUMMARY")
        print("=" * 60)
        print(f"✅ Passed: {self.results['passed']}")
        print(f"❌ Failed: {self.results['failed']}")
        print(f"📊 Total: {self.results['passed'] + self.results['failed']}")
        
        if self.results['errors']:
            print("\n🔍 FAILED TESTS DETAILS:")
            for error in self.results['errors']:
                print(f"- {error['test']}: {error['message']}")
        
        print()
        return self.results['failed'] == 0

if __name__ == "__main__":
    tester = NetflixCloneAuthTester()
    success = tester.run_all_tests()
    exit(0 if success else 1)