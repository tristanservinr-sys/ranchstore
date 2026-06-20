"""
UP Store - Marketplace Agrícola Inteligente con IA Vega
FastAPI Backend + MongoDB + JWT + WebSockets + Claude Sonnet 4.5
"""
import os
import uuid
import json
import logging
import asyncio
import random
import string
from pathlib import Path
from datetime import datetime, timedelta, timezone
from typing import List, Optional, Dict, Any, Literal

import bcrypt
import jwt
from dotenv import load_dotenv
from fastapi import (
    FastAPI, APIRouter, Depends, HTTPException, status,
    WebSocket, WebSocketDisconnect, Header
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field

# Emergent integrations for Vega AI
from emergentintegrations.llm.chat import LlmChat, UserMessage, TextDelta, StreamDone

# ---------- ENV ----------
ROOT = Path(__file__).parent
load_dotenv(ROOT / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ.get("JWT_SECRET", "change-me")
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "admin@upstore.mx")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "Admin123!")
JWT_ALG = "HS256"
JWT_EXP_DAYS = 14

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("upstore")

# ---------- DB ----------
client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# ---------- APP ----------
app = FastAPI(title="UP Store API")
api = APIRouter(prefix="/api")

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------- MODELS ----------
Role = Literal["buyer", "seller", "admin"]
UserStatus = Literal["pending", "active", "rejected"]
OrderStatus = Literal["pendiente", "aceptado", "preparando", "enviado", "entregado", "rechazado", "cancelado"]


class RegisterIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6)
    name: str
    phone: Optional[str] = None
    role: Role = "buyer"
    # seller-only fields
    rfc: Optional[str] = None
    company: Optional[str] = None


class LoginIn(BaseModel):
    email: EmailStr
    password: str


class AddressIn(BaseModel):
    label: str
    street: str
    city: str
    state: str
    municipio: Optional[str] = None
    zip: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    is_primary: bool = False


class ProductIn(BaseModel):
    name: str
    category: str
    price: float
    stock: int
    unit: str = "kg"
    description: str
    images: List[str] = []  # base64 or URL
    origin_state: Optional[str] = None
    origin_municipio: Optional[str] = None
    main_use: Optional[str] = None
    recommended_crop: Optional[str] = None
    season: Optional[str] = None


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[str] = None
    price: Optional[float] = None
    stock: Optional[int] = None
    unit: Optional[str] = None
    description: Optional[str] = None
    images: Optional[List[str]] = None
    main_use: Optional[str] = None
    recommended_crop: Optional[str] = None
    season: Optional[str] = None


class CartItemIn(BaseModel):
    product_id: str
    quantity: int


class OrderIn(BaseModel):
    items: List[CartItemIn]
    address_id: str
    payment_method: Literal["card", "cash"] = "card"
    notes: Optional[str] = None


class OrderStatusUpdate(BaseModel):
    status: OrderStatus
    reason: Optional[str] = None


class DeliveryConfirm(BaseModel):
    code: str


class ReviewIn(BaseModel):
    product_id: str
    order_id: str
    rating: int = Field(ge=1, le=5)
    comment: Optional[str] = None


class MessageIn(BaseModel):
    text: str


class VegaChatIn(BaseModel):
    session_id: str
    message: str
    context: Optional[Dict[str, Any]] = None  # e.g. {"role":"buyer","cart":[...]}


# ---------- HELPERS ----------
def now() -> datetime:
    return datetime.now(timezone.utc)


def to_iso(dt: Any) -> Any:
    if isinstance(dt, datetime):
        return dt.isoformat()
    return dt


def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False


