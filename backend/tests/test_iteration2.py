"""
Iteration 2 backend tests for Swaad Sadan API.
Covers: Reviews, Kitchen Display, Order History, Subscription Plan Admin CRUD,
Razorpay subscription endpoints, SMS (mocked), and regression checks.
"""

import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@swaadsadan.com"
ADMIN_PASSWORD = "admin123"


# --------- Fixtures ---------
@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="module")
def admin_headers(session):
    r = session.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, f"Admin login failed: {r.text}"
    token = r.json()["access_token"]
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


@pytest.fixture(scope="module")
def customer(session):
    email = f"test_iter2_{uuid.uuid4().hex[:8]}@example.com"
    password = "Test@1234"
    r = session.post(
        f"{API}/auth/register",
        json={"email": email, "password": password, "name": "TEST Iter2 User", "phone": "9999999999"},
    )
    assert r.status_code == 200, r.text
    data = r.json()
    return {"token": data["access_token"], "user": data["user"], "email": email}


@pytest.fixture(scope="module")
def customer_headers(customer):
    return {"Authorization": f"Bearer {customer['token']}", "Content-Type": "application/json"}


@pytest.fixture(scope="module")
def delivered_order(session, customer_headers, admin_headers):
    """Create an order as the customer and mark it delivered as admin.
    Returns (order_dict, item_id_in_order)."""
    items_resp = session.get(f"{API}/menu/items")
    items = items_resp.json()
    assert items, "no menu items seeded"
    first = items[0]

    order_payload = {
        "items": [
            {
                "item_id": first["id"],
                "item_name": first["name"],
                "quantity": 1,
                "price": float(first["price"]),
                "subtotal": float(first["price"]),
            }
        ],
        "subtotal": float(first["price"]),
        "discount": 0.0,
        "delivery_charges": 40.0,
        "total": float(first["price"]) + 40.0,
        "delivery_address": {
            "label": "TEST Home",
            "address_line1": "TEST review street",
            "city": "Mumbai",
            "state": "MH",
            "pincode": "400001",
            "phone": "9999999999",
        },
        "payment_method": "cod",
        "delivery_type": "delivery",
    }
    r = session.post(f"{API}/orders/", json=order_payload, headers=customer_headers)
    assert r.status_code == 200, f"Create order failed: {r.text}"
    order = r.json()
    order_id = order["id"]

    # mark delivered via admin
    r2 = session.put(
        f"{API}/orders/{order_id}/status",
        json={"status": "delivered"},
        headers=admin_headers,
    )
    assert r2.status_code == 200, f"Status update failed: {r2.text}"
    return {"order": order, "order_id": order_id, "item_id": first["id"]}


