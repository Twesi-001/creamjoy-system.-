from urllib.parse import urlparse, parse_qs
import pymysql
from pymysql.cursors import DictCursor
from flask import current_app
import traceback
import time
from dbutils.pooled_db import PooledDB

_POOL = None

def _get_connection():
    """Get MySQL database connection from pool"""
    global _POOL
    
    if _POOL is not None:
        return _POOL.connection()

    database_url = current_app.config.get('DATABASE_URL')
    
    if database_url:
        parsed_url = urlparse(database_url)
        database_name = parsed_url.path.lstrip('/') or 'creamjoy'
        query_options = parse_qs(parsed_url.query)
        
        connection_options = {
            'host': parsed_url.hostname,
            'user': parsed_url.username,
            'password': parsed_url.password,
            'database': database_name,
            'port': parsed_url.port or 4000,
            'charset': query_options.get('charset', ['utf8mb4'])[0],
            'autocommit': True, # AUTOCOMMIT is much faster for read-heavy apps
            'connect_timeout': 10,
        }
        
        ssl_mode = query_options.get('ssl-mode', [''])[0]
        if ssl_mode and ssl_mode.upper() == 'REQUIRED':
            connection_options['ssl'] = {'ssl_mode': 'REQUIRED'}
        
        print("Initializing TiDB Connection Pool (Optimized)...")
        # Optimized pool settings for TiDB
        _POOL = PooledDB(
            creator=pymysql,
            maxconnections=10,  # Allow up to 10 simultaneous connections
            mincached=2,        # Keep 2 connections warm and ready
            maxcached=5,
            blocking=True,      # Wait if pool is full (prevents crashes)
            ping=1,             # Auto-reconnect if TiDB drops the connection
            **connection_options
        )
        
        return _POOL.connection()
    
    # Fallback to local
    connection_options = {
        'host': current_app.config.get('MYSQL_HOST', 'localhost'),
        'user': current_app.config.get('MYSQL_USER', 'root'),
        'password': current_app.config.get('MYSQL_PASSWORD', ''),
        'database': current_app.config.get('MYSQL_DB', ''),
        'port': current_app.config.get('MYSQL_PORT', 3306),
        'charset': 'utf8mb4',
        'autocommit': True,
        'connect_timeout': 10,
    }
    return pymysql.connect(**connection_options)

def execute_query(query, params=None):
    """Execute a SELECT query and return results"""
    connection = None
    cursor = None
    try:
        connection = _get_connection()
        cursor = connection.cursor(DictCursor)
        cursor.execute(query, params or ())
        return cursor.fetchall()
    except Exception as e:
        print(f"Error executing query: {str(e)}")
        raise
    finally:
        if cursor: cursor.close()
        if connection: connection.close() # Returns to pool instantly

def execute_insert(query, params=None):
    """Execute an INSERT query and return the last inserted ID"""
    connection = None
    cursor = None
    try:
        connection = _get_connection()
        cursor = connection.cursor(DictCursor)
        cursor.execute(query, params or ())
        # autocommit is on, so no need for connection.commit()
        return cursor.lastrowid
    except Exception as e:
        print(f"Error executing insert: {str(e)}")
        raise
    finally:
        if cursor: cursor.close()
        if connection: connection.close()

def execute_update(query, params=None):
    """Execute an UPDATE or DELETE query and return affected rows count"""
    connection = None
    cursor = None
    try:
        connection = _get_connection()
        cursor = connection.cursor(DictCursor)
        rows_affected = cursor.execute(query, params or ())
        # autocommit is on
        return rows_affected
    except Exception as e:
        print(f"Error executing update: {str(e)}")
        raise
    finally:
        if cursor: cursor.close()
        if connection: connection.close()