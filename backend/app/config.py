import os
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

class Config:
    # Database configuration - Use DATABASE_URL for Aiven
    DATABASE_URL = os.getenv('DATABASE_URL')
    
    # Fallback to individual MySQL config (for local development)
    MYSQL_HOST = os.getenv('MYSQL_HOST', 'localhost')
    MYSQL_USER = os.getenv('MYSQL_USER', 'root')
    MYSQL_PASSWORD = os.getenv('MYSQL_PASSWORD', '')
    MYSQL_DB = os.getenv('MYSQL_DB', '')
    MYSQL_PORT = int(os.getenv('MYSQL_PORT', '3306'))
    
    # JWT configuration
    JWT_SECRET_KEY = os.getenv('JWT_SECRET_KEY', 'dev-secret-key')
    
    # Environment
    DEBUG = os.getenv('DEBUG', 'False').lower() == 'true'
    ENV = os.getenv('ENV', 'development')
    
    # Print for debugging (no emojis)
    print("=" * 60)
    print("CONFIG LOADED:")
    print(f"   DATABASE_URL: {'SET' if DATABASE_URL else 'NOT SET'}")
    print(f"   MYSQL_HOST: {MYSQL_HOST}")
    print("=" * 60)
