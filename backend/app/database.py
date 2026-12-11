from urllib.parse import urlparse, parse_qs
import pymysql
from pymysql.cursors import DictCursor
from flask import current_app
import traceback
import os
import time
from dbutils.pooled_db import PooledDB  # <--- ADDED THIS

# Global pool variable
_POOL = None

def _get_connection():
    """Get MySQL database connection from pool"""
    global _POOL
    
    # If pool exists, get connection from it
    if _POOL is not None:
        return _POOL.connection()

    database_url = current_app.config.get('DATABASE_URL')
    
    if database_url:
        print("Initializing TiDB Connection Pool...")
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
        
        # Create Connection Pool
        _POOL = PooledDB(
            creator=pymysql,
            maxconnections=5,   # Maximum 5 connections to TiDB
            mincached=1,        # Keep 1 connection open when idle
            maxcached=5,        # Max idle connections in pool
            blocking=True,      # WAIT if all 5 are busy (prevents crashes)
            maxusage=None,      # No limit on reuse
            ping=1,             # Ping database to check connection health
            **connection_options
        )
        
        print(f"Connecting to TiDB: {parsed_url.hostname}:{parsed_url.port}/{database_name}")
        return _POOL.connection()
    
    # Fallback to individual MySQL config (local development)
    print("Using individual MySQL config for local connection")
    local_options = {
        'host': current_app.config.get('MYSQL_HOST', 'localhost'),
        'user': current_app.config.get('MYSQL_USER', 'root'),
        'password': current_app.config.get('MYSQL_PASSWORD', ''),
        'database': current_app.config.get('MYSQL_DB', ''),
        'port': current_app.config.get('MYSQL_PORT', 3306),
        'charset': 'utf8mb4',
        'autocommit': False,
        'connect_timeout': 15,
    }
    
    print(f"Connecting to local MySQL: {local_options['host']}:{local_options['port']}/{local_options['database']}")
    
    try:
        return pymysql.connect(**local_options)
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
            connection.close() # With PooledDB, this returns the connection to the pool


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