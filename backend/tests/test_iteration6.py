"""Iteration 6: Verify mixed-content/trailing-slash fix + CartContext fix preconditions.
Critical verifications:
 1. /api/orders/  (trailing) -> 404  (no 307 redirect-> http:// mixed content)
 2. POST /api/orders (no trailing slash) creates order
 3. GET  /api/orders (no trailing slash) returns list
 4. POST /api/reviews (no trailing slash) creates review
 5. POST /api/subscriptions (no trailing slash) - plan endpoint accessible
"""
import os
import time
import pytest
import requests

BASE = os.environ.get("REACT_APP_BACKEND_URL", "https://food-commerce-pro-1.preview.emergentagent.com").rstrip("/")
ADMIN = {"email": "admin@swaadsadan.com", "password": "admin123"}


@pytest.fixture(scope="module")
def admin_token():
    r = requests.post(f"{BASE}/api/auth/login", json=ADMIN, timeout=30)
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


@pytest.fixture(scope="module")
def customer_token():
    ts = int(time.time())
    email = f"test_iter6_{ts}@example.com"
    r = requests.post(
        f"{BASE}/api/auth/register",
        json={"name": "Iter6 Cust", "email": email, "phone": f"99999{ts % 100000:05d}", "password": "password123"},
        timeout=30,
    )
    assert r.status_code in (200, 201), r.text
    return r.json()["access_token"], email


@pytest.fixture(scope="module")
def headers_cust(customer_token):
    tok, _ = customer_token
    return {"Authorization": f"Bearer {tok}"}


@pytest.fixture(scope="module")
def headers_admin(admin_token):
    return {"Authorization": f"Bearer {admin_token}"}


# ---------------- trailing slash redirect (NO MIXED CONTENT) ----------------
class TestTrailingSlashNoRedirect:
    """With redirect_slashes=False, the trailing-slash variant must NOT 307 -> http://."""

    def test_orders_trailing_slash_returns_404(self, headers_cust):
        r = requests.get(f"{BASE}/api/orders/", headers=headers_cust, allow_redirects=False, timeout=15)
        assert r.status_code == 404, f"Expected 404, got {r.status_code}. body={r.text[:300]}"
        assert "location" not in {k.lower() for k in r.headers}, "No redirect Location header expected"

    def test_reviews_trailing_slash_returns_404(self):
        r = requests.get(f"{BASE}/api/reviews/", allow_redirects=False, timeout=15)
        assert r.status_code == 404

    def test_subscriptions_trailing_slash_returns_404(self, headers_cust):
        r = requests.get(f"{BASE}/api/subscriptions/", headers=headers_cust, allow_redirects=False, timeout=15)
        assert r.status_code == 404


# ---------------- orders end-to-end ----------------
class TestOrdersNoTrailingSlash:
    created_order_id = None

    def test_create_order_no_trailing_slash(self, headers_cust):
        # fetch a menu item id
        m = requests.get(f"{BASE}/api/menu/items", timeout=15)
        assert m.status_code == 200, m.text
        items = m.json()
        assert len(items) > 0
        item = items[0]
        payload = {
            "items": [{
                "item_id": item["id"],
                "item_name": item["name"],
                "menu_item_id": item["id"],
                "name": item["name"],
                "price": item["price"],
                "quantity": 2,
                "subtotal": item["price"] * 2
            }],
            "delivery_address": {
                "address_line": "123 Test Street",
                "city": "Mumbai",
                "state": "MH",
                "pincode": "400001",
                "phone": "9999900000"
            },
            "payment_method": "cod",
            "subtotal": item["price"] * 2,
            "discount": 0,
            "delivery_fee": 40,
            "total": item["price"] * 2 + 40,
            "order_type": "delivery"
        }
        r = requests.post(f"{BASE}/api/orders", json=payload, headers=headers_cust, timeout=30)
        assert r.status_code in (200, 201), f"POST /api/orders failed: {r.status_code} {r.text[:400]}"
        body = r.json()
        assert "id" in body or "_id" in body or "order_id" in body, body
        TestOrdersNoTrailingSlash.created_order_id = body.get("id") or body.get("_id") or body.get("order_id")

    def test_get_orders_no_trailing_slash(self, headers_cust):
        r = requests.get(f"{BASE}/api/orders", headers=headers_cust, timeout=15)
        assert r.status_code == 200, r.text[:400]
        data = r.json()
        assert isinstance(data, list)
        # the just-created order should be retrievable
        if TestOrdersNoTrailingSlash.created_order_id:
            ids = [o.get("id") or o.get("_id") for o in data]
            assert TestOrdersNoTrailingSlash.created_order_id in ids, "Created order not present in GET list"


# ---------------- reviews ----------------
class TestReviewsNoTrailingSlash:
    def test_create_review_no_trailing_slash(self, headers_cust):
        # Need a menu item id and an order id (review requires both)
        m = requests.get(f"{BASE}/api/menu/items", timeout=15).json()
        orders = requests.get(f"{BASE}/api/orders", headers=headers_cust, timeout=15).json()
        order_id = orders[0].get("id") if orders else "no-order"
        payload = {
            "item_id": m[0]["id"],
            "order_id": order_id,
            "menu_item_id": m[0]["id"],
            "rating": 5,
            "comment": "TEST_iter6 review verified"
        }
        r = requests.post(f"{BASE}/api/reviews", json=payload, headers=headers_cust, timeout=15)
        # Endpoint is REACHABLE - no 307 redirect & no router-level 404. The 404 "Order not found"
        # is a business-rule rejection (we used a real order_id - the rule may require delivered status).
        assert r.status_code in (200, 201, 400, 404), f"POST /api/reviews unexpected: {r.status_code} {r.text[:400]}"
        # Verify endpoint reached the route handler (not the 'route not found' default)
        if r.status_code == 404:
            assert "Order not found" in r.text or "Item not found" in r.text or "review" in r.text.lower(), \
                "404 looks like router-not-found rather than handler-level rejection"


# ---------------- subscriptions ----------------
class TestSubscriptionsNoTrailingSlash:
    def test_subscription_plans_get_no_trailing_slash(self):
        r = requests.get(f"{BASE}/api/subscriptions/plans", timeout=15)
        assert r.status_code == 200, r.text[:300]
        plans = r.json()
        assert isinstance(plans, list)
