from flask import request, jsonify
from app.routes import api_bp
from app.routes.auth import token_required
from backend.app.database import execute_query, execute_insert, execute_update
import traceback
from datetime import datetime


@api_bp.route('/deliveries', methods=['GET'])
@token_required
def get_deliveries():
    try:
        deliveries = execute_query("""
            SELECT 
                d.delivery_id,
                d.order_id,
                d.delivery_type,
                d.staff_id,
                d.delivery_date,
                d.status,
                d.notes,
                d.updated_at,
                s.name as staff_name,
                c.customer_name as customer_name
            FROM deliveries d
            LEFT JOIN staff s ON d.staff_id = s.staff_id
            LEFT JOIN orders o ON d.order_id = o.order_id
            LEFT JOIN customers c ON o.customer_id = c.customer_id
            ORDER BY d.delivery_date DESC
        """)
        return jsonify(deliveries), 200
    except Exception as e:
        print(f"🔥 Error in GET /deliveries: {str(e)}")
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500


@api_bp.route('/deliveries', methods=['POST'])
@token_required
def create_delivery():
    try:
        data = request.get_json() or {}
        
        order_id = data.get('order_id')
        staff_id = data.get('staff_id')
        delivery_date = data.get('delivery_date')
        delivery_type = data.get('delivery_type', 'outgoing')
        notes = data.get('notes', '').strip()
        status = data.get('status', 'pending')
        
        # Validate required fields
        if not order_id:
            return jsonify({'error': 'Order ID is required'}), 400
        
        if not delivery_date:
            return jsonify({'error': 'Delivery date is required'}), 400
        
        # Check if order exists
        order = execute_query(
            "SELECT order_id FROM orders WHERE order_id = %s",
            (order_id,)
        )
        if not order:
            return jsonify({'error': 'Order not found'}), 404
        
        # Insert delivery
        delivery_id = execute_insert("""
            INSERT INTO deliveries (order_id, staff_id, delivery_date, delivery_type, status, notes)
            VALUES (%s, %s, %s, %s, %s, %s)
        """, (order_id, staff_id, delivery_date, delivery_type, status, notes))
        
        if not delivery_id:
            return jsonify({'error': 'Failed to create delivery'}), 500
        
        # Fetch the created delivery
        created = execute_query("""
            SELECT 
                d.delivery_id,
                d.order_id,
                d.delivery_type,
                d.staff_id,
                d.delivery_date,
                d.status,
                d.notes,
                d.updated_at,
                s.name as staff_name,
                c.customer_name as customer_name
            FROM deliveries d
            LEFT JOIN staff s ON d.staff_id = s.staff_id
            LEFT JOIN orders o ON d.order_id = o.order_id
            LEFT JOIN customers c ON o.customer_id = c.customer_id
            WHERE d.delivery_id = %s
        """, (delivery_id,))
        
        return jsonify({
            'message': 'Delivery created successfully',
            'delivery_id': delivery_id,
            'delivery': created[0] if created else None
        }), 201
        
    except Exception as e:
        print(f"🔥 Error in POST /deliveries: {str(e)}")
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500


@api_bp.route('/deliveries/<int:delivery_id>', methods=['GET'])
@token_required
def get_delivery(delivery_id):
    try:
        delivery = execute_query("""
            SELECT 
                d.delivery_id,
                d.order_id,
                d.delivery_type,
                d.staff_id,
                d.delivery_date,
                d.status,
                d.notes,
                d.updated_at,
                s.name as staff_name,
                c.customer_name as customer_name
            FROM deliveries d
            LEFT JOIN staff s ON d.staff_id = s.staff_id
            LEFT JOIN orders o ON d.order_id = o.order_id
            LEFT JOIN customers c ON o.customer_id = c.customer_id
            WHERE d.delivery_id = %s
        """, (delivery_id,))
        
        if not delivery:
            return jsonify({'error': 'Delivery not found'}), 404
        
        return jsonify(delivery[0]), 200
    except Exception as e:
        print(f"🔥 Error in GET /deliveries/{delivery_id}: {str(e)}")
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500