def make_token(user_id: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "role": role,
        "exp": now() + timedelta(days=JWT_EXP_DAYS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


def gen_delivery_code() -> str:
    return "".join(random.choices(string.digits, k=6))


def serialize(doc: dict) -> dict:
    if not doc:
        return doc
    out = {k: v for k, v in doc.items() if k != "_id"}
    out.pop("password_hash", None)
    for k, v in list(out.items()):
        if isinstance(v, datetime):
            out[k] = v.isoformat()
    return out


async def get_user_from_token(authorization: Optional[str]) -> dict:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Missing or invalid auth header")
    token = authorization.split(" ", 1)[1]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid token")
    user = await db.users.find_one({"id": payload["sub"]})
    if not user:
        raise HTTPException(401, "User not found")
    return user


async def require_auth(authorization: Optional[str] = Header(None)) -> dict:
    return await get_user_from_token(authorization)


def require_role(*roles: str):
    async def dep(user: dict = Depends(require_auth)):
        if user["role"] not in roles:
            raise HTTPException(403, f"Requires role: {roles}")
        if user["role"] == "seller" and user.get("status") != "active":
            raise HTTPException(403, "Seller account pending approval")
        return user
    return dep


# ---------- AUTH ----------
@api.post("/auth/register")
async def register(data: RegisterIn):
    if await db.users.find_one({"email": data.email.lower()}):
        raise HTTPException(400, "Email already registered")
    user_status = "pending" if data.role == "seller" else "active"
    user_id = str(uuid.uuid4())
    doc = {
        "id": user_id,
        "email": data.email.lower(),
        "password_hash": hash_password(data.password),
        "name": data.name,
        "phone": data.phone,
        "role": data.role,
        "status": user_status,
        "rfc": data.rfc,
        "company": data.company,
        "rating": 0.0,
        "avatar": None,
        "created_at": now(),
    }
    await db.users.insert_one(doc)
    token = make_token(user_id, data.role) if user_status == "active" else None
    return {"user": serialize(doc), "token": token, "pending_approval": user_status == "pending"}


@api.post("/auth/login")
async def login(data: LoginIn):
    user = await db.users.find_one({"email": data.email.lower()})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(401, "Invalid credentials")
    if user["role"] == "seller" and user["status"] != "active":
        raise HTTPException(403, "Seller account pending approval by UP Store admin")
    token = make_token(user["id"], user["role"])
    return {"user": serialize(user), "token": token}


@api.get("/auth/me")
async def me(user: dict = Depends(require_auth)):
    return serialize(user)


# ---------- ADDRESSES ----------
@api.get("/addresses")
async def list_addresses(user: dict = Depends(require_auth)):
    docs = await db.addresses.find({"user_id": user["id"]}).to_list(100)
    return [serialize(d) for d in docs]


@api.post("/addresses")
async def add_address(data: AddressIn, user: dict = Depends(require_auth)):
    addr_id = str(uuid.uuid4())
    doc = {"id": addr_id, "user_id": user["id"], **data.model_dump(), "created_at": now()}
    if data.is_primary:
        await db.addresses.update_many({"user_id": user["id"]}, {"$set": {"is_primary": False}})
    await db.addresses.insert_one(doc)
    return serialize(doc)


@api.delete("/addresses/{addr_id}")
async def del_address(addr_id: str, user: dict = Depends(require_auth)):
    res = await db.addresses.delete_one({"id": addr_id, "user_id": user["id"]})
    if res.deleted_count == 0:
        raise HTTPException(404, "Not found")
    return {"ok": True}


# ---------- PRODUCTS ----------
@api.get("/products")
async def list_products(
    q: Optional[str] = None,
    category: Optional[str] = None,
    seller_id: Optional[str] = None,
    limit: int = 50,
):
    query: Dict[str, Any] = {"active": True}
    if q:
        query["$or"] = [
            {"name": {"$regex": q, "$options": "i"}},
            {"description": {"$regex": q, "$options": "i"}},
            {"category": {"$regex": q, "$options": "i"}},
        ]
    if category and category != "all":
        query["category"] = category
    if seller_id:
        query["seller_id"] = seller_id
    docs = await db.products.find(query).sort("created_at", -1).to_list(limit)
    return [serialize(d) for d in docs]


@api.get("/products/categories")
async def categories():
    cats = await db.products.distinct("category", {"active": True})
    return cats


@api.get("/products/{pid}")
async def get_product(pid: str):
    p = await db.products.find_one({"id": pid})
    if not p:
        raise HTTPException(404, "Product not found")
    # enrich with seller + reviews
    seller = await db.users.find_one({"id": p["seller_id"]})
    reviews = await db.reviews.find({"product_id": pid}).sort("created_at", -1).to_list(50)
    return {
        "product": serialize(p),
        "seller": {"id": seller["id"], "name": seller.get("company") or seller["name"], "rating": seller.get("rating", 0)} if seller else None,
        "reviews": [serialize(r) for r in reviews],
    }


@api.post("/products")
async def create_product(data: ProductIn, user: dict = Depends(require_role("seller"))):
    pid = str(uuid.uuid4())
    doc = {
        "id": pid,
        "seller_id": user["id"],
        "active": True,
        "rating": 0.0,
        "reviews_count": 0,
        **data.model_dump(),
        "created_at": now(),
    }
    await db.products.insert_one(doc)
    return serialize(doc)


@api.patch("/products/{pid}")
async def update_product(pid: str, data: ProductUpdate, user: dict = Depends(require_role("seller", "admin"))):
    p = await db.products.find_one({"id": pid})
    if not p:
        raise HTTPException(404, "Not found")
    if user["role"] == "seller" and p["seller_id"] != user["id"]:
        raise HTTPException(403, "Not your product")
    updates = {k: v for k, v in data.model_dump().items() if v is not None}
    await db.products.update_one({"id": pid}, {"$set": updates})
    new_p = await db.products.find_one({"id": pid})
    return serialize(new_p)


@api.delete("/products/{pid}")
async def delete_product(pid: str, user: dict = Depends(require_role("seller", "admin"))):
    p = await db.products.find_one({"id": pid})
    if not p:
        raise HTTPException(404, "Not found")
    if user["role"] == "seller" and p["seller_id"] != user["id"]:
        raise HTTPException(403, "Not your product")
    await db.products.update_one({"id": pid}, {"$set": {"active": False}})
    return {"ok": True}


# ---------- "Necesario" (saved) ----------
@api.get("/necesario")
async def list_necesario(user: dict = Depends(require_role("buyer"))):
    saved = await db.necesario.find({"user_id": user["id"]}).to_list(200)
    pids = [s["product_id"] for s in saved]
    products = await db.products.find({"id": {"$in": pids}}).to_list(200)
    return [serialize(p) for p in products]


@api.post("/necesario/{pid}")
async def add_necesario(pid: str, user: dict = Depends(require_role("buyer"))):
    if await db.necesario.find_one({"user_id": user["id"], "product_id": pid}):
        return {"ok": True, "already": True}
    await db.necesario.insert_one({"id": str(uuid.uuid4()), "user_id": user["id"], "product_id": pid, "created_at": now()})
    return {"ok": True}


@api.delete("/necesario/{pid}")
async def del_necesario(pid: str, user: dict = Depends(require_role("buyer"))):
    await db.necesario.delete_one({"user_id": user["id"], "product_id": pid})
    return {"ok": True}


# ---------- ORDERS ----------
@api.post("/orders")
async def create_order(data: OrderIn, user: dict = Depends(require_role("buyer"))):
    if not data.items:
        raise HTTPException(400, "Empty cart")
    # validate items + group by seller
    sellers: Dict[str, list] = {}
    total = 0.0
    for it in data.items:
        p = await db.products.find_one({"id": it.product_id})
        if not p or not p.get("active"):
            raise HTTPException(400, f"Product {it.product_id} unavailable")
        if p["stock"] < it.quantity:
            raise HTTPException(400, f"Insufficient stock for {p['name']}")
        line = p["price"] * it.quantity
        total += line
        sellers.setdefault(p["seller_id"], []).append({
            "product_id": p["id"],
            "name": p["name"],
            "image": (p.get("images") or [None])[0],
            "price": p["price"],
            "quantity": it.quantity,
            "subtotal": line,
        })

    address = await db.addresses.find_one({"id": data.address_id, "user_id": user["id"]})
    if not address:
        raise HTTPException(400, "Address not found")

    orders_created = []
    for seller_id, items in sellers.items():
        sub = sum(i["subtotal"] for i in items)
        commission = round(sub * 0.06, 2)
        oid = str(uuid.uuid4())
        delivery_code = gen_delivery_code()
        doc = {
            "id": oid,
            "buyer_id": user["id"],
            "buyer_name": user["name"],
            "seller_id": seller_id,
            "items": items,
            "subtotal": sub,
            "commission": commission,
            "total": sub,  # buyer pays sub; commission is platform fee from seller
            "status": "pendiente",
            "payment_method": data.payment_method,
            "delivery_code": delivery_code,
            "delivery_code_verified": False,
            "address": serialize(address),
            "notes": data.notes,
            "rejection_reason": None,
            "created_at": now(),
            "updated_at": now(),
            "status_history": [{"status": "pendiente", "at": now().isoformat()}],
        }
        await db.orders.insert_one(doc)
        orders_created.append(serialize(doc))
        # decrement stock
        for it in items:
            await db.products.update_one({"id": it["product_id"]}, {"$inc": {"stock": -it["quantity"]}})

    return {"orders": orders_created, "total": total, "count": len(orders_created)}


@api.get("/orders")
async def list_orders(user: dict = Depends(require_auth), status: Optional[str] = None):
    query: Dict[str, Any] = {}
    if user["role"] == "buyer":
        query["buyer_id"] = user["id"]
    elif user["role"] == "seller":
        query["seller_id"] = user["id"]
    if status:
        query["status"] = status
    docs = await db.orders.find(query).sort("created_at", -1).to_list(200)
    # Hide delivery code from seller until delivered
    result = []
    for d in docs:
        s = serialize(d)
        if user["role"] == "seller":
            s.pop("delivery_code", None)
        result.append(s)
    return result


@api.get("/orders/{oid}")
async def get_order(oid: str, user: dict = Depends(require_auth)):
    o = await db.orders.find_one({"id": oid})
    if not o:
        raise HTTPException(404, "Not found")
    if user["role"] == "buyer" and o["buyer_id"] != user["id"]:
        raise HTTPException(403, "Forbidden")
    if user["role"] == "seller" and o["seller_id"] != user["id"]:
        raise HTTPException(403, "Forbidden")
    s = serialize(o)
    if user["role"] == "seller":
        s.pop("delivery_code", None)
    return s


@api.patch("/orders/{oid}/status")
async def update_order_status(oid: str, data: OrderStatusUpdate, user: dict = Depends(require_auth)):
    o = await db.orders.find_one({"id": oid})
    if not o:
        raise HTTPException(404, "Not found")

    new_status = data.status
    if user["role"] == "seller":
        if o["seller_id"] != user["id"]:
            raise HTTPException(403, "Forbidden")
        if new_status not in ("aceptado", "preparando", "enviado", "rechazado"):
            raise HTTPException(400, "Invalid status transition for seller")
    elif user["role"] == "buyer":
        if o["buyer_id"] != user["id"]:
            raise HTTPException(403, "Forbidden")
        if new_status != "cancelado" or o["status"] not in ("pendiente",):
            raise HTTPException(400, "Buyer can only cancel pending orders")
    elif user["role"] != "admin":
        raise HTTPException(403, "Forbidden")

    update = {
        "status": new_status,
        "updated_at": now(),
        "rejection_reason": data.reason if new_status == "rechazado" else o.get("rejection_reason"),
    }
    await db.orders.update_one({"id": oid}, {
        "$set": update,
        "$push": {"status_history": {"status": new_status, "at": now().isoformat(), "reason": data.reason}}
    })

    # If rejected/cancelled, restore stock
    if new_status in ("rechazado", "cancelado"):
        for it in o["items"]:
            await db.products.update_one({"id": it["product_id"]}, {"$inc": {"stock": it["quantity"]}})

    return {"ok": True, "status": new_status}


@api.post("/orders/{oid}/confirm-delivery")
async def confirm_delivery(oid: str, data: DeliveryConfirm, user: dict = Depends(require_role("buyer"))):
    o = await db.orders.find_one({"id": oid})
    if not o or o["buyer_id"] != user["id"]:
        raise HTTPException(404, "Not found")
    if o["status"] != "enviado":
        raise HTTPException(400, "Order must be 'enviado' to confirm")
    if data.code != o["delivery_code"]:
        raise HTTPException(400, "Invalid delivery code")
    await db.orders.update_one({"id": oid}, {
        "$set": {"status": "entregado", "delivery_code_verified": True, "updated_at": now()},
        "$push": {"status_history": {"status": "entregado", "at": now().isoformat()}}
    })
    return {"ok": True}


# ---------- REVIEWS ----------
@api.post("/reviews")
async def create_review(data: ReviewIn, user: dict = Depends(require_role("buyer"))):
    o = await db.orders.find_one({"id": data.order_id, "buyer_id": user["id"]})
    if not o or o["status"] != "entregado":
        raise HTTPException(400, "Can only review delivered orders")
    rid = str(uuid.uuid4())
    doc = {
        "id": rid,
        "product_id": data.product_id,
        "order_id": data.order_id,
        "buyer_id": user["id"],
        "buyer_name": user["name"],
        "rating": data.rating,
        "comment": data.comment,
        "created_at": now(),
    }
    await db.reviews.insert_one(doc)
    # Update product avg
    agg = await db.reviews.aggregate([
        {"$match": {"product_id": data.product_id}},
        {"$group": {"_id": None, "avg": {"$avg": "$rating"}, "count": {"$sum": 1}}}
    ]).to_list(1)
    if agg:
        await db.products.update_one(
            {"id": data.product_id},
            {"$set": {"rating": round(agg[0]["avg"], 2), "reviews_count": agg[0]["count"]}}
        )
    return serialize(doc)


# ---------- CHAT (Buyer <-> Seller) ----------
@api.get("/chats")
async def list_chats(user: dict = Depends(require_auth)):
    field = "buyer_id" if user["role"] == "buyer" else "seller_id"
    chats = await db.chats.find({field: user["id"]}).sort("updated_at", -1).to_list(100)
    out = []
    for c in chats:
        other_id = c["seller_id"] if user["role"] == "buyer" else c["buyer_id"]
        other = await db.users.find_one({"id": other_id})
        s = serialize(c)
        s["other_name"] = (other.get("company") or other["name"]) if other else "Unknown"
        out.append(s)
    return out


@api.get("/chats/{chat_id}/messages")
async def get_messages(chat_id: str, user: dict = Depends(require_auth)):
    chat = await db.chats.find_one({"id": chat_id})
    if not chat or user["id"] not in (chat["buyer_id"], chat["seller_id"]):
        raise HTTPException(404, "Not found")
    msgs = await db.messages.find({"chat_id": chat_id}).sort("created_at", 1).to_list(500)
    return [serialize(m) for m in msgs]


@api.post("/chats/start/{seller_id}")
async def start_chat(seller_id: str, user: dict = Depends(require_role("buyer"))):
    existing = await db.chats.find_one({"buyer_id": user["id"], "seller_id": seller_id})
    if existing:
        return serialize(existing)
    cid = str(uuid.uuid4())
    doc = {
        "id": cid, "buyer_id": user["id"], "seller_id": seller_id,
        "last_message": "", "created_at": now(), "updated_at": now()
    }
    await db.chats.insert_one(doc)
    return serialize(doc)


@api.post("/chats/{chat_id}/messages")
async def send_message(chat_id: str, data: MessageIn, user: dict = Depends(require_auth)):
    chat = await db.chats.find_one({"id": chat_id})
    if not chat or user["id"] not in (chat["buyer_id"], chat["seller_id"]):
        raise HTTPException(404, "Chat not found")
    mid = str(uuid.uuid4())
    msg = {
        "id": mid, "chat_id": chat_id, "sender_id": user["id"], "sender_name": user["name"],
        "text": data.text, "created_at": now()
    }
    await db.messages.insert_one(msg)
    await db.chats.update_one({"id": chat_id}, {"$set": {"last_message": data.text, "updated_at": now()}})
    # broadcast over WS
    await ws_manager.broadcast_chat(chat_id, serialize(msg))
    return serialize(msg)


# ---------- WEBSOCKET ----------
class WSManager:
    def __init__(self):
        self.rooms: Dict[str, List[WebSocket]] = {}

    async def join(self, chat_id: str, ws: WebSocket):
        await ws.accept()
        self.rooms.setdefault(chat_id, []).append(ws)

    def leave(self, chat_id: str, ws: WebSocket):
        if chat_id in self.rooms and ws in self.rooms[chat_id]:
            self.rooms[chat_id].remove(ws)

    async def broadcast_chat(self, chat_id: str, message: dict):
        for ws in list(self.rooms.get(chat_id, [])):
            try:
                await ws.send_json(message)
            except Exception:
                pass


ws_manager = WSManager()


@app.websocket("/api/ws/chat/{chat_id}")
async def chat_ws(websocket: WebSocket, chat_id: str):
    await ws_manager.join(chat_id, websocket)
    try:
        while True:
            await websocket.receive_text()  # keep alive / ignore client send for now
    except WebSocketDisconnect:
        ws_manager.leave(chat_id, websocket)


# ---------- VEGA AI (Claude Sonnet 4.5) ----------
VEGA_SYSTEM_BUYER = """Eres "Vega", un asistente experto agrónomo profesional, amigable y orientado a resultados de UP Store, el marketplace agrícola líder en México.

Tu personalidad:
- Hablas en español mexicano, cálido pero profesional.
- Eres experto en agricultura mexicana: maíz, frijol, chile, tomate, aguacate, café, fertilizantes, herbicidas, semillas.
- Conoces las temporadas de siembra y cosecha de México.
- Recomiendas productos basándote en cultivo, temporada, estado/municipio, presupuesto y problema agrícola.

Tus funciones para compradores:
1. Recomendar productos del catálogo UP Store según necesidad.
2. Comparar alternativas con ventajas y desventajas claras.
3. Explicar para qué sirve cada producto y cómo aplicarlo.
4. Sugerir alternativas cuando un pedido sea rechazado.
5. Asesorar sobre problemas agrícolas (plagas, suelos, sequía).

Formato: respuestas concisas (máximo 4 párrafos), con bullets cuando sea útil, sin markdown excesivo. Si recomiendas productos del catálogo, menciona su nombre."""

VEGA_SYSTEM_SELLER = """Eres "Vega", asistente IA agrónomo de UP Store enfocado en ayudar a vendedores (productores y empresas agrícolas) en México.

Tus funciones para vendedores:
1. Analizar ventas y detectar productos con bajo rendimiento.
2. Recomendar mejoras de precio, descripción o foto.
3. Comparar productos contra la competencia del marketplace.
4. Detectar tendencias y productos con alta demanda en México.
5. Generar insights de negocio accionables.

Habla en español mexicano, profesional y directo. Respuestas concisas con bullets cuando útil. Cuando te den datos de ventas, da recomendaciones concretas."""


@api.post("/vega/chat")
async def vega_chat(data: VegaChatIn, user: dict = Depends(require_auth)):
    system = VEGA_SYSTEM_SELLER if user["role"] == "seller" else VEGA_SYSTEM_BUYER

    # Inject context (recent products list for buyer, sales for seller)
    context_str = ""
    if user["role"] == "buyer":
        prods = await db.products.find({"active": True}).sort("rating", -1).limit(8).to_list(8)
        if prods:
            context_str = "\n\nCatálogo destacado disponible ahora:\n" + "\n".join(
                f"- {p['name']} ({p['category']}) - ${p['price']}/{p['unit']} - {p.get('origin_state','MX')}"
                for p in prods
            )
    elif user["role"] == "seller":
        my_prods = await db.products.find({"seller_id": user["id"]}).to_list(20)
        my_orders = await db.orders.find({"seller_id": user["id"]}).to_list(50)
        context_str = f"\n\nTienes {len(my_prods)} productos y {len(my_orders)} pedidos en total."

    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=data.session_id,
        system_message=system + context_str,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")

    user_msg = UserMessage(text=data.message)

    async def event_generator():
        full = ""
        try:
            async for ev in chat.stream_message(user_msg):
                if isinstance(ev, TextDelta):
                    full += ev.content
                    yield f"data: {json.dumps({'delta': ev.content})}\n\n"
                elif isinstance(ev, StreamDone):
                    break
        except Exception as e:
            log.exception("Vega error")
            yield f"data: {json.dumps({'error': str(e)})}\n\n"
        # persist
        await db.vega_messages.insert_one({
            "id": str(uuid.uuid4()),
            "session_id": data.session_id,
            "user_id": user["id"],
            "role_user": user["role"],
            "user_text": data.message,
            "vega_text": full,
            "created_at": now(),
        })
        yield f"data: {json.dumps({'done': True})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@api.get("/vega/history/{session_id}")
async def vega_history(session_id: str, user: dict = Depends(require_auth)):
    msgs = await db.vega_messages.find({"session_id": session_id, "user_id": user["id"]}).sort("created_at", 1).to_list(200)
    return [serialize(m) for m in msgs]


# ---------- ADMIN ----------
@api.get("/admin/stats")
async def admin_stats(user: dict = Depends(require_role("admin"))):
    total_buyers = await db.users.count_documents({"role": "buyer"})
    total_sellers = await db.users.count_documents({"role": "seller", "status": "active"})
    pending_sellers = await db.users.count_documents({"role": "seller", "status": "pending"})
    total_products = await db.products.count_documents({"active": True})
    total_orders = await db.orders.count_documents({})

    agg = await db.orders.aggregate([
        {"$match": {"status": {"$in": ["entregado", "enviado", "aceptado", "preparando"]}}},
        {"$group": {"_id": None, "gmv": {"$sum": "$total"}, "commission": {"$sum": "$commission"}}}
    ]).to_list(1)
    gmv = agg[0]["gmv"] if agg else 0
    commission = agg[0]["commission"] if agg else 0
    return {
        "buyers": total_buyers,
        "sellers": total_sellers,
        "pending_sellers": pending_sellers,
        "products": total_products,
        "orders": total_orders,
        "gmv": round(gmv, 2),
        "commission_revenue": round(commission, 2),
    }


@api.get("/admin/users")
async def admin_users(user: dict = Depends(require_role("admin")), role: Optional[str] = None, user_status: Optional[str] = None):
    q: Dict[str, Any] = {}
    if role:
        q["role"] = role
    if user_status:
        q["status"] = user_status
    docs = await db.users.find(q).sort("created_at", -1).to_list(500)
    return [serialize(d) for d in docs]


@api.post("/admin/sellers/{user_id}/approve")
async def approve_seller(user_id: str, user: dict = Depends(require_role("admin"))):
    res = await db.users.update_one({"id": user_id, "role": "seller"}, {"$set": {"status": "active"}})
    if res.matched_count == 0:
        raise HTTPException(404, "Seller not found")
    return {"ok": True}


@api.post("/admin/sellers/{user_id}/reject")
async def reject_seller(user_id: str, user: dict = Depends(require_role("admin"))):
    res = await db.users.update_one({"id": user_id, "role": "seller"}, {"$set": {"status": "rejected"}})
    if res.matched_count == 0:
        raise HTTPException(404, "Seller not found")
    return {"ok": True}


@api.get("/admin/orders")
async def admin_orders(user: dict = Depends(require_role("admin"))):
    docs = await db.orders.find({}).sort("created_at", -1).to_list(500)
    return [serialize(d) for d in docs]


# ---------- SELLER DASHBOARD ----------
@api.get("/seller/stats")
async def seller_stats(user: dict = Depends(require_role("seller"))):
    my_orders = await db.orders.find({"seller_id": user["id"]}).to_list(1000)
    total_revenue = sum(o["total"] for o in my_orders if o["status"] in ("entregado", "enviado", "aceptado", "preparando"))
    delivered = sum(1 for o in my_orders if o["status"] == "entregado")
    pending = sum(1 for o in my_orders if o["status"] == "pendiente")
    products = await db.products.count_documents({"seller_id": user["id"], "active": True})
    return {
        "revenue": round(total_revenue, 2),
        "net_after_commission": round(total_revenue * 0.94, 2),
        "orders_delivered": delivered,
        "orders_pending": pending,
        "orders_total": len(my_orders),
        "products": products,
    }


# ---------- SEED DATA ----------
@app.on_event("startup")
async def startup():
    # Indexes
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.products.create_index("id", unique=True)
    await db.orders.create_index("id", unique=True)

    # Admin
    if not await db.users.find_one({"email": ADMIN_EMAIL}):
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": ADMIN_EMAIL,
            "password_hash": hash_password(ADMIN_PASSWORD),
            "name": "UP Store Admin",
            "role": "admin",
            "status": "active",
            "created_at": now(),
        })
        log.info(f"Seeded admin: {ADMIN_EMAIL}")

    # Demo buyer
    if not await db.users.find_one({"email": "comprador@upstore.mx"}):
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": "comprador@upstore.mx",
            "password_hash": hash_password("Buyer123!"),
            "name": "Juan Pérez",
            "phone": "+52 55 1234 5678",
            "role": "buyer",
            "status": "active",
            "created_at": now(),
        })

    # Demo seller
    seller = await db.users.find_one({"email": "vendedor@upstore.mx"})
    if not seller:
        seller_id = str(uuid.uuid4())
        seller_doc = {
            "id": seller_id,
            "email": "vendedor@upstore.mx",
            "password_hash": hash_password("Seller123!"),
            "name": "María González",
            "phone": "+52 33 9876 5432",
            "role": "seller",
            "status": "active",
            "company": "AgroVerde de Jalisco SA de CV",
            "rfc": "AGV150301AB1",
            "rating": 4.7,
            "created_at": now(),
        }
        await db.users.insert_one(seller_doc)
        seller = seller_doc

    # Pending seller (for admin approval flow demo)
    if not await db.users.find_one({"email": "pendiente@upstore.mx"}):
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "email": "pendiente@upstore.mx",
            "password_hash": hash_password("Pending123!"),
            "name": "Roberto Sánchez",
            "phone": "+52 81 5555 0000",
            "role": "seller",
            "status": "pending",
            "company": "Semillas del Norte",
            "rfc": "SDN180101XY2",
            "created_at": now(),
        })

    # Demo products
    if await db.products.count_documents({}) == 0:
        sid = seller["id"]
        demo_products = [
            {
                "name": "Semilla de Maíz Híbrido Pioneer P3055",
                "category": "Semillas",
                "price": 1850.00, "stock": 120, "unit": "saco 25kg",
                "description": "Semilla de maíz híbrido de alto rendimiento, resistente a sequía. Ideal para tierras del Bajío y norte de México.",
                "images": ["https://images.pexels.com/photos/32938346/pexels-photo-32938346.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"],
                "origin_state": "Jalisco", "origin_municipio": "Tepatitlán",
                "main_use": "Siembra comercial de maíz blanco",
                "recommended_crop": "Maíz", "season": "Primavera-Verano",
                "rating": 4.8, "reviews_count": 12,
            },
            {
                "name": "Fertilizante Urea 46% Nitrógeno",
                "category": "Fertilizantes",
                "price": 720.00, "stock": 350, "unit": "saco 50kg",
                "description": "Fertilizante nitrogenado granular de alta pureza. Aporta nitrógeno esencial para crecimiento foliar.",
                "images": ["https://images.pexels.com/photos/3963207/pexels-photo-3963207.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"],
                "origin_state": "Veracruz", "origin_municipio": "Coatzacoalcos",
                "main_use": "Nutrición nitrogenada en maíz, sorgo, trigo y hortalizas",
                "recommended_crop": "Maíz, Sorgo, Trigo", "season": "Todo el año",
                "rating": 4.6, "reviews_count": 28,
            },
            {
                "name": "Herbicida Glifosato 360 (5L)",
                "category": "Agroquímicos",
                "price": 540.00, "stock": 80, "unit": "bidón 5L",
                "description": "Herbicida sistémico no selectivo para control de malezas anuales y perennes. Listo para diluir.",
                "images": ["https://images.unsplash.com/photo-1633509966230-1f2d8801105b?crop=entropy&cs=srgb&fm=jpg&q=85&w=940"],
                "origin_state": "Sinaloa", "origin_municipio": "Culiacán",
                "main_use": "Control de malezas en pre-siembra",
                "recommended_crop": "Maíz, Frijol, Sorgo", "season": "Pre-siembra",
                "rating": 4.4, "reviews_count": 18,
            },
            {
                "name": "Semilla de Frijol Negro Jamapa",
                "category": "Semillas",
                "price": 380.00, "stock": 200, "unit": "kg",
                "description": "Variedad de frijol negro mexicano tradicional. Alto rendimiento y excelente sabor.",
                "images": ["https://images.pexels.com/photos/3963207/pexels-photo-3963207.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"],
                "origin_state": "Veracruz", "origin_municipio": "Jamapa",
                "main_use": "Producción comercial de frijol",
                "recommended_crop": "Frijol", "season": "Primavera-Verano",
                "rating": 4.9, "reviews_count": 22,
            },
            {
                "name": "Tomate Saladette en Fresco",
                "category": "Cosecha",
                "price": 28.00, "stock": 800, "unit": "kg",
                "description": "Jitomate saladette de invernadero, calidad de exportación. Cosechado directo del productor.",
                "images": ["https://images.pexels.com/photos/19689779/pexels-photo-19689779.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"],
                "origin_state": "Sinaloa", "origin_municipio": "Culiacán",
                "main_use": "Consumo en fresco / restaurantes",
                "recommended_crop": "—", "season": "Otoño-Invierno",
                "rating": 4.7, "reviews_count": 35,
            },
            {
                "name": "Fungicida Mancozeb 80% WP",
                "category": "Agroquímicos",
                "price": 285.00, "stock": 60, "unit": "bolsa 1kg",
                "description": "Fungicida protector de amplio espectro contra tizón, mildiu y antracnosis.",
                "images": ["https://images.pexels.com/photos/29465456/pexels-photo-29465456.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"],
                "origin_state": "Guanajuato", "origin_municipio": "Celaya",
                "main_use": "Control preventivo de enfermedades fungosas",
                "recommended_crop": "Tomate, Papa, Chile", "season": "Húmedo",
                "rating": 4.5, "reviews_count": 14,
            },
            {
                "name": "Semilla de Chile Jalapeño M",
                "category": "Semillas",
                "price": 1100.00, "stock": 90, "unit": "lata 100g",
                "description": "Semilla certificada de chile jalapeño M, alto rendimiento y picor intenso.",
                "images": ["https://images.pexels.com/photos/32938346/pexels-photo-32938346.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"],
                "origin_state": "Chihuahua", "origin_municipio": "Delicias",
                "main_use": "Siembra de chile fresco e industrial",
                "recommended_crop": "Chile", "season": "Primavera",
                "rating": 4.6, "reviews_count": 9,
            },
            {
                "name": "Sulfato de Potasio (50kg)",
                "category": "Fertilizantes",
                "price": 980.00, "stock": 150, "unit": "saco 50kg",
                "description": "Fuente de potasio y azufre soluble. Mejora calidad y resistencia de frutos.",
                "images": ["https://images.pexels.com/photos/3963207/pexels-photo-3963207.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940"],
                "origin_state": "Tamaulipas", "origin_municipio": "Altamira",
                "main_use": "Engrose y calidad de fruto en cucurbitáceas y solanáceas",
                "recommended_crop": "Tomate, Chile, Sandía", "season": "Floración",
                "rating": 4.7, "reviews_count": 11,
            },
        ]
        for p in demo_products:
            await db.products.insert_one({
                "id": str(uuid.uuid4()),
                "seller_id": sid,
                "active": True,
                "created_at": now(),
                **p,
            })
        log.info("Seeded demo products")


@app.on_event("shutdown")
async def shutdown():
    client.close()


app.include_router(api)


@app.get("/")
async def health():
    return {"status": "ok", "service": "UP Store API"}
