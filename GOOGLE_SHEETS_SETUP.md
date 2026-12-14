# 🟢 Google Sheets Real-Time Sync Setup Guide

This guide allows you to connect **Satkarm Enterprise** directly to your **Google Sheet** so that **every customer inquiry, doorstep pickup booking, order input, and status update automatically saves and appears in your Google Sheet in real time**!

You can keep this Google Sheet open on your phone or in your browser 24/7 to see all business activities as they happen.

---

## ⚡ Quick 3-Step Setup (Takes Under 60 Seconds)

### Step 1: Create Your Google Sheet
1. Open your browser and go to: **[https://sheets.new](https://sheets.new)**
2. Name the spreadsheet: **`Satkarm Orders Master`** (at top left).

---

### Step 2: Add the Google Apps Script
1. In the Google Sheets top menu, click **Extensions** > **Apps Script**.
2. Delete any default code in the editor (`function myFunction() { ... }`).
3. Copy and paste the complete script below into the code editor:

```javascript
/**
 * SATKARM ENTERPRISE - LIVE ORDER & INQUIRY WEBHOOK RECEIVER
 * Receives live submissions from the website and appends them to Google Sheets.
 */
function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.tryLock(10000);

  try {
    var doc = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = doc.getActiveSheet();

    // Setup headers on the very first row if the sheet is fresh
    if (sheet.getLastRow() === 0) {
      var headers = [
        'Timestamp (IST)',
        'Consignment / Tracking ID',
        'Customer Name',
        'Customer Phone',
        'Customer Email',
        'Service Type',
        'Pickup Address',
        'Pickup Pincode',
        'Delivery Destination',
        'Delivery Pincode',
        'Domestic / International',
        'Package Weight',
        'Package Contents',
        'Tracking Status',
        'Payment Status',
        'Estimated Delivery',
        'Special Customer Notes'
      ];
      sheet.appendRow(headers);
      
      // Professional Styling: Satkarm Deep Navy Header (#022247), White bold text
      var headerRange = sheet.getRange(1, 1, 1, headers.length);
      headerRange.setBackground('#022247');
      headerRange.setFontColor('#FFFFFF');
      headerRange.setFontWeight('bold');
      headerRange.setHorizontalAlignment('center');
      sheet.setFrozenRows(1);
    }

    // Parse incoming JSON data
    var data = {};
    if (e && e.postData && e.postData.contents) {
      try {
        data = JSON.parse(e.postData.contents);
      } catch (err) {
        data = e.parameter || {};
      }
    } else if (e && e.parameter) {
      data = e.parameter;
    }

    var now = Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy-MM-dd HH:mm:ss");

    var row = [
      now,
      data.tracking_id || ('SAT-' + Utilities.formatDate(new Date(), "Asia/Kolkata", "yyyy") + '-' + Math.floor(10000 + Math.random() * 90000)),
      data.customer_name || data.name || 'Website Visitor',
      "'" + (data.customer_phone || data.phone || ''),
      data.customer_email || data.email || '',
      data.service_type || data.service || 'Domestic Courier',
      data.pickup_address || data.from || '',
      data.pickup_pincode || data.from_pincode || '',
      data.delivery_address || data.to || '',
      data.delivery_pincode || data.to_pincode || '',
      data.is_international ? 'International' : 'Domestic',
      data.package_weight || data.weight || 'Not specified',
      data.package_contents || data.contents || 'General Parcel',
      data.status || 'Pending',
      data.payment_status || 'Pending',
      data.estimated_delivery || '',
      data.special_notes || data.message || ''
    ];

    sheet.appendRow(row);

    return ContentService
      .createTextOutput(JSON.stringify({ status: 'success', tracking_id: data.tracking_id }))
      .setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService
      .createTextOutput(JSON.stringify({ status: 'error', message: error.toString() }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  return ContentService
    .createTextOutput(JSON.stringify({ status: 'active', message: 'Satkarm Google Sheets Webhook is Live!' }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

4. Click the **💾 Save** icon (or press `Ctrl + S`).

---

### Step 3: Deploy as a Web App & Copy Your URL
1. In the top right corner of the Apps Script window, click the blue **Deploy** button > **New deployment**.
2. Click the gear icon ⚙️ next to "Select type" and choose **Web app**.
3. Set the fields:
   - **Description**: `Satkarm Live Sync`
   - **Execute as**: `Me (your Google email)`
   - **Who has access**: `Anyone` *(Crucial so your website form can post submissions!)*
4. Click **Deploy**.
5. Google will show you a **Web app URL** (starts with `https://script.google.com/macros/s/.../exec`).
6. Click **Copy**.

---

## 🔗 Connecting Your URL to Satkarm Enterprise

You can connect your copied URL using either of these simple methods:

### Method 1: In the Owner Dashboard (Easiest)
1. Open [dashboard.html](file:///c:/Users/Harsh%20Patel/OneDrive/Desktop/SatkarmEnterprise/dashboard.html) in your browser.
2. In the top green banner, click **⚙️ Configure Google Sheet Webhook**.
3. Paste your Web App URL and your Google Sheet Link, then click **Save**.

### Method 2: In `config.js`
Open [config.js](file:///c:/Users/Harsh%20Patel/OneDrive/Desktop/SatkarmEnterprise/config.js) and paste your URLs:

```javascript
const SITE_CONFIG = {
  // ... business phone and email ...
  
  // Google Sheets Live Integration
  googleSheetWebhookUrl: "https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec",
  googleSheetViewUrl: "https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/edit"
};
```

---

## 🚀 Sync All Existing Past Database Records to Google Sheet

To immediately push all previously created orders from `satkarm.db` into your new Google Sheet, simply run:

```powershell
python google_sheets_sync.py --all
```

Every past record in the database will be sent and formatted into your Google Sheet!

---

## 📱 How It Behaves in Real Life
- Whenever a visitor fills out the **"Get a Quote / Doorstep Pickup"** form on the homepage, a new row appears in your Google Sheet immediately.
- Whenever an order is created or updated in the **Admin Dashboard**, the update is saved to your Google Sheet.
- You can install the **Google Sheets app on Android/iOS**, enable notifications, and get real-time alerts whenever a new order comes in!

