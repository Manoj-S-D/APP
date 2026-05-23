# Swaad Sadan - Multi-Service Restaurant Platform PRD

## Original Problem Statement
Build a COMPLETE production-grade multi-service restaurant management and food commerce platform named "Swaad Sadan" for a fast-growing Indian vegetarian food business. Must feel like a real scalable SaaS product (Zomato + Swiggy + UrbanPiper + Shopify-style).

## Architecture
- **Backend**: FastAPI + MongoDB (motor async), modular routes, JWT auth with bcrypt
- **Frontend**: React 19 + Tailwind CSS + Framer Motion + Recharts
- **Design**: Premium Indian vegetarian aesthetic - warm orange (#EA580C) + deep green (#14532D) + Cabinet Grotesk headings + Manrope body
- **Payments**: Razorpay (test mode)

## User Personas
1. **Customer** - orders food, subscribes to plans, books catering
2. **Admin** - manages entire platform, all operations
3. **Manager** - admin-level access for daily operations
4. **Kitchen Staff** - views/updates order status (future)
5. **Delivery Staff** - manages deliveries (future)
6. **Franchise Manager** - manages franchise outlets (future)

## Core Requirements (Static)
- 6 services unified: Online Ordering, Bulk Catering, Event Catering, Subscription Meal Plans, Health Box Meal Program, Franchise Expansion
- Pure vegetarian positioning with non-veg ONLY in Health Box (separate kitchen disclaimer)
- Mobile-first with bottom nav, sticky header, thumb-friendly buttons
- Role-based access control
- Coupon and loyalty system

## Implemented Features (Iteration 1 - 2026-02-23)
### Backend (10 routes, ~30 endpoints)
- ✅ JWT Auth (register, login) with bcrypt hashing
- ✅ Menu management (categories, items, CRUD)
- ✅ Order system (create, track, status updates, admin filtering)
- ✅ Cart with delivery/pickup, addresses, payment methods
- ✅ Catering packages + quotation requests
- ✅ Subscription plans + Health Box with pause/resume/cancel
- ✅ Franchise applications with admin pipeline
- ✅ Loyalty points + coupon validation (FIRST50, WELCOME100)
- ✅ Admin dashboard stats + revenue charts + recent orders
- ✅ Razorpay payment integration (create order, verify signature)

### Frontend (15+ pages)
- ✅ Home with hero, trust badges, featured dishes, services showcase
- ✅ Menu with category filter and food cards
- ✅ Cart with full checkout flow (address, payment, coupon, delivery)
- ✅ Auth (login/register)
- ✅ MyOrders with status tracking
- ✅ Profile with loyalty points
- ✅ HealthBox with goal-based plans
- ✅ Catering with packages + quote form
- ✅ Franchise application form with stats
- ✅ Subscriptions management
- ✅ Admin Dashboard with charts (Recharts)
- ✅ Admin Orders, Admin Catering, Admin Franchise pages
- ✅ Footer + Sticky Navbar + Bottom Nav (mobile)

### Tested
- ✅ 27/29 backend tests passing
- ✅ Fixed: validate_coupon timezone bug, subscription end_date computation
- ✅ Admin dashboard verified end-to-end with login flow

## Test Credentials
- Admin: admin@swaadsadan.com / admin123
- Coupons: FIRST50, WELCOME100
- Razorpay: test mode (rzp_test_dummy)

## Prioritized Backlog
### P1 (Next Iteration)
- Kitchen Display System (KDS) for staff
- Delivery tracking with real-time map
- WhatsApp/SMS order notifications
- Razorpay live credentials integration
- Subscription recurring billing via Razorpay subscriptions API

### P2 (Future)
- AI meal recommendations
- QR table ordering
- GST billing system
- Multi-branch management
- Inventory management
- Staff attendance
- Mobile app (React Native)
- Customer reviews & ratings UI
- Advanced analytics dashboard
