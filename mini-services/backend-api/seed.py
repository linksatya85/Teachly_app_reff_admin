"""
Seed script for the referral admin backend (MySQL version).
Populates: admins, users, referral_schools, referral_plans, referral_subscriptions, referral_withdrawals.
Run: cd mini-services/backend-api && python seed.py
"""
import json
import hashlib
import random
import secrets
import string
import time
from datetime import datetime, timezone, timedelta
from urllib.parse import unquote

import pymysql
import pymysql.cursors


def _parse_mysql_url(url):
    url = url.replace("mysql+pymysql://", "")
    auth, rest = url.split("@", 1)
    user, password = auth.split(":", 1)
    password = unquote(password)
    host_port, dbname = rest.split("/", 1)
    dbname = dbname.split("?")[0]
    if ":" in host_port:
        host, port = host_port.split(":", 1)
        port = int(port)
    else:
        host = host_port
        port = 3306
    return {"host": host, "port": port, "user": user, "password": password, "database": dbname, "charset": "utf8mb4", "cursorclass": pymysql.cursors.DictCursor}


import os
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

DB_CONFIG = _parse_mysql_url(DATABASE_URL)


def get_conn():
    return pymysql.connect(**DB_CONFIG)


def now_iso():
    return datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S")


def hash_password(password):
    return hashlib.sha256(password.encode()).hexdigest()


def days_ago_iso(days):
    return (datetime.now(timezone.utc) - timedelta(days=days)).strftime("%Y-%m-%d %H:%M:%S")


INDIAN_FIRST_NAMES = [
    "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Krishna",
    "Ishaan", "Shaurya", "Ananya", "Diya", "Myra", "Sara", "Aadhya", "Isha",
    "Kiara", "Riya", "Priya", "Kavya", "Rahul", "Rohan", "Amit", "Neha",
    "Pooja", "Sneha", "Nikhil", "Varun", "Karthik", "Suresh", "Lakshmi", "Deepa",
    "Harsh", "Manish", "Swati", "Ritu", "Sanjay", "Meena", "Vikram", "Pallavi",
    "Pranav", "Tanvi", "Atharv", "Advik", "Kabir", "Zara", "Inaya", "Anika",
    "Tanya", "Divya", "Shreya", "Pankaj", "Gaurav", "Rashmi", "Anil", "Sunita",
    "Rajesh", "Kamal", "Nandini", "Ravindra",
]

INDIAN_LAST_NAMES = [
    "Sharma", "Patel", "Singh", "Kumar", "Gupta", "Verma", "Rao", "Reddy",
    "Joshi", "Nair", "Menon", "Iyer", "Pillai", "Chopra", "Malhotra", "Bhatia",
    "Kapoor", "Mehta", "Shah", "Desai", "Patil", "Jadhav", "Kulkarni", "Bhosle",
    "Mishra", "Tripathi", "Agarwal", "Bansal", "Goyal", "Mittal", "Saxena", "Dutta",
]

EMAIL_DOMAINS = ["gmail.com", "yahoo.com", "outlook.com", "rediffmail.com"]

PLANS = [
    {"name": "Basic", "description": "Perfect for getting started with essential features", "price": 499, "duration": 1,
     "features": json.dumps(["Access to all basic courses", "Weekly practice tests", "Email support", "Progress tracking"]), "popularity": 10},
    {"name": "Standard", "description": "Most popular plan with advanced features", "price": 999, "duration": 3,
     "features": json.dumps(["All Basic features", "Daily practice tests", "Live doubt clearing sessions", "Performance analytics", "Mock exams"]), "popularity": 25},
    {"name": "Premium", "description": "For serious learners who want the best", "price": 1999, "duration": 6,
     "features": json.dumps(["All Standard features", "1-on-1 mentoring sessions", "Priority support", "Advanced analytics", "Certificate on completion", "Downloadable resources"]), "popularity": 15},
    {"name": "Annual Pass", "description": "Best value - full year access to everything", "price": 9999, "duration": 12,
     "features": json.dumps(["All Premium features", "Unlimited mentoring", "Career counseling", "Internship assistance", "Community access", "Early access to new courses"]), "popularity": 5},
]

