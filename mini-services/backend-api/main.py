import json
from datetime import datetime, timezone, timedelta
from typing import Optional

from fastapi import FastAPI, Request, Depends, HTTPException, Response, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from database import query_one, query_all, execute, generate_id, now_iso
from auth import (
    hash_password,
    create_session,
    delete_session,
    get_current_user,
    get_admin_user,
    require_super_admin,
    require_school,
    format_admin,
)

app = FastAPI(title="Backend API", docs_url="/api/docs")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Request models
# ---------------------------------------------------------------------------

class LoginRequest(BaseModel):
    email: str
    password: str


class CreateSchoolRequest(BaseModel):
    name: str
    email: str
    password: str
    referralCode: str
    phone: Optional[str] = None
    address: Optional[str] = None
    commissionBelow: float = 15.0
    commissionAbove: float = 25.0
    userThreshold: int = 5000


class UpdateSchoolRequest(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    address: Optional[str] = None
    referralCode: Optional[str] = None
    commissionBelow: Optional[float] = None
    commissionAbove: Optional[float] = None
    userThreshold: Optional[int] = None
    isActive: Optional[bool] = None
    bankName: Optional[str] = None
    bankAccount: Optional[str] = None
    bankIfsc: Optional[str] = None
    upiId: Optional[str] = None


class UpdateWithdrawalRequest(BaseModel):
    status: str  # APPROVED or REJECTED


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _school_stats(school: dict) -> dict:
    """Compute stats for a school from referral_schools."""
    referral = school["referral_code"]
    if not referral:
        return {
            "userCount": 0,
            "revenue": 0,
            "currentTier": "BELOW",
            "currentRate": school["commission_below"],
            "earnings": 0,
        }

    user_count_result = query_one(
        "SELECT COUNT(DISTINCT user_id) as cnt FROM referral_subscriptions WHERE referral_code = ?",
        (referral,),
    )
    user_count = user_count_result["cnt"] if user_count_result else 0

    rev_result = query_one(
        "SELECT COALESCE(SUM(amount), 0) as total FROM referral_subscriptions WHERE referral_code = ? AND status = 'ACTIVE'",
        (referral,),
    )
    revenue = rev_result["total"] if rev_result else 0

    threshold = school["user_threshold"] or 5000
    if user_count >= threshold:
        tier = "ABOVE"
        rate = school["commission_above"]
    else:
        tier = "BELOW"
        rate = school["commission_below"]

    earnings = revenue * rate / 100

    return {
        "userCount": user_count,
        "revenue": revenue,
        "currentTier": tier,
        "currentRate": rate,
        "earnings": earnings,
    }


def _monthly_revenue(referral_code: str, months: int = 6) -> list:
    """Get monthly revenue for the last N months."""
    now = datetime.now(timezone.utc)
    result = []
    for i in range(months - 1, -1, -1):
        month_start = (now.replace(day=1) - timedelta(days=i * 30)).replace(day=1)
        month_end = (month_start + timedelta(days=32)).replace(day=1)
        start_str = month_start.strftime("%Y-%m-%d 00:00:00")
        end_str = month_end.strftime("%Y-%m-%d 00:00:00")

        row = query_one(
            """SELECT COALESCE(SUM(amount), 0) as total, COUNT(*) as cnt
               FROM referral_subscriptions
               WHERE referral_code = ? AND created_at >= ? AND created_at < ?""",
            (referral_code, start_str, end_str),
        )
        total = row["total"] if row else 0
        cnt = row["cnt"] if row else 0
        result.append({
            "month": month_start.strftime("%b %Y"),
            "revenue": total,
            "subscriptions": cnt,
        })
    return result


def _user_response(user: dict) -> dict:
    """Format a user for API responses."""
    return {
        "id": user["id"],
        "name": f"{user.get('first_name', '')} {user.get('last_name', '')}".strip() or user["email"],
        "email": user["email"],
        "phone": user.get("mobile_no"),
        "institution": user.get("institution_name"),
        "className": user.get("class_name"),
        "isActive": user.get("account_status") == "active",
        "createdAt": user["created_at"],
    }


# ---------------------------------------------------------------------------
# 1. POST /api/auth/login
# ---------------------------------------------------------------------------

@app.post("/api/auth/login")
def login(body: LoginRequest, response: Response):
    # Try super admin login via admins table
    admin = query_one("SELECT * FROM admins WHERE email = ?", (body.email,))
    if admin:
        hashed = hash_password(body.password)
        if admin["password"] == hashed:
            if admin["account_status"] != "active":
                raise HTTPException(status_code=403, detail="Account is disabled")
            token = create_session(admin["id"])
            response.set_cookie(
                key="session", value=token, httponly=True, path="/",
                max_age=604800, samesite="lax",
            )
            fake_user = {"id": admin["id"], "email": admin["email"],
                         "first_name": admin["full_name"], "last_name": "",
                         "_role": admin["role"], "_school": None}
            return {"admin": format_admin(fake_user)}

    # Try school admin login via users table
    user = query_one("SELECT * FROM users WHERE email = ?", (body.email,))
    if user:
        hashed = hash_password(body.password)
        if user["hashed_password"] == hashed:
            if user["account_status"] != "active":
                raise HTTPException(status_code=403, detail="Account is disabled")
            token = create_session(user["id"])
            response.set_cookie(
                key="session", value=token, httponly=True, path="/",
                max_age=604800, samesite="lax",
            )
            # Check if this user has a referral school entry
            school = query_one("SELECT * FROM referral_schools WHERE user_id = ?", (user["id"],))
            user["_school"] = school
            user["_role"] = None
            return {"admin": format_admin(user)}

    raise HTTPException(status_code=401, detail="Invalid credentials")


# ---------------------------------------------------------------------------
# 2. GET /api/auth/me
# ---------------------------------------------------------------------------

@app.get("/api/auth/me")
def auth_me(request: Request):
    token = request.cookies.get("session")
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")

    session = query_one("SELECT * FROM referral_sessions WHERE token = ?", (token,))
    if not session:
        raise HTTPException(status_code=401, detail="Invalid session")

    now = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")
    if session["expires_at"] < now:
        delete_session(token)
        raise HTTPException(status_code=401, detail="Session expired")

    # Check admins table first
    admin = query_one("SELECT * FROM admins WHERE id = ?", (session["user_id"],))
    if admin:
        fake_user = {"id": admin["id"], "email": admin["email"],
                     "first_name": admin["full_name"], "last_name": "",
                     "_role": admin["role"], "_school": None}
        return {"admin": format_admin(fake_user)}

    # Check users table
    user = query_one("SELECT * FROM users WHERE id = ?", (session["user_id"],))
    if user:
        school = query_one("SELECT * FROM referral_schools WHERE user_id = ?", (user["id"],))
        user["_school"] = school
        user["_role"] = None
        return {"admin": format_admin(user)}

    raise HTTPException(status_code=401, detail="User not found")


# ---------------------------------------------------------------------------
# 3. POST /api/auth/logout
# ---------------------------------------------------------------------------

@app.post("/api/auth/logout")
def logout(response: Response, request: Request):
    token = request.cookies.get("session")
    if token:
        delete_session(token)
    response.delete_cookie(key="session", path="/")
    return {"message": "Logged out"}


# ---------------------------------------------------------------------------
# 4. GET /api/super/stats
# ---------------------------------------------------------------------------

@app.get("/api/super/stats")
def super_stats(user: dict = Depends(get_admin_user)):
    require_super_admin(user)

    schools_count = query_one(
        "SELECT COUNT(*) as cnt FROM referral_schools WHERE is_active = 1"
    )
    total_schools = schools_count["cnt"] if schools_count else 0

    students_count = query_one(
        "SELECT COUNT(*) as cnt FROM users WHERE account_status = 'active'"
    )
    total_users = students_count["cnt"] if students_count else 0

    rev = query_one(
        "SELECT COALESCE(SUM(amount), 0) as total FROM referral_subscriptions WHERE status = 'ACTIVE'"
    )
    total_revenue = rev["total"] if rev else 0

    schools = query_all("SELECT * FROM referral_schools")
    total_earnings = 0
    for school in schools:
        stats = _school_stats(school)
        total_earnings += stats["earnings"]

    return {
        "totalSchools": total_schools,
        "totalUsers": total_users,
        "totalRevenue": total_revenue,
        "totalEarnings": total_earnings,
    }


# ---------------------------------------------------------------------------
# 5. GET /api/super/schools
# ---------------------------------------------------------------------------

@app.get("/api/super/schools")
def super_schools(user: dict = Depends(get_admin_user)):
    require_super_admin(user)

    schools = query_all(
        """SELECT rs.*, u.email, u.mobile_no, u.first_name, u.last_name
           FROM referral_schools rs
           JOIN users u ON rs.user_id = u.id
           ORDER BY rs.created_at DESC"""
    )
    result = []
    for school in schools:
        stats = _school_stats(school)
        result.append({
            "id": school["id"],
            "userId": school["user_id"],
            "name": school["school_name"],
            "email": school["email"],
            "phone": school.get("mobile_no"),
            "referralCode": school["referral_code"],
            "isActive": bool(school["is_active"]),
            "commissionBelow": school["commission_below"],
            "commissionAbove": school["commission_above"],
            "userThreshold": school["user_threshold"],
            "bankName": school.get("bank_name"),
            "bankAccount": school.get("bank_account"),
            "bankIfsc": school.get("bank_ifsc"),
            "upiId": school.get("upi_id"),
            "createdAt": school["created_at"],
            **stats,
        })
    return {"schools": result}


# ---------------------------------------------------------------------------
# 6. POST /api/super/schools
# ---------------------------------------------------------------------------

@app.post("/api/super/schools")
def create_school(body: CreateSchoolRequest, user: dict = Depends(get_admin_user)):
    require_super_admin(user)

    # Check email uniqueness in users table
    existing = query_one("SELECT id FROM users WHERE email = ?", (body.email,))
    if existing:
        raise HTTPException(status_code=409, detail="Email already exists")

    # Check referral code uniqueness
    existing_ref = query_one("SELECT id FROM referral_schools WHERE referral_code = ?", (body.referralCode,))
    if existing_ref:
        raise HTTPException(status_code=409, detail="Referral code already exists")

    now = now_iso()
    # Create user in users table
    user_id_result = query_one("SELECT MAX(id) as max_id FROM users")
    new_user_id = (user_id_result["max_id"] or 0) + 1

    execute(
        """INSERT INTO users (id, student_id, first_name, email, hashed_password, mobile_no,
           institution_name, login_status, otp_status, email_status, profile_status, account_status, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'logout', 'pending', 'pending', 'pending', 'active', ?)""",
        (new_user_id, f"SCH{new_user_id}", body.name, body.email,
         hash_password(body.password), body.phone, body.name, now),
    )

    # Create referral school entry
    school_id = generate_id()
    execute(
        """INSERT INTO referral_schools (id, user_id, school_name, referral_code, commission_below,
           commission_above, user_threshold, is_active, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)""",
        (school_id, new_user_id, body.name, body.referralCode,
         body.commissionBelow, body.commissionAbove, body.userThreshold, now, now),
    )

    return {
        "id": school_id,
        "userId": new_user_id,
        "name": body.name,
        "email": body.email,
        "referralCode": body.referralCode,
        "commissionBelow": body.commissionBelow,
        "commissionAbove": body.commissionAbove,
        "userThreshold": body.userThreshold,
        "createdAt": now,
    }


# ---------------------------------------------------------------------------
# 7. GET /api/super/schools/{id}
# ---------------------------------------------------------------------------

@app.get("/api/super/schools/{school_id}")
def super_school_detail(school_id: str, user: dict = Depends(get_admin_user)):
    require_super_admin(user)

    school = query_one(
        """SELECT rs.*, u.email, u.mobile_no, u.first_name, u.last_name
           FROM referral_schools rs
           JOIN users u ON rs.user_id = u.id
           WHERE rs.id = ?""", (school_id,)
    )
    if not school:
        raise HTTPException(status_code=404, detail="School not found")

    stats = _school_stats(school)
    monthly = _monthly_revenue(school["referral_code"], 6)

    recent = query_all(
        """SELECT rs.*, rp.name as planName, u.first_name, u.last_name, u.email as userEmail
           FROM referral_subscriptions rs
           JOIN referral_plans rp ON rs.plan_id = rp.id
           JOIN users u ON rs.user_id = u.id
           WHERE rs.referral_code = ?
           ORDER BY rs.created_at DESC LIMIT 20""",
        (school["referral_code"],),
    )

    return {
        "school": {
            "id": school["id"],
            "userId": school["user_id"],
            "name": school["school_name"],
            "email": school["email"],
            "referralCode": school["referral_code"],
            "contactPhone": school.get("mobile_no"),
            "isActive": bool(school["is_active"]),
            "commissionBelow": school["commission_below"],
            "commissionAbove": school["commission_above"],
            "userThreshold": school["user_threshold"],
            "bankName": school.get("bank_name"),
            "bankAccount": school.get("bank_account"),
            "bankIfsc": school.get("bank_ifsc"),
            "upiId": school.get("upi_id"),
            "createdAt": school["created_at"],
            "updatedAt": school.get("updated_at"),
            "stats": {
                "userCount": stats["userCount"],
                "revenue": stats["revenue"],
                "monthlyRevenue": [{"month": m["month"], "revenue": m["revenue"]} for m in monthly],
                "recentSubscriptions": [
                    {"id": r["id"], "userName": f"{r['first_name']} {r['last_name']}",
                     "planName": r["planName"], "amount": r["amount"],
                     "status": r["status"], "startDate": r["start_date"]}
                    for r in recent
                ],
            },
        }
    }


# ---------------------------------------------------------------------------
# 8. PUT /api/super/schools/{id}
# ---------------------------------------------------------------------------

@app.put("/api/super/schools/{school_id}")
def update_school(school_id: str, body: UpdateSchoolRequest, user: dict = Depends(get_admin_user)):
    require_super_admin(user)

    school = query_one("SELECT * FROM referral_schools WHERE id = ?", (school_id,))
    if not school:
        raise HTTPException(status_code=404, detail="School not found")

    # Check referral code uniqueness if changing
    if body.referralCode and body.referralCode != school["referral_code"]:
        existing = query_one("SELECT id FROM referral_schools WHERE referral_code = ? AND id != ?", (body.referralCode, school_id))
        if existing:
            raise HTTPException(status_code=409, detail="Referral code already exists")

    fields = []
    params = []
    for field, value in body.model_dump().items():
        if value is not None and field not in ("isActive", "name", "email", "phone", "address"):
            db_field = field[0].lower() + field[1:]  # camelCase to camelCase (same)
            # Map camelCase to snake_case for DB
            field_map = {
                "referralCode": "referral_code", "commissionBelow": "commission_below",
                "commissionAbove": "commission_above", "userThreshold": "user_threshold",
                "bankName": "bank_name", "bankAccount": "bank_account",
                "bankIfsc": "bank_ifsc", "upiId": "upi_id",
            }
            db_col = field_map.get(field, field)
            fields.append(f"{db_col} = ?")
            params.append(value)
        elif field == "isActive" and value is not None:
            fields.append("is_active = ?")
            params.append(1 if value else 0)

    if not fields:
        return {"message": "No changes"}

    fields.append("updated_at = ?")
    params.append(now_iso())
    params.append(school_id)

    sql = f"UPDATE referral_schools SET {', '.join(fields)} WHERE id = ?"
    execute(sql, tuple(params))

    # Update users table if name/email/phone changed
    if body.name or body.email or body.phone:
        user_fields = []
        user_params = []
        if body.name:
            user_fields.append("first_name = ?")
            user_params.append(body.name)
            user_fields.append("institution_name = ?")
            user_params.append(body.name)
        if body.email:
            user_fields.append("email = ?")
            user_params.append(body.email)
        if body.phone:
            user_fields.append("mobile_no = ?")
            user_params.append(body.phone)
        if user_fields:
            user_params.append(school["user_id"])
            execute(f"UPDATE users SET {', '.join(user_fields)} WHERE id = ?", tuple(user_params))

    updated = query_one("SELECT * FROM referral_schools WHERE id = ?", (school_id,))
    stats = _school_stats(updated)
    return {
        "id": updated["id"],
        "name": updated["school_name"],
        "referralCode": updated["referral_code"],
        "isActive": bool(updated["is_active"]),
        "commissionBelow": updated["commission_below"],
        "commissionAbove": updated["commission_above"],
        "userThreshold": updated["user_threshold"],
        "createdAt": updated["created_at"],
        **stats,
    }


# ---------------------------------------------------------------------------
# 9. DELETE /api/super/schools/{id}
# ---------------------------------------------------------------------------

@app.delete("/api/super/schools/{school_id}")
def delete_school(school_id: str, user: dict = Depends(get_admin_user)):
    require_super_admin(user)

    school = query_one("SELECT * FROM referral_schools WHERE id = ?", (school_id,))
    if not school:
        raise HTTPException(status_code=404, detail="School not found")

    # Delete related data
    execute("DELETE FROM referral_sessions WHERE user_id = ?", (school["user_id"],))
    execute("DELETE FROM referral_withdrawals WHERE user_id = ?", (school["user_id"],))
    execute("DELETE FROM referral_subscriptions WHERE referral_code = ?", (school["referral_code"],))
    execute("DELETE FROM referral_schools WHERE id = ?", (school_id,))
    execute("DELETE FROM users WHERE id = ?", (school["user_id"],))

    return {"message": "School deleted"}


# ---------------------------------------------------------------------------
# 10. GET /api/dashboard/stats
# ---------------------------------------------------------------------------

@app.get("/api/dashboard/stats")
def dashboard_stats(user: dict = Depends(get_current_user)):
    require_school(user)

    school = user["_school"]
    referral = school["referral_code"]
    if not referral:
        return {
            "totalUsers": 0, "totalRevenue": 0, "activeSubscriptions": 0,
            "totalEarnings": 0, "totalWithdrawn": 0, "pendingWithdrawalAmount": 0,
            "availableBalance": 0,
        }

    stats = _school_stats(school)

    active_sub = query_one(
        "SELECT COUNT(*) as cnt FROM referral_subscriptions WHERE referral_code = ? AND status = 'ACTIVE'",
        (referral,),
    )
    active_subscriptions = active_sub["cnt"] if active_sub else 0

    pending = query_one(
        "SELECT COUNT(*) as cnt, COALESCE(SUM(amount), 0) as total FROM referral_withdrawals WHERE user_id = ? AND status = 'PENDING'",
        (user["id"],),
    )

    withdrawn_result = query_one(
        "SELECT COALESCE(SUM(amount), 0) as total FROM referral_withdrawals WHERE user_id = ? AND status = 'COMPLETED'",
        (user["id"],),
    )
    total_withdrawn = withdrawn_result["total"] if withdrawn_result else 0
    pending_amount = pending["total"] if pending else 0
    available_balance = stats["earnings"] - total_withdrawn - pending_amount

    return {
        "totalUsers": stats["userCount"],
        "totalRevenue": stats["revenue"],
        "activeSubscriptions": active_subscriptions,
        "totalEarnings": stats["earnings"],
        "totalWithdrawn": total_withdrawn,
        "pendingWithdrawalAmount": pending_amount,
        "availableBalance": available_balance,
    }


# ---------------------------------------------------------------------------
# 11. GET /api/dashboard/chart
# ---------------------------------------------------------------------------

@app.get("/api/dashboard/chart")
def dashboard_chart(user: dict = Depends(get_current_user)):
    require_school(user)
    school = user["_school"]
    referral = school["referral_code"] if school else None
    if not referral:
        return {"chartData": []}
    result = _monthly_revenue(referral, 6)
    return {"chartData": [{"month": item["month"], "count": item["subscriptions"], "revenue": item["revenue"]} for item in result]}


# ---------------------------------------------------------------------------
# 12. GET /api/dashboard/recent
# ---------------------------------------------------------------------------

@app.get("/api/dashboard/recent")
def dashboard_recent(user: dict = Depends(get_current_user)):
    require_school(user)
    school = user["_school"]
    referral = school["referral_code"] if school else None
    if not referral:
        return {"recentSubscriptions": []}

    rows = query_all(
        """SELECT rs.*, rp.name as planName, u.first_name, u.last_name, u.email as userEmail
           FROM referral_subscriptions rs
           JOIN referral_plans rp ON rs.plan_id = rp.id
           JOIN users u ON rs.user_id = u.id
           WHERE rs.referral_code = ?
           ORDER BY rs.created_at DESC LIMIT 10""",
        (referral,),
    )
    return {"recentSubscriptions": [
        {"id": r["id"], "userName": f"{r['first_name']} {r['last_name']}",
         "planName": r["planName"], "amount": r["amount"],
         "startDate": r["start_date"], "status": r["status"]}
        for r in rows
    ]}


# ---------------------------------------------------------------------------
# 13. GET /api/users
# ---------------------------------------------------------------------------

@app.get("/api/users")
def list_users(
    request: Request,
    search: Optional[str] = Query(None),
    user: dict = Depends(get_current_user),
):
    require_school(user)
    school = user["_school"]
    referral = school["referral_code"] if school else None
    if not referral:
        return {"users": [], "total": 0, "page": 1, "limit": 50, "totalPages": 0}

    if search:
        rows = query_all(
            """SELECT DISTINCT u.*, rs.amount as subscriptionAmount, rs.status as subscriptionStatus,
               rs.start_date as subscriptionStart, rp.name as planName
               FROM users u
               JOIN referral_subscriptions rs ON u.id = rs.user_id
               JOIN referral_plans rp ON rs.plan_id = rp.id
               WHERE rs.referral_code = ? AND (u.first_name LIKE ? OR u.last_name LIKE ? OR u.email LIKE ?)
               ORDER BY rs.created_at DESC""",
            (referral, f"%{search}%", f"%{search}%", f"%{search}%"),
        )
    else:
        rows = query_all(
            """SELECT DISTINCT u.*, rs.amount as subscriptionAmount, rs.status as subscriptionStatus,
               rs.start_date as subscriptionStart, rp.name as planName
               FROM users u
               JOIN referral_subscriptions rs ON u.id = rs.user_id
               JOIN referral_plans rp ON rs.plan_id = rp.id
               WHERE rs.referral_code = ?
               ORDER BY rs.created_at DESC""",
            (referral,),
        )

    mapped = [_user_response(r) for r in rows]
    return {"users": mapped, "total": len(mapped), "page": 1, "limit": 50, "totalPages": 1}


# ---------------------------------------------------------------------------
# 14. GET /api/users/{id}
# ---------------------------------------------------------------------------

@app.get("/api/users/{user_id}")
def user_detail(user_id: str, request: Request, user: dict = Depends(get_current_user)):
    require_school(user)
    school = user["_school"]
    referral = school["referral_code"] if school else None

    target = query_one("SELECT * FROM users WHERE id = ?", (user_id,))
    if not target:
        raise HTTPException(status_code=404, detail="User not found")

    if referral:
        subs = query_all(
            """SELECT rs.*, rp.name as planName, rp.duration as planDuration
               FROM referral_subscriptions rs
               JOIN referral_plans rp ON rs.plan_id = rp.id
               WHERE rs.user_id = ? AND rs.referral_code = ?
               ORDER BY rs.created_at DESC""",
            (user_id, referral),
        )
    else:
        subs = []

    subs_mapped = [{"id": s["id"], "planName": s["planName"], "amount": s["amount"],
                    "status": s["status"], "startDate": s["start_date"], "endDate": s["end_date"]}
                   for s in subs]
    return {"user": _user_response(target), "subscriptions": subs_mapped}


# ---------------------------------------------------------------------------
# 15. GET /api/plans
# ---------------------------------------------------------------------------

@app.get("/api/plans")
def list_plans():
    plans = query_all("SELECT * FROM referral_plans WHERE is_active = 1 ORDER BY price ASC")
    result = []
    for plan in plans:
        try:
            features = json.loads(plan["features"])
        except (json.JSONDecodeError, TypeError):
            features = []
        sub_count = query_one(
            "SELECT COUNT(*) as cnt FROM referral_subscriptions WHERE plan_id = ? AND status = 'ACTIVE'",
            (plan["id"],),
        )
        subscriber_count = sub_count["cnt"] if sub_count else 0
        result.append({
            "id": plan["id"],
            "name": plan["name"],
            "description": plan.get("description"),
            "price": plan["price"],
            "duration": plan["duration"],
            "features": features,
            "isActive": bool(plan["is_active"]),
            "popularity": plan.get("popularity"),
            "subscriberCount": subscriber_count,
        })
    return {"plans": result}


# ---------------------------------------------------------------------------
# 16. GET /api/earnings
# ---------------------------------------------------------------------------

@app.get("/api/earnings")
def get_earnings(user: dict = Depends(get_current_user)):
    require_school(user)
    school = user["_school"]
    referral = school["referral_code"] if school else None
    if not referral:
        return {
            "totalEarnings": 0, "totalRevenue": 0, "totalWithdrawn": 0,
            "pendingAmount": 0, "availableBalance": 0, "commissionRate": 0,
            "tier": "BELOW", "userCount": 0, "userThreshold": school["user_threshold"] if school else 5000,
        }

    stats = _school_stats(school)

    withdrawn_result = query_one(
        "SELECT COALESCE(SUM(amount), 0) as total FROM referral_withdrawals WHERE user_id = ? AND status = 'COMPLETED'",
        (user["id"],),
    )
    withdrawn = withdrawn_result["total"] if withdrawn_result else 0

    pending_result = query_one(
        "SELECT COALESCE(SUM(amount), 0) as total FROM referral_withdrawals WHERE user_id = ? AND status = 'PENDING'",
        (user["id"],),
    )
    pending_amount = pending_result["total"] if pending_result else 0
    available_balance = stats["earnings"] - withdrawn - pending_amount

    return {
        "totalEarnings": stats["earnings"],
        "totalRevenue": stats["revenue"],
        "totalWithdrawn": withdrawn,
        "pendingAmount": pending_amount,
        "availableBalance": available_balance,
        "commissionRate": stats["currentRate"],
        "tier": stats["currentTier"],
        "userCount": stats["userCount"],
        "userThreshold": school["user_threshold"] if school else 5000,
    }


# ---------------------------------------------------------------------------
# 17. GET /api/withdrawals
# ---------------------------------------------------------------------------

@app.get("/api/withdrawals")
def list_withdrawals(user: dict = Depends(get_current_user)):
    if user.get("_role") == "super_admin":
        rows = query_all(
            """SELECT w.*, u.first_name, u.last_name, u.email as userEmail,
                  rs.bank_name, rs.bank_account, rs.bank_ifsc, rs.upi_id
               FROM referral_withdrawals w
               JOIN users u ON w.user_id = u.id
               LEFT JOIN referral_schools rs ON w.user_id = rs.user_id
               WHERE w.status = 'PENDING'
               ORDER BY w.created_at DESC""",
        )
    else:
        rows = query_all(
            "SELECT * FROM referral_withdrawals WHERE user_id = ? ORDER BY created_at DESC",
            (user["id"],),
        )
    return {"withdrawals": rows}


# ---------------------------------------------------------------------------
# 18. PUT /api/withdrawals/{id}
# ---------------------------------------------------------------------------

@app.put("/api/withdrawals/{withdrawal_id}")
def update_withdrawal(
    withdrawal_id: str,
    body: UpdateWithdrawalRequest,
    user: dict = Depends(get_admin_user),
):
    require_super_admin(user)

    if body.status not in ("APPROVED", "REJECTED"):
        raise HTTPException(status_code=400, detail="Status must be APPROVED or REJECTED")

    withdrawal = query_one("SELECT * FROM referral_withdrawals WHERE id = ?", (withdrawal_id,))
    if not withdrawal:
        raise HTTPException(status_code=404, detail="Withdrawal request not found")

    if withdrawal["status"] != "PENDING":
        raise HTTPException(status_code=400, detail="Withdrawal is not pending")

    now = now_iso()
    execute(
        "UPDATE referral_withdrawals SET status = ?, processed_at = ?, updated_at = ? WHERE id = ?",
        (body.status, now, now, withdrawal_id),
    )

    updated = query_one("SELECT * FROM referral_withdrawals WHERE id = ?", (withdrawal_id,))
    return updated
