"""Tests for UP Store backend - auth, products, addresses, necesario, orders, reviews, chat, vega, admin, seller stats"""
import uuid
import pytest
import requests
from conftest import BASE_URL, auth_headers, _login


# ---------- AUTH ----------
class TestAuth:
    def test_login_buyer(self):
        r = _login("comprador@upstore.mx", "Buyer123!")
        assert r.status_code == 200
        data = r.json()
        assert "token" in data and data["token"]
        assert data["user"]["role"] == "buyer"
        assert data["user"]["status"] == "active"

    def test_login_seller(self):
        r = _login("vendedor@upstore.mx", "Seller123!")
        assert r.status_code == 200
        assert r.json()["user"]["role"] == "seller"

    def test_login_admin(self):
        r = _login("admin@upstore.mx", "Admin123!")
        assert r.status_code == 200
        assert r.json()["user"]["role"] == "admin"

    def test_login_pending_seller_403(self):
        r = _login("pendiente@upstore.mx", "Pending123!")
        assert r.status_code == 403

    def test_login_bad_credentials(self):
        r = _login("comprador@upstore.mx", "WrongPass!")
        assert r.status_code == 401

    def test_auth_me(self, buyer_token):
        r = requests.get(f"{BASE_URL}/api/auth/me", headers=auth_headers(buyer_token))
        assert r.status_code == 200
        assert r.json()["email"] == "comprador@upstore.mx"

    def test_auth_me_no_token(self):
        r = requests.get(f"{BASE_URL}/api/auth/me")
        assert r.status_code == 401

    def test_register_buyer_active(self):
        email = f"TEST_buyer_{uuid.uuid4().hex[:8]}@upstore.mx"
        r = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": email, "password": "Pass1234!", "name": "Test Buyer", "role": "buyer"
        })
        assert r.status_code == 200
        data = r.json()
        assert data["user"]["status"] == "active"
        assert data["token"] is not None
        assert data["pending_approval"] is False

    def test_register_seller_pending(self):
        email = f"TEST_seller_{uuid.uuid4().hex[:8]}@upstore.mx"
        r = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": email, "password": "Pass1234!", "name": "Test Seller",
            "role": "seller", "company": "Test Co", "rfc": "ABCD123456XYZ"
        })
        assert r.status_code == 200
        data = r.json()
        assert data["user"]["status"] == "pending"
        assert data["token"] is None
        assert data["pending_approval"] is True


# ---------- PRODUCTS ----------
class TestProducts:
    def test_list_products(self):
        r = requests.get(f"{BASE_URL}/api/products")
        assert r.status_code == 200
        prods = r.json()
        assert isinstance(prods, list)
        assert len(prods) >= 8
        assert "id" in prods[0] and "price" in prods[0] and "stock" in prods[0]

    def test_categories(self):
        r = requests.get(f"{BASE_URL}/api/products/categories")
        assert r.status_code == 200
        cats = r.json()
        assert isinstance(cats, list)
        # Expect seed categories
        for c in ["Semillas", "Fertilizantes", "Agroquímicos", "Cosecha"]:
            assert c in cats, f"Missing category {c}"

    def test_get_product_detail(self):
        r = requests.get(f"{BASE_URL}/api/products")
        pid = r.json()[0]["id"]
        d = requests.get(f"{BASE_URL}/api/products/{pid}")
        assert d.status_code == 200
        data = d.json()
        assert "product" in data and "seller" in data and "reviews" in data
        assert data["product"]["id"] == pid

    def test_get_product_404(self):
        r = requests.get(f"{BASE_URL}/api/products/nonexistent-id")
        assert r.status_code == 404

    def test_seller_create_and_update_product(self, seller_token):
        payload = {
            "name": "TEST_Producto_" + uuid.uuid4().hex[:6],
            "category": "Semillas", "price": 100.0, "stock": 50, "unit": "kg",
            "description": "TEST product"
        }
        r = requests.post(f"{BASE_URL}/api/products", json=payload, headers=auth_headers(seller_token))
        assert r.status_code == 200
        pid = r.json()["id"]
        # update
        u = requests.patch(f"{BASE_URL}/api/products/{pid}", json={"price": 150.0}, headers=auth_headers(seller_token))
        assert u.status_code == 200
        assert u.json()["price"] == 150.0
        # cleanup
        requests.delete(f"{BASE_URL}/api/products/{pid}", headers=auth_headers(seller_token))

    def test_buyer_cannot_create_product(self, buyer_token):
        r = requests.post(f"{BASE_URL}/api/products",
                          json={"name": "x", "category": "Semillas", "price": 1, "stock": 1, "description": "x"},
                          headers=auth_headers(buyer_token))
        assert r.status_code == 403


