from urllib.parse import urlparse, parse_qs

import MySQLdb
from MySQLdb.cursors import DictCursor
from flask import current_app


def _get_connection():
    database_url = current_app.config.get('DATABASE_URL')
    if database_url:
        parsed_url = urlparse(database_url)
        if parsed_url.scheme not in ('mysql', 'mysql+mysqldb', 'mysqlclient'):
            raise RuntimeError('DATABASE_URL must use a MySQL scheme')

        database_name = parsed_url.path.lstrip('/')
        query_options = parse_qs(parsed_url.query)
        connection_options = {
            'host': parsed_url.hostname or 'localhost',
            'user': parsed_url.username or 'root',
            'passwd': parsed_url.password or '',
            'db': database_name,
            'port': parsed_url.port or 3306,
            'charset': query_options.get('charset', ['utf8mb4'])[0],
        }
        return MySQLdb.connect(**connection_options)

    return MySQLdb.connect(
        host=current_app.config.get('MYSQL_HOST', 'localhost'),
        user=current_app.config.get('MYSQL_USER', 'root'),
        passwd=current_app.config.get('MYSQL_PASSWORD', ''),
        db=current_app.config.get('MYSQL_DB', ''),
        port=current_app.config.get('MYSQL_PORT', 3306),
        charset='utf8mb4',
    )

def execute_query(query, params=None):
    connection = _get_connection()
    try:
        cursor = connection.cursor(DictCursor)
        try:
            cursor.execute(query, params or ())
            return cursor.fetchall()
        finally:
            cursor.close()
    finally:
        connection.close()

def execute_insert(query, params=None):
    connection = _get_connection()
    try:
        cursor = connection.cursor(DictCursor)
        try:
            cursor.execute(query, params or ())
            connection.commit()
            return cursor.lastrowid
        except Exception:
            connection.rollback()
            raise
        finally:
            cursor.close()
    finally:
        connection.close()

def execute_update(query, params=None):
    connection = _get_connection()
    try:
        cursor = connection.cursor(DictCursor)
        try:
            cursor.execute(query, params or ())
            connection.commit()
            return cursor.rowcount
        except Exception:
            connection.rollback()
            raise
        finally:
            cursor.close()
    finally:
        connection.close()