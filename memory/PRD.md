# Swaad Sadan - Multi-Service Restaurant Platform PRD

## Original Problem Statement
Build a COMPLETE production-grade multi-service restaurant management and food commerce platform "Swaad Sadan" — Indian vegetarian food business.

## Architecture
- **Backend**: FastAPI + MongoDB (motor async), 13 routers, JWT/bcrypt
- **Frontend**: React 19 + Tailwind + Framer Motion + Recharts + Leaflet
- **Design**: Premium orange (#EA580C) + deep green (#14532D) + Cabinet Grotesk/Manrope
- **Payments**: Razorpay LIVE (rzp_live_SqrpXntCH0n9g1), one-time + recurring subscriptions
- **SMS**: Twilio (mocked - awaiting creds), via `utils/sms.py`
- **Maps**: Leaflet + OpenStreetMap (free, no API key)
- **Notifications**: Polling-based (10s) for admin

## User Personas
1. Customer • 2. Admin/Manager • 3. Kitchen Staff (KDS) • 4. Delivery Staff • 5. Franchise Manager (future)

## Implemented Features (cumulative)

### Iteration 1 (Foundation)
- Modular FastAPI backend + 15+ React pages
- Auth/JWT/RBAC, Menu, Cart, Razorpay, Catering, Health Box, Franchise, Loyalty
- Admin dashboard with stats + Recharts

### Iteration 2
- Razorpay LIVE keys
- Kitchen Display System with auto-refresh + urgency
- Order History (date filter + CSV export)
- Admin Subscription Plan CRUD
- Reviews & Ratings (verified purchase only)
- Razorpay one-time subscription payments
- SMS service (MOCKED Twilio)

### Iteration 3
- **Notification Center** — bell icon in nav with unread badge, dropdown + full page, 10s polling, mark-read/all-read/delete. Auto-created on: new orders, cancellations, new reviews, new catering requests, new franchise applications.
- **Razorpay Recurring Billing** — admin plan creation auto-creates Razorpay plan via `razorpay.plan.create`. Customer subscribe → `razorpay.subscription.create` → handler with short_url for auto-renewal. Cancellation endpoint available.
- **Delivery Tracking with Live Map** — Leaflet + OpenStreetMap (free)
  - Delivery staff portal at `/delivery` with browser geolocation broadcasting every position update via `navigator.geolocation.watchPosition`
  - Customer order tracking at `/track/:orderId` — animated status timeline + driver position on map + ETA card + call-driver
  - Admin assign delivery (or staff self-accepts available orders)
  - SMS triggered to customer on accept/deliver

### Test Results
- Iteration 1: 27/29 → fixed → 29/29
- Iteration 2: 58/58
- Iteration 3: 96/96 (all iterations regression + new) — 100%
- Verified live: Razorpay plan `plan_SsgZlUNW1kzulG` actually created in Razorpay account

## Routes Map
### Customer
`/`, `/menu`, `/cart`, `/auth`, `/orders`, `/profile`, `/health-box`, `/catering`, `/franchise`, `/subscriptions`, `/track/:orderId`

### Delivery Staff
`/delivery`

### Admin
`/admin`, `/admin/kitchen`, `/admin/orders`, `/admin/history`, `/admin/plans`, `/admin/catering`, `/admin/franchise`, `/admin/notifications`

## Test Credentials (`/app/memory/test_credentials.md`)
- Admin: admin@swaadsadan.com / admin123
- Delivery: delivery@swaadsadan.com / delivery123
- Coupons: FIRST50, WELCOME100
- Razorpay: **LIVE** (rzp_live_SqrpXntCH0n9g1)

## Prioritized Backlog
### P1
- Real Twilio credentials → enable real SMS/WhatsApp
- Razorpay webhook handler for subscription auto-renew events
- Order receipts / GST invoices PDF

### P2
- AI meal recommendations
- QR table ordering
- Multi-branch operations
- Inventory management
- Customer review reply / moderation
- WebSocket for real-time KDS/notifications (replace polling)
- Cart abandonment SMS recovery
