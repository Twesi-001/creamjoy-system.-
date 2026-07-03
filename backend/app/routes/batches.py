from flask import request, jsonify
from app.routes import api_bp
from app.routes.auth import token_required
from app.database import execute_query, execute_insert, execute_update
from app.utils import format_uganda_date_short, format_uganda_date_time, format_uganda_full_datetime
import traceback
from datetime import datetime


@api_bp.route('/batches', methods=['GET'])
@token_required
def get_batches():
    """Get all batches with formatted Uganda dates and times"""
    try:
        batches = execute_query("""
            SELECT 
                b.batch_id,
                b.batch_number,
                b.batch_date,
                b.expiry_date,
                b.status,
                b.notes,
                b.created_at,
                b.total_units,
                s.name as staff_name,
                sup.name as supervisor_name
            FROM batches b
            LEFT JOIN staff s ON b.staff_id = s.staff_id
            LEFT JOIN staff sup ON b.supervisor_id = sup.staff_id
            ORDER BY b.batch_date DESC, b.created_at DESC
        """)
        
        # Format dates for Uganda time
        for batch in batches:
            # Batch date - show only date
            if batch.get('batch_date'):
                batch['batch_date'] = format_uganda_date_short(batch['batch_date'])
            
            # Expiry date - show only date
            if batch.get('expiry_date'):
                batch['expiry_date'] = format_uganda_date_short(batch['expiry_date'])
            
            # Created at - show date and time in Uganda timezone
            if batch.get('created_at'):
                batch['created_at'] = format_uganda_date_time(batch['created_at'])
            
            # Get products
            products = execute_query("""
                SELECT 
                    bp.batch_product_id,
                    bp.product_id,
                    bp.quantity_produced as quantity,
                    f.flavour_name,
                    s.size_name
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


@api_bp.route('/batches/<int:batch_id>', methods=['GET'])
@token_required
def get_batch(batch_id):
    """Get a specific batch with formatted Uganda dates and times"""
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
                b.total_units,
                s.name as staff_name,
                sup.name as supervisor_name
            FROM batches b
            LEFT JOIN staff s ON b.staff_id = s.staff_id
            LEFT JOIN staff sup ON b.supervisor_id = sup.staff_id
            WHERE b.batch_id = %s
        """, (batch_id,))
        
        if not batch:
            return jsonify({'error': 'Batch not found'}), 404
        
        batch = batch[0]
        
        # Format dates for Uganda time
        if batch.get('batch_date'):
            batch['batch_date'] = format_uganda_date_short(batch['batch_date'])
        if batch.get('expiry_date'):
            batch['expiry_date'] = format_uganda_date_short(batch['expiry_date'])
        if batch.get('created_at'):
            batch['created_at'] = format_uganda_date_time(batch['created_at'])
        
        # Get products
        products = execute_query("""
            SELECT 
                bp.batch_product_id,
                bp.product_id,
                bp.quantity_produced as quantity,
                f.flavour_name,
                s.size_name
            FROM batch_products bp
            JOIN products p ON bp.product_id = p.product_id
            JOIN flavours f ON p.flavour_id = f.flavour_id
            JOIN pack_sizes s ON p.size_id = s.size_id
            WHERE bp.batch_id = %s
        """, (batch_id,))
        batch['products'] = products
        
        return jsonify(batch), 200
    except Exception as e:
        print(f"❌ Error fetching batch: {str(e)}")
        print(traceback.format_exc())
        return jsonify({'error': str(e)}), 500


# Keep the other routes (create_batch, update_batch_status) unchanged
# ... rest of the file remains the same
