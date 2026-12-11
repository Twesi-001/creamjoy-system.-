from flask import Flask
from flask_cors import CORS
from app.config import Config  
from app.database import execute_query 
from dotenv import load_dotenv
import os

# Load environment variables from .env file
load_dotenv()

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    
    # Print for debugging
    print("=" * 60)
    print("APP INITIALIZED:")
    print(f"   DATABASE_URL in app.config: {app.config.get('DATABASE_URL')}")
    print("=" * 60)
    
    # CORS configuration
    allowed_origins = [
        "https://creamjoy-frontend.vercel.app",
        "https://creamjoy-system-in97.vercel.app",
        "https://creamjoy-system-in97-git-main-twesi-001-s-projects.vercel.app",
        "http://localhost:3000",
        "http://localhost:5173",
    ]
    
    CORS(app, 
         origins=allowed_origins,
         methods=["GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"],
         allow_headers=["Content-Type", "Authorization", "X-Requested-With"],
         expose_headers=["Content-Type", "Authorization"],
         supports_credentials=True,
         max_age=3600)
    
    # Register blueprints
    from app.routes import api_bp
    app.register_blueprint(api_bp)
    
    @app.route('/')
    def home():
        return {
            'message': 'CreamJoy API is running!',
            'status': 'ok',
            'version': '1.0.0',
            'endpoints': {
                'health': '/health',
                'login': '/api/auth/login',
                'customers': '/api/customers',
                'batches': '/api/batches',
                'orders': '/api/orders',
                'deliveries': '/api/deliveries',
                'inventory': '/api/inventory',
                'products': '/api/products',
                'flavours': '/api/flavours',
                'pack-sizes': '/api/pack-sizes',
                'suppliers': '/api/suppliers',
                'credit': '/api/credit-accounts'
            }
        }, 200
    
    # 1. Standard Health Route
    @app.route('/health')
    def health():
        database_status = 'connected'
        try:
            execute_query('SELECT 1')
        except Exception as exc:
            database_status = f'error: {exc}'

        return {
            'status': 'ok',
            'system': 'CreamJoy API',
            'version': '1.0.0',
            'database': database_status
        }, 200

    # 2. API Health Route (fixes the CORS error on the frontend)
    @app.route('/api/health')
    def api_health():
        return {'status': 'ok'}, 200
    
    return app