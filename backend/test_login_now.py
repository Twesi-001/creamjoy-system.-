import requests
import json
from backend.app import create_app
from backend.app.database import execute_query
import time

def test_login_now():
    app = create_app()
    with app.app_context():
        print("=" * 60)
        print("🔍 TESTING LAST_LOGIN UPDATE")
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
        
        # Wait a moment
        time.sleep(1)
        
        # Login
        print("\n📊 LOGGING IN...")
        response = requests.post(
            'http://127.0.0.1:5000/api/auth/login',
            json={'email': 'admin@creamjoy.com', 'password': 'admin123'}
        )
        
        if response.status_code != 200:
            print(f"❌ Login failed: {response.status_code}")
            print(f"   Response: {response.text}")
            return
        
        print("✅ Login successful!")
        token = response.json().get('token')
        print(f"   Token: {token[:50]}...")
        
        # Wait a moment for the update to complete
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
        
        # Check if it was updated
        if users and users[0].get('last_login'):
            print("\n✅ SUCCESS! last_login was updated!")
            print(f"   Time: {users[0].get('last_login')}")
        else:
            print("\n❌ FAILURE! last_login is still None!")
            
        # Check admin API
        print("\n📊 CHECKING ADMIN/USERS API:")
        response = requests.get(
            'http://127.0.0.1:5000/api/admin/users',
            headers={'Authorization': f'Bearer {token}'}
        )
        
        if response.status_code == 200:
            users_data = response.json()
            if users_data:
                for user in users_data:
                    if user.get('email') == 'admin@creamjoy.com':
                        print(f"   Admin user in API response:")
                        print(f"   Name: {user.get('name')}")
                        print(f"   Last Login: {user.get('last_login')}")
                        break

if __name__ == "__main__":
    test_login_now()