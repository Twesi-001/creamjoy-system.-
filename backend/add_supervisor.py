from dotenv import load_dotenv
import os

import MySQLdb
from werkzeug.security import generate_password_hash

load_dotenv()

conn = MySQLdb.connect(
    host=os.getenv('MYSQL_HOST', 'localhost'),
    user=os.getenv('MYSQL_USER', 'root'),
    passwd=os.getenv('MYSQL_PASSWORD', ''),
    db=os.getenv('MYSQL_DB', ''),
    port=int(os.getenv('MYSQL_PORT', '3306')),
    charset='utf8mb4',
)

cursor = conn.cursor()

# Generate password hash
password = 'password123'
password_hash = generate_password_hash(password)

# Insert supervisor
cursor.execute("""
    INSERT INTO staff (name, email, role, phone, password_hash)
    VALUES ('Supervisor User', 'supervisor@creamjoy.com', 'supervisor', '0777000004', %s)
""", (password_hash,))

conn.commit()
print("✅ Supervisor user created successfully!")
print("   Email: supervisor@creamjoy.com")
print("   Password: password123")

cursor.close()
conn.close()
