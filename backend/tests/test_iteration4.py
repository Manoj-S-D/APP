"""
Iteration 4 backend tests for Swaad Sadan.
Covers: PDF Invoice generation (reportlab) + business settings (admin only).
"""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL").rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@swaadsadan.com"
ADMIN_PASSWORD = "admin123"


# --------- Shared fixtures ---------
@pytest.fixture(scope="module")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


def _login(session, email, password):
    r = session.post(f"{API}/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, f"login {email} -> {r.status_code}: {r.text}"
    return r.json()["access_token"]


@pytest.fixture(scope="module")
def admin_headers(session):
    t = _login(session, ADMIN_EMAIL, ADMIN_PASSWORD)
    return {"Authorization": f"Bearer {t}", "Content-Type": "application/json"}


@pytest.fixture(scope="module")
def customer(session):
    email = f"test_iter4_{uuid.uuid4().hex[:8]}@example.com"
    r = session.post(
        f"{API}/auth/register",
        json={"email": email, "password": "Test@1234", "name": "TEST Iter4", "phone": "9988774444"},
    )
    assert r.status_code == 200, r.text
    data = r.json()
    return {"token": data["access_token"], "user": data["user"], "email": email}


@pytest.fixture(scope="module")
def customer_headers(customer):
    return {"Authorization": f"Bearer {customer['token']}", "Content-Type": "application/json"}


@pytest.fixture(scope="module")
def other_customer(session):
    email = f"test_iter4_other_{uuid.uuid4().hex[:8]}@example.com"
    r = session.post(
        f"{API}/auth/register",
        json={"email": email, "password": "Test@1234", "name": "TEST Iter4 Other", "phone": "9988774400"},
    )
    assert r.status_code == 200, r.text
    return {"token": r.json()["access_token"], "email": email}


@pytest.fixture(scope="module")
def other_customer_headers(other_customer):
    return {"Authorization": f"Bearer {other_customer['token']}", "Content-Type": "application/json"}


def _make_order(session, customer_headers, items_count=1):
    items = session.get(f"{API}/menu/items").json()
    assert items
    order_items = []
    subtotal = 0.0
    for i, it in enumerate(items[:items_count]):
        price = float(it["price"])
        qty = 1 + i
        order_items.append({
            "item_id": it["id"], "item_name": it["name"], "quantity": qty,
            "price": price, "subtotal": price * qty,
        })
        subtotal += price * qty
    delivery = 40.0
    payload = {
        "items": order_items,
        "subtotal": subtotal,
        "discount": 0.0,
        "delivery_charges": delivery,
        "total": subtotal + delivery,
        "delivery_address": {
            "label": "TEST Home", "address_line1": "TEST iter4 street",
            "city": "Mumbai", "state": "MH", "pincode": "400001", "phone": "9988774444",
        },
        "payment_method": "cod",
        "delivery_type": "delivery",
    }
    r = session.post(f"{API}/orders/", json=payload, headers=customer_headers)
    assert r.status_code == 200, r.text
    return r.json()


@pytest.fixture(scope="module")
def customer_order(session, customer_headers):
    return _make_order(session, customer_headers, items_count=1)


@pytest.fixture(scope="module")
def customer_order_multi(session, customer_headers):
    return _make_order(session, customer_headers, items_count=3)


# ========================================================================
# Business Settings tests
# ========================================================================
class TestBusinessSettings:
    """GET/PUT /api/invoices/settings - admin only"""

    def test_get_settings_unauthenticated(self, session):
        r = session.get(f"{API}/invoices/settings")
        assert r.status_code in (401, 403), f"unauth GET settings -> {r.status_code}"

    def test_get_settings_as_customer_forbidden(self, session, customer_headers):
        r = session.get(f"{API}/invoices/settings", headers=customer_headers)
        assert r.status_code == 403, f"customer GET settings -> {r.status_code}: {r.text}"

    def test_get_settings_as_admin(self, session, admin_headers):
        r = session.get(f"{API}/invoices/settings", headers=admin_headers)
        assert r.status_code == 200, r.text
        data = r.json()
        assert isinstance(data, dict)
        # default seeded should have at least id or default fields - tolerant: empty {} also acceptable per code

    def test_put_settings_unauthenticated(self, session):
        r = session.put(f"{API}/invoices/settings", json={"business_name": "Hacker"})
        assert r.status_code in (401, 403)

    def test_put_settings_as_customer_forbidden(self, session, customer_headers):
        r = session.put(f"{API}/invoices/settings",
                        json={"business_name": "Customer Hack"},
                        headers=customer_headers)
        assert r.status_code == 403

    def test_put_settings_updates_allowed_fields(self, session, admin_headers):
        payload = {
            "business_name": "Swaad Sadan Foods Pvt Ltd",
            "gstin": "27ABCDE1234F1Z5",
            "address": "TEST Address, Mumbai, MH 400001",
            "phone": "+91 98765 43210",
            "email": "hello@swaadsadan.com",
            "pan": "ABCDE1234F",
            "state_code": "27",
            "gst_rate": 5.0,
        }
        r = session.put(f"{API}/invoices/settings", json=payload, headers=admin_headers)
        assert r.status_code == 200, r.text
        body = r.json()
        assert "settings" in body
        s = body["settings"]
        for k, v in payload.items():
            assert s.get(k) == v, f"{k}: expected {v} got {s.get(k)}"

    def test_put_settings_ignores_unknown_fields(self, session, admin_headers):
        payload = {
            "business_name": "Swaad Sadan Foods Pvt Ltd",
            "malicious_field": "DROP TABLE users;",
            "is_admin": True,
            "_id": "should_not_overwrite",
        }
        r = session.put(f"{API}/invoices/settings", json=payload, headers=admin_headers)
        assert r.status_code == 200, r.text
        # GET to verify persisted state has no unknown fields
        r2 = session.get(f"{API}/invoices/settings", headers=admin_headers)
        assert r2.status_code == 200
        s = r2.json()
        assert "malicious_field" not in s
        assert "is_admin" not in s
        # business_name still updated though
        assert s.get("business_name") == "Swaad Sadan Foods Pvt Ltd"

    def test_put_settings_gstin_empty(self, session, admin_headers):
        # Set gstin to empty string (UI later sets real value)
        r = session.put(f"{API}/invoices/settings", json={"gstin": ""}, headers=admin_headers)
        assert r.status_code == 200, r.text
        r2 = session.get(f"{API}/invoices/settings", headers=admin_headers)
        assert r2.json().get("gstin") == ""


# ========================================================================
# Invoice PDF tests
# ========================================================================
def _assert_pdf(resp, min_size=1500):
    assert resp.status_code == 200, f"status={resp.status_code} body={resp.text[:200]}"
    ctype = resp.headers.get("Content-Type", "")
    assert ctype.startswith("application/pdf"), f"unexpected content-type {ctype}"
    content = resp.content
    assert content.startswith(b"%PDF"), f"no PDF magic bytes, got {content[:8]!r}"
    assert len(content) > min_size, f"pdf too small: {len(content)} bytes"


class TestInvoicePDF:
    """GET /api/invoices/order/{order_id} returns PDF"""

    def test_invoice_unauthenticated(self, session, customer_order):
        r = session.get(f"{API}/invoices/order/{customer_order['id']}")
        assert r.status_code in (401, 403)

    def test_invoice_not_found(self, session, customer_headers):
        fake_id = "nonexistent-order-" + uuid.uuid4().hex
        r = session.get(f"{API}/invoices/order/{fake_id}", headers=customer_headers)
        assert r.status_code == 404, f"expected 404 got {r.status_code}: {r.text}"

    def test_invoice_customer_can_download_own(self, session, customer_order, customer_headers):
        r = session.get(f"{API}/invoices/order/{customer_order['id']}", headers=customer_headers)
        _assert_pdf(r)
        # Content-Disposition includes 8-char order id prefix
        cd = r.headers.get("Content-Disposition", "")
        expected_name = f'invoice-{customer_order["id"][:8]}.pdf'
        assert expected_name in cd, f"Content-Disposition missing filename: {cd}"

    def test_invoice_other_customer_forbidden(self, session, customer_order, other_customer_headers):
        r = session.get(f"{API}/invoices/order/{customer_order['id']}", headers=other_customer_headers)
        assert r.status_code == 403, f"expected 403 got {r.status_code}: {r.text}"

    def test_invoice_admin_can_download_any(self, session, customer_order, admin_headers):
        r = session.get(f"{API}/invoices/order/{customer_order['id']}", headers=admin_headers)
        _assert_pdf(r)

    def test_invoice_with_gstin_set(self, session, customer_order, admin_headers):
        # First set a real GSTIN
        session.put(f"{API}/invoices/settings",
                    json={"gstin": "27ABCDE1234F1Z5", "business_name": "Swaad Sadan Foods Pvt Ltd"},
                    headers=admin_headers)
        r = session.get(f"{API}/invoices/order/{customer_order['id']}", headers=admin_headers)
        _assert_pdf(r, min_size=1500)

    def test_invoice_with_empty_gstin(self, session, customer_order, admin_headers):
        session.put(f"{API}/invoices/settings", json={"gstin": ""}, headers=admin_headers)
        r = session.get(f"{API}/invoices/order/{customer_order['id']}", headers=admin_headers)
        _assert_pdf(r, min_size=1500)

    @pytest.mark.parametrize("rate", [0, 5, 12, 18])
    def test_invoice_with_various_gst_rates(self, session, customer_order, admin_headers, rate):
        rr = session.put(f"{API}/invoices/settings", json={"gst_rate": float(rate)}, headers=admin_headers)
        assert rr.status_code == 200
        r = session.get(f"{API}/invoices/order/{customer_order['id']}", headers=admin_headers)
        _assert_pdf(r, min_size=1500)

    def test_invoice_multi_item_order(self, session, customer_order_multi, customer_headers):
        r = session.get(f"{API}/invoices/order/{customer_order_multi['id']}", headers=customer_headers)
        _assert_pdf(r, min_size=1500)

    def test_invoice_restore_settings(self, session, admin_headers):
        # restore sane defaults for downstream
        r = session.put(
            f"{API}/invoices/settings",
            json={
                "business_name": "Swaad Sadan Foods Pvt Ltd",
                "gstin": "",
                "gst_rate": 5.0,
                "state_code": "27",
            },
            headers=admin_headers,
        )
        assert r.status_code == 200
