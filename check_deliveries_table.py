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
        ssl={'ssl_mode': 'REQUIRED'}
    )
    
    cursor = conn.cursor()
    
    # Check if deliveries table exists
    cursor.execute("SHOW TABLES LIKE 'deliveries'")
    if cursor.fetchone():
        print("✅ deliveries table exists")
        print("\n📊 Deliveries table structure:")
        cursor.execute("DESCRIBE deliveries")
        for row in cursor.fetchall():
            print(f"   {row[0]}: {row[1]}")
    else:
        print("❌ deliveries table does NOT exist")
        print("Creating deliveries table...")
        cursor.execute("""
            CREATE TABLE deliveries (
                delivery_id INT AUTO_INCREMENT PRIMARY KEY,
                order_id INT NOT NULL,
                staff_id INT,
                delivery_date DATE NOT NULL,
                status ENUM('pending','dispatched','delivered') DEFAULT 'pending',
                notes TEXT,
                FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE,
                FOREIGN KEY (staff_id) REFERENCES staff(staff_id) ON DELETE SET NULL
            )
        """)
        conn.commit()
        print("✅ deliveries table created!")
    
    cursor.close()
    conn.close()
    
except Exception as e:
    print(f"❌ Error: {str(e)}")
