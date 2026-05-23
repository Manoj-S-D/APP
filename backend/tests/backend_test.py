"""
Backend tests for Swaad Sadan API.
Covers: health, auth, menu, orders, catering, subscriptions, franchise, loyalty,
admin, users, payments.
"""

import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://food-commerce-pro-1.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@swaadsadan.com"
ADMIN_PASSWORD = "admin123"


# --------- Fixtures ---------
@pytest.fixture(scope="session")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def admin_token(session):
    r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"Admin login failed: {r.status_code} {r.text}"
    return r.json()["access_token"]


@pytest.fixture(scope="session")
def admin_headers(admin_token):
    return {"Authorization": f"Bearer {admin_token}", "Content-Type": "application/json"}


@pytest.fixture(scope="session")
def customer(session):
    """Register a fresh customer and return (token, user, email, password)."""
    email = f"test_user_{uuid.uuid4().hex[:8]}@example.com"
    password = "Test@1234"
    r = session.post(
        f"{API}/auth/register",
        json={"email": email, "password": password, "name": "TEST User", "phone": "9999999999"},
    )
    assert r.status_code == 200, f"Register failed: {r.status_code} {r.text}"
    data = r.json()
    return {
        "token": data["access_token"],
        "user": data["user"],
        "email": email,
        "password": password,
    }


@pytest.fixture(scope="session")
def customer_headers(customer):
    return {"Authorization": f"Bearer {customer['token']}", "Content-Type": "application/json"}


# --------- Health ---------
class TestHealth:
    def test_root(self, session):
        r = session.get(f"{API}/")
        assert r.status_code == 200
        assert "message" in r.json()

    def test_health(self, session):
        r = session.get(f"{API}/health")
        assert r.status_code == 200
        assert r.json().get("status") == "healthy"


# --------- Auth ---------
class TestAuth:
    def test_admin_login(self, session):
        r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
        assert r.status_code == 200
        data = r.json()
        assert "access_token" in data
        assert data["user"]["email"] == ADMIN_EMAIL
        assert data["user"]["role"] == "admin"

    def test_invalid_login(self, session):
        r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": "wrongpass"})
        assert r.status_code == 401

    def test_register_user(self, customer):
        # ensured by fixture - just validate structure
        assert customer["user"]["email"] == customer["email"]
        assert customer["user"]["role"] == "customer"
        assert isinstance(customer["token"], str) and len(customer["token"]) > 10

    def test_register_duplicate_email(self, session, customer):
        r = session.post(
            f"{API}/auth/register",
            json={"email": customer["email"], "password": "x", "name": "dup"},
        )
        assert r.status_code == 400


# --------- Menu ---------
class TestMenu:
    def test_categories(self, session):
        r = session.get(f"{API}/menu/categories")
        assert r.status_code == 200
        cats = r.json()
        assert isinstance(cats, list) and len(cats) > 0
        ids = [c["id"] for c in cats]
        assert "cat-001" in ids

    def test_items(self, session):
        r = session.get(f"{API}/menu/items")
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list) and len(items) > 0

    def test_items_filter_by_category(self, session):
        r = session.get(f"{API}/menu/items", params={"category_id": "cat-001"})
        assert r.status_code == 200
        items = r.json()
        assert isinstance(items, list)
        for it in items:
            assert it["category_id"] == "cat-001"


