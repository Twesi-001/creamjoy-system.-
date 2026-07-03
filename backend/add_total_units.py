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
    
    # Add total_units column
    print("📝 Adding total_units column...")
    cursor.execute("""
        ALTER TABLE batches 
        ADD COLUMN total_units INT DEFAULT 0
    """)
    conn.commit()
    print("✅ total_units column added successfully!")
    
    # Update existing batches with total units from products
    print("📝 Updating existing batches...")
    cursor.execute("""
        UPDATE batches b
        SET b.total_units = (
            SELECT COALESCE(SUM(bp.quantity_produced), 0)
            FROM batch_products bp
            WHERE bp.batch_id = b.batch_id
        )
    """)
    conn.commit()
    print("✅ Updated existing batches with correct total units!")
    
    # Verify the update
    cursor.execute("""
        SELECT batch_id, batch_number, total_units
        FROM batches
        ORDER BY batch_id DESC
        LIMIT 5
    """)
    
    print("\n📊 Updated batches:")
    for row in cursor.fetchall():
        print(f"   Batch {row[1]}: {row[2]} units")
    
    cursor.close()
    conn.close()
    
except Exception as e:
    print(f"❌ Error: {str(e)}")
