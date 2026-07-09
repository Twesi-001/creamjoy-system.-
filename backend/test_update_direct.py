from backend.app import create_app
from backend.app.database import execute_update, execute_query

def test_update_direct():
    app = create_app()
    with app.app_context():
        print("=" * 60)
        print("🔍 TESTING DIRECT UPDATE")
        print("=" * 60)
        
        # Check before
        print("\n📊 BEFORE UPDATE:")
        users = execute_query("""
            SELECT staff_id, name, last_login 
            FROM staff 
            WHERE email = 'admin@creamjoy.com'
        """)
        for user in users:
            print(f"   User: {user['name']}")
            print(f"   Last Login: {user.get('last_login')}")
        
        # Direct update
        print("\n📊 UPDATING DIRECTLY...")
        result = execute_update("""
            UPDATE staff 
            SET last_login = NOW() 
            WHERE email = 'admin@creamjoy.com'
        """)
        print(f"   Rows affected: {result}")
        
        # Check after
        print("\n📊 AFTER UPDATE:")
        users = execute_query("""
            SELECT staff_id, name, last_login 
            FROM staff 
            WHERE email = 'admin@creamjoy.com'
        """)
        for user in users:
            print(f"   User: {user['name']}")
            print(f"   Last Login: {user.get('last_login')}")  # Fixed the syntax error

if __name__ == "__main__":
    test_update_direct()