# --------- Orders ---------
class TestOrders:
    created_order_id = None

    def test_create_order(self, session, customer_headers):
        # Pick first menu item to make a realistic order
        items_resp = session.get(f"{API}/menu/items")
        items = items_resp.json()
        assert items, "no menu items seeded"
        first = items[0]
        order_payload = {
            "items": [
                {
                    "item_id": first["id"],
                    "item_name": first["name"],
                    "quantity": 2,
                    "price": float(first["price"]),
                    "subtotal": 2 * float(first["price"]),
                }
            ],
            "subtotal": 2 * float(first["price"]),
            "discount": 0.0,
            "delivery_charges": 40.0,
            "total": 2 * float(first["price"]) + 40.0,
            "delivery_address": {
                "label": "Home",
                "address_line1": "TEST 123 Street",
                "city": "Mumbai",
                "state": "MH",
                "pincode": "400001",
                "phone": "9999999999",
            },
            "payment_method": "cod",
            "delivery_type": "delivery",
        }
        r = session.post(f"{API}/orders/", json=order_payload, headers=customer_headers)
        assert r.status_code == 200, f"Create order failed: {r.status_code} {r.text}"
        data = r.json()
        assert "id" in data
        assert data["total"] == order_payload["total"]
        TestOrders.created_order_id = data["id"]

    def test_create_order_unauth(self, session):
        r = session.post(f"{API}/orders/", json={})
        assert r.status_code in (401, 403, 422)

    def test_list_orders(self, session, customer_headers):
        r = session.get(f"{API}/orders/", headers=customer_headers)
        assert r.status_code == 200, r.text
        orders = r.json()
        assert isinstance(orders, list)
        if TestOrders.created_order_id:
            ids = [o["id"] for o in orders]
            assert TestOrders.created_order_id in ids


# --------- Catering ---------
class TestCatering:
    def test_packages(self, session):
        r = session.get(f"{API}/catering/packages")
        assert r.status_code == 200
        packages = r.json()
        assert isinstance(packages, list) and len(packages) > 0

    def test_create_request(self, session, customer_headers):
        payload = {
            "name": "TEST Cater User",
            "email": "test_cater@example.com",
            "phone": "9999999999",
            "event_type": "Wedding",
            "event_date": "2026-12-25",
            "guest_count": 50,
            "venue_address": "TEST 1, Test Hall, Mumbai",
            "menu_preferences": "Vegetarian thali",
            "budget_range": "50000-100000",
        }
        r = session.post(f"{API}/catering/requests", json=payload, headers=customer_headers)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["name"] == payload["name"]
        assert data["status"] == "pending"


# --------- Subscriptions ---------
class TestSubscriptions:
    def test_health_box_plans(self, session):
        r = session.get(f"{API}/subscriptions/plans", params={"is_health_box": "true"})
        assert r.status_code == 200
        plans = r.json()
        assert isinstance(plans, list)
        for p in plans:
            assert p["is_health_box"] is True

    def test_all_plans(self, session):
        r = session.get(f"{API}/subscriptions/plans")
        assert r.status_code == 200
        plans = r.json()
        assert len(plans) > 0
        TestSubscriptions._plan_id = plans[0]["id"]

    def test_create_and_action_subscription(self, session, customer_headers):
        # need a plan id
        plans = session.get(f"{API}/subscriptions/plans").json()
        assert plans, "no plans seeded"
        plan_id = plans[0]["id"]
        payload = {
            "plan_id": plan_id,
            "start_date": "2026-02-01",
            "delivery_address_id": "addr-test-1",
            "delivery_time": "12:00",
            "auto_renew": False,
        }
        r = session.post(f"{API}/subscriptions/", json=payload, headers=customer_headers)
        assert r.status_code == 200, r.text
        sub = r.json()
        sub_id = sub["id"]

        # pause
        r = session.put(
            f"{API}/subscriptions/{sub_id}/action",
            json={"action": "pause", "paused_until": "2026-03-01"},
            headers=customer_headers,
        )
        assert r.status_code == 200
        # resume
        r = session.put(
            f"{API}/subscriptions/{sub_id}/action",
            json={"action": "resume"},
            headers=customer_headers,
        )
        assert r.status_code == 200
        # cancel
        r = session.put(
            f"{API}/subscriptions/{sub_id}/action",
            json={"action": "cancel"},
            headers=customer_headers,
        )
        assert r.status_code == 200