# ---------- ADDRESSES + NECESARIO ----------
class TestAddressesAndNecesario:
    def test_create_and_list_address(self, buyer_token):
        payload = {"label": "TEST_Casa", "street": "Av. Reforma 100", "city": "CDMX",
                   "state": "CDMX", "is_primary": True, "lat": 19.4, "lng": -99.1}
        r = requests.post(f"{BASE_URL}/api/addresses", json=payload, headers=auth_headers(buyer_token))
        assert r.status_code == 200, r.text
        addr_id = r.json()["id"]
        # list
        lst = requests.get(f"{BASE_URL}/api/addresses", headers=auth_headers(buyer_token))
        assert lst.status_code == 200
        assert any(a["id"] == addr_id for a in lst.json())

    def test_addresses_no_auth(self):
        r = requests.get(f"{BASE_URL}/api/addresses")
        assert r.status_code == 401

    def test_necesario_add_list_remove(self, buyer_token):
        prods = requests.get(f"{BASE_URL}/api/products").json()
        pid = prods[0]["id"]
        a = requests.post(f"{BASE_URL}/api/necesario/{pid}", headers=auth_headers(buyer_token))
        assert a.status_code == 200
        lst = requests.get(f"{BASE_URL}/api/necesario", headers=auth_headers(buyer_token))
        assert lst.status_code == 200
        assert any(p["id"] == pid for p in lst.json())
        d = requests.delete(f"{BASE_URL}/api/necesario/{pid}", headers=auth_headers(buyer_token))
        assert d.status_code == 200


