"""
=============================================================================
SATKARM ENTERPRISE - GOOGLE SHEETS REAL-TIME CLOUD SYNCHRONIZATION
=============================================================================
Automatically dispatches every new customer inquiry, order booking, and
status update from the website and backend directly into your Google Sheet.

The owner can keep the Google Sheet open in their browser or mobile app
and see new customer inputs appear live in real time.
=============================================================================
"""

import os
import sys
import json
import sqlite3
import threading
import urllib.request
import urllib.parse
from datetime import datetime

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_FILE = os.path.join(BASE_DIR, "satkarm.db")
CONFIG_FILE = os.path.join(BASE_DIR, "js", "config.js")
SHEETS_CONFIG_FILE = os.path.join(BASE_DIR, "google_sheets_config.json")


def load_sheets_config():
    """Loads the Google Sheets webhook and view URLs from config file or config.js."""
    cfg = {
        "webhook_url": "",
        "sheet_view_url": "https://docs.google.com/spreadsheets"
    }

    # 1. Check dedicated JSON config first
    if os.path.exists(SHEETS_CONFIG_FILE):
        try:
            with open(SHEETS_CONFIG_FILE, "r", encoding="utf-8") as f:
                saved = json.load(f)
                cfg.update(saved)
        except Exception as e:
            print(f"[Google Sheets Config Warning] {e}")

    # 2. Check config.js fallback
    if not cfg["webhook_url"] and os.path.exists(CONFIG_FILE):
        try:
            with open(CONFIG_FILE, "r", encoding="utf-8") as f:
                text = f.read()
                for line in text.splitlines():
                    if "googleSheetWebhookUrl" in line and ":" in line:
                        parts = line.split(":", 1)[1].strip().strip('",; ')
                        if parts.startswith("http"):
                            cfg["webhook_url"] = parts
                    elif "googleSheetViewUrl" in line and ":" in line:
                        parts = line.split(":", 1)[1].strip().strip('",; ')
                        if parts.startswith("http"):
                            cfg["sheet_view_url"] = parts
        except Exception:
            pass

    return cfg


def save_sheets_config(webhook_url, sheet_view_url=None):
    """Saves the Google Sheets webhook configuration so it persists."""
    cfg = load_sheets_config()
    if webhook_url is not None:
        cfg["webhook_url"] = webhook_url.strip()
    if sheet_view_url is not None:
        cfg["sheet_view_url"] = sheet_view_url.strip()

    try:
        with open(SHEETS_CONFIG_FILE, "w", encoding="utf-8") as f:
            json.dump(cfg, f, indent=2)
        return True
    except Exception as e:
        print(f"[Error saving Google Sheets config]: {e}")
        return False


