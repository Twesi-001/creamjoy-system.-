from flask import jsonify, request
from app.routes import api_bp
from app.routes.auth import token_required
from app.database import execute_query
import traceback

@api_bp.route('/credit-accounts', methods=['GET'])
@token_required
def get_credit_accounts():
    try:
        accounts = execute_query("""
            SELECT 
                ca.credit_id,
                ca.customer_id,
                ca.amount_ugx,
                ca.transaction_date as date_recorded,
                ca.status,
                ca.amount_paid_ugx,
                ca.notes,
                ca.created_at,
                ca.updated_at,
                c.customer_name,
                c.location
            FROM credit_accounts ca
            LEFT JOIN customers c ON ca.customer_id = c.customer_id
            WHERE ca.status != 'paid' OR ca.status IS NULL
            ORDER BY ca.amount_ugx DESC
        """)
        return jsonify(accounts), 200
    except Exception as e:
        print(f"🔥 Error in GET /credit-accounts: {str(e)}")
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500

@api_bp.route('/credit-accounts/summary', methods=['GET'])
@token_required
def get_credit_summary():
    try:
        result = execute_query("""
            SELECT 
                COALESCE(SUM(amount_ugx), 0) as total_outstanding,
                COUNT(*) as count
            FROM credit_accounts
            WHERE status != 'paid' OR status IS NULL
        """)
        return jsonify(result[0] if result else {'total_outstanding': 0, 'count': 0}), 200
    except Exception as e:
        print(f"🔥 Error in GET /credit-accounts/summary: {str(e)}")
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500


# POST endpoint to create credit account (MySQL version - FIXED)
@api_bp.route('/credit-accounts', methods=['POST'])
@token_required
def create_credit_account():
    try:
        data = request.get_json()
        
        # Validate required fields
        if not data.get('customer_id'):
            return jsonify({'error': 'customer_id is required'}), 400
        if not data.get('amount_ugx') or float(data.get('amount_ugx')) <= 0:
            return jsonify({'error': 'Valid amount_ugx is required'}), 400
        
        customer_id = data.get('customer_id')
        amount_ugx = float(data.get('amount_ugx'))
        status = data.get('status', 'pending')
        notes = data.get('notes', '')
        amount_paid_ugx = float(data.get('amount_paid_ugx', 0))
        
        # Insert the credit account - MySQL version
        cursor = execute_query("""
            INSERT INTO credit_accounts 
            (customer_id, amount_ugx, status, notes, amount_paid_ugx, transaction_date, created_at, updated_at)
            VALUES (%s, %s, %s, %s, %s, NOW(), NOW(), NOW())
        """, (customer_id, amount_ugx, status, notes, amount_paid_ugx))
        
        # Get the last inserted ID for MySQL
        result = execute_query("SELECT LAST_INSERT_ID() as credit_id")
        credit_id = result[0]['credit_id'] if result else None
        
        print(f"✅ Created credit account with ID: {credit_id}")  # Debug log
        
        # Fetch the created record with customer details
        created = execute_query("""
            SELECT 
                ca.credit_id,
                ca.customer_id,
                ca.amount_ugx,
                ca.transaction_date as date_recorded,
                ca.status,
                ca.amount_paid_ugx,
                ca.notes,
                ca.created_at,
                ca.updated_at,
                c.customer_name,
                c.location
            FROM credit_accounts ca
            LEFT JOIN customers c ON ca.customer_id = c.customer_id
            WHERE ca.credit_id = %s
        """, (credit_id,))
        
        return jsonify({
            'message': 'Credit account created successfully',
            'data': created[0] if created else None
        }), 201
        
    except Exception as e:
        print(f"🔥 Error in POST /credit-accounts: {str(e)}")
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500
    try:
        data = request.get_json()
        
        # Validate required fields
        if not data.get('customer_id'):
            return jsonify({'error': 'customer_id is required'}), 400
        if not data.get('amount_ugx') or float(data.get('amount_ugx')) <= 0:
            return jsonify({'error': 'Valid amount_ugx is required'}), 400
        
        customer_id = data.get('customer_id')
        amount_ugx = float(data.get('amount_ugx'))
        status = data.get('status', 'pending')
        notes = data.get('notes', '')
        amount_paid_ugx = float(data.get('amount_paid_ugx', 0))
        
        # Insert the credit account - MySQL version
        execute_query("""
            INSERT INTO credit_accounts 
            (customer_id, amount_ugx, status, notes, amount_paid_ugx, transaction_date, created_at, updated_at)
            VALUES (%s, %s, %s, %s, %s, NOW(), NOW(), NOW())
        """, (customer_id, amount_ugx, status, notes, amount_paid_ugx))
        
        # Get the last inserted ID for MySQL
        result = execute_query("SELECT LAST_INSERT_ID() as credit_id")
        credit_id = result[0]['credit_id'] if result else None
        
        # Fetch the created record with customer details
        created = execute_query("""
            SELECT 
                ca.credit_id,
                ca.customer_id,
                ca.amount_ugx,
                ca.transaction_date as date_recorded,
                ca.status,
                ca.amount_paid_ugx,
                ca.notes,
                ca.created_at,
                ca.updated_at,
                c.customer_name,
                c.location
            FROM credit_accounts ca
            LEFT JOIN customers c ON ca.customer_id = c.customer_id
            WHERE ca.credit_id = %s
        """, (credit_id,))
        
        return jsonify({
            'message': 'Credit account created successfully',
            'data': created[0] if created else None
        }), 201
        
    except Exception as e:
        print(f"🔥 Error in POST /credit-accounts: {str(e)}")
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500