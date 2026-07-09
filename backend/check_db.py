import pymysql
from backend.app.database import get_db_connection

def check_connection():
    try:
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT 1 as test")
        result = cursor.fetchone()
        print(f"✅ Database connection successful: {result}")
        
        # Check table
        cursor.execute("SHOW TABLES LIKE 'credit_accounts'")
        result = cursor.fetchone()
        if result:
            print(f"✅ Table 'credit_accounts' exists")
        else:
            print(f"❌ Table 'credit_accounts' does NOT exist")
            
        cursor.close()
        conn.close()
    except Exception as e:
        print(f"❌ Database error: {e}")

if __name__ == "__main__":
    check_connection()