@api_bp.route('/deliveries/<int:delivery_id>/status', methods=['PUT'])
@token_required
def update_delivery_status(delivery_id):
    try:
        data = request.get_json() or {}
        status = data.get('status')
        
        if not status:
            return jsonify({'error': 'Status is required'}), 400
        
        # Validate status against your enum values
        valid_statuses = ['pending', 'dispatched', 'delivered', 'received', 'pending_inspection', 'quality_checked', 'stored', 'failed', 'returned']
        if status not in valid_statuses:
            return jsonify({'error': f'Invalid status. Must be one of: {", ".join(valid_statuses)}'}), 400
        
        # Check if delivery exists
        existing = execute_query(
            "SELECT delivery_id FROM deliveries WHERE delivery_id = %s",
            (delivery_id,)
        )
        if not existing:
            return jsonify({'error': 'Delivery not found'}), 404
        
        # Update status
        execute_update("""
            UPDATE deliveries 
            SET status = %s, updated_at = CURRENT_TIMESTAMP
            WHERE delivery_id = %s
        """, (status, delivery_id))
        
        # Fetch updated delivery
        updated = execute_query("""
            SELECT 
                d.delivery_id,
                d.order_id,
                d.delivery_type,
                d.staff_id,
                d.delivery_date,
                d.status,
                d.notes,
                d.updated_at,
                s.name as staff_name,
                c.customer_name as customer_name
            FROM deliveries d
            LEFT JOIN staff s ON d.staff_id = s.staff_id
            LEFT JOIN orders o ON d.order_id = o.order_id
            LEFT JOIN customers c ON o.customer_id = c.customer_id
            WHERE d.delivery_id = %s
        """, (delivery_id,))
        
        return jsonify({
            'message': 'Delivery status updated successfully',
            'delivery_id': delivery_id,
            'delivery': updated[0] if updated else None
        }), 200
        
    except Exception as e:
        print(f"🔥 Error in PUT /deliveries/{delivery_id}/status: {str(e)}")
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500


@api_bp.route('/deliveries/<int:delivery_id>', methods=['PUT'])
@token_required
def update_delivery(delivery_id):
    try:
        data = request.get_json() or {}
        
        staff_id = data.get('staff_id')
        delivery_date = data.get('delivery_date')
        delivery_type = data.get('delivery_type')
        notes = data.get('notes', '').strip()
        status = data.get('status')
        
        # Check if delivery exists
        existing = execute_query(
            "SELECT delivery_id FROM deliveries WHERE delivery_id = %s",
            (delivery_id,)
        )
        if not existing:
            return jsonify({'error': 'Delivery not found'}), 404
        
        # Build update query dynamically
        updates = []
        params = []
        
        if staff_id is not None:
            updates.append("staff_id = %s")
            params.append(staff_id)
        if delivery_date:
            updates.append("delivery_date = %s")
            params.append(delivery_date)
        if delivery_type:
            updates.append("delivery_type = %s")
            params.append(delivery_type)
        if notes is not None:
            updates.append("notes = %s")
            params.append(notes)
        if status:
            valid_statuses = ['pending', 'dispatched', 'delivered', 'received', 'pending_inspection', 'quality_checked', 'stored', 'failed', 'returned']
            if status not in valid_statuses:
                return jsonify({'error': f'Invalid status. Must be one of: {", ".join(valid_statuses)}'}), 400
            updates.append("status = %s")
            params.append(status)
        
        if not updates:
            return jsonify({'error': 'No fields to update'}), 400
        
        updates.append("updated_at = CURRENT_TIMESTAMP")
        params.append(delivery_id)
        
        execute_update(f"""
            UPDATE deliveries 
            SET {', '.join(updates)}
            WHERE delivery_id = %s
        """, params)
        
        # Fetch updated delivery
        updated = execute_query("""
            SELECT 
                d.delivery_id,
                d.order_id,
                d.delivery_type,
                d.staff_id,
                d.delivery_date,
                d.status,
                d.notes,
                d.updated_at,
                s.name as staff_name,
                c.customer_name as customer_name
            FROM deliveries d
            LEFT JOIN staff s ON d.staff_id = s.staff_id
            LEFT JOIN orders o ON d.order_id = o.order_id
            LEFT JOIN customers c ON o.customer_id = c.customer_id
            WHERE d.delivery_id = %s
        """, (delivery_id,))
        
        return jsonify({
            'message': 'Delivery updated successfully',
            'delivery': updated[0] if updated else None
        }), 200
        
    except Exception as e:
        print(f"🔥 Error in PUT /deliveries/{delivery_id}: {str(e)}")
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500


@api_bp.route('/deliveries/<int:delivery_id>', methods=['DELETE'])
@token_required
def delete_delivery(delivery_id):
    try:
        # Check if delivery exists
        existing = execute_query(
            "SELECT delivery_id FROM deliveries WHERE delivery_id = %s",
            (delivery_id,)
        )
        if not existing:
            return jsonify({'error': 'Delivery not found'}), 404
        
        execute_update("DELETE FROM deliveries WHERE delivery_id = %s", (delivery_id,))
        
        return jsonify({'message': 'Delivery deleted successfully'}), 200
        
    except Exception as e:
        print(f"🔥 Error in DELETE /deliveries/{delivery_id}: {str(e)}")
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500
