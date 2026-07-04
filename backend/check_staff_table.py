import pymysql
import os
from dotenv import load_dotenv
import re

load_dotenv()

# Get DATABASE_URL
database_url = os.getenv('DATABASE_URL')
if not database_url:
    print("❌ DATABASE_URL not found!")
    exit(1)

# Parse URL
match = re.match(r'mysql://([^:]+):([^@]+)@([^:]+):(\d+)/([^?]+)\?ssl-mode=REQUIRED', database_url)
if not match:
    print("❌ Could not parse DATABASE_URL")
    exit(1)

username, password, host, port, database = match.groups()

print(f"🔌 Connecting to {host}:{port}/{database}")

try:
    conn = pymysql.connect(
        host=host,
        user=username,
        password=password,
        database=database,
        port=int(port),
        ssl={'ssl_mode': 'REQUIRED'},
        autocommit=False,
        connect_timeout=30
    )
    
    cursor = conn.cursor()
    
    # Check all tables
    print("\n📊 Tables in database:")
    cursor.execute("SHOW TABLES")
    tables = cursor.fetchall()
    for table in tables:
        print(f"   - {table[0]}")
    
    # Check if staff table exists
    print("\n📊 Checking for 'staff' table...")
    cursor.execute("SHOW TABLES LIKE 'staff'")
    staff_exists = cursor.fetchone()
    
    if not staff_exists:
        print("❌ 'staff' table does NOT exist!")
        print("   Checking for 'users' or 'user' table...")
        cursor.execute("SHOW TABLES LIKE 'users'")
        users_exists = cursor.fetchone()
        if users_exists:
            print("✅ 'users' table exists!")
            table_name = 'users'
        else:
            cursor.execute("SHOW TABLES LIKE 'user'")
            user_exists = cursor.fetchone()
            if user_exists:
                print("✅ 'user' table exists!")
                table_name = 'user'
            else:
                print("❌ No user table found! Please check your database.")
                cursor.close()
                conn.close()
                exit(1)
    else:
        print("✅ 'staff' table exists!")
        table_name = 'staff'
    
    print(f"\n📊 Checking structure of '{table_name}' table...")
    cursor.execute(f"DESCRIBE {table_name}")
    columns = cursor.fetchall()
    print(f"   Columns in {table_name}:")
    for col in columns:
        print(f"      - {col[0]}: {col[1]}")
    
    # Check if last_login column exists
    print(f"\n📊 Checking for 'last_login' column in {table_name}...")
    cursor.execute(f"SHOW COLUMNS FROM {table_name} LIKE 'last_login'")
    last_login_exists = cursor.fetchone()
    
    if not last_login_exists:
        print(f"⚠️ 'last_login' column does NOT exist in {table_name}!")
        print(f"📝 Adding 'last_login' column to {table_name}...")
        cursor.execute(f"ALTER TABLE {table_name} ADD COLUMN last_login DATETIME NULL DEFAULT NULL")
        conn.commit()
        print(f"✅ 'last_login' column added to {table_name}!")
    else:
        print(f"✅ 'last_login' column exists in {table_name}!")
    
    # Check current data
    print(f"\n📊 Current data in {table_name}:")
    cursor.execute(f"SELECT staff_id, name, email, role, status, last_login FROM {table_name} LIMIT 5")
    users = cursor.fetchall()
    if users:
        for user in users:
            print(f"   ID: {user[0]}, Name: {user[1]}, Last Login: {user[5]}")
    else:
        print("   No users found in table!")
    
    cursor.close()
    conn.close()
    
    print("\n✅ Staff table check completed!")
    
except Exception as e:
    print(f"❌ Error: {str(e)}")
    import traceback
    print(traceback.format_exc())