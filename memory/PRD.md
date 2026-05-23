# Swaad Sadan - Multi-Service Restaurant Platform PRD

## Original Problem Statement
Build a COMPLETE production-grade multi-service restaurant management and food commerce platform named "Swaad Sadan" for a fast-growing Indian vegetarian food business. Must feel like a real scalable SaaS product (Zomato + Swiggy + UrbanPiper + Shopify-style).

## Architecture
- **Backend**: FastAPI + MongoDB (motor async), modular routes, JWT auth with bcrypt
- **Frontend**: React 19 + Tailwind CSS + Framer Motion + Recharts
- **Design**: Premium Indian vegetarian aesthetic - warm orange (#EA580C) + deep green (#14532D) + Cabinet Grotesk headings + Manrope body
- **Payments**: Razorpay LIVE (rzp_live_SqrpXntCH0n9g1)
- **SMS**: Twilio (mocked - awaiting Twilio credentials)

## User Personas
1. **Customer** - orders, subscribes, reviews
2. **Admin** / **Manager** - platform operations
3. **Kitchen Staff** - KDS workflow
4. **Delivery Staff** - (future)
5. **Franchise Manager** - (future)

## Core Requirements (Static)
- 6 unified services: Online Ordering, Bulk Catering, Event Catering, Subscriptions, Health Box, Franchise
- Pure veg with non-veg ONLY in Health Box (separate kitchen disclaimer)
- Mobile-first responsive design
- Role-based access control
- Coupon, loyalty, reviews systems

## Implemented Features (cumulative)
### Iteration 1 (2026-02-23)
- Modular FastAPI backend (10 routers), JWT auth
- 15+ React pages with premium design
- Cart + checkout + Razorpay
- Catering, Health Box, Franchise applications
- Admin dashboard with charts (Recharts)

### Iteration 2 (2026-02-23 - same day)
- ✅ Real Razorpay LIVE keys integrated
- ✅ SMS notifications on order status change (mocked Twilio - logs `[SMS MOCKED]`)
- ✅ **Kitchen Display System (KDS)** - dark-mode Kanban with 5 columns (pending/confirmed/preparing/ready_for_pickup/out_for_delivery), auto-refresh (5-60s configurable), urgency highlights for >20min orders, sound alerts, one-click status advance
- ✅ **Order History** with date range filter + CSV export + revenue summary
- ✅ **Admin Plan Management** - full CRUD on subscription plans with feature lists, health-box flags, non-veg toggle, goal types
- ✅ **Reviews & Ratings** - 5-star + text, verified purchase only (must be delivered + item in that order), shown on menu summary + on MyOrders page
- ✅ **Subscription Razorpay Integration** - one-time payment on Health Box subscribe (creates order, opens Razorpay modal, verifies signature)

### Test Results
- Iteration 1: 27/29 backend tests (after fix: 29/29)
- Iteration 2: **58/58 (100%)** including regression of iter1

## Test Credentials (`/app/memory/test_credentials.md`)
- Admin: admin@swaadsadan.com / admin123
- Coupons: FIRST50, WELCOME100
- Razorpay: **LIVE** rzp_live_SqrpXntCH0n9g1
- Twilio: **NOT CONFIGURED** (SMS mocked)

## Routes Map
### Public/Customer
- `/`, `/menu`, `/cart`, `/auth`, `/orders`, `/profile`, `/health-box`, `/catering`, `/franchise`, `/subscriptions`

### Admin
- `/admin` - Dashboard with stats + charts
- `/admin/kitchen` - KDS (dark mode)
- `/admin/orders` - Active orders
- `/admin/history` - Order history with date filter + CSV
- `/admin/plans` - Subscription plan CRUD
- `/admin/catering` - Catering requests pipeline
- `/admin/franchise` - Franchise applications pipeline

## Prioritized Backlog
### P1
- Configure real Twilio credentials (waiting on user) to enable real SMS
- WhatsApp notifications via Twilio WhatsApp API
- Razorpay recurring billing (subscription auto-renew)
- Delivery tracking with map
- Notification center for admin

### P2
- AI meal recommendations
- QR table ordering
- GST billing system
- Multi-branch operations
- Inventory management
- Native mobile apps
