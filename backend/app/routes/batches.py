from flask import request, jsonify
from app.routes import api_bp
from app.routes.auth import token_required
from app.database import execute_query, execute_insert, execute_update
import traceback
from datetime import datetime


@api_bp.route('/batches', methods=['GET'])
@token_required
def get_batches():
    """Get all batches"""
    try:
        # Get all batches with staff information
        batches = execute_query("""
            SELECT 
                b.batch_id,
                b.batch_number,
                b.batch_date,
                b.expiry_date,
                b.status,
                b.notes,
                b.created_at,
                s.name as staff_name,
                sup.name as supervisor_name
            FROM batches b
            LEFT JOIN staff s ON b.staff_id = s.staff_id
            LEFT JOIN staff sup ON b.supervisor_id = sup.staff_id
            ORDER BY b.batch_date DESC, b.created_at DESC
        """)
        
        # For each batch, get its products
        for batch in batches:
            products = execute_query("""
                SELECT 
                    bp.batch_product_id,
                    bp.product_id,
                    bp.quantity_produced as quantity,
                    p.flavour_id,
                    p.size_id,
                    f.flavour_name,
                    s.size_name,
                    p.unit_price_ugx as unit_price
                FROM batch_products bp
                JOIN products p ON bp.product_id = p.product_id
                JOIN flavours f ON p.flavour_id = f.flavour_id
                JOIN pack_sizes s ON p.size_id = s.size_id
                WHERE bp.batch_id = %s
            """, (batch['batch_id'],))
            batch['products'] = products
        
        return jsonify(batches), 200
    except Exception as e:
        print(f"❌ Error fetching batches: {str(e)}")
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500


@api_bp.route('/batches', methods=['POST'])
@token_required
def create_batch():
    """Create a new batch"""
    try:
        data = request.get_json() or {}
        
        batch_date = data.get('batch_date')
        expiry_date = data.get('expiry_date')
        notes = data.get('notes', '').strip()
        staff_id = data.get('staff_id')
        supervisor_id = data.get('supervisor_id')
        products = data.get('products', [])
        
        # Validate required fields
        if not batch_date:
            return jsonify({'error': 'Batch date is required'}), 400
        
        if not products or len(products) == 0:
            return jsonify({'error': 'At least one product is required'}), 400
        
        # Generate batch number - max 20 characters
        # Format: BATCH + YYMMDD + sequential number
        # Example: BATCH240715001 (13 characters)
        now = datetime.now()
        date_str = now.strftime('%y%m%d')
        
        # Get the count of batches created today to generate sequential number
        today_batches = execute_query("""
            SELECT COUNT(*) as count 
            FROM batches 
            WHERE batch_number LIKE %s
        """, (f'BATCH{date_str}%',))
        
        count = today_batches[0]['count'] if today_batches else 0
        seq_num = str(count + 1).zfill(3)  # 001, 002, 003...
        
        batch_number = f"BATCH{date_str}{seq_num}"
        # Example: BATCH240715001 (13 characters - well within 20 limit)
        
        # Insert batch
        batch_id = execute_insert("""
            INSERT INTO batches (
                batch_number, 
                batch_date, 
                expiry_date, 
                status, 
                notes, 
                staff_id, 
                supervisor_id
            ) VALUES (%s, %s, %s, %s, %s, %s, %s)
        """, (
            batch_number, 
            batch_date, 
            expiry_date, 
            'pending', 
            notes, 
            staff_id, 
            supervisor_id
        ))
        
        if not batch_id:
            return jsonify({'error': 'Failed to create batch'}), 500
        
        # Insert batch products
        for product in products:
            product_id = product.get('product_id')
            quantity = product.get('quantity', 0)
            
            if product_id and quantity > 0:
                execute_insert("""
                    INSERT INTO batch_products (batch_id, product_id, quantity_produced)
                    VALUES (%s, %s, %s)
                """, (batch_id, product_id, quantity))
        
        # Fetch the created batch
        created = execute_query("""
            SELECT 
                b.batch_id,
                b.batch_number,
                b.batch_date,
                b.expiry_date,
                b.status,
                b.notes,
                b.created_at,
                s.name as staff_name,
                sup.name as supervisor_name
            FROM batches b
            LEFT JOIN staff s ON b.staff_id = s.staff_id
            LEFT JOIN staff sup ON b.supervisor_id = sup.staff_id
            WHERE b.batch_id = %s
        """, (batch_id,))
        
        return jsonify({
            'message': 'Batch created successfully',
            'batch_id': batch_id,
            'batch': created[0] if created else None
        }), 201
        
    except Exception as e:
        print(f"❌ Error creating batch: {str(e)}")
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500


@api_bp.route('/batches/<int:batch_id>', methods=['GET'])
@token_required
def get_batch(batch_id):
    """Get a specific batch with its products"""
    try:
        batch = execute_query("""
            SELECT 
                b.batch_id,
                b.batch_number,
                b.batch_date,
                b.expiry_date,
                b.status,
                b.notes,
                b.created_at,
                s.name as staff_name,
                sup.name as supervisor_name
            FROM batches b
            LEFT JOIN staff s ON b.staff_id = s.staff_id
            LEFT JOIN staff sup ON b.supervisor_id = sup.staff_id
            WHERE b.batch_id = %s
        """, (batch_id,))
        
        if not batch:
            return jsonify({'error': 'Batch not found'}), 404
        
        # Get products for this batch
        products = execute_query("""
            SELECT 
                bp.batch_product_id,
                bp.product_id,
                bp.quantity_produced as quantity,
                p.flavour_id,
                p.size_id,
                f.flavour_name,
                s.size_name,
                p.unit_price_ugx as unit_price
            FROM batch_products bp
            JOIN products p ON bp.product_id = p.product_id
            JOIN flavours f ON p.flavour_id = f.flavour_id
            JOIN pack_sizes s ON p.size_id = s.size_id
            WHERE bp.batch_id = %s
        """, (batch_id,))
        
        batch[0]['products'] = products
        
        return jsonify(batch[0]), 200
    except Exception as e:
        print(f"❌ Error fetching batch: {str(e)}")
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500


@api_bp.route('/batches/<int:batch_id>/status', methods=['PUT'])
@token_required
def update_batch_status(batch_id):
    """Update batch status"""
    try:
        data = request.get_json() or {}
        status = data.get('status')
        
        if not status:
            return jsonify({'error': 'Status is required'}), 400
        
        # Check if batch exists
        existing = execute_query(
            "SELECT batch_id FROM batches WHERE batch_id = %s",
            (batch_id,)
        )
        if not existing:
            return jsonify({'error': 'Batch not found'}), 404
        
        execute_update("""
            UPDATE batches 
            SET status = %s 
            WHERE batch_id = %s
        """, (status, batch_id))
        
        return jsonify({
            'message': 'Batch status updated successfully',
            'batch_id': batch_id,
            'status': status
        }), 200
        
    except Exception as e:
        print(f"❌ Error updating batch status: {str(e)}")
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500
