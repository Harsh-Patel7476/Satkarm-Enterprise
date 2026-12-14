import os
import sys
import io
import csv
import json
import sqlite3
import hashlib
import secrets
from datetime import datetime, timedelta
from http.server import HTTPServer, SimpleHTTPRequestHandler
from urllib.parse import parse_qs, urlparse

try:
    import google_sheets_sync
except ImportError:
    google_sheets_sync = None

# Configuration
DB_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "satkarm.db")
PORT = 8000

def get_db():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn

def hash_password(password):
    return hashlib.sha256(password.encode('utf-8')).hexdigest()

def init_db():
    conn = get_db()
    cursor = conn.cursor()
    
    # Users Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            full_name TEXT NOT NULL,
            phone TEXT NOT NULL,
            role TEXT NOT NULL DEFAULT 'customer',
            address TEXT,
            pincode TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')

    # Orders Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            tracking_id TEXT UNIQUE NOT NULL,
            user_id INTEGER NOT NULL,
            customer_name TEXT NOT NULL,
            customer_phone TEXT NOT NULL,
            customer_email TEXT,
            pickup_address TEXT NOT NULL,
            pickup_pincode TEXT NOT NULL,
            delivery_address TEXT NOT NULL,
            delivery_pincode TEXT NOT NULL,
            service_type TEXT NOT NULL,
            is_international INTEGER DEFAULT 0,
            package_weight TEXT,
            package_contents TEXT,
            status TEXT NOT NULL DEFAULT 'Pending',
            payment_status TEXT DEFAULT 'Pending',
            estimated_delivery TEXT,
            special_notes TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    ''')

    # Order Tracking History Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS tracking_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_id INTEGER NOT NULL,
            status TEXT NOT NULL,
            location TEXT NOT NULL,
            description TEXT NOT NULL,
            timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (order_id) REFERENCES orders(id)
        )
    ''')

    # Sessions Table
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS sessions (
            token TEXT PRIMARY KEY,
            user_id INTEGER NOT NULL,
            expires_at DATETIME NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id)
        )
    ''')

    conn.commit()

    # Seed Admin User if not exists
    cursor.execute("SELECT id FROM users WHERE email = 'admin@satkarm.com'")
    admin = cursor.fetchone()
    if not admin:
        admin_pass = hash_password("admin123")
        cursor.execute('''
            INSERT INTO users (email, password_hash, full_name, phone, role, address, pincode)
            VALUES ('admin@satkarm.com', ?, 'Satkarm Admin', '9427272555', 'admin', 'Shop no.7, Meet Complex, Bhuj', '370001')
        ''', (admin_pass,))
        conn.commit()

    # Seed Demo Customer User if not exists
    cursor.execute("SELECT id FROM users WHERE email = 'customer@example.com'")
    cust = cursor.fetchone()
    if not cust:
        cust_pass = hash_password("customer123")
        cursor.execute('''
            INSERT INTO users (email, password_hash, full_name, phone, role, address, pincode)
            VALUES ('customer@example.com', ?, 'Ramesh Patel', '9876543210', 'customer', '12 Station Road, Bhuj', '370001')
        ''', (cust_pass,))
        conn.commit()
        cust_id = cursor.lastrowid
    else:
        cust_id = cust['id']

    # Check if orders exist; if empty, seed rich sample orders for realistic dashboard metrics
    cursor.execute("SELECT COUNT(*) as cnt FROM orders")
    order_count = cursor.fetchone()['cnt']
    if order_count == 0:
        sample_orders = [
            {
                "tracking_id": "SAT-2026-89101",
                "user_id": cust_id,
                "customer_name": "Ramesh Patel",
                "customer_phone": "9876543210",
                "customer_email": "customer@example.com",
                "pickup_address": "12 Station Road, Bhuj, Kutch",
                "pickup_pincode": "370001",
                "delivery_address": "45 MG Road, Ahmedabad, Gujarat",
                "delivery_pincode": "380001",
                "service_type": "Domestic Courier",
                "is_international": 0,
                "package_weight": "2.5 kg",
                "package_contents": "Textile Samples",
                "status": "In-Transit",
                "payment_status": "Paid",
                "estimated_delivery": "2026-10-05",
                "special_notes": "Handle with care",
                "created_at": (datetime.now() - timedelta(hours=4)).strftime("%Y-%m-%d %H:%M:%S")
            },
            {
                "tracking_id": "SAT-2026-89102",
                "user_id": cust_id,
                "customer_name": "Ramesh Patel",
                "customer_phone": "9876543210",
                "customer_email": "customer@example.com",
                "pickup_address": "12 Station Road, Bhuj, Kutch",
                "pickup_pincode": "370001",
                "delivery_address": "78 Baker Street, London, UK",
                "delivery_pincode": "NW1 6XE",
                "service_type": "International Shipping",
                "is_international": 1,
                "package_weight": "5.0 kg",
                "package_contents": "Handicrafts & Gifts",
                "status": "Processing",
                "payment_status": "Paid",
                "estimated_delivery": "2026-10-10",
                "special_notes": "Customs documentation attached",
                "created_at": (datetime.now() - timedelta(days=1)).strftime("%Y-%m-%d %H:%M:%S")
            },
            {
                "tracking_id": "SAT-2026-89103",
                "user_id": cust_id,
                "customer_name": "Priya Shah",
                "customer_phone": "9426001122",
                "customer_email": "priya.shah@gmail.com",
                "pickup_address": "Near Jubilee Ground, Bhuj",
                "pickup_pincode": "370001",
                "delivery_address": "Bandram Kurla Complex, Mumbai",
                "delivery_pincode": "400051",
                "service_type": "Doorstep Pickup",
                "is_international": 0,
                "package_weight": "1.2 kg",
                "package_contents": "Important Documents",
                "status": "Delivered",
                "payment_status": "Paid",
                "estimated_delivery": "2026-10-02",
                "special_notes": "Priority document",
                "created_at": (datetime.now() - timedelta(days=3)).strftime("%Y-%m-%d %H:%M:%S")
            },
            {
                "tracking_id": "SAT-2026-89104",
                "user_id": cust_id,
                "customer_name": "Karan Mehta",
                "customer_phone": "9825112233",
                "customer_email": "karan.mehta@yahoo.com",
                "pickup_address": "GIDC Gandhidham, Kutch",
                "pickup_pincode": "370201",
                "delivery_address": "Dubai Logistics City, UAE",
                "delivery_pincode": "00000",
                "service_type": "International Shipping",
                "is_international": 1,
                "package_weight": "15.0 kg",
                "package_contents": "Industrial Spare Parts",
                "status": "Pending",
                "payment_status": "Pending",
                "estimated_delivery": "2026-10-12",
                "special_notes": "Requires heavy cargo handling",
                "created_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
            }
        ]

        for item in sample_orders:
            cursor.execute('''
                INSERT INTO orders (
                    tracking_id, user_id, customer_name, customer_phone, customer_email,
                    pickup_address, pickup_pincode, delivery_address, delivery_pincode,
                    service_type, is_international, package_weight, package_contents,
                    status, payment_status, estimated_delivery, special_notes, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                item["tracking_id"], item["user_id"], item["customer_name"], item["customer_phone"],
                item["customer_email"], item["pickup_address"], item["pickup_pincode"],
                item["delivery_address"], item["delivery_pincode"], item["service_type"],
                item["is_international"], item["package_weight"], item["package_contents"],
                item["status"], item["payment_status"], item["estimated_delivery"],
                item["special_notes"], item["created_at"], item["created_at"]
            ))
            order_id = cursor.lastrowid

            # Add sample tracking history
            cursor.execute('''
                INSERT INTO tracking_history (order_id, status, location, description, timestamp)
                VALUES (?, ?, ?, ?, ?)
            ''', (
                order_id, item["status"], "Bhuj Hub",
                f"Order initialized in state {item['status']}", item["created_at"]
            ))

        conn.commit()

    conn.close()

