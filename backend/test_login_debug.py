import requests
import json
from backend.app import create_app
from backend.app.database import execute_query
import time

def test_login_debug():
    app = create_app()
    with app.app_context():
        print("=" * 60)
        print("🔍 TESTING LOGIN ENDPOINT DEBUG")
        print("=" * 60)
        
        # Check before login
        print("\n📊 BEFORE LOGIN:")
        users = execute_query("""
            SELECT staff_id, name, last_login 
            FROM staff 
            WHERE email = 'admin@creamjoy.com'
        """)
        for user in users:
            print(f"   User: {user['name']}")
            print(f"   Last Login: {user.get('last_login')}")
        
        # Login
        print("\n📊 LOGGING IN...")
        response = requests.post(
            'http://127.0.0.1:5000/api/auth/login',
            json={'email': 'admin@creamjoy.com', 'password': 'admin123'}
        )
        
        print(f"   Status Code: {response.status_code}")
        print(f"   Response: {response.text[:200]}...")
        
        if response.status_code != 200:
            print(f"❌ Login failed!")
            return
        
        print("✅ Login successful!")
        
        # Wait a moment
        time.sleep(1)
        
        # Check after login
        print("\n📊 AFTER LOGIN:")
        users = execute_query("""
            SELECT staff_id, name, last_login 
            FROM staff 
            WHERE email = 'admin@creamjoy.com'
        """)
        for user in users:
            print(f"   User: {user['name']}")
            print(f"   Last Login: {user.get('last_login')}")
        
        # Check if updated
        if users and users[0].get('last_login'):
            print("\n✅ SUCCESS! last_login was updated by login endpoint!")
            print(f"   Time: {users[0].get('last_login')}")
        else:
            print("\n❌ FAILURE! last_login is still None!")
            print("   The login endpoint is NOT updating last_login")
            print("   Let's check if the execute_update is being called")

if __name__ == "__main__":
    test_login_debug()