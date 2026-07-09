from flask import request, jsonify
from app.routes import api_bp
from app.routes.auth import token_required
from backend.app.database import execute_query, execute_insert, execute_update
import traceback


@api_bp.route('/customers', methods=['GET'])
@token_required
def get_customers():
    try:
        customers = execute_query("""
            SELECT 
                customer_id, 
                customer_name as name, 
                location, 
                training_phone as phone, 
                customer_type, 
                notes,
                created_at
            FROM customers 
            ORDER BY customer_name
        """)
        return jsonify(customers), 200
    except Exception as e:
        print(f"Error fetching customers: {str(e)}")
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500


@api_bp.route('/customers', methods=['POST'])
@token_required
def create_customer():
    try:
        data = request.get_json() or {}
        
        name = (data.get('name') or '').strip()
        location = data.get('location') or None
        phone = data.get('phone') or None
        customer_type = data.get('customer_type') or 'Retail'
        notes = data.get('notes') or None
        
        if not name:
            return jsonify({'error': 'Customer name is required'}), 400
        
        # Check if customer already exists
        existing = execute_query(
            "SELECT customer_id FROM customers WHERE customer_name = %s",
            (name,)
        )
        if existing:
            return jsonify({'error': f'Customer "{name}" already exists'}), 409
        
        customer_id = execute_insert("""
            INSERT INTO customers (customer_name, location, training_phone, customer_type, notes)
            VALUES (%s, %s, %s, %s, %s)
        """, (name, location, phone, customer_type, notes))
        
        if not customer_id:
            return jsonify({'error': 'Failed to insert customer'}), 500
        
        # Fetch the newly created customer
        created = execute_query("""
            SELECT 
                customer_id, 
                customer_name as name, 
                location, 
                training_phone as phone, 
                customer_type, 
                notes,
                created_at
            FROM customers 
            WHERE customer_id = %s
        """, (customer_id,))
        
        return jsonify({
            'message': 'Customer created successfully',
            'customer_id': customer_id,
            'customer': created[0] if created else None
        }), 201
        
    except Exception as e:
        print(f"Error creating customer: {str(e)}")
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500


@api_bp.route('/customers/<int:customer_id>', methods=['GET'])
@token_required
def get_customer(customer_id):
    try:
        customer = execute_query("""
            SELECT 
                customer_id, 
                customer_name as name, 
                location, 
                training_phone as phone, 
                customer_type, 
                notes,
                created_at
            FROM customers 
            WHERE customer_id = %s
        """, (customer_id,))
        
        if not customer:
            return jsonify({'error': 'Customer not found'}), 404
        
        return jsonify(customer[0]), 200
    except Exception as e:
        print(f"Error fetching customer: {str(e)}")
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500


@api_bp.route('/customers/<int:customer_id>', methods=['PUT'])
@token_required
def update_customer(customer_id):
    try:
        data = request.get_json() or {}
        
        name = (data.get('name') or '').strip()
        location = data.get('location') or None
        phone = data.get('phone') or None
        customer_type = data.get('customer_type') or 'Retail'
        notes = data.get('notes') or None
        
        if not name:
            return jsonify({'error': 'Customer name is required'}), 400
        
        # Check if customer exists
        existing = execute_query(
            "SELECT customer_id FROM customers WHERE customer_id = %s",
            (customer_id,)
        )
        if not existing:
            return jsonify({'error': 'Customer not found'}), 404
        
        execute_update("""
            UPDATE customers 
            SET customer_name = %s, location = %s, training_phone = %s, 
                customer_type = %s, notes = %s
            WHERE customer_id = %s
        """, (name, location, phone, customer_type, notes, customer_id))
        
        return jsonify({'message': 'Customer updated successfully'}), 200
        
    except Exception as e:
        print(f"Error updating customer: {str(e)}")
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500


@api_bp.route('/customers/<int:customer_id>', methods=['DELETE'])
@token_required
def delete_customer(customer_id):
    try:
        # Check if customer exists
        existing = execute_query(
            "SELECT customer_id FROM customers WHERE customer_id = %s",
            (customer_id,)
        )
        if not existing:
            return jsonify({'error': 'Customer not found'}), 404
        
        execute_update("DELETE FROM customers WHERE customer_id = %s", (customer_id,))
        
        return jsonify({'message': 'Customer deleted successfully'}), 200
        
    except Exception as e:
        print(f"Error deleting customer: {str(e)}")
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500
