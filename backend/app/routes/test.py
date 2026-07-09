from flask import jsonify, request, current_app
from app.routes import api_bp
import os
import traceback


@api_bp.route('/test-db', methods=['GET'])
def test_db_route():
    """Test database connection"""
    try:
        from backend.app.database import test_connection
        success = test_connection()
        if success:
            return jsonify({
                'status': 'success',
                'message': 'Database connection successful'
            }), 200
        else:
            return jsonify({
                'status': 'error',
                'message': 'Database connection failed'
            }), 500
    except Exception as e:
        print(f"Error in test-db: {str(e)}")
        print(traceback.format_exc())
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500


@api_bp.route('/test-env', methods=['GET'])
def test_env_route():
    """Test environment variables"""
    return jsonify({
        'DATABASE_URL': os.getenv('DATABASE_URL'),
        'DATABASE_URL_from_config': current_app.config.get('DATABASE_URL'),
        'cwd': os.getcwd(),
        'env_file_exists': os.path.exists('.env')
    }), 200


@api_bp.route('/test-customers', methods=['GET'])
def test_customers_route():
    """Test getting customers"""
    try:
        from backend.app.database import execute_query
        customers = execute_query("""
            SELECT customer_id, customer_name, location, training_phone, customer_type 
            FROM customers 
            LIMIT 5
        """)
        return jsonify({
            'status': 'success',
            'count': len(customers),
            'customers': customers
        }), 200
    except Exception as e:
        print(f"Error in test-customers: {str(e)}")
        print(traceback.format_exc())
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500


@api_bp.route('/test-create', methods=['POST'])
def test_create_route():
    """Test creating a customer"""
    try:
        data = request.get_json() or {}
        name = (data.get('name') or '').strip()
        location = data.get('location') or None
        phone = data.get('phone') or None
        customer_type = data.get('customer_type') or 'Retail'
        notes = data.get('notes') or None
        
        if not name:
            return jsonify({'error': 'Customer name is required'}), 400
        
        from backend.app.database import execute_insert
        customer_id = execute_insert("""
            INSERT INTO customers (customer_name, location, training_phone, customer_type, notes)
            VALUES (%s, %s, %s, %s, %s)
        """, (name, location, phone, customer_type, notes))
        
        return jsonify({
            'status': 'success',
            'message': 'Customer created successfully',
            'customer_id': customer_id
        }), 201
    except Exception as e:
        print(f"Error in test-create: {str(e)}")
        print(traceback.format_exc())
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500