# ---------- ORDERS ----------
class TestOrders:
    @pytest.fixture(scope="class")
    def order_setup(self, buyer_token, seller_token):
        # create address
        addr = requests.post(f"{BASE_URL}/api/addresses",
                             json={"label": "TEST_OrderAddr", "street": "Calle 1", "city": "GDL", "state": "Jalisco"},
                             headers=auth_headers(buyer_token)).json()
        # pick product
        prods = requests.get(f"{BASE_URL}/api/products").json()
        prod = next(p for p in prods if p["stock"] >= 2)
        initial_stock = prod["stock"]
        # create order
        r = requests.post(f"{BASE_URL}/api/orders", json={
            "items": [{"product_id": prod["id"], "quantity": 2}],
            "address_id": addr["id"], "payment_method": "card"
        }, headers=auth_headers(buyer_token))
        assert r.status_code == 200, r.text
        data = r.json()
        return {
            "order": data["orders"][0],
            "product": prod,
            "initial_stock": initial_stock,
            "addr_id": addr["id"],
        }

    def test_order_created_with_code_and_commission(self, order_setup):
        o = order_setup["order"]
        assert o["status"] == "pendiente"
        assert "delivery_code" in o
        assert len(o["delivery_code"]) == 6 and o["delivery_code"].isdigit()
        expected_sub = order_setup["product"]["price"] * 2
        assert abs(o["subtotal"] - expected_sub) < 0.01
        assert abs(o["commission"] - round(expected_sub * 0.06, 2)) < 0.01

    def test_stock_decremented(self, order_setup):
        pid = order_setup["product"]["id"]
        p = requests.get(f"{BASE_URL}/api/products/{pid}").json()["product"]
        assert p["stock"] == order_setup["initial_stock"] - 2

    def test_seller_does_not_see_delivery_code_in_list(self, order_setup, seller_token):
        r = requests.get(f"{BASE_URL}/api/orders", headers=auth_headers(seller_token))
        assert r.status_code == 200
        orders = r.json()
        target = [o for o in orders if o["id"] == order_setup["order"]["id"]]
        assert target, "Seller should see this order"
        assert "delivery_code" not in target[0]

    def test_buyer_sees_delivery_code(self, order_setup, buyer_token):
        r = requests.get(f"{BASE_URL}/api/orders", headers=auth_headers(buyer_token))
        target = next(o for o in r.json() if o["id"] == order_setup["order"]["id"])
        assert "delivery_code" in target

    def test_seller_status_transitions(self, order_setup, seller_token):
        oid = order_setup["order"]["id"]
        for st in ["aceptado", "preparando", "enviado"]:
            r = requests.patch(f"{BASE_URL}/api/orders/{oid}/status",
                               json={"status": st}, headers=auth_headers(seller_token))
            assert r.status_code == 200, f"{st}: {r.text}"
            assert r.json()["status"] == st

    def test_confirm_delivery_wrong_code(self, order_setup, buyer_token):
        oid = order_setup["order"]["id"]
        r = requests.post(f"{BASE_URL}/api/orders/{oid}/confirm-delivery",
                          json={"code": "000000"}, headers=auth_headers(buyer_token))
        assert r.status_code == 400

    def test_confirm_delivery_correct_code(self, order_setup, buyer_token):
        oid = order_setup["order"]["id"]
        code = order_setup["order"]["delivery_code"]
        r = requests.post(f"{BASE_URL}/api/orders/{oid}/confirm-delivery",
                          json={"code": code}, headers=auth_headers(buyer_token))
        assert r.status_code == 200
        # Verify via GET
        g = requests.get(f"{BASE_URL}/api/orders/{oid}", headers=auth_headers(buyer_token))
        assert g.json()["status"] == "entregado"

    def test_create_review_for_delivered(self, order_setup, buyer_token):
        oid = order_setup["order"]["id"]
        pid = order_setup["product"]["id"]
        r = requests.post(f"{BASE_URL}/api/reviews",
                          json={"product_id": pid, "order_id": oid, "rating": 5, "comment": "TEST review"},
                          headers=auth_headers(buyer_token))
        assert r.status_code == 200, r.text
        assert r.json()["rating"] == 5
        # Verify product rating updated
        p = requests.get(f"{BASE_URL}/api/products/{pid}").json()["product"]
        assert p["reviews_count"] >= 1


class TestOrderRejection:
    def test_reject_restores_stock(self, buyer_token, seller_token):
        addr = requests.post(f"{BASE_URL}/api/addresses",
                             json={"label": "TEST_RejAddr", "street": "C2", "city": "MX", "state": "MX"},
                             headers=auth_headers(buyer_token)).json()
        prods = requests.get(f"{BASE_URL}/api/products").json()
        prod = next(p for p in prods if p["stock"] >= 3)
        initial = prod["stock"]
        r = requests.post(f"{BASE_URL}/api/orders", json={
            "items": [{"product_id": prod["id"], "quantity": 3}],
            "address_id": addr["id"], "payment_method": "cash"
        }, headers=auth_headers(buyer_token))
        assert r.status_code == 200
        oid = r.json()["orders"][0]["id"]
        # stock decremented
        after_create = requests.get(f"{BASE_URL}/api/products/{prod['id']}").json()["product"]["stock"]
        assert after_create == initial - 3
        # reject
        rj = requests.patch(f"{BASE_URL}/api/orders/{oid}/status",
                            json={"status": "rechazado", "reason": "TEST sin stock real"},
                            headers=auth_headers(seller_token))
        assert rj.status_code == 200
        # stock restored
        after_rej = requests.get(f"{BASE_URL}/api/products/{prod['id']}").json()["product"]["stock"]
        assert after_rej == initial


# ---------- CHAT ----------
class TestChat:
    def test_start_chat_and_send_message(self, buyer_token, seller_token):
        # Get seller_id via login
        seller_user = requests.post(f"{BASE_URL}/api/auth/login",
                                    json={"email": "vendedor@upstore.mx", "password": "Seller123!"}).json()["user"]
        sid = seller_user["id"]
        r = requests.post(f"{BASE_URL}/api/chats/start/{sid}", headers=auth_headers(buyer_token))
        assert r.status_code == 200
        cid = r.json()["id"]
        m = requests.post(f"{BASE_URL}/api/chats/{cid}/messages",
                          json={"text": "TEST hola"}, headers=auth_headers(buyer_token))
        assert m.status_code == 200
        # get messages
        g = requests.get(f"{BASE_URL}/api/chats/{cid}/messages", headers=auth_headers(seller_token))
        assert g.status_code == 200
        assert any(msg["text"] == "TEST hola" for msg in g.json())