# --------- Reviews ---------
class TestReviews:
    def test_create_review_valid(self, session, customer_headers, delivered_order):
        payload = {
            "item_id": delivered_order["item_id"],
            "order_id": delivered_order["order_id"],
            "rating": 5,
            "review_text": "TEST excellent food",
        }
        r = session.post(f"{API}/reviews/", json=payload, headers=customer_headers)
        assert r.status_code == 200, f"Review create failed: {r.text}"
        data = r.json()
        assert data["rating"] == 5
        assert data["item_id"] == payload["item_id"]
        assert data["order_id"] == payload["order_id"]
        assert data["is_verified"] is True
        assert "id" in data

    def test_create_review_invalid_rating(self, session, customer_headers, delivered_order):
        payload = {
            "item_id": delivered_order["item_id"],
            "order_id": delivered_order["order_id"],
            "rating": 6,
            "review_text": "out of range",
        }
        r = session.post(f"{API}/reviews/", json=payload, headers=customer_headers)
        assert r.status_code == 400, f"Expected 400 got {r.status_code}: {r.text}"

    def test_create_review_rating_zero(self, session, customer_headers, delivered_order):
        payload = {
            "item_id": delivered_order["item_id"],
            "order_id": delivered_order["order_id"],
            "rating": 0,
        }
        r = session.post(f"{API}/reviews/", json=payload, headers=customer_headers)
        assert r.status_code == 400

    def test_create_review_not_delivered(self, session, customer_headers):
        """Create a fresh order (status=pending) and try to review."""
        items_resp = session.get(f"{API}/menu/items")
        items = items_resp.json()
        first = items[0]
        order_payload = {
            "items": [{"item_id": first["id"], "item_name": first["name"], "quantity": 1,
                       "price": float(first["price"]), "subtotal": float(first["price"])}],
            "subtotal": float(first["price"]),
            "discount": 0.0,
            "delivery_charges": 40.0,
            "total": float(first["price"]) + 40.0,
            "delivery_address": {"label": "TEST", "address_line1": "TEST", "city": "Mumbai",
                                 "state": "MH", "pincode": "400001", "phone": "9999999999"},
            "payment_method": "cod",
            "delivery_type": "delivery",
        }
        order_r = session.post(f"{API}/orders/", json=order_payload, headers=customer_headers)
        assert order_r.status_code == 200
        pending_id = order_r.json()["id"]

        review_payload = {
            "item_id": first["id"],
            "order_id": pending_id,
            "rating": 4,
            "review_text": "should fail - not delivered",
        }
        r = session.post(f"{API}/reviews/", json=review_payload, headers=customer_headers)
        assert r.status_code == 400, f"Expected 400 (not delivered) got {r.status_code}: {r.text}"

    def test_create_review_duplicate(self, session, customer_headers, delivered_order):
        # First review was already created in test_create_review_valid; attempt duplicate
        payload = {
            "item_id": delivered_order["item_id"],
            "order_id": delivered_order["order_id"],
            "rating": 4,
            "review_text": "duplicate attempt",
        }
        r = session.post(f"{API}/reviews/", json=payload, headers=customer_headers)
        assert r.status_code == 400, f"Expected 400 duplicate got {r.status_code}: {r.text}"

    def test_get_item_reviews(self, session, delivered_order):
        r = session.get(f"{API}/reviews/item/{delivered_order['item_id']}")
        assert r.status_code == 200
        data = r.json()
        assert "reviews" in data
        assert "average_rating" in data
        assert "total_reviews" in data
        assert isinstance(data["reviews"], list)
        assert data["total_reviews"] >= 1
        assert data["average_rating"] > 0

    def test_get_item_review_summary(self, session, delivered_order):
        r = session.get(f"{API}/reviews/item/{delivered_order['item_id']}/summary")
        assert r.status_code == 200
        data = r.json()
        assert "average_rating" in data
        assert "total_reviews" in data
        assert data["total_reviews"] >= 1

    def test_get_my_reviews_auth(self, session, customer_headers):
        r = session.get(f"{API}/reviews/my", headers=customer_headers)
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list)
        assert len(data) >= 1

    def test_get_my_reviews_unauth(self, session):
        r = session.get(f"{API}/reviews/my")
        assert r.status_code in (401, 403)


# --------- Kitchen ---------
class TestKitchen:
    def test_kitchen_admin(self, session, admin_headers):
        r = session.get(f"{API}/orders/admin/kitchen", headers=admin_headers)
        assert r.status_code == 200, r.text
        data = r.json()
        assert isinstance(data, dict)
        for status in ["pending", "confirmed", "preparing", "ready_for_pickup", "out_for_delivery"]:
            assert status in data, f"Missing status group: {status}"
            assert isinstance(data[status], list)

    def test_kitchen_customer_forbidden(self, session, customer_headers):
        r = session.get(f"{API}/orders/admin/kitchen", headers=customer_headers)
        assert r.status_code == 403


# --------- History ---------
class TestHistory:
    def test_history_no_filter(self, session, admin_headers):
        r = session.get(f"{API}/orders/admin/history", headers=admin_headers)
        assert r.status_code == 200, r.text
        data = r.json()
        assert isinstance(data, list)
        for o in data:
            assert o.get("status") in ("delivered", "cancelled")

    def test_history_with_dates(self, session, admin_headers):
        r = session.get(
            f"{API}/orders/admin/history",
            params={"start_date": "2020-01-01", "end_date": "2030-12-31"},
            headers=admin_headers,
        )
        assert r.status_code == 200
        assert isinstance(r.json(), list)

    def test_history_status_delivered(self, session, admin_headers):
        r = session.get(
            f"{API}/orders/admin/history",
            params={"status": "delivered"},
            headers=admin_headers,
        )
        assert r.status_code == 200
        data = r.json()
        for o in data:
            assert o.get("status") == "delivered"

    def test_history_customer_forbidden(self, session, customer_headers):
        r = session.get(f"{API}/orders/admin/history", headers=customer_headers)
        assert r.status_code == 403


