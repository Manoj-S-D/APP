from fastapi import APIRouter, HTTPException, Depends
from motor.motor_asyncio import AsyncIOMotorClient
from models.order import Order, OrderCreate, OrderStatusUpdate, OrderResponse
from models.loyalty import LoyaltyTransaction
from middleware.auth_middleware import get_current_user, require_admin
from utils.helpers import validate_coupon, calculate_loyalty_points
from typing import List
from datetime import datetime, timezone
import os

router = APIRouter(prefix="/orders", tags=["Orders"])

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

@router.post("/", response_model=Order)
async def create_order(order_data: OrderCreate, current_user: dict = Depends(get_current_user)):
    order_dict = order_data.model_dump()
    order_dict['user_id'] = current_user['user_id']
    
    order = Order(**order_dict)
    order_doc = order.model_dump()
    order_doc['created_at'] = order_doc['created_at'].isoformat()
    order_doc['updated_at'] = order_doc['updated_at'].isoformat()
    
    await db.orders.insert_one(order_doc)
    
    return order

@router.get("/", response_model=List[OrderResponse])
async def get_orders(current_user: dict = Depends(get_current_user)):
    orders = await db.orders.find(
        {"user_id": current_user['user_id']},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    
    for order in orders:
        if isinstance(order.get('created_at'), str):
            order['created_at'] = datetime.fromisoformat(order['created_at'])
        if isinstance(order.get('updated_at'), str):
            order['updated_at'] = datetime.fromisoformat(order['updated_at'])
    
    return orders

@router.get("/{order_id}", response_model=OrderResponse)
async def get_order(order_id: str, current_user: dict = Depends(get_current_user)):
    order = await db.orders.find_one({"id": order_id, "user_id": current_user['user_id']}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if isinstance(order.get('created_at'), str):
        order['created_at'] = datetime.fromisoformat(order['created_at'])
    if isinstance(order.get('updated_at'), str):
        order['updated_at'] = datetime.fromisoformat(order['updated_at'])
    
    return order

@router.put("/{order_id}/status")
async def update_order_status(order_id: str, status_update: OrderStatusUpdate, current_user: dict = Depends(require_admin)):
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {"status": status_update.status, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if status_update.status == "delivered" and order.get('payment_status') == 'completed':
        points = calculate_loyalty_points(order['total'])
        await db.users.update_one(
            {"id": order['user_id']},
            {"$inc": {"loyalty_points": points}}
        )
        
        loyalty_tx = LoyaltyTransaction(
            user_id=order['user_id'],
            points=points,
            transaction_type="earned",
            order_id=order_id,
            description=f"Points earned from order {order_id}"
        )
        loyalty_doc = loyalty_tx.model_dump()
        loyalty_doc['created_at'] = loyalty_doc['created_at'].isoformat()
        await db.loyalty_transactions.insert_one(loyalty_doc)
    
    return {"message": "Order status updated successfully"}

@router.get("/admin/all")
async def get_all_orders(current_user: dict = Depends(require_admin), status: str = None):
    query = {}
    if status:
        query['status'] = status
    
    orders = await db.orders.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    return orders
