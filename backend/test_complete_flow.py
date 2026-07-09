import requests
import json
from backend.app import create_app
from backend.app.database import execute_query

def test_complete_flow():
    app = create_app()
    with app.app_context():
        print("=" * 60)
        print("🔍 TESTING COMPLETE LAST_LOGIN FLOW")
        print("=" * 60)
        
        # Step 1: Check current last_login for admin
        print("\n📊 STEP 1: Current last_login for admin:")
        users = execute_query("""
            SELECT staff_id, name, last_login 
            FROM staff 
            WHERE email = 'admin@creamjoy.com'
        """)
        for user in users:
            print(f"   User: {user['name']}")
            print(f"   Last Login: {user.get('last_login')}")
        
        # Step 2: Login
        print("\n📊 STEP 2: Logging in...")
        login_response = requests.post(
            'http://127.0.0.1:5000/api/auth/login',
            json={'email': 'admin@creamjoy.com', 'password': 'admin123'}
        )
        
        if login_response.status_code != 200:
            print(f"❌ Login failed: {login_response.status_code}")
            print(f"   Response: {login_response.text}")
            return
        
        print("✅ Login successful!")
        token = login_response.json().get('token')
        
        # Step 3: Check if last_login was updated
        print("\n📊 STEP 3: last_login after login:")
        users = execute_query("""
            SELECT staff_id, name, last_login 
            FROM staff 
            WHERE email = 'admin@creamjoy.com'
        """)
        for user in users:
            print(f"   User: {user['name']}")
            print(f"   Last Login: {user.get('last_login')}")
        
        # Step 4: Check admin/users API
        print("\n📊 STEP 4: Checking admin/users API response:")
        admin_response = requests.get(
            'http://127.0.0.1:5000/api/admin/users',
            headers={'Authorization': f'Bearer {token}'}
        )
        
        if admin_response.status_code == 200:
            users_data = admin_response.json()
            print(f"✅ Found {len(users_data)} users")
            
            if users_data:
                print(f"\n   First user data:")
                first_user = users_data[0]
                print(f"   Name: {first_user.get('name')}")
                print(f"   Email: {first_user.get('email')}")
                print(f"   Role: {first_user.get('role')}")
                print(f"   Status: {first_user.get('status')}")
                print(f"   Last Login: {first_user.get('last_login')}")
                
                # Check if last_login is in the response
                if 'last_login' in first_user:
                    print("\n✅ last_login IS included in the API response!")
                else:
                    print("\n❌ last_login is NOT included in the API response!")
        else:
            print(f"❌ Failed to get users: {admin_response.status_code}")
            print(f"   Response: {admin_response.text}")

if __name__ == "__main__":
    test_complete_flow()