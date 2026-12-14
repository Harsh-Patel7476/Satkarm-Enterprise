# 🚚 Satkarm Enterprise — Logistics & Courier Platform

> **Delivering Possibilities — From Bhuj, Kutch to Anywhere in the World.**  
> A full-stack, enterprise-grade courier and freight forwarding management platform built with live Google Sheets real-time cloud sync, automatic Microsoft Excel (`.xlsx` & `.csv`) desktop mirroring, role-based operations dashboard, and direct WhatsApp dispatch integration.

---

## 📑 Table of Contents

- [Overview](#-overview)
- [Core Service Scope & Policy](#-core-service-scope--policy)
- [System Architecture](#-system-architecture)
- [Key Features](#-key-features)
  - [1. Live Google Sheets Real-Time Cloud Sync (Primary)](#1--live-google-sheets-real-time-cloud-sync-primary)
  - [2. Microsoft Excel Desktop Backup Engine](#2-microsoft-excel-desktop-backup-engine)
  - [3. Owner & Operations Management Dashboard](#3-owner--operations-management-dashboard)
  - [4. Doorstep Pickup Across Kutch](#4-doorstep-pickup-across-kutch)
  - [5. Direct WhatsApp Quote & Booking Generator](#5-direct-whatsapp-quote--booking-generator)
- [Project Directory Structure](#-project-directory-structure)
- [Quick Start & Running Locally](#-quick-start--running-locally)
  - [Option A: Full-Stack Mode (Python Server + SQLite + Google Sheets + Excel)](#option-a-full-stack-mode-recommended)
  - [Option B: Static / Offline Mode (Browser Dual-Storage Fallback)](#option-b-static--offline-mode)
- [Default Login Credentials](#-default-login-credentials)
- [REST API Reference](#-rest-api-reference)
- [Data Synchronization Engines](#-data-synchronization-engines)
  - [Google Sheets Cloud Webhook Integration](#google-sheets-cloud-webhook-integration)
  - [Native Microsoft Excel OpenXML Engine](#native-microsoft-excel-openxml-engine)
- [Centralized Business Configuration](#-centralized-business-configuration)
- [UI Architecture & Precision Alignment System](#-ui-architecture--precision-alignment-system)
- [Color Palette & Design Philosophy](#-color-palette--design-philosophy)
- [Deployment Guide](#-deployment-guide)
- [License & Support](#-license--support)

---

## 🌟 Overview

[Satkarm Enterprise](file:///c:/Users/Harsh%20Patel/OneDrive/Desktop/SatkarmEnterprise/index.html) was established in 1999 by respected founder **Adv. Mohan Patel** in Bhuj, Kutch, Gujarat. With **27+ years of trust**, the agency serves as Kutch's premier logistics gateway in official collaboration with national and international carriers including **Blue Dart Express Ltd.** and **Allcargo Logistics**.

This platform provides an end-to-end digital workflow for booking parcels, managing customer relationships, and giving the business owner instant visibility into operations on mobile and desktop through live Google Sheets and Microsoft Excel synchronization.

---

## 📦 Core Service Scope & Policy

Satkarm Enterprise specializes in parcel, baggage, and commercial cargo shipping across India and overseas:

| Service Category | Coverage | Key Capabilities |
| :--- | :--- | :--- |
| **Domestic Express Courier** | 19,000+ Indian Pincodes | Air express parcel delivery via Blue Dart network; next-day and priority dispatch. |
| **International Shipping & Export Parcels** | UK, USA, Canada, UAE, Australia | Specialized export shipping for homemade sweets, farsan, vacuum-packed snacks, and traditional Kutchi Bandhani garments. |
| **Doorstep Pickup Across Kutch** | Entire Kutch District | Same-day doorstep collection across **Bhuj, Gandhidham, Anjar, Mandvi, Mundra, Madhapar**, and surrounding towns with portable digital scales. |
| **Excess Baggage & Relocation** | Domestic & International | Personal luggage, student relocation cartons, household goods, and gift boxes. |
| **B2B Industrial Surface Cargo** | Nationwide Freight | Heavy palletized cargo, engineering goods, mineral samples, and timber logistics partnered with Allcargo. |

> **⚠️ Service Policy Notice**:  
> Satkarm Enterprise **does NOT provide small document / court paperwork courier services**. All operations are exclusively dedicated to parcels, boxed consignments, household goods, luggage, and commercial cargo.

---

## 🕒 Business Operating Hours & Contact

- **Operating Hours**: **Monday to Saturday: 9:30 AM – 7:00 PM**
- **Sunday**: **Closed**
- **Headquarters Address**: Shop no. 7, Meet Complex, Nr. Aatmaram Circle, Bhujiyo Ring Road, Bhuj (Kutch) - 370001, Gujarat, India
- **Phone**: [9427272555](tel:9427272555)
- **WhatsApp**: [+91 94272 72555](https://wa.me/919427272555)
- **Email**: [harshmpatel126@gmail.com](mailto:harshmpatel126@gmail.com)
- **Google Maps**: [View Office on Google Maps](https://maps.google.com/?q=23.2517769,69.6861599)

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    subgraph Client ["Client Layer (HTML5 / Modern JS / CSS3)"]
        UI["Public Website<br/>(index.html)"] -->|Submit Booking / Quote| API_C["API Client (js/api.js)"]
        DASH["Operations Dashboard<br/>(dashboard.html)"] -->|Manage Orders & Milestones| API_C
        UI -->|Instant Quote| WA["WhatsApp Gateway (wa.me)"]
    end

    subgraph Backend ["Python REST Backend (server.py)"]
        API_C -->|HTTP REST| SVR["HTTP REST Server (Port 8000)"]
        SVR --> AUTH["Session & Auth Manager (SHA-256)"]
        SVR --> ORD["Order & Dispatch Controller"]
        SVR --> EX_API["Spreadsheet Export Endpoints"]
    end

    subgraph CloudSync ["Real-Time Cloud Synchronization"]
        ORD -->|Async Webhook| GSYNC["Google Sheets Sync (google_sheets_sync.py)"]
        GSYNC -->|HTTPS POST| GAS["Google Apps Script Webhook"]
        GAS --> GSHEET[("Google Sheet (Live Cloud Master)<br/>24/7 Access on Smartphone & Browser")]
    end

    subgraph Storage ["Local Database & Browser Fallback"]
        ORD -->|Commit SQL| DB[("SQLite Database<br/>(satkarm.db)")]
        EX_API -->|Stream In-Memory| CSVOUT["On-Demand UTF-8 CSV Download<br/>(Zero Files Stored on Disk)"]
        API_C -.->|Offline Fallback| LOCAL["Browser localStorage<br/>(Zero Setup)"]
    end
```

---

## ✨ Key Features

### 1. 🟢 Live Google Sheets Real-Time Cloud Sync (Primary)
- **Monitor Anywhere, 24/7**: Every customer booking, quote submission, and doorstep pickup request instantly writes to your **Google Sheet** in real-time.
- **Zero Local File Hassle**: Check incoming orders from your smartphone, tablet, or browser without needing Excel installed on your computer.
- **60-Second Webhook Setup**: Ready-to-paste Google Apps Script code and step-by-step instructions provided in [GOOGLE_SHEETS_SETUP.md](file:///c:/Users/Harsh%20Patel/OneDrive/Desktop/SatkarmEnterprise/GOOGLE_SHEETS_SETUP.md).
- **Bulk Migration Script**: Run `python google_sheets_sync.py --all` to push all existing database orders into your Google Sheet with one command.

### 2. On-Demand In-Memory CSV Export
- **Zero Folder Clutter**: Instead of storing extra `.xlsx` or `.csv` files in the project directory, [server.py](file:///c:/Users/Harsh%20Patel/OneDrive/Desktop/SatkarmEnterprise/server.py) streams UTF-8 BOM `.csv` exports directly in memory from [satkarm.db](file:///c:/Users/Harsh%20Patel/OneDrive/Desktop/SatkarmEnterprise/satkarm.db) whenever you click **Export CSV** in [dashboard.html](file:///c:/Users/Harsh%20Patel/OneDrive/Desktop/SatkarmEnterprise/dashboard.html).

### 3. Owner & Operations Management Dashboard
- **Access via [dashboard.html](file:///c:/Users/Harsh%20Patel/OneDrive/Desktop/SatkarmEnterprise/dashboard.html)**.
- **Real-Time KPI Counters**: Tracks Total Consignments, Today's Inquiries, Monthly Volume, Pending, In-Transit, Delivered, and Cancelled orders.
- **1-Click Spreadsheet Exports**: Instant download buttons for `.xlsx` and `.csv` master files directly from the top navigation bar.
- **Live Search & Multi-Status Filtering**: Filter shipments by status (`Pending`, `In-Transit`, `Delivered`, etc.), search by customer name, phone number, tracking reference, or destination.
- **Milestone Management Modal**: Update parcel location, current transit hub, payment status, and delivery notes.

### 4. Doorstep Pickup Across Kutch
- Clear customer booking flow for parcel pickup anywhere across **Bhuj, Gandhidham, Anjar, Mandvi, Mundra, Madhapar**, and surrounding Kutch towns.
- Field agents arrive equipped with digital weighing scales and heavy-duty packaging supplies.

### 5. Direct WhatsApp Quote & Booking Generator
- The booking form in [quote.html](file:///c:/Users/Harsh%20Patel/OneDrive/Desktop/SatkarmEnterprise/quote.html) formats cargo weight, destination, pickup address across Kutch, and packaging requirements into a formatted WhatsApp message.
- Opens WhatsApp Web or mobile app directly via `wa.me` connected to the Bhuj office desk.

---

## 📁 Project Directory Structure

```text
SatkarmEnterprise/
├── index.html                   # Home page (Hero + 4 Quick Action cards + Fixed Navbar & Footer)
├── services.html                # Core Courier & Cargo Services page
├── international.html           # International Shipping page
├── guidelines.html              # Accepted & Prohibited Shipping Guidelines page
├── partners.html                # Authorized Carrier Partners page
├── about.html                   # 27-Year Legacy & Customer Testimonials page
├── faq.html                     # Frequently Asked Questions page
├── contact.html                 # Contact Hub, Office Hours & Kutch Pickup Towns page
├── quote.html                   # Doorstep Pickup Booking & Quote Request page
├── dashboard.html               # Owner & customer operations management dashboard
├── favicon.ico                  # Browser shortcut icon
│
├── server.py                    # Python standard library HTTP REST API server
├── google_sheets_sync.py        # Real-time Google Sheets webhook integration & bulk sync CLI
├── satkarm.db                   # SQLite database (Users, Orders, Tracking Milestones, Sessions)
├── GOOGLE_SHEETS_SETUP.md       # Step-by-step setup guide for Google Sheets webhook
│
├── js/
│   ├── api.js                   # Client-side API client with dual-storage fallback engine
│   ├── auth.js                  # Authentication modal logic, login/signup flows, sessions
│   ├── config.js                # Centralized business configuration (Phone, Email, Address, Hours)
│   ├── dashboard.js             # Dashboard UI logic, KPI counters, status updates, exports
│   ├── script.js                # Shared interactive logic & fixed navbar offset engine
│
├── css/
│   ├── style.css                # Base stylesheet bundle with precision alignment & fixed nav (v5.3)
│   └── dashboard.css            # Executive operations dashboard styles
│
├── image/                       # Logos, carrier brand marks (Allcargo, Blue Dart, Satkarm)
└── README.md                    # Project documentation
```

---

## 🚀 Quick Start & Running Locally

### Option A: Full-Stack Mode (Recommended)

Running with the Python server enables the live SQLite database, authenticated REST APIs, automated Google Sheets cloud sync, and on-demand CSV downloads.

1. **Start the Backend Server**:
   ```powershell
   python server.py
   ```
   *The server starts on `http://localhost:8000` and automatically initializes the database.*

2. **Open in Browser**:
   - Customer Portal: [http://localhost:8000/index.html](http://localhost:8000/index.html)
   - Operations Dashboard: [http://localhost:8000/dashboard.html](http://localhost:8000/dashboard.html)

3. **Connect Your Google Sheet (Optional, 60 seconds)**:
   - Follow instructions in [GOOGLE_SHEETS_SETUP.md](file:///c:/Users/Harsh%20Patel/OneDrive/Desktop/SatkarmEnterprise/GOOGLE_SHEETS_SETUP.md).
   - Paste your Web App URL into [js/config.js](file:///c:/Users/Harsh%20Patel/OneDrive/Desktop/SatkarmEnterprise/js/config.js) and [google_sheets_sync.py](file:///c:/Users/Harsh%20Patel/OneDrive/Desktop/SatkarmEnterprise/google_sheets_sync.py).

---

### Option B: Static / Offline Mode

If you open [index.html](file:///c:/Users/Harsh%20Patel/OneDrive/Desktop/SatkarmEnterprise/index.html) directly via `file:///` without starting the Python server:
- The built-in **Dual-Storage Engine** in [js/api.js](file:///c:/Users/Harsh%20Patel/OneDrive/Desktop/SatkarmEnterprise/js/api.js) automatically activates.
- Orders, accounts, and status transitions persist in browser `localStorage`.
- The dashboard "Export to Excel" buttons generate an instant client-side UTF-8 BOM `.csv` download.

---

## 🔑 Default Login Credentials

The database is pre-seeded with administrator and customer accounts:

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Business Owner / Admin** | `admin@satkarm.com` | `admin123` | Full access to KPIs, status updates, all customer records, and spreadsheet exports |
| **Demo Customer** | `customer@example.com` | `customer123` | View personal orders, create new shipments, track consignments |

> **Security Note**: Public registration is strictly locked to the `customer` role. The `admin` role can never be registered from public forms.

---

## 🔌 REST API Reference

The server exposes clean JSON endpoints under `/api/`:

### Authentication
- `POST /api/auth/register` — Create a new customer account.
- `POST /api/auth/login` — Sign in and receive a 7-day bearer token.
- `POST /api/auth/logout` — Terminate the active session.
- `GET /api/auth/me` — Retrieve the currently authenticated user profile.

### Consignments & Orders
- `GET /api/orders` — List orders (Admin receives all consignments; Customers receive only their own). Supports filters: `?status=`, `?search=`, `?date_from=`, `?date_to=`.
- `POST /api/orders` — Book a new consignment (automatically syncs to Google Sheets).
- `GET /api/orders/track/<tracking_id>` — Retrieve full milestone timeline for a tracking ID.
- `POST /api/orders/update/<order_id>` — Update order status, payment status, location, and notes (Admin only).

### Business Analytics & Exports
- `GET /api/analytics?range=all` — KPI counters, daily order trends, and domestic vs. international breakdown.
- `GET /api/export/csv` (and `/api/export/excel` alias) — Stream an in-memory UTF-8 BOM CSV export of all orders (`Satkarm_Orders_Export.csv`).
- `GET /api/export/customers` — Stream an in-memory UTF-8 BOM CSV export of registered users (`Satkarm_Customers_Export.csv`).

---

## 📊 Data Synchronization Engines

### Google Sheets Cloud Webhook Integration
Located in [google_sheets_sync.py](file:///c:/Users/Harsh%20Patel/OneDrive/Desktop/SatkarmEnterprise/google_sheets_sync.py).
- Sends JSON payloads via HTTP POST to a Google Apps Script Web App.
- Automatically creates header rows if the sheet is blank and appends new orders in real-time.
- Test connection CLI:
  ```powershell
  python google_sheets_sync.py --test
  ```
- Push all historical orders CLI:
  ```powershell
  python google_sheets_sync.py --all
  ```

### On-Demand CSV Export Columns
Generated directly in memory from [satkarm.db](file:///c:/Users/Harsh%20Patel/OneDrive/Desktop/SatkarmEnterprise/satkarm.db) via [server.py](file:///c:/Users/Harsh%20Patel/OneDrive/Desktop/SatkarmEnterprise/server.py):
  1. **Order ID**
  2. **Consignment No / AWB** (`SAT-YYYY-XXXXX`)
  3. **Booking Date & Time**
  4. **Customer Name**
  5. **Customer Phone**
  6. **Customer Email**
  7. **Service Type** (Domestic Courier, International Shipping, Heavy Cargo, Doorstep Pickup)
  8. **Pickup Address** & **Pincode**
  9. **Delivery Destination Address** & **Pincode**
  10. **Domestic / International**
  11. **Package Weight**
  12. **Package Contents**
  13. **Tracking Status** (`Pending`, `In-Transit`, `Delivered`, etc.)
  14. **Payment Status** (`Paid`, `Pending`)
  15. **Estimated Delivery Date**
  16. **Special Customer Notes**
  17. **Last Milestone Update Timestamp**

---

## ⚙️ Centralized Business Configuration

Company details are centralized in [js/config.js](file:///c:/Users/Harsh%20Patel/OneDrive/Desktop/SatkarmEnterprise/js/config.js). Updates here reflect across all pages and scripts:

```javascript
const SITE_CONFIG = {
  businessName: "Satkarm Enterprise",
  phone: "9427272555",
  whatsapp: "919427272555",
  email: "harshmpatel126@gmail.com",
  city: "Bhuj, Kutch",
  officeHours: "Mon–Sat: 9:30 AM–7:00 PM | Sun: Closed",
  address: "Shop no.7, Meet Complex, Nr. Aatmaram Circle, Bhujiyo Ringroad, Bhuj(Kutch) - 370001",
  mapsUrl: "https://maps.google.com/?q=23.2517769,69.6861599",
  country: "India",
  logo: "image/Satkarmlogo_main.png",
  partners: ["Allcargo", "Blue Dart", "Bomgim", "Satkarm International"],
  whatsappGreeting: "Hello Satkarm Enterprise, I would like a shipping quote.",
  // Live Google Sheets Real-Time Sync
  googleSheetWebhookUrl: "", // Paste your Google Apps Script Web App URL here
  googleSheetViewUrl: "https://docs.google.com/spreadsheets" // Direct link to open your Google Sheet
};
```

---

## 📐 UI Architecture & Precision Alignment System

The platform has been overhauled with a unified, enterprise-grade text alignment and typographic system (**v4.8**):

1. **Architectural Two-Column Section Headers (`.heading-row`)**:
   - Replaced erratic centering and zigzagging with a consistent left-aligned architectural hierarchy across **Services, International Shipping, Guidelines, Partners, Testimonials, and FAQ**.
   - Subtitle paragraphs (`.heading-row > p`) are scaled to an elegant `12px` font with `1.65` line-height in muted slate (`#64748b`), perfectly aligned with the `<h2>` top baseline on desktop.

2. **Guidelines Precision 3-Column Grid (`20px 185px 1fr`)**:
   - Solved previous flexbox anonymous text item misalignment in the Shipping Guidelines cards.
   - Column 1: Centered status icon (`✓` in green `#16a34a` or `✕` in red `#dc2626`).
   - Column 2: Standardized fixed-width category title (`185px`) in bold navy.
   - Column 3: Description text starting at the **exact same vertical coordinate** across every row in both cards.
   - Subtle row dividers (`1px solid rgba(0, 0, 0, 0.06)`) provide clear visual scanning.

3. **Natural Document Flow in Hero**:
   - Removed absolute positioning from `.hero-bottom` to prevent overlap with stat metrics.
   - Clean 4-column metric grid (`27+ Years Serving Kutch`, `19,000+ Indian Pincodes`, `220+ Global Countries`, `Doorstep Pickup Across Kutch`).

4. **Balanced Quick Action Bar**:
   - Structured into a balanced 4-column grid (`repeat(4, 1fr)`) on desktop, 2-column on tablet, and single-column on mobile.

5. **Footer Readability Overhaul**:
   - Upgraded typography from unreadable 8px–10px to crisp `13px–13.5px` with generous line-heights and aligned columns.

---

## 🎨 Color Palette & Design Philosophy

The website utilizes an authentic, human, corporate logistics color system:

| Swatch | Color Name | Hex Code | Purpose |
| :---: | :--- | :--- | :--- |
| ![#022247](https://via.placeholder.com/15/022247/000000?text=+) | **Maritime Navy** | `#022247` | Primary brand headers, navigation, Excel table headings |
| ![#1a56db](https://via.placeholder.com/15/1a56db/000000?text=+) | **Royal Cobalt Blue** | `#1a56db` | Primary action buttons, active tabs, quote triggers |
| ![#10b981](https://via.placeholder.com/15/10b981/000000?text=+) | **Executive Emerald** | `#10b981` | Delivered status badges, success indicators, accepted cargo icons |
| ![#dc2626](https://via.placeholder.com/15/dc2626/000000?text=+) | **Safety Crimson** | `#dc2626` | Prohibited goods indicators, cancellation badges |
| ![#f8fafc](https://via.placeholder.com/15/f8fafc/000000?text=+) | **Clean Slate** | `#f8fafc` | Card backgrounds, alternating table rows, section contrast |
| ![#0e703c](https://via.placeholder.com/15/0e703c/000000?text=+) | **Excel Green** | `#0e703c` | Master spreadsheet export action buttons |

---

## 🌐 Deployment Guide

### Deploying the Full Application (With Python Backend)
- **VPS / Cloud (DigitalOcean, AWS EC2, Linode, Ubuntu/Debian)**:
  1. Clone this repository.
  2. Run `python server.py` using systemd, Docker, or `pm2`:
     ```bash
     pm2 start server.py --name "satkarm-server" --interpreter python3
     ```
  3. Configure Nginx reverse proxy to forward port `8000` to your custom domain with SSL (Certbot Let's Encrypt).

### Deploying the Frontend Statically
If deploying only the client interface to **GitHub Pages**, **Vercel**, or **Netlify**:
- Upload the HTML pages (`*.html`), `favicon.ico`, `css/`, `js/`, and `image/`.
- The frontend will automatically utilize its localStorage fallback engine to simulate authentication, bookings, and CSV exports in the browser.
- Direct quote submissions will continue to route directly to WhatsApp via the `wa.me` gateway.

---

## 📄 License & Support

Copyright © 1999–2026 **Satkarm Enterprise**. All rights reserved.  
Founded by **Adv. Mohan Patel**. Headquartered in Bhuj, Kutch, Gujarat, India.  
For technical support, rates, or logistics partnerships:
- **Phone**: [9427272555](tel:9427272555)
- **WhatsApp**: [+91 94272 72555](https://wa.me/919427272555)
- **Email**: [harshmpatel126@gmail.com](mailto:harshmpatel126@gmail.com)
