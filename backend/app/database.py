from urllib.parse import urlparse, parse_qs
import pymysql
from pymysql.cursors import DictCursor
from flask import current_app
import traceback
import os
import time  # <--- ADDED THIS IMPORT

def _get_connection():
    """Get MySQL database connection"""
    database_url = current_app.config.get('DATABASE_URL')
    
    if database_url:
        print("Using DATABASE_URL for connection")
        parsed_url = urlparse(database_url)
        
        if parsed_url.scheme not in ('mysql', 'mysql+mysqldb', 'mysqlclient'):
            raise RuntimeError('DATABASE_URL must use a MySQL scheme')

        database_name = parsed_url.path.lstrip('/') or 'creamjoy'
        query_options = parse_qs(parsed_url.query)
        
        connection_options = {
            'host': parsed_url.hostname,
            'user': parsed_url.username,
            'password': parsed_url.password,
            'database': database_name,
            'port': parsed_url.port or 4000,
            'charset': query_options.get('charset', ['utf8mb4'])[0],
            'autocommit': False,
            'connect_timeout': 15,
        }
        
        ssl_mode = query_options.get('ssl-mode', [''])[0]
        if ssl_mode and ssl_mode.upper() == 'REQUIRED':
            connection_options['ssl'] = {'ssl_mode': 'REQUIRED'}
            print("SSL mode: REQUIRED")
        
        print(f"Connecting to TiDB: {parsed_url.hostname}:{parsed_url.port}/{database_name}")
        
        # --- RETRY LOGIC START ---
        max_retries = 3
        for attempt in range(max_retries):
            try:
                return pymysql.connect(**connection_options)
            except Exception as e:
                print(f"Failed to connect to TiDB (Attempt {attempt + 1}/{max_retries}): {str(e)}")
                if attempt == max_retries - 1:
                    raise
                time.sleep(1) # Wait 1 second before retrying
        # --- RETRY LOGIC END ---
    
    # Fallback to individual MySQL config (local development)
    print("Using individual MySQL config for local connection")
    connection_options = {
        'host': current_app.config.get('MYSQL_HOST', 'localhost'),
        'user': current_app.config.get('MYSQL_USER', 'root'),
        'password': current_app.config.get('MYSQL_PASSWORD', ''),
        'database': current_app.config.get('MYSQL_DB', ''),
        'port': current_app.config.get('MYSQL_PORT', 3306),
        'charset': 'utf8mb4',
        'autocommit': False,
        'connect_timeout': 15,
    }
    
    print(f"Connecting to local MySQL: {connection_options['host']}:{connection_options['port']}/{connection_options['database']}")
    
    try:
        return pymysql.connect(**connection_options)
    except Exception as e:
        print(f"Failed to connect to local MySQL: {str(e)}")
        raise


def execute_query(query, params=None):
    """Execute a SELECT query and return results"""
    connection = None
    cursor = None
    try:
        connection = _get_connection()
        cursor = connection.cursor(DictCursor)
        cursor.execute(query, params or ())
        results = cursor.fetchall()
        return results
    except Exception as e:
        print(f"Error executing query: {str(e)}")
        print(traceback.format_exc())
        raise
    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


def execute_insert(query, params=None):
    """Execute an INSERT query and return the last inserted ID"""
    connection = None
    cursor = None
    try:
        connection = _get_connection()
        cursor = connection.cursor(DictCursor)
        cursor.execute(query, params or ())
        connection.commit()
        last_id = cursor.lastrowid
        print(f"Insert successful, lastrowid: {last_id}")
        return last_id
    except Exception as e:
        if connection:
            connection.rollback()
        print(f"Error executing insert: {str(e)}")
        print(traceback.format_exc())
        raise
    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


def execute_update(query, params=None):
    """Execute an UPDATE or DELETE query and return affected rows count"""
    connection = None
    cursor = None
    try:
        connection = _get_connection()
        cursor = connection.cursor(DictCursor)
        rows_affected = cursor.execute(query, params or ())
        connection.commit()
        print(f"Update successful, {rows_affected} rows affected")
        return rows_affected
    except Exception as e:
        if connection:
            connection.rollback()
        print(f"Error executing update: {str(e)}")
        print(traceback.format_exc())
        raise
    finally:
        if cursor:
            cursor.close()
        if connection:
            connection.close()


def test_connection():
    """Test the database connection"""
    try:
        connection = _get_connection()
        cursor = connection.cursor()
        cursor.execute("SELECT 1 as test, VERSION() as version, DATABASE() as db_name, USER() as user")
        result = cursor.fetchone()
        cursor.close()
        connection.close()
        print("Database connection successful!")
        print(f"   MySQL Version: {result[1]}")
        print(f"   Database: {result[2]}")
        print(f"   User: {result[3]}")
        return True
    except Exception as e:
        print(f"Database connection failed: {str(e)}")
        print(traceback.format_exc())
        return False