# ---------- VEGA AI ----------
class TestVega:
    def test_vega_chat_stream(self, buyer_token):
        r = requests.post(f"{BASE_URL}/api/vega/chat",
                          json={"session_id": f"TEST_{uuid.uuid4().hex[:6]}",
                                "message": "Recomiéndame un fertilizante para maíz en una palabra"},
                          headers=auth_headers(buyer_token), stream=True, timeout=60)
        assert r.status_code == 200
        assert "text/event-stream" in r.headers.get("content-type", "")
        got_delta = False
        got_done = False
        for line in r.iter_lines(decode_unicode=True):
            if not line or not line.startswith("data: "):
                continue
            payload = line[6:]
            if '"delta"' in payload:
                got_delta = True
            if '"done"' in payload:
                got_done = True
                break
        assert got_delta, "No deltas received from Vega stream"
        assert got_done


# ---------- ADMIN ----------
class TestAdmin:
    def test_admin_stats(self, admin_token):
        r = requests.get(f"{BASE_URL}/api/admin/stats", headers=auth_headers(admin_token))
        assert r.status_code == 200
        d = r.json()
        for k in ["buyers", "sellers", "products", "orders", "gmv", "commission_revenue"]:
            assert k in d

    def test_admin_stats_forbidden_for_buyer(self, buyer_token):
        r = requests.get(f"{BASE_URL}/api/admin/stats", headers=auth_headers(buyer_token))
        assert r.status_code == 403

    def test_admin_users_filter(self, admin_token):
        r = requests.get(f"{BASE_URL}/api/admin/users?role=seller&user_status=pending",
                         headers=auth_headers(admin_token))
        assert r.status_code == 200
        users = r.json()
        for u in users:
            assert u["role"] == "seller" and u["status"] == "pending"

    def test_admin_approve_reject_seller(self, admin_token):
        # Register new pending seller
        email = f"TEST_pending_{uuid.uuid4().hex[:6]}@upstore.mx"
        reg = requests.post(f"{BASE_URL}/api/auth/register", json={
            "email": email, "password": "Pass1234!", "name": "Pending Test",
            "role": "seller", "company": "TEST Co"
        }).json()
        uid = reg["user"]["id"]
        # approve
        a = requests.post(f"{BASE_URL}/api/admin/sellers/{uid}/approve", headers=auth_headers(admin_token))
        assert a.status_code == 200
        # verify
        users = requests.get(f"{BASE_URL}/api/admin/users", headers=auth_headers(admin_token)).json()
        target = next(u for u in users if u["id"] == uid)
        assert target["status"] == "active"
        # now login should work
        login_r = _login(email, "Pass1234!")
        assert login_r.status_code == 200
        # reject
        rj = requests.post(f"{BASE_URL}/api/admin/sellers/{uid}/reject", headers=auth_headers(admin_token))
        assert rj.status_code == 200
        users2 = requests.get(f"{BASE_URL}/api/admin/users", headers=auth_headers(admin_token)).json()
        target2 = next(u for u in users2 if u["id"] == uid)
        assert target2["status"] == "rejected"


# ---------- SELLER STATS ----------
class TestSellerStats:
    def test_seller_stats(self, seller_token):
        r = requests.get(f"{BASE_URL}/api/seller/stats", headers=auth_headers(seller_token))
        assert r.status_code == 200
        d = r.json()
        for k in ["revenue", "net_after_commission", "orders_delivered", "orders_pending", "orders_total", "products"]:
            assert k in d
        # net_after_commission == revenue * 0.94
        if d["revenue"] > 0:
            assert abs(d["net_after_commission"] - round(d["revenue"] * 0.94, 2)) < 0.01

    def test_seller_stats_forbidden_for_buyer(self, buyer_token):
        r = requests.get(f"{BASE_URL}/api/seller/stats", headers=auth_headers(buyer_token))
        assert r.status_code == 403