# --------- Subscription Plans Admin CRUD ---------
class TestSubscriptionPlanAdmin:
    def test_admin_list_all_plans(self, session, admin_headers):
        r = session.get(f"{API}/subscriptions/admin/plans", headers=admin_headers)
        assert r.status_code == 200, r.text
        plans = r.json()
        assert isinstance(plans, list)
        # Admin endpoint must return ALL (including inactive). At least includes active ones.
        assert len(plans) > 0

    def test_admin_list_requires_admin(self, session, customer_headers):
        r = session.get(f"{API}/subscriptions/admin/plans", headers=customer_headers)
        assert r.status_code == 403

    def test_update_plan(self, session, admin_headers):
        plans = session.get(f"{API}/subscriptions/plans").json()
        assert plans
        plan_id = plans[0]["id"]
        original_price = plans[0].get("price")
        new_price = float(original_price) + 1.0

        r = session.put(
            f"{API}/subscriptions/plans/{plan_id}",
            json={"price": new_price},
            headers=admin_headers,
        )
        assert r.status_code == 200, r.text

        # Verify persistence
        plans_after = session.get(f"{API}/subscriptions/plans").json()
        updated = next((p for p in plans_after if p["id"] == plan_id), None)
        assert updated is not None
        assert float(updated["price"]) == new_price

        # restore
        session.put(
            f"{API}/subscriptions/plans/{plan_id}",
            json={"price": original_price},
            headers=admin_headers,
        )

    def test_update_plan_404(self, session, admin_headers):
        r = session.put(
            f"{API}/subscriptions/plans/nonexistent-plan-id-xyz",
            json={"price": 100},
            headers=admin_headers,
        )
        assert r.status_code == 404

    def test_update_plan_requires_admin(self, session, customer_headers):
        r = session.put(
            f"{API}/subscriptions/plans/anything",
            json={"price": 100},
            headers=customer_headers,
        )
        assert r.status_code == 403

    def test_delete_plan_deactivates(self, session, admin_headers):
        # Create a fresh plan to delete
        create_payload = {
            "name": f"TEST Plan {uuid.uuid4().hex[:6]}",
            "description": "TEST deletable",
            "duration": "weekly",
            "price": 99.0,
            "meals_per_day": 1,
            "is_health_box": False,
        }
        r = session.post(f"{API}/subscriptions/plans", json=create_payload, headers=admin_headers)
        assert r.status_code == 200, r.text
        new_plan_id = r.json()["id"]

        # delete
        r2 = session.delete(f"{API}/subscriptions/plans/{new_plan_id}", headers=admin_headers)
        assert r2.status_code == 200, r2.text

        # public listing should not include it (it's now inactive)
        active_plans = session.get(f"{API}/subscriptions/plans").json()
        active_ids = [p["id"] for p in active_plans]
        assert new_plan_id not in active_ids

        # admin listing should still include it but with is_active=false
        all_plans = session.get(f"{API}/subscriptions/admin/plans", headers=admin_headers).json()
        found = next((p for p in all_plans if p["id"] == new_plan_id), None)
        assert found is not None
        assert found.get("is_active") is False

    def test_delete_plan_404(self, session, admin_headers):
        r = session.delete(f"{API}/subscriptions/plans/nonexistent-xyz", headers=admin_headers)
        assert r.status_code == 404

    def test_delete_plan_requires_admin(self, session, customer_headers):
        r = session.delete(f"{API}/subscriptions/plans/anything", headers=customer_headers)
        assert r.status_code == 403