# --------- Franchise ---------
class TestFranchise:
    def test_apply(self, session):
        payload = {
            "name": "TEST Franchise",
            "email": "test_franchise@example.com",
            "phone": "9999999999",
            "city": "Pune",
            "state": "MH",
            "business_experience": "5 years",
            "investment_capacity": "20-50 Lakhs",
            "preferred_location": "Pune west",
            "message": "Interested in opening franchise",
        }
        r = session.post(f"{API}/franchise/apply", json=payload)
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["status"] == "pending"
        assert data["name"] == payload["name"]


# --------- Loyalty ---------
class TestLoyalty:
    def test_get_coupons(self, session):
        r = session.get(f"{API}/loyalty/coupons")
        assert r.status_code == 200
        coupons = r.json()
        assert isinstance(coupons, list)
        codes = [c["code"].upper() for c in coupons]
        assert "FIRST50" in codes

    def test_validate_first50_valid(self, session, customer_headers):
        r = session.post(
            f"{API}/loyalty/validate-coupon",
            json={"code": "FIRST50", "order_value": 500.0},
            headers=customer_headers,
        )
        assert r.status_code == 200, r.text
        data = r.json()
        # Expect successful validation with a discount value
        assert data.get("valid", data.get("is_valid", True)) is not False
        assert "discount" in data or "discount_amount" in data or "message" in data

    def test_validate_invalid_code(self, session, customer_headers):
        r = session.post(
            f"{API}/loyalty/validate-coupon",
            json={"code": "BOGUS123XYZ", "order_value": 500.0},
            headers=customer_headers,
        )
        # Endpoint may return 200 with valid=False, or 4xx
        if r.status_code == 200:
            data = r.json()
            valid_flag = data.get("valid", data.get("is_valid"))
            assert valid_flag is False or "error" in data or "message" in data
        else:
            assert r.status_code in (400, 404)


# --------- Admin ---------
class TestAdmin:
    def test_stats(self, session, admin_headers):
        r = session.get(f"{API}/admin/stats", headers=admin_headers)
        assert r.status_code == 200
        data = r.json()
        for k in ["total_users", "total_orders", "pending_orders", "total_revenue",
                  "today_orders", "active_subscriptions", "pending_catering", "pending_franchise"]:
            assert k in data

    def test_recent_orders(self, session, admin_headers):
        r = session.get(f"{API}/admin/recent-orders", headers=admin_headers)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_revenue_chart(self, session, admin_headers):
        r = session.get(f"{API}/admin/revenue-chart", headers=admin_headers)
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_non_admin_forbidden(self, session, customer_headers):
        r = session.get(f"{API}/admin/stats", headers=customer_headers)
        assert r.status_code == 403


# --------- Users ---------
class TestUsers:
    def test_me(self, session, customer_headers, customer):
        r = session.get(f"{API}/users/me", headers=customer_headers)
        assert r.status_code == 200
        data = r.json()
        assert data["email"] == customer["email"]
        assert data["role"] == "customer"

    def test_add_address(self, session, customer_headers):
        payload = {
            "label": "TEST Home",
            "address_line1": "TEST 100 Main Rd",
            "city": "Mumbai",
            "state": "MH",
            "pincode": "400001",
            "phone": "9999999999",
            "is_default": True,
        }
        r = session.post(f"{API}/users/addresses", json=payload, headers=customer_headers)
        assert r.status_code == 200, r.text
        addr = r.json()
        assert addr["label"] == payload["label"]
        # Verify persistence
        r2 = session.get(f"{API}/users/addresses", headers=customer_headers)
        assert r2.status_code == 200
        addrs = r2.json()
        assert any(a["label"] == "TEST Home" for a in addrs)

    def test_loyalty_info(self, session, customer_headers):
        r = session.get(f"{API}/users/loyalty", headers=customer_headers)
        assert r.status_code == 200
        data = r.json()
        assert "points" in data
        assert "transactions" in data


# --------- Payments ---------
class TestPayments:
    def test_payment_config(self, session):
        r = session.get(f"{API}/payments/config")
        assert r.status_code == 200
        data = r.json()
        assert "key_id" in data
        assert data["key_id"].startswith("rzp_")
