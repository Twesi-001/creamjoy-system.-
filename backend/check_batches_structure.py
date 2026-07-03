import pymysql
import os
from dotenv import load_dotenv
import re

load_dotenv()

database_url = os.getenv('DATABASE_URL')
if not database_url:
    print("❌ DATABASE_URL not found!")
    exit(1)

match = re.match(r'mysql://([^:]+):([^@]+)@([^:]+):(\d+)/([^?]+)\?ssl-mode=REQUIRED', database_url)
if not match:
    print("❌ Could not parse DATABASE_URL")
    exit(1)

username, password, host, port, database = match.groups()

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
    
    # Get batches table structure
    print("📊 Batches table structure:")
    cursor.execute("DESCRIBE batches")
    for row in cursor.fetchall():
        print(f"   {row[0]}: {row[1]} {'NULL' if row[2] == 'YES' else 'NOT NULL'} {row[3] if row[3] else ''}")
    
    print("\n📊 Batch products table structure:")
    cursor.execute("DESCRIBE batch_products")
    for row in cursor.fetchall():
        print(f"   {row[0]}: {row[1]} {'NULL' if row[2] == 'YES' else 'NOT NULL'} {row[3] if row[3] else ''}")
    
    cursor.close()
    conn.close()
    
except Exception as e:
    print(f"❌ Error: {str(e)}")
