from flask import jsonify
from . import api_bp  # Import the blueprint you already defined
from ..database import execute_query # Adjust the import if your database.py is elsewhere

@api_bp.route('/dashboard', methods=['GET'])
def get_dashboard_data():
    try:
        # Fetch all data required for the dashboard
        batches = execute_query("SELECT * FROM batches")
        orders = execute_query("SELECT * FROM orders")
        deliveries = execute_query("SELECT * FROM deliveries")
        customers = execute_query("SELECT * FROM customers")
        products = execute_query("SELECT * FROM products")
        raw_materials = execute_query("SELECT * FROM raw_materials")
        
        # Get credit summary
credit_query = execute_query("SELECT SUM(amount_ugx - amount_paid_ugx) as total_outstanding FROM credit_accounts WHERE status != 'paid'")        credit = credit_query[0] if credit_query else {"total_outstanding": 0}

        return jsonify({
            "batches": batches,
            "orders": orders,
            "deliveries": deliveries,
            "customers": customers,
            "products": products,
            "raw_materials": raw_materials,
            "credit": credit
        }), 200
    except Exception as e:
        print(f"Dashboard API Error: {str(e)}")
        return jsonify({"error": str(e)}), 500