SCHOOLS = [
    {"first_name": "Delhi Public Academy", "email": "admin@dpa.edu", "password": "admin123", "referral_code": "DPA2024",
     "mobile_no": "+91-9876543210", "commission_below": 15.0, "commission_above": 25.0, "user_threshold": 5000,
     "bank_name": "State Bank of India", "bank_account": "382567489234", "bank_ifsc": "SBIN0001234", "upi_id": "dpa.academy@sbi", "user_count": 23},
    {"first_name": "Mumbai Elite School", "email": "admin@mes.edu", "password": "admin123", "referral_code": "MES2024",
     "mobile_no": "+91-9876543211", "commission_below": 12.0, "commission_above": 22.0, "user_threshold": 5000,
     "bank_name": "HDFC Bank", "bank_account": "501004567890", "bank_ifsc": "HDFC0002345", "upi_id": "mes.elite@hdfcbank", "user_count": 15},
    {"first_name": "Bangalore International Academy", "email": "admin@bia.edu", "password": "admin123", "referral_code": "BIA2024",
     "mobile_no": "+91-9876543212", "commission_below": 10.0, "commission_above": 20.0, "user_threshold": 3000,
     "bank_name": "ICICI Bank", "bank_account": "098765432178", "bank_ifsc": "ICIC0003456", "upi_id": "bia.international@icici", "user_count": 12},
    {"first_name": "Chennai Public School", "email": "admin@cps.edu", "password": "admin123", "referral_code": "CPS2024",
     "mobile_no": "+91-9876543213", "commission_below": 14.0, "commission_above": 24.0, "user_threshold": 4000,
     "bank_name": "Punjab National Bank", "bank_account": "678901234567", "bank_ifsc": "PUNB0004567", "upi_id": "cps.public@pnb", "user_count": 6},
    {"first_name": "Hyderabad Grammar School", "email": "admin@hgs.edu", "password": "admin123", "referral_code": "HGS2024",
     "mobile_no": "+91-9876543214", "commission_below": 11.0, "commission_above": 21.0, "user_threshold": 5000,
     "bank_name": "Bank of Baroda", "bank_account": "234567890123", "bank_ifsc": "BARB0567890", "upi_id": "hgs.grammar@baroda", "user_count": 5},
]


