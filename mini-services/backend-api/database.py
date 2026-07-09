import os
import re
import secrets
import string
import time
from typing import Optional, List, Dict, Any
from urllib.parse import unquote

import pymysql
import pymysql.cursors

# Read DATABASE_URL_PYTHON from .env or environment
_env_path = os.path.join(os.path.dirname(__file__), "..", "..", ".env")
DATABASE_URL = ""
if os.path.exists(_env_path):
    with open(_env_path) as f:
        for line in f:
            line = line.strip()
            if line.startswith("DATABASE_URL_PYTHON="):
                DATABASE_URL = line.split("=", 1)[1]
                break
if not DATABASE_URL:
    DATABASE_URL = os.environ.get("DATABASE_URL_PYTHON", os.environ.get("DATABASE_URL", ""))

# Parse the MySQL connection URL: mysql+pymysql://user:pass@host:port/dbname
def _parse_mysql_url(url: str) -> dict:
    # Remove the mysql+pymysql:// prefix
    url = url.replace("mysql+pymysql://", "")
    # Split user:pass@host:port/dbname
    auth, rest = url.split("@", 1)
    user, password = auth.split(":", 1)
    password = unquote(password)  # decode URL-encoded password
    host_port, dbname = rest.split("/", 1)
    # Remove any query params
    dbname = dbname.split("?")[0]
    if ":" in host_port:
        host, port = host_port.split(":", 1)
        port = int(port)
    else:
        host = host_port
        port = 3306
    return {
        "host": host,
        "port": port,
        "user": user,
        "password": password,
        "database": dbname,
        "charset": "utf8mb4",
        "cursorclass": pymysql.cursors.DictCursor,
    }

_db_config = _parse_mysql_url(DATABASE_URL)


def generate_id() -> str:
    """Generate a CUID-like unique ID."""
    timestamp = int(time.time() * 1000) % 36**2
    ts_chars = _encode_base36(timestamp).zfill(2)
    random_part = secrets.token_urlsafe(16).replace("-", "a").replace("_", "b")[:20]
    return f"c{ts_chars}{random_part}"


def _encode_base36(num: int) -> str:
    chars = string.digits + string.ascii_lowercase
    if num == 0:
        return "0"
    result = ""
    while num > 0:
        result = chars[num % 36] + result
        num //= 36
    return result


def _convert_placeholders(sql: str) -> str:
    """Convert SQLite-style ? placeholders to MySQL-style %s placeholders."""
    return sql.replace("?", "%s")


def get_connection() -> pymysql.Connection:
    """Get a new MySQL connection."""
    return pymysql.connect(**_db_config)


def row_to_dict(row) -> Dict[str, Any]:
    """Convert a pymysql DictRow to a regular dict."""
    if row is None:
        return {}
    return dict(row)


def query_one(sql: str, params: tuple = ()) -> Optional[Dict[str, Any]]:
    """Execute a query and return the first row as a dict, or None."""
    sql = _convert_placeholders(sql)
    conn = get_connection()
    try:
        with conn.cursor() as cursor:
            cursor.execute(sql, params)
            row = cursor.fetchone()
            return row_to_dict(row) if row else None
    finally:
        conn.close()


def query_all(sql: str, params: tuple = ()) -> List[Dict[str, Any]]:
    """Execute a query and return all rows as a list of dicts."""
    sql = _convert_placeholders(sql)
    conn = get_connection()
    try:
        with conn.cursor() as cursor:
            cursor.execute(sql, params)
            return [row_to_dict(row) for row in cursor.fetchall()]
    finally:
        conn.close()


def execute(sql: str, params: tuple = ()) -> None:
    """Execute a statement (INSERT, UPDATE, DELETE)."""
    sql = _convert_placeholders(sql)
    conn = get_connection()
    try:
        with conn.cursor() as cursor:
            cursor.execute(sql, params)
        conn.commit()
    finally:
        conn.close()


def now_iso() -> str:
    """Return current UTC time as ISO string."""
    from datetime import datetime, timezone
    return datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
