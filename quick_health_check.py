#!/usr/bin/env python3
"""
Netflix Clone Backend Quick Health Check
Tests the core functionality as requested in the review
"""

import requests
import json
import os
from datetime import datetime

# Get backend URL from environment
BACKEND_URL = "https://flixcopy-121.preview.emergentagent.com"
API_BASE = f"{BACKEND_URL}/api"

class QuickHealthChecker:
    def __init__(self):
        self.admin_token = None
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
    
    def test_api_root(self):
        """Test GET /api/ - Check API is running"""
        try:
            response = requests.get(f"{API_BASE}/", timeout=10)
            if response.status_code == 200:
                data = response.json()
                if "message" in data:
                    self.log_result("GET /api/", True, f"API responding: {data['message']}")
                    return True
                else:
                    self.log_result("GET /api/", False, "No message in response", response)
                    return False
            else:
                self.log_result("GET /api/", False, f"Unexpected status: {response.status_code}", response)
                return False
        except Exception as e:
            self.log_result("GET /api/", False, f"Connection error: {str(e)}")
            return False
    
    def test_health_check(self):
        """Test GET /api/health - Health check endpoint"""
        try:
            response = requests.get(f"{API_BASE}/health", timeout=10)
            if response.status_code == 200:
                data = response.json()
                if data.get("status") == "healthy":
                    self.log_result("GET /api/health", True, "Health check passed")
                    return True
                else:
                    self.log_result("GET /api/health", False, f"Unexpected health status: {data}", response)
                    return False
            else:
                self.log_result("GET /api/health", False, f"Unexpected status: {response.status_code}", response)
                return False
        except Exception as e:
            self.log_result("GET /api/health", False, f"Connection error: {str(e)}")
            return False
    
    def test_admin_login(self):
        """Test POST /api/auth/login - Login with admin credentials"""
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
                        self.log_result("POST /api/auth/login", True, f"Admin login successful: {user.get('email')}")
                        return True
                    else:
                        self.log_result("POST /api/auth/login", False, "User is not admin role", response)
                        return False
                else:
                    self.log_result("POST /api/auth/login", False, "Missing token or user in response", response)
                    return False
            else:
                self.log_result("POST /api/auth/login", False, f"Login failed with status {response.status_code}", response)
                return False
                
        except Exception as e:
            self.log_result("POST /api/auth/login", False, f"Exception: {str(e)}")
            return False
    
    def test_get_current_user(self):
        """Test GET /api/auth/me - Verify token works"""
        if not self.admin_token:
            self.log_result("GET /api/auth/me", False, "No admin token available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.admin_token}"}
            response = requests.get(f"{API_BASE}/auth/me", headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("email") == "ramirez62693@gmail.com":
                    self.log_result("GET /api/auth/me", True, f"Token verification successful: {data.get('email')}")
                    return True
                else:
                    self.log_result("GET /api/auth/me", False, "Wrong user returned", response)
                    return False
            else:
                self.log_result("GET /api/auth/me", False, f"Failed with status {response.status_code}", response)
                return False
                
        except Exception as e:
            self.log_result("GET /api/auth/me", False, f"Exception: {str(e)}")
            return False
    
    def test_admin_stats(self):
        """Test GET /api/auth/admin/stats - Verify admin endpoints work"""
        if not self.admin_token:
            self.log_result("GET /api/auth/admin/stats", False, "No admin token available")
            return False
        
        try:
            headers = {"Authorization": f"Bearer {self.admin_token}"}
            response = requests.get(f"{API_BASE}/auth/admin/stats", headers=headers, timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                required_fields = ["total_users", "active_users", "banned_users", "total_invite_codes", "active_invite_codes"]
                
                if all(field in data for field in required_fields):
                    self.log_result("GET /api/auth/admin/stats", True, f"Admin stats: {data['total_users']} users, {data['total_invite_codes']} codes")
                    return True
                else:
                    missing = [field for field in required_fields if field not in data]
                    self.log_result("GET /api/auth/admin/stats", False, f"Missing fields: {missing}", response)
                    return False
            else:
                self.log_result("GET /api/auth/admin/stats", False, f"Failed with status {response.status_code}", response)
                return False
                
        except Exception as e:
            self.log_result("GET /api/auth/admin/stats", False, f"Exception: {str(e)}")
            return False
    
    def run_quick_health_check(self):
        """Run the quick health check tests as requested"""
        print("=" * 60)
        print("Netflix Clone Backend - Quick Health Check")
        print("=" * 60)
        print(f"Testing against: {BACKEND_URL}")
        print()
        
        # Test sequence as requested in the review
        tests = [
            ("GET /api/", self.test_api_root),
            ("GET /api/health", self.test_health_check),
            ("POST /api/auth/login", self.test_admin_login),
            ("GET /api/auth/me", self.test_get_current_user),
            ("GET /api/auth/admin/stats", self.test_admin_stats)
        ]
        
        for test_name, test_func in tests:
            test_func()
        
        # Summary
        print("=" * 60)
        print("QUICK HEALTH CHECK SUMMARY")
        print("=" * 60)
        print(f"✅ Passed: {self.results['passed']}")
        print(f"❌ Failed: {self.results['failed']}")
        print(f"📊 Total: {self.results['passed'] + self.results['failed']}")
        
        if self.results['errors']:
            print("\n🔍 FAILED TESTS DETAILS:")
            for error in self.results['errors']:
                print(f"- {error['test']}: {error['message']}")
        
        deployment_ready = self.results['failed'] == 0
        print(f"\n🚀 Deployment Ready: {'YES' if deployment_ready else 'NO'}")
        print()
        return deployment_ready

if __name__ == "__main__":
    checker = QuickHealthChecker()
    success = checker.run_quick_health_check()
    exit(0 if success else 1)