def format_order_for_sheet(order_dict):
    """Transforms database order dictionary into standardized Google Sheet payload."""
    return {
        "tracking_id": order_dict.get("tracking_id", ""),
        "customer_name": order_dict.get("customer_name", ""),
        "customer_phone": str(order_dict.get("customer_phone", "")),
        "customer_email": order_dict.get("customer_email", ""),
        "service_type": order_dict.get("service_type", "Domestic Courier"),
        "pickup_address": order_dict.get("pickup_address", ""),
        "pickup_pincode": str(order_dict.get("pickup_pincode", "")),
        "delivery_address": order_dict.get("delivery_address", ""),
        "delivery_pincode": str(order_dict.get("delivery_pincode", "")),
        "is_international": bool(order_dict.get("is_international", 0)),
        "package_weight": order_dict.get("package_weight", "Not specified"),
        "package_contents": order_dict.get("package_contents", "General Parcel"),
        "status": order_dict.get("status", "Pending"),
        "payment_status": order_dict.get("payment_status", "Pending"),
        "estimated_delivery": order_dict.get("estimated_delivery", ""),
        "special_notes": order_dict.get("special_notes", ""),
        "created_at": order_dict.get("created_at", datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
    }


def send_to_google_sheet(payload, webhook_url=None):
    """
    Sends a single row payload to the Google Apps Script Web App endpoint.
    Follows redirects as Google Apps Script endpoints respond with 302 Found.
    """
    target_url = webhook_url or load_sheets_config().get("webhook_url")
    if not target_url:
        return {
            "success": False,
            "error": "Google Sheets Webhook URL not configured yet. Set it in config.js or google_sheets_config.json."
        }

    try:
        data_bytes = json.dumps(payload).encode("utf-8")
        req = urllib.request.Request(
            target_url,
            data=data_bytes,
            headers={"Content-Type": "application/json"}
        )

        with urllib.request.urlopen(req, timeout=12) as response:
            resp_body = response.read().decode("utf-8")
            return {
                "success": True,
                "status_code": response.status,
                "response": resp_body
            }
    except Exception as e:
        return {
            "success": False,
            "error": str(e)
        }


def send_order_async(order_dict, webhook_url=None):
    """
    Dispatches order sync in a non-blocking background thread
    so API response to website visitor is instantaneous (<5ms).
    """
    payload = format_order_for_sheet(order_dict)

    def _worker():
        res = send_to_google_sheet(payload, webhook_url)
        if res.get("success"):
            print(f"[Google Sheets Sync] Successfully sent order {payload.get('tracking_id')} to Google Sheet!")
        else:
            print(f"[Google Sheets Sync Note] {res.get('error')}")

    thread = threading.Thread(target=_worker, daemon=True)
    thread.start()
    return thread


def sync_all_database_orders_to_google_sheets(webhook_url=None):
    """
    Reads all existing consignments from satkarm.db and uploads them to the Google Sheet.
    Useful for initial setup and bulk migration.
    """
    target_url = webhook_url or load_sheets_config().get("webhook_url")
    if not target_url:
        return {
            "success": False,
            "error": "Google Sheets Webhook URL is not configured. Run setup first."
        }

    if not os.path.exists(DB_FILE):
        return {"success": False, "error": f"Database file not found: {DB_FILE}"}

    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM orders ORDER BY id ASC")
    rows = [dict(r) for r in cursor.fetchall()]
    conn.close()

    sent_count = 0
    errors = []

    print(f"Starting bulk sync of {len(rows)} orders to Google Sheets...")
    for order in rows:
        payload = format_order_for_sheet(order)
        res = send_to_google_sheet(payload, target_url)
        if res.get("success"):
            sent_count += 1
            print(f" [OK] Synced {payload['tracking_id']} ({payload['customer_name']})")
        else:
            errors.append(f"{payload['tracking_id']}: {res.get('error')}")
            print(f" [ERR] Failed {payload['tracking_id']}: {res.get('error')}")

    return {
        "success": sent_count > 0 or len(rows) == 0,
        "total_orders": len(rows),
        "synced": sent_count,
        "errors": errors
    }


if __name__ == "__main__":
    print("=" * 65)
    print("  SATKARM ENTERPRISE - GOOGLE SHEETS LIVE SYNC ENGINE")
    print("=" * 65)

    config = load_sheets_config()
    url = config.get("webhook_url")

    if not url:
        print("\n[!] Google Sheet Webhook URL is currently not set.")
        print("To configure, follow the steps in GOOGLE_SHEETS_SETUP.md:")
        print("1. Create your Google Sheet at https://sheets.new")
        print("2. Paste the provided Apps Script and deploy as Web App.")
        print("3. Enter your Web App URL in config.js or run:")
        print('   python -c "import google_sheets_sync; google_sheets_sync.save_sheets_config(\'YOUR_URL_HERE\')"\n')
        sys.exit(0)

    print(f"Configured Google Sheets Webhook: {url}")
    print(f"Google Sheet View Link: {config.get('sheet_view_url')}\n")

    # If --sync-all flag is passed
    if "--all" in sys.argv:
        res = sync_all_database_orders_to_google_sheets(url)
        print(f"\nBulk Sync Completed: {res.get('synced')} / {res.get('total_orders')} orders uploaded.")
    else:
        # Send a test ping
        test_payload = {
            "tracking_id": "TEST-PING-001",
            "customer_name": "Test Connection Ping",
            "customer_phone": "9427272555",
            "customer_email": "admin@satkarm.com",
            "service_type": "Live Webhook Test",
            "pickup_address": "Shop 7 Meet Complex, Bhuj",
            "pickup_pincode": "370001",
            "delivery_address": "Google Cloud",
            "delivery_pincode": "000000",
            "package_weight": "1.0 kg",
            "package_contents": "Connection Test",
            "status": "In-Transit",
            "special_notes": "Google Sheets live sync verification test"
        }
        print("Sending test order to Google Sheets...")
        res = send_to_google_sheet(test_payload, url)
        if res.get("success"):
            print(" [OK] Success! Test order appeared in your Google Sheet!")
        else:
            print(f" [!] Error sending to Google Sheet: {res.get('error')}")