def seed():
    print("Connecting to MySQL...")
    conn = get_conn()
    cursor = conn.cursor()

    print("Clearing existing referral data...")
    cursor.execute("SET FOREIGN_KEY_CHECKS = 0")
    for tbl in ["referral_withdrawals", "referral_subscriptions", "referral_sessions", "referral_schools", "referral_plans"]:
        cursor.execute(f"TRUNCATE TABLE {tbl}")
    cursor.execute("SET FOREIGN_KEY_CHECKS = 1")
    conn.commit()
    print("Cleared referral tables.")

    now = now_iso()

    # ---- Insert Super Admin into admins table ----
    print("Inserting super admin into admins table...")
    cursor.execute(
        """INSERT INTO admins (admin_id, full_name, email, password, mobile_no, login_status,
           otp_status, role, account_status, two_factor, created_at, updated_at)
           VALUES (%s, %s, %s, %s, %s, 'logout', 'pending', 'super_admin', 'active', 'disable', %s, %s)""",
        ("SA001", "Super Admin", "super@school.com", hash_password("super123"), "+91-9999999999", now, now),
    )
    conn.commit()
    print("  Inserted super admin (super@school.com / super123)")

    # ---- Insert Referral Plans ----
    print("Inserting referral plans...")
    plan_ids = []
    for plan in PLANS:
        cursor.execute(
            """INSERT INTO referral_plans (name, description, price, duration, features, is_active, popularity, created_at)
               VALUES (%s, %s, %s, %s, %s, 1, %s, %s)""",
            (plan["name"], plan["description"], plan["price"], plan["duration"],
             plan["features"], plan["popularity"], now),
        )
        plan_ids.append(cursor.lastrowid)
    conn.commit()
    print(f"  Inserted {len(PLANS)} plans.")

    # ---- Insert School Admins into users table + referral_schools ----
    print("Inserting school admins...")
    # Get next user id
    cursor.execute("SELECT MAX(id) as max_id FROM users")
    row = cursor.fetchone()
    next_user_id = (row["max_id"] or 0) + 1

    school_user_ids = []
    for school in SCHOOLS:
        user_id = next_user_id
        next_user_id += 1
        school_user_ids.append(user_id)

        student_id = f"SCH{user_id}"
        cursor.execute(
            """INSERT INTO users (id, student_id, first_name, email, hashed_password, mobile_no,
               institution_name, login_status, otp_status, email_status, profile_status, account_status, created_at)
               VALUES (%s, %s, %s, %s, %s, %s, %s, 'logout', 'pending', 'pending', 'pending', 'active', %s)""",
            (user_id, student_id, school["first_name"], school["email"],
             hash_password(school["password"]), school["mobile_no"], school["first_name"], now),
        )

        cursor.execute(
            """INSERT INTO referral_schools (user_id, school_name, referral_code, commission_below,
               commission_above, user_threshold, bank_name, bank_account, bank_ifsc, upi_id, is_active, created_at, updated_at)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 1, %s, %s)""",
            (user_id, school["first_name"], school["referral_code"], school["commission_below"],
             school["commission_above"], school["user_threshold"], school["bank_name"],
             school["bank_account"], school["bank_ifsc"], school["upi_id"], now, now),
        )
    conn.commit()
    print(f"  Inserted {len(SCHOOLS)} school admins into users + referral_schools.")

    # ---- Insert Students into users table + referral_subscriptions ----
    print("Inserting students and subscriptions...")
    all_subscriptions = []
    student_index = 0

    for si, school in enumerate(SCHOOLS):
        for _ in range(school["user_count"]):
            first = random.choice(INDIAN_FIRST_NAMES)
            last = random.choice(INDIAN_LAST_NAMES)
            email = f"{first.lower()}{last.lower()}{random.randint(10, 9999)}@{random.choice(EMAIL_DOMAINS)}"
            phone = f"+91-{random.randint(7000000000, 9999999999)}"

            # Check email uniqueness
            cursor.execute("SELECT id FROM users WHERE email = %s", (email,))
            while cursor.fetchone():
                email = f"{first.lower()}{last.lower()}{random.randint(10, 9999)}@{random.choice(EMAIL_DOMAINS)}"
                cursor.execute("SELECT id FROM users WHERE email = %s", (email,))

            user_id = next_user_id
            next_user_id += 1
            student_id = f"STU{user_id}"

            plan_idx = random.choices([0, 1, 2, 3], weights=[30, 35, 25, 10])[0]
            plan = PLANS[plan_idx]
            plan_id = plan_ids[plan_idx]

            days_back = random.randint(1, 180)
            start_dt = datetime.now(timezone.utc) - timedelta(days=days_back)
            start_str = start_dt.strftime("%Y-%m-%d %H:%M:%S")
            end_dt = start_dt + timedelta(days=plan["duration"] * 30)
            end_str = end_dt.strftime("%Y-%m-%d %H:%M:%S")

            is_expired = random.randint(1, 7) == 1
            status = "EXPIRED" if is_expired else "ACTIVE"

            cursor.execute(
                """INSERT INTO users (id, student_id, first_name, last_name, email, hashed_password, mobile_no,
                   login_status, otp_status, email_status, profile_status, account_status, created_at)
                   VALUES (%s, %s, %s, %s, %s, %s, %s, 'logout', 'pending', 'pending', 'pending', 'active', %s)""",
                (user_id, student_id, first, last, email, hash_password(f"pass{student_index + 100}"),
                 phone, start_str),
            )

            all_subscriptions.append({
                "user_id": user_id, "plan_id": plan_id,
                "referral_code": school["referral_code"],
                "amount": plan["price"], "status": status,
                "start_date": start_str, "end_date": end_str, "created_at": start_str,
            })
            student_index += 1

    conn.commit()

    for sub in all_subscriptions:
        cursor.execute(
            """INSERT INTO referral_subscriptions (user_id, plan_id, referral_code, amount, status, start_date, end_date, created_at)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s)""",
            (sub["user_id"], sub["plan_id"], sub["referral_code"], sub["amount"],
             sub["status"], sub["start_date"], sub["end_date"], sub["created_at"]),
        )
    conn.commit()
    print(f"  Inserted {student_index} students with {len(all_subscriptions)} subscriptions.")

    # ---- Insert Withdrawal Requests ----
    print("Inserting withdrawal requests...")
    withdrawals_data = [
        {"school_idx": 0, "amount": 3500, "method": "BANK_TRANSFER", "status": "PENDING", "days_ago": 2},
        {"school_idx": 0, "amount": 5000, "method": "BANK_TRANSFER", "status": "COMPLETED", "days_ago": 15},
        {"school_idx": 1, "amount": 2800, "method": "UPI", "status": "PENDING", "days_ago": 5},
        {"school_idx": 1, "amount": 4000, "method": "BANK_TRANSFER", "status": "COMPLETED", "days_ago": 30},
        {"school_idx": 2, "amount": 1500, "method": "UPI", "status": "PENDING", "days_ago": 1},
        {"school_idx": 3, "amount": 2200, "method": "BANK_TRANSFER", "status": "COMPLETED", "days_ago": 20},
    ]

    for wd in withdrawals_data:
        created = days_ago_iso(wd["days_ago"])
        processed = None
        if wd["status"] == "COMPLETED":
            processed = days_ago_iso(wd["days_ago"] - 2) if wd["days_ago"] > 2 else created

        cursor.execute(
            """INSERT INTO referral_withdrawals (user_id, amount, method, status, note, processed_at, created_at, updated_at)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s)""",
            (school_user_ids[wd["school_idx"]], wd["amount"], wd["method"], wd["status"],
             f"Withdrawal request from {SCHOOLS[wd['school_idx']]['first_name']}",
             processed, created, created),
        )
    conn.commit()
    print(f"  Inserted {len(withdrawals_data)} withdrawal requests.")

    # ---- Verify ----
    print("\n--- Verification ---")
    for tbl in ["admins", "users", "referral_schools", "referral_plans", "referral_subscriptions", "referral_withdrawals", "referral_sessions"]:
        cursor.execute(f"SELECT COUNT(*) as cnt FROM {tbl}")
        count = cursor.fetchone()["cnt"]
        print(f"  {tbl}: {count}")

    cursor.execute("SELECT email, role FROM admins WHERE email = 'super@school.com'")
    sa = cursor.fetchone()
    print(f"\n  Super Admin: {sa['email']} / role={sa['role']}")

    cursor.execute("SELECT school_name, referral_code, is_active, user_threshold FROM referral_schools")
    schools = cursor.fetchall()
    for s in schools:
        print(f"  School: {s['school_name']} | code={s['referral_code']} | active={s['is_active']} | threshold={s['user_threshold']}")

    cursor.close()
    conn.close()
    print("\nSeed complete!")


if __name__ == "__main__":
    seed()
