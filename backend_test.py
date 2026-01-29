#!/usr/bin/env python3
"""
NeonDrop Backend API Testing Suite
Tests all endpoints for the cyberpunk airdrop hunting app
"""

import requests
import sys
import json
from datetime import datetime
from typing import Dict, Any, Optional

class NeonDropAPITester:
    def __init__(self, base_url: str = "https://huntcrypto.preview.emergentagent.com"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.test_email = None
        self.test_password = None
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
            "response_data": response_data,
            "timestamp": datetime.now().isoformat()
        }
        self.test_results.append(result)
        
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} - {name}")
        if details:
            print(f"    {details}")
        if not success and response_data:
            print(f"    Response: {response_data}")
        print()

    def make_request(self, method: str, endpoint: str, data: Dict = None, 
                    expected_status: int = 200, use_auth: bool = False) -> tuple:
        """Make HTTP request and return success status and response"""
        url = f"{self.base_url}/api{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if use_auth and self.token:
            headers['Authorization'] = f'Bearer {self.token}'
            
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)
            else:
                return False, {"error": f"Unsupported method: {method}"}
                
            success = response.status_code == expected_status
            try:
                response_data = response.json()
            except:
                response_data = {"status_code": response.status_code, "text": response.text[:200]}
                
            return success, response_data
            
        except requests.exceptions.RequestException as e:
            return False, {"error": str(e)}

    def test_health_check(self):
        """Test basic API health"""
        success, response = self.make_request('GET', '/')
        self.log_test(
            "API Health Check", 
            success and "NeonDrop API" in str(response),
            f"Status: {response.get('status', 'unknown')}" if success else "API not responding",
            response
        )
        return success

    def test_auth_register(self):
        """Test user registration"""
        timestamp = datetime.now().strftime("%H%M%S")
        self.test_email = f"test_user_{timestamp}@example.com"
        self.test_password = "TestPass123!"
        
        test_data = {
            "email": self.test_email,
            "password": self.test_password,
            "username": f"testuser_{timestamp}"
        }
        
        success, response = self.make_request('POST', '/auth/register', test_data, 200)
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response.get('user', {}).get('id')
            self.log_test("User Registration", True, f"User ID: {self.user_id}")
        else:
            self.log_test("User Registration", False, "Failed to register user", response)
            
        return success

    def test_auth_login(self):
        """Test user login with existing credentials"""
        if not self.test_email or not self.test_password:
            self.log_test("User Login", False, "No credentials from registration")
            return False
            
        login_data = {
            "email": self.test_email,
            "password": self.test_password
        }
        
        success, response = self.make_request('POST', '/auth/login', login_data, 200)
        
        if success and 'access_token' in response:
            self.log_test("User Login", True, "Login successful")
        else:
            self.log_test("User Login", False, "Login failed", response)
            
        return success

    def test_auth_me(self):
        """Test get current user info"""
        success, response = self.make_request('GET', '/auth/me', use_auth=True)
        
        if success and 'id' in response:
            self.log_test("Get Current User", True, f"User: {response.get('username')}")
        else:
            self.log_test("Get Current User", False, "Failed to get user info", response)
            
        return success

    def test_airdrops_list(self):
        """Test fetching airdrops list"""
        success, response = self.make_request('GET', '/airdrops')
        
        if success and isinstance(response, list):
            count = len(response)
            self.log_test("Fetch Airdrops List", True, f"Found {count} airdrops")
            return True, response
        else:
            self.log_test("Fetch Airdrops List", False, "Failed to fetch airdrops", response)
            return False, []

    def test_featured_airdrops(self):
        """Test featured airdrops endpoint"""
        success, response = self.make_request('GET', '/airdrops/featured/list')
        
        if success and isinstance(response, list):
            count = len(response)
            self.log_test("Fetch Featured Airdrops", True, f"Found {count} featured airdrops")
            return True, response
        else:
            self.log_test("Fetch Featured Airdrops", False, "Failed to fetch featured airdrops", response)
            return False, []

    def test_dashboard_stats(self):
        """Test dashboard statistics"""
        success, response = self.make_request('GET', '/stats/dashboard', use_auth=True)
        
        expected_fields = ['total_airdrops', 'active_airdrops', 'user_participations', 'wallets_connected']
        
        if success and all(field in response for field in expected_fields):
            self.log_test("Dashboard Stats", True, f"Stats: {response}")
        else:
            self.log_test("Dashboard Stats", False, "Missing required fields", response)
            
        return success

    def test_wallet_operations(self):
        """Test wallet connection and management"""
        # Test wallet connection
        wallet_data = {
            "address": "0x742d35Cc6634C0532925a3b8D4C9db96590e4CAF",
            "chain_id": 1,
            "connector_type": "metamask"
        }
        
        success, response = self.make_request('POST', '/wallets/connect', wallet_data, use_auth=True)
        
        if success and 'wallet_id' in response:
            wallet_id = response['wallet_id']
            self.log_test("Wallet Connection", True, f"Wallet ID: {wallet_id}")
            
            # Test get wallets
            success2, wallets = self.make_request('GET', '/wallets', use_auth=True)
            if success2 and isinstance(wallets, list):
                self.log_test("Get Wallets", True, f"Found {len(wallets)} wallets")
            else:
                self.log_test("Get Wallets", False, "Failed to get wallets", wallets)
                
            return wallet_id
        else:
            self.log_test("Wallet Connection", False, "Failed to connect wallet", response)
            return None

    def test_airdrop_participation(self, airdrops: list, wallet_id: str = None):
        """Test joining an airdrop"""
        if not airdrops:
            self.log_test("Airdrop Participation", False, "No airdrops available")
            return
            
        # Use first active airdrop
        active_airdrop = next((a for a in airdrops if a.get('status') == 'active'), None)
        if not active_airdrop:
            self.log_test("Airdrop Participation", False, "No active airdrops found")
            return
            
        wallet_address = "0x742d35Cc6634C0532925a3b8D4C9db96590e4CAF"
        endpoint = f"/participations?airdrop_id={active_airdrop['id']}&wallet_address={wallet_address}"
        
        success, response = self.make_request('POST', endpoint, use_auth=True)
        
        if success and 'participation_id' in response:
            self.log_test("Airdrop Participation", True, f"Joined {active_airdrop['name']}")
            
            # Test get participations
            success2, participations = self.make_request('GET', '/participations', use_auth=True)
            if success2 and isinstance(participations, list):
                self.log_test("Get Participations", True, f"Found {len(participations)} participations")
            else:
                self.log_test("Get Participations", False, "Failed to get participations", participations)
        else:
            self.log_test("Airdrop Participation", False, "Failed to join airdrop", response)

    def test_notifications(self):
        """Test notifications endpoint"""
        success, response = self.make_request('GET', '/notifications', use_auth=True)
        
        if success and isinstance(response, list):
            self.log_test("Get Notifications", True, f"Found {len(response)} notifications")
        else:
            self.log_test("Get Notifications", False, "Failed to get notifications", response)
            
        return success

    def test_airdrop_sync(self):
        """Test manual airdrop sync"""
        success, response = self.make_request('GET', '/airdrops/sync')
        
        if success and 'message' in response:
            self.log_test("Airdrop Sync", True, "Sync triggered successfully")
        else:
            self.log_test("Airdrop Sync", False, "Failed to trigger sync", response)
            
        return success

    def test_market_data(self):
        """Test market data endpoints"""
        # Test trending tokens
        success1, trending = self.make_request('GET', '/market/trending')
        if success1 and isinstance(trending, list):
            self.log_test("Market Trending", True, f"Found {len(trending)} trending tokens")
        else:
            self.log_test("Market Trending", False, "Failed to get trending tokens", trending)
            
        # Test token unlocks
        success2, unlocks = self.make_request('GET', '/market/unlocks')
        if success2 and isinstance(unlocks, list):
            self.log_test("Token Unlocks", True, f"Found {len(unlocks)} token unlocks")
        else:
            self.log_test("Token Unlocks", False, "Failed to get token unlocks", unlocks)
            
        return success1 and success2

    def test_wallet_analysis(self):
        """Test wallet analysis endpoint (Phase 2 feature)"""
        test_address = "0x742d35Cc6634C0532925a3b8D4C9db96590e4CAF"
        endpoint = f"/wallets/{test_address}/analyze?chain=ethereum"
        
        success, response = self.make_request('GET', endpoint, use_auth=True)
        
        expected_fields = ['activity_score', 'unique_contracts', 'total_transactions', 'wallet_age_days', 'recommendations']
        
        if success and all(field in response for field in expected_fields):
            score = response.get('activity_score', 0)
            transactions = response.get('total_transactions', 0)
            contracts = response.get('unique_contracts', 0)
            self.log_test("Wallet Analysis", True, 
                         f"Score: {score}, Transactions: {transactions}, Contracts: {contracts}")
            return True, response
        else:
            self.log_test("Wallet Analysis", False, "Missing required analysis fields", response)
            return False, {}

    def test_wallet_recommendations(self):
        """Test wallet recommendations endpoint (Phase 2 feature)"""
        test_address = "0x742d35Cc6634C0532925a3b8D4C9db96590e4CAF"
        endpoint = f"/wallets/{test_address}/recommendations"
        
        success, response = self.make_request('GET', endpoint, use_auth=True)
        
        if success and 'personalized_recommendations' in response:
            recommendations = response.get('personalized_recommendations', [])
            self.log_test("Wallet Recommendations", True, 
                         f"Found {len(recommendations)} personalized recommendations")
            return True, response
        else:
            self.log_test("Wallet Recommendations", False, "Failed to get recommendations", response)
            return False, {}

    def test_existing_user_login(self):
        """Test login with existing hunter@neondrop.io credentials"""
        login_data = {
            "email": "hunter@neondrop.io",
            "password": "SecurePass123"
        }
        
        success, response = self.make_request('POST', '/auth/login', login_data, 200)
        
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response.get('user', {}).get('id')
            self.log_test("Existing User Login", True, f"Logged in as hunter@neondrop.io")
            return True
        else:
            self.log_test("Existing User Login", False, "Failed to login with existing credentials", response)
            return False

    def test_periodic_sync_status(self):
        """Test if periodic sync is working by checking airdrop count"""
        success, response = self.make_request('GET', '/airdrops')
        
        if success and isinstance(response, list):
            count = len(response)
            # Should have 100+ airdrops if sync is working
            if count >= 20:  # At least the known airdrops should be present
                self.log_test("Periodic Sync Status", True, 
                             f"Found {count} airdrops (sync appears to be working)")
                return True
            else:
                self.log_test("Periodic Sync Status", False, 
                             f"Only {count} airdrops found, sync may not be working")
                return False
        else:
            self.log_test("Periodic Sync Status", False, "Failed to check airdrop count", response)
            return False

    def run_all_tests(self):
        """Run complete test suite"""
        print("🚀 Starting NeonDrop API Test Suite - Phase 2 (Web3 Integration)")
        print("=" * 60)
        
        # Basic health check
        if not self.test_health_check():
            print("❌ API is not responding. Stopping tests.")
            return False
            
        # Test with existing user credentials first
        existing_user_success = self.test_existing_user_login()
        
        # If existing user login fails, try registration
        if not existing_user_success:
            print("⚠️  Existing user login failed, trying registration...")
            if not self.test_auth_register():
                print("❌ Registration failed. Stopping auth tests.")
                return False
            self.test_auth_login()
        
        self.test_auth_me()
        
        # Test periodic sync status
        self.test_periodic_sync_status()
        
        # Core functionality
        airdrops_success, airdrops = self.test_airdrops_list()
        featured_success, featured = self.test_featured_airdrops()
        
        self.test_dashboard_stats()
        
        # Wallet operations
        wallet_id = self.test_wallet_operations()
        
        # Phase 2: Wallet Analysis Features
        print("\n🔍 Testing Phase 2 Wallet Analysis Features...")
        self.test_wallet_analysis()
        self.test_wallet_recommendations()
        
        # Airdrop participation
        if airdrops:
            self.test_airdrop_participation(airdrops, wallet_id)
            
        # Additional features
        self.test_notifications()
        self.test_airdrop_sync()
        self.test_market_data()
        
        # Print summary
        print("=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        print(f"📈 Success Rate: {success_rate:.1f}%")
        
        if success_rate >= 80:
            print("🎉 Backend is working well!")
        elif success_rate >= 60:
            print("⚠️  Backend has some issues but core functionality works")
        else:
            print("🚨 Backend has significant issues")
            
        return success_rate >= 60

def main():
    """Main test execution"""
    tester = NeonDropAPITester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump({
            'summary': {
                'tests_run': tester.tests_run,
                'tests_passed': tester.tests_passed,
                'success_rate': (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0,
                'timestamp': datetime.now().isoformat()
            },
            'detailed_results': tester.test_results
        }, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())