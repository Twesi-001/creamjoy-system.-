import requests
import json
from werkzeug.security import check_password_hash
from backend.app import create_app
from backend.app.database import execute_query, execute_update

def test_last_login():
    app = create_app()
    with app.app_context():
        print("=" * 60)
        print("🔍 TESTING LAST_LOGIN FUNCTIONALITY")
        print("=" * 60)
        
        # Step 1: Check if last_login column exists
        print("\n📊 STEP 1: Checking if last_login column exists...")
        columns = execute_query("DESCRIBE users")
        last_login_exists = any(col['Field'] == 'last_login' for col in columns)
        print(f"   last_login exists: {last_login_exists}")
        
        if not last_login_exists:
            print("   ⚠️ last_login column does NOT exist! Adding it...")
            execute_query("""
                ALTER TABLE users 
                ADD COLUMN last_login DATETIME NULL DEFAULT NULL
            """)
            print("   ✅ last_login column added!")
        
        # Step 2: Check current last_login for admin
        print("\n📊 STEP 2: Current last_login for admin...")
        users = execute_query("""
            SELECT staff_id, name, email, last_login 
            FROM users 
            WHERE email = 'admin@creamjoy.com'
        """)
        for user in users:
            print(f"   User: {user['name']}")
            print(f"   Last Login: {user.get('last_login')}")
        
        # Step 3: Test login via API
        print("\n📊 STEP 3: Testing login API...")
        login_url = 'http://127.0.0.1:5000/api/auth/login'
        login_data = {
            'email': 'admin@creamjoy.com',
            'password': 'admin123'
        }
        
        print(f"   POST {login_url}")
        response = requests.post(login_url, json=login_data)
        
        if response.status_code == 200:
            print(f"   ✅ Login successful!")
            token = response.json().get('token')
            print(f"   Token: {token[:50]}...")
        else:
            print(f"   ❌ Login failed! Status: {response.status_code}")
            print(f"   Response: {response.text}")
            return
        
        # Step 4: Check if last_login was updated
        print("\n📊 STEP 4: Checking if last_login was updated...")
        users = execute_query("""
            SELECT staff_id, name, email, last_login 
            FROM users 
            WHERE email = 'admin@creamjoy.com'
        """)
        for user in users:
            print(f"   User: {user['name']}")
            print(f"   Last Login: {user.get('last_login')}")
        
        # Step 5: Check if admin/users API returns last_login
        print("\n📊 STEP 5: Checking admin/users API response...")
        admin_url = 'http://127.0.0.1:5000/api/admin/users'
        headers = {'Authorization': f'Bearer {token}'}
        
        response = requests.get(admin_url, headers=headers)
        
        if response.status_code == 200:
            users_data = response.json()
            print(f"   ✅ Found {len(users_data)} users")
            
            if users_data:
                first_user = users_data[0]
                print(f"   First user: {first_user.get('name')}")
                print(f"   Keys in response: {list(first_user.keys())}")
                
                if 'last_login' in first_user:
                    print(f"   ✅ last_login is included: {first_user.get('last_login')}")
                else:
                    print("   ❌ last_login is NOT included in the API response!")
                    print("   You need to update the backend SQL query to include last_login")
        else:
            print(f"   ❌ Failed to get users: {response.status_code}")
            print(f"   Response: {response.text}")

if __name__ == "__main__":
    test_last_login()