class SatkarmRequestHandler(SimpleHTTPRequestHandler):

    def get_auth_user(self):
        auth_header = self.headers.get('Authorization', '')
        token = auth_header.replace('Bearer ', '').strip()
        if not token:
            return None
        
        conn = get_db()
        cursor = conn.cursor()
        cursor.execute('''
            SELECT u.id, u.email, u.full_name, u.phone, u.role, u.address, u.pincode
            FROM sessions s
            JOIN users u ON s.user_id = u.id
            WHERE s.token = ? AND s.expires_at > CURRENT_TIMESTAMP
        ''', (token,))
        user = cursor.fetchone()
        conn.close()
        return dict(user) if user else None

    def send_json(self, data, status=200):
        body = json.dumps(data).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self.send_response(200)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, Authorization')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS')
        self.end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        query = parse_qs(parsed.query)

        if path.startswith('/api/'):
            # API Endpoints
            if path == '/api/auth/me':
                user = self.get_auth_user()
                if not user:
                    return self.send_json({"error": "Unauthorized"}, 401)
                return self.send_json({"user": user})

            elif path == '/api/orders':
                user = self.get_auth_user()
                if not user:
                    return self.send_json({"error": "Unauthorized"}, 401)
                
                conn = get_db()
                cursor = conn.cursor()

                if user['role'] == 'admin':
                    # Filters for admin
                    status_filter = query.get('status', [None])[0]
                    date_from = query.get('date_from', [None])[0]
                    date_to = query.get('date_to', [None])[0]
                    search = query.get('search', [None])[0]

                    sql = "SELECT * FROM orders WHERE 1=1"
                    params = []

                    if status_filter and status_filter != 'All':
                        sql += " AND status = ?"
                        params.append(status_filter)
                    if date_from:
                        sql += " AND DATE(created_at) >= DATE(?)"
                        params.append(date_from)
                    if date_to:
                        sql += " AND DATE(created_at) <= DATE(?)"
                        params.append(date_to)
                    if search:
                        sql += " AND (tracking_id LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ? OR pickup_pincode LIKE ? OR delivery_pincode LIKE ?)"
                        s_term = f"%{search}%"
                        params.extend([s_term, s_term, s_term, s_term, s_term])

                    sql += " ORDER BY created_at DESC"
                    cursor.execute(sql, params)
                else:
                    # Customer only sees their orders
                    cursor.execute("SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC", (user['id'],))

                orders = [dict(row) for row in cursor.fetchall()]
                conn.close()
                return self.send_json({"orders": orders})

            elif path.startswith('/api/orders/track/'):
                tracking_id = path.split('/api/orders/track/')[-1].strip()
                conn = get_db()
                cursor = conn.cursor()
                cursor.execute("SELECT * FROM orders WHERE tracking_id = ?", (tracking_id,))
                order = cursor.fetchone()
                if not order:
                    conn.close()
                    return self.send_json({"error": "Tracking ID not found"}, 404)
                
                order_dict = dict(order)
                cursor.execute("SELECT * FROM tracking_history WHERE order_id = ? ORDER BY timestamp DESC", (order_dict['id'],))
                history = [dict(row) for row in cursor.fetchall()]
                order_dict['history'] = history
                conn.close()
                return self.send_json({"order": order_dict})

            elif path == '/api/analytics':
                user = self.get_auth_user()
                if not user or user['role'] != 'admin':
                    return self.send_json({"error": "Admin access required"}, 403)
                
                date_range = query.get('range', ['all'])[0]
                conn = get_db()
                cursor = conn.cursor()

                # Base date condition
                date_cond = ""
                if date_range == 'today':
                    date_cond = " WHERE DATE(created_at) = DATE('now')"
                elif date_range == '7d':
                    date_cond = " WHERE DATE(created_at) >= DATE('now', '-7 days')"
                elif date_range == '30d':
                    date_cond = " WHERE DATE(created_at) >= DATE('now', '-30 days')"
                elif date_range == 'month':
                    date_cond = " WHERE strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now')"
                elif date_range == 'year':
                    date_cond = " WHERE strftime('%Y', created_at) = strftime('%Y', 'now')"

                cursor.execute(f"SELECT COUNT(*) as count FROM orders{date_cond}")
                total_orders = cursor.fetchone()['count']

                cursor.execute("SELECT COUNT(*) as count FROM orders WHERE DATE(created_at) = DATE('now')")
                today_orders = cursor.fetchone()['count']

                cursor.execute("SELECT COUNT(*) as count FROM orders WHERE DATE(created_at) >= DATE('now', '-7 days')")
                week_orders = cursor.fetchone()['count']

                cursor.execute("SELECT COUNT(*) as count FROM orders WHERE strftime('%Y-%m', created_at) = strftime('%Y-%m', 'now')")
                month_orders = cursor.fetchone()['count']

                cursor.execute("SELECT COUNT(*) as count FROM orders WHERE strftime('%Y', created_at) = strftime('%Y', 'now')")
                year_orders = cursor.fetchone()['count']

                cursor.execute("SELECT COUNT(*) as count FROM orders WHERE status = 'Pending'")
                pending_orders = cursor.fetchone()['count']

                cursor.execute("SELECT COUNT(*) as count FROM orders WHERE status = 'In-Transit'")
                intransit_orders = cursor.fetchone()['count']

                cursor.execute("SELECT COUNT(*) as count FROM orders WHERE status = 'Delivered'")
                delivered_orders = cursor.fetchone()['count']

                cursor.execute("SELECT COUNT(*) as count FROM orders WHERE status = 'Cancelled'")
                cancelled_orders = cursor.fetchone()['count']

                # Domestic vs International
                cursor.execute(f"SELECT is_international, COUNT(*) as count FROM orders{date_cond} GROUP BY is_international")
                type_counts = { "domestic": 0, "international": 0 }
                for r in cursor.fetchall():
                    if r['is_international'] == 1:
                        type_counts["international"] = r['count']
                    else:
                        type_counts["domestic"] = r['count']

                # Location / Pincode aggregation
                cursor.execute(f"SELECT pickup_pincode, COUNT(*) as count FROM orders{date_cond} GROUP BY pickup_pincode ORDER BY count DESC LIMIT 5")
                top_pincodes = [dict(r) for r in cursor.fetchall()]

                # Daily count timeline for charts
                cursor.execute("SELECT DATE(created_at) as date, COUNT(*) as count FROM orders GROUP BY DATE(created_at) ORDER BY date ASC LIMIT 14")
                daily_trend = [dict(r) for r in cursor.fetchall()]

                conn.close()

                return self.send_json({
                    "overview": {
                        "total": total_orders,
                        "today": today_orders,
                        "week": week_orders,
                        "month": month_orders,
                        "year": year_orders,
                        "pending": pending_orders,
                        "in_transit": intransit_orders,
                        "delivered": delivered_orders,
                        "cancelled": cancelled_orders
                    },
                    "type_breakdown": type_counts,
                    "top_pincodes": top_pincodes,
                    "daily_trend": daily_trend
                })

            elif path in ('/api/export/excel', '/api/export/csv'):
                conn = get_db()
                rows = conn.execute("SELECT * FROM orders ORDER BY created_at DESC").fetchall()
                conn.close()

                buf = io.StringIO()
                buf.write('\ufeff')
                writer = csv.writer(buf)
                writer.writerow([
                    "Order ID", "Consignment No (AWB)", "Booking Date & Time",
                    "Customer Name", "Customer Phone", "Customer Email",
                    "Service Type", "Pickup Address", "Pickup Pincode",
                    "Delivery Destination", "Delivery Pincode", "Shipment Type",
                    "Package Weight", "Package Contents", "Tracking Status",
                    "Payment Status", "Estimated Delivery", "Special Notes", "Updated At"
                ])
                for r in rows:
                    writer.writerow([
                        r["id"], r["tracking_id"], r["created_at"],
                        r["customer_name"], r["customer_phone"], r["customer_email"] or "",
                        r["service_type"], r["pickup_address"], r["pickup_pincode"],
                        r["delivery_address"], r["delivery_pincode"],
                        "International" if r["is_international"] else "Domestic",
                        r["package_weight"] or "", r["package_contents"] or "",
                        r["status"], r["payment_status"] or "Pending",
                        r["estimated_delivery"] or "", r["special_notes"] or "",
                        r["updated_at"] or ""
                    ])
                content = buf.getvalue().encode('utf-8')

                self.send_response(200)
                self.send_header('Content-Type', 'text/csv; charset=utf-8')
                self.send_header('Content-Disposition', 'attachment; filename="Satkarm_Orders_Export.csv"')
                self.send_header('Content-Length', str(len(content)))
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(content)
                return

            elif path == '/api/export/customers':
                conn = get_db()
                rows = conn.execute("SELECT id, full_name, email, phone, role, address, pincode, created_at FROM users ORDER BY created_at DESC").fetchall()
                conn.close()

                buf = io.StringIO()
                buf.write('\ufeff')
                writer = csv.writer(buf)
                writer.writerow(["ID", "Full Name", "Email", "Phone", "Role", "Address", "Pincode", "Registered At"])
                for r in rows:
                    writer.writerow([r["id"], r["full_name"], r["email"], r["phone"], r["role"], r["address"] or "", r["pincode"] or "", r["created_at"]])
                content = buf.getvalue().encode('utf-8')

                self.send_response(200)
                self.send_header('Content-Type', 'text/csv; charset=utf-8')
                self.send_header('Content-Disposition', 'attachment; filename="Satkarm_Customers_Export.csv"')
                self.send_header('Content-Length', str(len(content)))
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(content)
                return

            elif path == '/api/config/sheets':
                cfg = google_sheets_sync.load_sheets_config() if google_sheets_sync else {
                    "webhook_url": "",
                    "sheet_view_url": "https://docs.google.com/spreadsheets"
                }
                return self.send_json(cfg)

            else:
                return self.send_json({"error": "Endpoint not found"}, 404)

        # Serve Static Files
        return super().do_GET()

    def do_POST(self):
        parsed = urlparse(self.path)
        path = parsed.path
        content_len = int(self.headers.get('Content-Length', 0))
        post_body = self.rfile.read(content_len).decode('utf-8')
        try:
            data = json.loads(post_body) if post_body else {}
        except Exception:
            data = {}

        if path == '/api/auth/register':
            email = data.get('email', '').strip().lower()
            password = data.get('password', '').strip()
            full_name = data.get('full_name', '').strip()
            phone = data.get('phone', '').strip()
            address = data.get('address', '').strip()
            pincode = data.get('pincode', '').strip()
            # SECURITY: Public registrations are strictly ALWAYS assigned 'customer' role.
            # Admin role can NEVER be created through public registration.
            role = 'customer'

            if not email or not password or not full_name or not phone:
                return self.send_json({"error": "Missing required fields (email, password, full_name, phone)"}, 400)

            conn = get_db()
            cursor = conn.cursor()

            cursor.execute("SELECT id FROM users WHERE email = ?", (email,))
            if cursor.fetchone():
                conn.close()
                return self.send_json({"error": "Email is already registered"}, 400)

            pwd_hash = hash_password(password)
            cursor.execute('''
                INSERT INTO users (email, password_hash, full_name, phone, role, address, pincode)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ''', (email, pwd_hash, full_name, phone, role, address, pincode))

            user_id = cursor.lastrowid
            token = secrets.token_hex(32)
            expires_at = (datetime.now() + timedelta(days=7)).strftime("%Y-%m-%d %H:%M:%S")

            cursor.execute("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)", (token, user_id, expires_at))
            conn.commit()

            user_info = {
                "id": user_id,
                "email": email,
                "full_name": full_name,
                "phone": phone,
                "role": role,
                "address": address,
                "pincode": pincode
            }
            conn.close()

            return self.send_json({
                "message": "User registered successfully",
                "token": token,
                "user": user_info
            }, 201)

        elif path == '/api/auth/login':
            email = data.get('email', '').strip().lower()
            password = data.get('password', '').strip()

            if not email or not password:
                return self.send_json({"error": "Please provide email and password"}, 400)

            conn = get_db()
            cursor = conn.cursor()
            pwd_hash = hash_password(password)

            cursor.execute("SELECT * FROM users WHERE email = ? AND password_hash = ?", (email, pwd_hash))
            user = cursor.fetchone()

            if not user:
                conn.close()
                return self.send_json({"error": "Invalid email or password"}, 401)

            user_dict = dict(user)
            token = secrets.token_hex(32)
            expires_at = (datetime.now() + timedelta(days=7)).strftime("%Y-%m-%d %H:%M:%S")

            cursor.execute("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)", (token, user_dict['id'], expires_at))
            conn.commit()
            conn.close()

            del user_dict['password_hash']

            return self.send_json({
                "message": "Login successful",
                "token": token,
                "user": user_dict
            })

        elif path == '/api/auth/logout':
            auth_header = self.headers.get('Authorization', '')
            token = auth_header.replace('Bearer ', '').strip()
            if token:
                conn = get_db()
                cursor = conn.cursor()
                cursor.execute("DELETE FROM sessions WHERE token = ?", (token,))
                conn.commit()
                conn.close()
            return self.send_json({"message": "Logged out successfully"})

        elif path == '/api/orders':
            user = self.get_auth_user()
            conn = get_db()
            cursor = conn.cursor()

            if user:
                user_id = user['id']
            else:
                # Allow guest customers to submit quotes and orders
                cursor.execute("SELECT id FROM users WHERE email = 'guest@satkarm.com'")
                guest = cursor.fetchone()
                if not guest:
                    guest_pass = hash_password("guest123")
                    cursor.execute('''
                        INSERT INTO users (email, password_hash, full_name, phone, role, address, pincode)
                        VALUES ('guest@satkarm.com', ?, 'Website Guest Visitor', '9427272555', 'customer', 'Bhuj, Kutch', '370001')
                    ''', (guest_pass,))
                    conn.commit()
                    user_id = cursor.lastrowid
                else:
                    user_id = guest['id']

            tracking_id = f"SAT-{datetime.now().strftime('%Y')}-{secrets.randbelow(89999) + 10000}"
            customer_name = data.get('customer_name') or (user['full_name'] if user else 'Customer')
            customer_phone = data.get('customer_phone') or (user['phone'] if user else '0000000000')
            customer_email = data.get('customer_email') or (user['email'] if user else '')

            pickup_address = data.get('pickup_address', '').strip()
            pickup_pincode = data.get('pickup_pincode', '').strip()
            delivery_address = data.get('delivery_address', '').strip()
            delivery_pincode = data.get('delivery_pincode', '').strip()
            service_type = data.get('service_type', 'Domestic Courier').strip()
            is_intl = 1 if 'international' in service_type.lower() or data.get('is_international') else 0
            package_weight = data.get('package_weight', 'Not specified').strip()
            package_contents = data.get('package_contents', 'General Parcel').strip()
            special_notes = data.get('special_notes', '').strip()

            if not pickup_address or not delivery_address or not pickup_pincode or not delivery_pincode:
                conn.close()
                return self.send_json({"error": "Please provide pickup and delivery addresses and pincodes"}, 400)

            cursor.execute('''
                INSERT INTO orders (
                    tracking_id, user_id, customer_name, customer_phone, customer_email,
                    pickup_address, pickup_pincode, delivery_address, delivery_pincode,
                    service_type, is_international, package_weight, package_contents,
                    status, payment_status, estimated_delivery, special_notes
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', 'Pending', ?, ?)
            ''', (
                tracking_id, user_id, customer_name, customer_phone, customer_email,
                pickup_address, pickup_pincode, delivery_address, delivery_pincode,
                service_type, is_intl, package_weight, package_contents,
                (datetime.now() + timedelta(days=3)).strftime("%Y-%m-%d"), special_notes
            ))

            order_id = cursor.lastrowid

            cursor.execute('''
                INSERT INTO tracking_history (order_id, status, location, description)
                VALUES (?, 'Pending', 'Origin Hub - Bhuj', 'Shipment order booked and logged in system')
            ''', (order_id,))

            conn.commit()

            cursor.execute("SELECT * FROM orders WHERE id = ?", (order_id,))
            new_order = dict(cursor.fetchone())

            # Real-time Cloud Synchronization to Google Sheets
            if google_sheets_sync:
                try:
                    google_sheets_sync.send_order_async(new_order)
                except Exception as e:
                    print(f"[Google Sheets Order Dispatch Error]: {e}")

            conn.close()

            return self.send_json({"message": "Order created successfully", "order": new_order}, 201)

        elif path.startswith('/api/orders/update/'):
            user = self.get_auth_user()
            if not user or user['role'] != 'admin':
                return self.send_json({"error": "Admin access required"}, 403)

            order_id = path.split('/api/orders/update/')[-1].strip()
            new_status = data.get('status')
            new_payment = data.get('payment_status')
            location = data.get('location', 'Satkarm Central Hub')
            notes = data.get('notes', f'Status updated to {new_status}')

            conn = get_db()
            cursor = conn.cursor()

            cursor.execute("SELECT * FROM orders WHERE id = ?", (order_id,))
            order = cursor.fetchone()
            if not order:
                conn.close()
                return self.send_json({"error": "Order not found"}, 404)

            sql = "UPDATE orders SET updated_at = CURRENT_TIMESTAMP"
            params = []
            if new_status:
                sql += ", status = ?"
                params.append(new_status)
            if new_payment:
                sql += ", payment_status = ?"
                params.append(new_payment)
            
            sql += " WHERE id = ?"
            params.append(order_id)

            cursor.execute(sql, params)

            if new_status:
                cursor.execute('''
                    INSERT INTO tracking_history (order_id, status, location, description)
                    VALUES (?, ?, ?, ?)
                ''', (order_id, new_status, location, notes))

            conn.commit()

            cursor.execute("SELECT * FROM orders WHERE id = ?", (order_id,))
            updated_order = dict(cursor.fetchone())

            # Real-time Cloud Synchronization to Google Sheets
            if google_sheets_sync:
                try:
                    google_sheets_sync.send_order_async(updated_order)
                except Exception as e:
                    print(f"[Google Sheets Status Dispatch Error]: {e}")

            conn.close()

            return self.send_json({"message": "Order updated successfully", "order": updated_order})

        elif path == '/api/config/sheets':
            webhook_url = data.get('webhook_url', '').strip()
            sheet_view_url = data.get('sheet_view_url', '').strip()
            if google_sheets_sync:
                google_sheets_sync.save_sheets_config(webhook_url, sheet_view_url)
            return self.send_json({"message": "Google Sheets settings saved successfully"})

        else:
            return self.send_json({"error": "Endpoint not found"}, 404)

def run():
    init_db()
    server_address = ('', PORT)
    httpd = HTTPServer(server_address, SatkarmRequestHandler)
    print(f"Satkarm Enterprise Backend Server running on http://localhost:{PORT}")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server.")
        httpd.server_close()

if __name__ == '__main__':
    run()
