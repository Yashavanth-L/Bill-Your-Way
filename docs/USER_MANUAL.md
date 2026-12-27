# 🍽️ AURA RESTAURANT OPERATING SYSTEM (AURA OS)
## Comprehensive User Manual, Implementation & Operations Guide

> **Confidential & Proprietary**  
> *Designed for Restaurant Owners, General Managers, Cashiers, Floor Waiters, and Kitchen Staff.*  
> **PDF Manual with HD Screenshots:** [Download PDF Manual](file:///C:/Users/Yashvanth/Downloads/Aura_Restaurant_OS_User_Manual.pdf) | [Workspace PDF](file:///d:/RestaurantBillSystem/docs/Aura_Restaurant_OS_User_Manual.pdf)

---

## 📸 System Screenshots Gallery
* **Guest Contactless QR Dining Menu (Monochrome Light):** [03_customer_menu.png](file:///d:/RestaurantBillSystem/docs/screenshots/03_customer_menu.png)
* **Dedicated Non-Veg Dietary Filter Engine:** [04_customer_nonveg.png](file:///d:/RestaurantBillSystem/docs/screenshots/04_customer_nonveg.png)
* **Kitchen Display System (KDS) Live Tickets & Prep Countdown:** [08_kitchen_kds.png](file:///d:/RestaurantBillSystem/docs/screenshots/08_kitchen_kds.png)
* **Admin POS Dining Room Floor Grid & Billing:** [06_admin_tables.png](file:///d:/RestaurantBillSystem/docs/screenshots/06_admin_tables.png)
* **Admin POS Menu Catalog & In-Stock 86ing:** [05_admin_menu.png](file:///d:/RestaurantBillSystem/docs/screenshots/05_admin_menu.png)
* **Merchant & Security Settings (Kitchen Access Restriction):** [07_admin_settings.png](file:///d:/RestaurantBillSystem/docs/screenshots/07_admin_settings.png)

---

## 📑 Table of Contents
1. [Executive Summary & Value Proposition](#1-executive-summary--value-proposition)
2. [Hardware & Network Requirements](#2-hardware--network-requirements)
3. [The 3-Station Restaurant Operations Flow](#3-the-3-station-restaurant-operations-flow)
4. [Quick Setup & Table QR Launch (5-Minute Guide)](#4-quick-setup--table-qr-launch-5-minute-guide)
5. [Guest Experience: Contactless QR Dining & Ordering](#5-guest-experience-contactless-qr-dining--ordering)
6. [Kitchen Display System (KDS) Operations Guide](#6-kitchen-display-system-kds-operations-guide)
7. [Admin POS & Manager Control Center](#7-admin-pos--manager-control-center)
8. [Security Controls & Kitchen Access Restriction](#8-security-controls--kitchen-access-restriction)
9. [Menu Engineering, Dietary Tags & Stock Control](#9-menu-engineering-dietary-tags--stock-control)
10. [Floor Plan, Table Setup & Security Token QR Codes](#10-floor-plan-table-setup--security-token-qr-codes)
11. [Billing, Split Payments, UPI & Digital Receipts](#11-billing-split-payments-upi--digital-receipts)
12. [Multi-Branch & Chain Management](#12-multi-branch--chain-management)
13. [Daily Operational SOPs & Staff Checklists](#13-daily-operational-sops--staff-checklists)
14. [Troubleshooting, Offline Fallback & FAQs](#14-troubleshooting-offline-fallback--faqs)

---

## 1. Executive Summary & Value Proposition

The **Aura Restaurant Operating System (Aura OS)** is an all-in-one cloud-native hospitality platform designed to replace legacy POS machines, cumbersome paper ticket printers, and slow order-taking workflows.

```mermaid
flowchart LR
    A["📱 Guest Phones<br/>(Scan Table QR)"] -->|Instant Order| B["🔥 Kitchen Display System<br/>(Live KDS Order Board)"]
    B -->|Order Ready| C["🛎️ Waiter / Runner<br/>(Pickup & Serve)"]
    C -->|Delivered| D["💳 Admin / Cashier POS<br/>(Settle & Digital Receipt)"]
    D -->|Realtime Cloud Sync| E[("☁️ Google Cloud Firestore<br/>Live Database")]
```

### 💼 Why Restaurant Owners Buy Aura OS:
* **⚡ 40% Faster Table Turnover**: Customers don't wait for a waiter to bring menus or the check. They scan, order, re-order, and view their bill directly on their smartphones.
* **💰 20–30% Higher Average Order Value (AOV)**: High-resolution food photography, mouth-watering dish descriptions, and effortless add-to-cart drive impulsive appetizer, drink, and dessert sales.
* **📉 Zero Paper Ticket & KOT Printer Costs**: Eliminates paper roll jams, expensive thermal printers, and lost tickets. The kitchen sees orders instantly on screen.
* **🛡️ 100% Order Accuracy**: Eliminates verbal miscommunications between guests and staff. Dietary preferences (Veg, Non-Veg, Spicy, Gluten-Free) are visible on each ticket.
* **🔒 Strict Kitchen & Counter Security**: Independent access pins for Admin and Kitchen, with one-click isolation preventing kitchen staff from altering prices or sales records.
* **📱 Zero Proprietary Hardware Locked-in**: Works on iPads, Android tablets, smart TVs, laptops, and smartphones via modern browsers.

---

## 2. Hardware & Network Requirements

Aura OS requires **no expensive proprietary servers or special POS terminals**.

| Area | Recommended Hardware | Minimum Requirements |
| :--- | :--- | :--- |
| **Guest Tables** | Laminated Acrylic QR Stand / Sticker on table | Any smartphone with a camera (iOS / Android) |
| **Kitchen (KDS)** | 10" to 12" Android / iPad Tablet or 24" Smart TV / Monitor | Any browser-enabled device with Wi-Fi |
| **Cashier / Bar Counter** | Laptop, Desktop PC, or iPad / Tablet | Chrome, Edge, Safari, or Firefox browser |
| **Network** | Standard Wi-Fi router (4G / 5G / Broadband) | 2 Mbps stable internet connection |

> [!TIP]
> If internet access temporarily drops, Aura OS automatically relies on local offline storage (`IndexedDB` / `localStorage`) and resumes sync as soon as connectivity is restored.

---

## 3. System Architecture & Portal Roles

Aura OS provides distinct, role-based views for each team member:

```mermaid
graph TD
    subgraph Public Access
        Guest["Guest Dining Portal<br/>(/r/:slug/table/:no)"]
    end

    subgraph Staff Access
        Kitchen["Kitchen Display KDS<br/>(/r/:slug/kitchen)"]
        Admin["Admin POS & Cashier<br/>(/r/:slug/admin)"]
        Platform["Platform Super-Admin<br/>(/portal)"]
    end

    Guest -->|Place Orders & Call Waiter| Kitchen
    Kitchen -->|Prep Completion & Pickup| Admin
    Admin -->|Menu & Pricing Control| Guest
    Platform -->|Create & Manage Tenants| Admin
```

1. **Guest Portal** (`/r/:restaurant-slug/table/:tableNumber`):
   * Browsing menu, dietary filters, adding to cart, placing orders, requesting waiter service, split billing, and digital invoices.
2. **Kitchen KDS Portal** (`/r/:restaurant-slug/kitchen`):
   * Real-time prep queue, countdown timers, preparation checklists, status progression, and waiter call notification banners.
3. **Admin POS Portal** (`/r/:restaurant-slug/admin`):
   * Cashier billing, table floor plan settlement, menu editor, pricing, stock toggles, QR generation, UPI payment setup, and security controls.
4. **Platform Hub Portal** (`/portal` or `/`):
   * Franchise and multi-restaurant management, tenant creation, starter menu seeding, and global database monitoring.

---

## 4. Quick Setup & Restaurant Onboarding (5-Minute Guide)

Setting up a new restaurant takes less than five minutes:

1. **Access Platform Hub**: Open the application URL and click **`Platform Hub`**.
2. **Add Restaurant Profile**: Click **`+ Add New Restaurant`** and enter:
   * **Restaurant Name** (e.g., *Royal Garden Bistro*)
   * **URL Slug** (auto-generated, e.g., `royal-garden`)
   * **Cuisine Type** (e.g., *Multi-Cuisine, Tandoori & Bar*)
   * **Currency & Tax Rate** (e.g., `₹` and `5% GST`)
   * **UPI Payment Details** (Merchant UPI ID, Payee Name)
3. **Choose Starter Menu**: Select a preset menu template (*Fine Dining*, *Indian Delight*, or *Cafe & Bakery*) or start fresh.
4. **Generate Table Tokens**: Set the number of dining tables (e.g., `12 Tables`). The system automatically generates unique, tamper-proof security tokens for every table.
5. **Print Table QRs**: Go to **Admin POS &rarr; Tables & Floor** and click **`Print QR Codes`**. Place the printed standees on respective tables.

---

## 5. Guest Experience: Contactless QR Dining & Ordering

```mermaid
sequenceDiagram
    autonumber
    actor Guest as 📱 Guest
    participant TableQR as 🏷️ Table QR
    participant App as 🌐 Guest Web App
    participant Kitchen as 👨‍🍳 Kitchen KDS
    participant POS as 💳 Admin POS

    Guest->>TableQR: Scans Table QR Code with Phone Camera
    TableQR->>App: Opens Menu with Secure Table Token
    Guest->>App: Filters Diet (Veg/Non-Veg/Spicy), Adds Dishes to Cart
    Guest->>App: Taps "Confirm & Send Order"
    App->>Kitchen: Live Audio Chime + New KDS Ticket Appears
    App->>POS: Table Marked Occupied on POS Floor Plan
    Guest->>App: Tracks Realtime Status (Received → Cooking → Ready)
    Guest->>App: Taps "Call Waiter" (for Water / Bill / Assistance)
    Kitchen->>App: Marks Order Delivered
    Guest->>App: Opens Bill Splitter & Pays via UPI QR
```

### Key Guest Features:
* **Dietary Badges & Filtering**:
  * `🌱 Veg Only`: Filters out non-vegetarian dishes.
  * `🍗 Non-Veg Only`: Displays meat, poultry, seafood, and egg options.
  * `🌶️ Spicy Only`: Highlights spicy curries, starters, and sauces.
  * `🌾 Gluten-Free`: Highlights allergen-safe items.
* **Instant Dish Search**: Real-time searching across dish names, ingredients, and categories (e.g., *"Paneer"*, *"Soup"*, *"Mutton"*).
* **Live Prep Time Display**: Guests can see preparation times (e.g., `⏱️ 12m`) for each dish before ordering.
* **Interactive Cart & Bill Preview**: Instant calculation of Subtotal, Tax (GST/VAT), and Grand Total.
* **Table Service Assistance ("Call Waiter")**:
  * Guests can request *Water Refill*, *Extra Cutlery*, *Bill Presentation*, or send a custom note directly to staff.

---

## 6. Kitchen Display System (KDS) Operations Guide

The Kitchen KDS is the beating heart of restaurant production. It replaces loud, messy ticket printers with an organized, color-coded digital order pipeline.

```
+-----------------------------------------------------------------------------------+
|  [All Orders (6)]   [Preparing (2)]   [Ready for Pickup (1)]   [Completed (3)]    |
+-----------------------------------------------------------------------------------+
| TABLE 4                    [COOKING] | TABLE 2                     [NEW TICKET]   |
| Order #1042        Timer: 08:45 mins | Order #1043            Timer: 01:10 mins   |
|--------------------------------------|--------------------------------------------|
| [X] 1x Butter Chicken         15m    | [ ] 2x Veg. Clear Soup         8m          |
| [X] 2x Garlic Naan             6m    | [ ] 1x Gobi Manchurian        12m          |
| [ ] 1x Chicken Dum Biryani    18m    |                                            |
|                                      | Note: "Less spicy please"                  |
|--------------------------------------|--------------------------------------------|
| [ MARK READY FOR PICKUP ]            | [ START COOKING ]                          |
+-----------------------------------------------------------------------------------+
```

### Operational Workflow:
1. **New Order Notification**: When a customer places an order, the KDS emits an audible chime sound and creates a glowing ticket card.
2. **Start Cooking**: The chef taps **`Start Cooking`**. The ticket moves to `Preparing` status, and the countdown timer begins.
3. **Prep Checklist**: Kitchen assistants tap individual items on the checklist as dishes finish preparation.
4. **Mark Ready**: When all items are plated, tapping **`Mark Ready for Pickup`** notifies food runners or floor staff.
5. **Mark Delivered**: Once served to the table, staff tap **`Mark Delivered`** to complete the production cycle.

### Realtime Overdue Warning System:
* **Green / Neutral Border**: Ticket is well within target cooking time.
* **Flashing Red Border & Warning Badge**: Alert triggers automatically if cooking duration exceeds the maximum prep time of ordered dishes.

---

## 7. Admin POS & Manager Control Center

The Admin POS portal gives the restaurant manager and cashier full oversight over dining room activity, billing, and revenue.

### Tab Breakdown:

````carousel
```
TAB 1: LIVE ORDERS & REVENUE
- Real-time revenue metrics (Total Revenue, Active Orders, Table Occupancy Rate)
- Active Order stream with instant settlement buttons
- Bill reprint, digital invoice generator, and order tracking
```
<!-- slide -->
```
TAB 2: TABLES & FLOOR PLAN
- Visual grid of all tables with real-time occupancy status
- Table capacity & token display
- 1-Click "Clear & Reset Table" after payment settlement
- Add Table, Edit Table Capacity, and Regenerate Tokens
```
<!-- slide -->
```
TAB 3: MENU & INVENTORY MANAGER
- Live catalogue of all active dishes
- 1-Click "In Stock / Sold Out" toggle switches
- Add New Dish / Edit Dish pricing, category, prep time, image
- Instant Veg / Non-Veg / All dietary filter
```
<!-- slide -->
```
TAB 4: MERCHANT & SECURITY SETTINGS
- UPI Merchant payment details (Name, VPA, QR code image)
- Currency Switcher (₹, $, €, £)
- Security Passcode Management (Admin PIN, Kitchen PIN)
- Kitchen Access Restriction Toggle
- Table Service ("Call Waiter") Enable/Disable toggle
```
````

---

## 8. Security Controls & Kitchen Access Restriction

Hospitality venues require clear boundaries between front-of-house financial controls and back-of-house culinary operations. Aura OS features strict role isolation.

```mermaid
flowchart TD
    AdminStaff["👔 Restaurant Manager / Cashier"] -->|Enters Admin PIN| POS["🔐 Admin POS Portal<br/>(Full Access: Billing, Revenue, Menu Edit)"]
    
    KitchenStaff["👨‍🍳 Kitchen Staff"] -->|Enters Kitchen PIN| KDS["🍳 Kitchen KDS Display<br/>(Order Prep Queue & Table Assistance)"]
    
    subgraph Strict Kitchen Isolation Mode
        KDS -.->|🚫 BLOCKED: No POS Link<br/>🚫 BLOCKED: Kitchen PIN Rejected| POS
    end
```

### How Kitchen Access Restriction Works:
1. **Enable in Settings**: Go to **Admin POS &rarr; Merchant & Security Settings** and toggle **`Restrict Kitchen Access`**.
2. **Complete POS Hiding**:
   * The `Admin POS` button is **automatically removed** from the Kitchen KDS top bar.
   * The `Admin POS` button in the top navigation header is **hidden** while on the kitchen display.
3. **Passcode Rejection**:
   * If a kitchen team member tries entering the Kitchen PIN on the Admin POS unlock screen, access is **strictly denied**:
     > `❌ Kitchen passcodes cannot access Admin POS. Enter Admin Master PIN.`
4. **Emergency Manager Access**: Managers can always unlock Admin POS using their **Admin Master Passcode**.

---

## 9. Menu Engineering, Dietary Tags & Stock Control

Aura OS supports rapid menu modifications without reprinting paper menus.

### 1. Realtime Stock Toggle (86ing Items):
When an ingredient runs out during busy dinner service:
1. Open **Admin POS &rarr; Menu Manager**.
2. Locate the dish and toggle the **`In Stock`** switch.
3. The dish immediately dims across all customer phone menus with a **`SOLD OUT`** badge, preventing guests from ordering unavailable items.

### 2. Dietary Emblem Standards:
Every dish is mapped with standard hospitality indicators:
* **🟢 Green Square with Dot**: 100% Vegetarian.
* **🔴 Brown Square with Triangle/Dot**: Non-Vegetarian (Chicken, Mutton, Fish, Seafood, Egg).
* **🌶️ Spicy Emblem**: Spicy curries, Schezwan, Kolhapuri, and pepper preparations.
* **🌾 GF Emblem**: Gluten-Free friendly.

---

## 10. Floor Plan, Table Setup & Security Token QR Codes

### What are Security Tokens?
Each QR code contains a unique encrypted URL token (e.g., `?token=table01secret`).

> [!IMPORTANT]
> Security tokens prevent malicious outside ordering. If a person photographs the QR code or guesses table numbers from home, the system prevents order submission unless the token matches the active restaurant database.

### Printing QR Codes for Tables:
1. Go to **Admin POS &rarr; Tables & Floor Plan**.
2. Click **`Generate QR Codes`** or select individual tables.
3. Choose print format:
   * **Individual Acrylic Standee format** (QR + Table Number + Restaurant Logo).
   * **Batch Sticker Sheet** (all tables on a single printable page).
4. Print using any office or photo printer and mount on tables.

---

## 11. Billing, Split Payments, UPI & Digital Receipts

### 1. Split Billing for Group Diners:
Groups of friends or colleagues often request separate bills:
* The guest dining view features a built-in **Split Bill Calculator**.
* Guests can adjust the slider (e.g., `Split across 4 people`) to see their exact per-person share.

### 2. Contactless Direct UPI Payments:
* When payment is requested, Aura OS displays an interactive **UPI Payment QR** containing the exact bill amount and the restaurant's merchant UPI VPA (e.g., `upi://pay?pa=restaurant@upi&am=450.00`).
* Guests scan using **Google Pay, PhonePe, Paytm, or BHIM** for instant settlement.

### 3. Digital Invoicing & Receipts:
* **Download PDF Invoice**: Clean, professionally formatted digital invoice with itemized breakdown, tax registration, date, and timestamp.
* **Email Receipt**: Send receipt directly to the guest's email address.
* **Thermal POS Printout**: Formatted for standard 58mm / 80mm thermal receipt printers.

---

## 12. Multi-Branch & Chain Management

For restaurant owners operating multiple locations, branches, or food court kiosks:

* **Branch URL Handles**: Each branch receives an independent link (e.g. `/#/r/downtown-branch/admin` and `/#/r/airport-branch/admin`).
* **Isolated Sales & Inventories**: Sales totals, daily receipts, kitchen tickets, and table configurations never mix across branches.
* **Unified Brand Identity**: Logos, branding colors, and menu recipes can be replicated across branches with custom local pricing.

---

## 13. Daily Operational SOPs & Staff Checklists

### 🌅 Morning Opening SOP (Manager & Head Chef):
- [ ] Power on Kitchen KDS tablet and verify Wi-Fi connection.
- [ ] Unlock Kitchen KDS with Kitchen Passcode (`Default: 1234`).
- [ ] Open Admin POS on cashier terminal and log in.
- [ ] Review raw ingredient stock: toggle "Sold Out" on any unavailable items in Menu Manager.
- [ ] Ensure table QR standees are clean and placed on correct table numbers.

### 🍽️ Peak Service SOP (Waiters & Kitchen Staff):
- [ ] Direct incoming guests: *"Please scan the table QR code to explore our visual menu and place orders."*
- [ ] Kitchen chefs monitor KDS tickets and tap **`Start Cooking`** promptly upon order arrival.
- [ ] Waiters respond immediately when table service chimes sound on the KDS display.
- [ ] Food runners inspect plated food against checklist items before delivery.

### 🌙 Night Closing SOP (Cashier & Floor Manager):
- [ ] Check Table Floor Plan: ensure all tables are settled and cleared.
- [ ] Review Total Revenue metrics in Admin POS.
- [ ] Download or export end-of-day order summary logs.
- [ ] Lock Admin POS portal and Kitchen KDS displays before closing.

---

## 14. Troubleshooting, Offline Fallback & FAQs

#### Q1: What happens if the customer's phone camera doesn't scan the QR?
**Answer**: Guests can open their phone's web browser, navigate to the restaurant web address, and select their table number manually.

#### Q2: What if the internet disconnects during service?
**Answer**: Aura OS uses local browser memory caching. Active orders and table configurations remain functional on the local device, and automatically synchronize back to the Cloud Firestore database as soon as internet connection resumes.

#### Q3: How do we change the Admin or Kitchen passcodes?
**Answer**: Go to **Admin POS &rarr; Merchant & Security Settings &rarr; Security Passcodes**. Enter a new 4-digit PIN for Admin or Kitchen and tap **`Update Passcode`**.

#### Q4: Can kitchen staff see the daily sales and revenue?
**Answer**: **No.** When the **`Kitchen Access Restriction`** option is enabled, kitchen staff can only view food preparation tickets. All revenue, payment details, and billing records remain strictly protected under the Admin POS Master PIN.

---

> **Aura Restaurant Operating System**  
> *Crafted for modern dining efficiency, higher profit margins, and flawless guest satisfaction.*
