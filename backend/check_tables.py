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
    
    # Check if tables exist
    cursor.execute("SHOW TABLES LIKE 'batches'")
    batches_exists = cursor.fetchone()
    
    cursor.execute("SHOW TABLES LIKE 'batch_products'")
    batch_products_exists = cursor.fetchone()
    
    print(f"📊 Tables status:")
    print(f"   batches table: {'✅ EXISTS' if batches_exists else '❌ MISSING'}")
    print(f"   batch_products table: {'✅ EXISTS' if batch_products_exists else '❌ MISSING'}")
    
    # Create batches table if missing
    if not batches_exists:
        print("\n📝 Creating batches table...")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS batches (
                batch_id INT AUTO_INCREMENT PRIMARY KEY,
                batch_number VARCHAR(50) UNIQUE NOT NULL,
                batch_date DATE NOT NULL,
                total_units INT DEFAULT 0,
                status ENUM('pending','in_progress','completed','cancelled') DEFAULT 'pending',
                notes TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        """)
        conn.commit()
        print("✅ batches table created!")
    
    # Create batch_products table if missing
    if not batch_products_exists:
        print("\n📝 Creating batch_products table...")
        cursor.execute("""
            CREATE TABLE IF NOT EXISTS batch_products (
                batch_product_id INT AUTO_INCREMENT PRIMARY KEY,
                batch_id INT NOT NULL,
                product_id INT NOT NULL,
                quantity INT NOT NULL DEFAULT 0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (batch_id) REFERENCES batches(batch_id) ON DELETE CASCADE,
                FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
            )
        """)
        conn.commit()
        print("✅ batch_products table created!")
    
    cursor.close()
    conn.close()
    
    print("\n✅ Table check completed successfully!")
    
except Exception as e:
    print(f"❌ Error: {str(e)}")
    import traceback
    print(traceback.format_exc())
