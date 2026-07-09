from flask import jsonify
from app.routes import api_bp
from app.routes.auth import token_required
from backend.app.database import execute_query
import traceback


@api_bp.route('/batch-test', methods=['GET'])
@token_required
def test_batch():
    """Simple test route for batches"""
    try:
        # Test simple query
        result = execute_query("SELECT 1 as test, NOW() as time")
        return jsonify({
            'status': 'success',
            'message': 'Database connection working',
            'result': result
        }), 200
    except Exception as e:
        print(f"❌ Test error: {str(e)}")
        print(traceback.format_exc())
        return jsonify({
            'status': 'error',
            'message': str(e),
            'traceback': traceback.format_exc()
        }), 500


@api_bp.route('/batch-check', methods=['GET'])
@token_required
def check_batch_tables():
    """Check if batch tables exist"""
    try:
        tables = execute_query("SHOW TABLES")
        return jsonify({
            'status': 'success',
            'tables': tables
        }), 200
    except Exception as e:
        return jsonify({
            'status': 'error',
            'message': str(e)
        }), 500
