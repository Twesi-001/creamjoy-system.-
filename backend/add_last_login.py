from backend.app.DB import create_app
from backend.app.DB.database import execute_query

def add_last_login_column():
    app = create_app()
    with app.app_context():
        print("=" * 50)
        print("🔍 ADDING LAST_LOGIN COLUMN")
        print("=" * 50)
        
        try:
            # Check if column exists
            columns = execute_query("DESCRIBE users")
            last_login_exists = any(col['Field'] == 'last_login' for col in columns)
            
            if last_login_exists:
                print("✅ last_login column already exists!")
                return
            
            # Add the column
            print("📊 Adding last_login column...")
            execute_query("""
                ALTER TABLE users 
                ADD COLUMN last_login DATETIME NULL DEFAULT NULL
            """)
            print("✅ last_login column added successfully!")
            
            # Update existing users
            print("📊 Updating existing users...")
            execute_query("""
                UPDATE users 
                SET last_login = created_at 
                WHERE last_login IS NULL AND created_at IS NOT NULL
            """)
            print("✅ Existing users updated!")
            
        except Exception as e:
            print(f"❌ Error: {e}")

if __name__ == "__main__":
    add_last_login_column()