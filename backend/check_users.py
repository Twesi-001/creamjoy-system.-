from backend.app import create_app
from backend.app.database import execute_query

def check_users_table():
    app = create_app()
    with app.app_context():
        print("=" * 50)
        print("🔍 CHECKING USERS TABLE")
        print("=" * 50)
        
        try:
            # Check table structure
            print("\n📊 1. Table structure:")
            columns = execute_query("DESCRIBE users")
            for col in columns:
                print(f"   {col}")
            
            # Check if last_login column exists
            print("\n📊 2. Checking if 'last_login' exists:")
            last_login_exists = any(col['Field'] == 'last_login' for col in columns)
            print(f"   last_login column exists: {last_login_exists}")
            
            # Get current users
            print("\n📊 3. Current users data:")
            users = execute_query("""
                SELECT staff_id, name, email, role, status, last_login 
                FROM users 
                ORDER BY staff_id
            """)
            for user in users:
                last_login = user.get('last_login')
                print(f"   ID: {user['staff_id']}, Name: {user['name']}, Last Login: {last_login}")
                
        except Exception as e:
            print(f"❌ Error: {e}")

if __name__ == "__main__":
    check_users_table()