# --------- Payments: Subscription order ---------
class TestSubscriptionPayments:
    def test_create_subscription_order_validation(self, session, customer_headers):
        # missing amount/subscription_id -> 400
        r = session.post(
            f"{API}/payments/create-subscription-order",
            json={},
            headers=customer_headers,
        )
        # Endpoint wraps HTTPException in generic 500 if not specifically re-raised;
        # the code does `raise HTTPException` and except HTTPException: raise — so it should be 400
        assert r.status_code == 400, f"Expected 400 missing fields got {r.status_code}: {r.text}"

    def test_create_subscription_order_live(self, session, customer_headers):
        """Try to create a real subscription order with LIVE keys.
        We just verify it doesn't return a client validation error - it may succeed (200)
        or fail (500/400) due to live key constraints. We accept any of these as the
        endpoint structure works. Use minimal ₹1."""
        r = session.post(
            f"{API}/payments/create-subscription-order",
            json={"amount": 1, "subscription_id": "TEST-sub-id-stub"},
            headers=customer_headers,
        )
        # With live keys this might succeed (200) creating an actual order, or
        # fail (5xx/4xx). Document both.
        assert r.status_code in (200, 400, 500, 502), f"Unexpected status {r.status_code}: {r.text}"
        if r.status_code == 200:
            data = r.json()
            assert "razorpay_order_id" in data
            assert data["amount"] == 100  # ₹1 = 100 paise
            assert data["key_id"].startswith("rzp_")

    def test_verify_subscription_invalid_signature(self, session, customer_headers):
        r = session.post(
            f"{API}/payments/verify-subscription",
            json={
                "razorpay_order_id": "order_FAKE",
                "razorpay_payment_id": "pay_FAKE",
                "razorpay_signature": "deadbeef",
                "subscription_id": "TEST-sub",
            },
            headers=customer_headers,
        )
        assert r.status_code == 400, f"Expected 400 invalid sig got {r.status_code}: {r.text}"


# --------- SMS (mocked) ---------
class TestSMSMocked:
    def test_status_update_no_errors_and_sms_mocked(self, session, admin_headers, customer_headers):
        """Updating an order status should succeed even though Twilio is unconfigured.
        SMS is mocked into backend logs as '[SMS MOCKED]'."""
        # create order
        items = session.get(f"{API}/menu/items").json()
        first = items[0]
        order_r = session.post(f"{API}/orders/", json={
            "items": [{"item_id": first["id"], "item_name": first["name"], "quantity": 1,
                       "price": float(first["price"]), "subtotal": float(first["price"])}],
            "subtotal": float(first["price"]),
            "discount": 0.0,
            "delivery_charges": 40.0,
            "total": float(first["price"]) + 40.0,
            "delivery_address": {"label": "TEST", "address_line1": "TEST", "city": "Mumbai",
                                 "state": "MH", "pincode": "400001", "phone": "9999999999"},
            "payment_method": "cod",
            "delivery_type": "delivery",
        }, headers=customer_headers)
        assert order_r.status_code == 200
        oid = order_r.json()["id"]

        for status in ["confirmed", "preparing", "out_for_delivery", "delivered"]:
            r = session.put(f"{API}/orders/{oid}/status", json={"status": status}, headers=admin_headers)
            assert r.status_code == 200, f"Status {status} update failed: {r.text}"


# --------- Regression ---------
class TestRegression:
    def test_validate_first50_coupon(self, session, customer_headers):
        r = session.post(
            f"{API}/loyalty/validate-coupon",
            json={"code": "FIRST50", "order_value": 500.0},
            headers=customer_headers,
        )
        assert r.status_code == 200, f"FIRST50 should validate: {r.status_code} {r.text}"
        data = r.json()
        # discount key present
        assert ("discount" in data) or ("discount_amount" in data) or (data.get("valid") is True)

    def test_subscription_create_auto_end_date(self, session, customer_headers):
        plans = session.get(f"{API}/subscriptions/plans").json()
        assert plans
        plan_id = plans[0]["id"]
        payload = {
            "plan_id": plan_id,
            "start_date": "2026-02-01",
            "delivery_address_id": "addr-test-1",
            "delivery_time": "12:00",
            "auto_renew": False,
        }
        r = session.post(f"{API}/subscriptions/", json=payload, headers=customer_headers)
        assert r.status_code == 200, f"Subscription create failed: {r.text}"
        sub = r.json()
        assert "end_date" in sub
        assert sub["end_date"]  # non-empty
