import hashlib
import secrets
from datetime import datetime, timezone, timedelta

from fastapi import Request, HTTPException
from fastapi.responses import JSONResponse

from database import query_one, execute, generate_id, now_iso


def hash_password(password: str) -> str:
    """Hash a password with SHA256."""
    return hashlib.sha256(password.encode()).hexdigest()


def create_session(user_id: int, days: int = 7) -> str:
    """Create a new session for a user, return the token."""
    token = secrets.token_hex(32)
    expires_at = (datetime.now(timezone.utc) + timedelta(days=days)).strftime("%Y-%m-%d %H:%M:%S")
    session_id = generate_id()
    created_at = now_iso()

    execute(
        "INSERT INTO referral_sessions (id, user_id, token, expires_at, created_at) VALUES (?, ?, ?, ?, ?)",
        (session_id, user_id, token, expires_at, created_at),
    )
    return token


def delete_session(token: str) -> None:
    """Delete a session by token."""
    execute("DELETE FROM referral_sessions WHERE token = ?", (token,))


def get_current_user(request: Request) -> dict:
    """FastAPI dependency: read session cookie, validate, return user dict or raise 401."""
    token = request.cookies.get("session")
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")

    # Look up session in referral_sessions
    session = query_one("SELECT * FROM referral_sessions WHERE token = ?", (token,))
    if not session:
        raise HTTPException(status_code=401, detail="Invalid session")

    # Check expiry
    now = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    if session["expires_at"] < now:
        delete_session(token)
        raise HTTPException(status_code=401, detail="Session expired")

    # Look up user in users table
    user = query_one("SELECT * FROM users WHERE id = ?", (session["user_id"],))
    if not user:
        raise HTTPException(status_code=401, detail="User not found")

    # Attach referral school info if exists
    school = query_one("SELECT * FROM referral_schools WHERE user_id = ?", (user["id"],))
    user["_school"] = school

    return user


def require_super_admin(user: dict) -> None:
    """Check that the user is a SUPER_ADMIN via admins table role."""
    # Super admins are authenticated via admins table
    if user.get("_role") != "super_admin":
        raise HTTPException(status_code=403, detail="Super admin access required")


def require_school(user: dict) -> None:
    """Check that the user has a referral_schools entry."""
    if not user.get("_school"):
        raise HTTPException(status_code=403, detail="School admin access required")


def format_admin(user: dict) -> dict:
    """Format a user dict into the admin response shape."""
    school = user.get("_school")
    is_super = user.get("_role") == "super_admin"

    return {
        "id": user["id"],
        "email": user["email"],
        "name": f"{user.get('first_name', '')} {user.get('last_name', '')}".strip() or user["email"],
        "role": "SUPER_ADMIN" if is_super else "SCHOOL",
        "referralCode": school["referral_code"] if school else None,
        "schoolName": school["school_name"] if school else None,
    }


def get_admin_user(request: Request) -> dict:
    """FastAPI dependency for super admin: reads from admins table."""
    token = request.cookies.get("session")
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")

    # Check referral_sessions for admin session
    session = query_one("SELECT * FROM referral_sessions WHERE token = ?", (token,))
    if not session:
        raise HTTPException(status_code=401, detail="Invalid session")

    now = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    if session["expires_at"] < now:
        delete_session(token)
        raise HTTPException(status_code=401, detail="Session expired")

    # Look up in admins table
    admin = query_one("SELECT * FROM admins WHERE id = ?", (session["user_id"],))
    if not admin:
        raise HTTPException(status_code=401, detail="Admin not found")

    admin["_role"] = admin.get("role")
    return admin
