from fastapi import APIRouter, HTTPException, Depends
from motor.motor_asyncio import AsyncIOMotorClient
from middleware.auth_middleware import get_current_user, require_admin
from utils.sms import send_sms
from utils.notifications import create_notification
from datetime import datetime, timezone
from typing import Optional
import os

router = APIRouter(prefix="/delivery", tags=["Delivery"])

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]


@router.get("/assigned")
async def get_assigned_orders(current_user: dict = Depends(get_current_user)):
    """Get orders assigned to current delivery staff."""
    if current_user.get('role') not in ['delivery', 'admin', 'manager']:
        raise HTTPException(status_code=403, detail="Delivery staff access required")
    
    query = {"delivery_staff_id": current_user['user_id']}
    if current_user.get('role') in ['admin', 'manager']:
        query = {"delivery_type": "delivery", "status": {"$in": ["ready_for_pickup", "out_for_delivery"]}}
    
    orders = await db.orders.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    return orders


@router.get("/available")
async def get_available_orders(current_user: dict = Depends(get_current_user)):
    """Get unassigned ready-to-deliver orders."""
    if current_user.get('role') not in ['delivery', 'admin', 'manager']:
        raise HTTPException(status_code=403, detail="Delivery staff access required")
    
    orders = await db.orders.find({
        "delivery_type": "delivery",
        "status": "ready_for_pickup",
        "$or": [{"delivery_staff_id": None}, {"delivery_staff_id": {"$exists": False}}]
    }, {"_id": 0}).sort("created_at", 1).to_list(100)
    return orders


@router.put("/orders/{order_id}/accept")
async def accept_order(order_id: str, current_user: dict = Depends(get_current_user)):
    """Delivery staff accepts an order."""
    if current_user.get('role') not in ['delivery', 'admin', 'manager']:
        raise HTTPException(status_code=403, detail="Delivery staff access required")
    
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order.get('delivery_staff_id') and order['delivery_staff_id'] != current_user['user_id']:
        raise HTTPException(status_code=400, detail="Order already assigned")
    
    user = await db.users.find_one({"id": current_user['user_id']}, {"_id": 0})
    
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {
            "delivery_staff_id": current_user['user_id'],
            "delivery_staff_name": user.get('name', ''),
            "delivery_staff_phone": user.get('phone', ''),
            "status": "out_for_delivery",
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    customer = await db.users.find_one({"id": order['user_id']}, {"_id": 0})
    if customer and customer.get('phone'):
        await send_sms(
            customer['phone'],
            f"Your Swaad Sadan order #{order_id[:8]} is out for delivery! {user.get('name', '')} is on the way. 🛵"
        )
    
    return {"message": "Order accepted", "order_id": order_id}


@router.put("/orders/{order_id}/location")
async def update_location(order_id: str, location_data: dict, current_user: dict = Depends(get_current_user)):
    """Update delivery staff's GPS location for an order."""
    lat = location_data.get('lat')
    lng = location_data.get('lng')
    eta = location_data.get('eta_minutes')
    
    if lat is None or lng is None:
        raise HTTPException(status_code=400, detail="lat and lng required")
    
    update = {
        "delivery_lat": float(lat),
        "delivery_lng": float(lng),
        "location_updated_at": datetime.now(timezone.utc).isoformat()
    }
    if eta is not None:
        update["eta_minutes"] = int(eta)
    
    result = await db.orders.update_one(
        {"id": order_id, "delivery_staff_id": current_user['user_id']},
        {"$set": update}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Order not found or not assigned to you")
    
    return {"message": "Location updated"}


@router.put("/orders/{order_id}/delivered")
async def mark_delivered(order_id: str, current_user: dict = Depends(get_current_user)):
    """Delivery staff marks order as delivered."""
    if current_user.get('role') not in ['delivery', 'admin', 'manager']:
        raise HTTPException(status_code=403, detail="Delivery staff access required")
    
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {
            "status": "delivered",
            "delivered_at": datetime.now(timezone.utc).isoformat(),
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    customer = await db.users.find_one({"id": order['user_id']}, {"_id": 0})
    if customer and customer.get('phone'):
        await send_sms(
            customer['phone'],
            f"Enjoy your meal! Order #{order_id[:8]} has been delivered. Please rate your experience on our app. ⭐"
        )
    
    return {"message": "Order delivered"}


@router.get("/tracking/{order_id}")
async def get_order_tracking(order_id: str, current_user: dict = Depends(get_current_user)):
    """Get tracking info for an order (customer view)."""
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order['user_id'] != current_user['user_id'] and current_user.get('role') not in ['admin', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    return {
        "order_id": order_id,
        "status": order.get('status'),
        "delivery_staff_name": order.get('delivery_staff_name'),
        "delivery_staff_phone": order.get('delivery_staff_phone'),
        "delivery_lat": order.get('delivery_lat'),
        "delivery_lng": order.get('delivery_lng'),
        "eta_minutes": order.get('eta_minutes'),
        "location_updated_at": order.get('location_updated_at'),
        "delivery_address": order.get('delivery_address', {}),
        "items": order.get('items', []),
        "total": order.get('total'),
        "created_at": order.get('created_at')
    }


@router.put("/admin/assign/{order_id}/{staff_id}")
async def admin_assign_delivery(order_id: str, staff_id: str, current_user: dict = Depends(require_admin)):
    """Admin assigns delivery staff to an order."""
    staff = await db.users.find_one({"id": staff_id, "role": "delivery"}, {"_id": 0})
    if not staff:
        raise HTTPException(status_code=404, detail="Delivery staff not found")
    
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    await db.orders.update_one(
        {"id": order_id},
        {"$set": {
            "delivery_staff_id": staff_id,
            "delivery_staff_name": staff.get('name'),
            "delivery_staff_phone": staff.get('phone'),
            "status": "out_for_delivery",
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    customer = await db.users.find_one({"id": order['user_id']}, {"_id": 0})
    if customer and customer.get('phone'):
        await send_sms(
            customer['phone'],
            f"Your Swaad Sadan order #{order_id[:8]} is out for delivery! {staff.get('name', '')} is on the way. 🛵"
        )
    
    return {"message": "Delivery staff assigned"}


@router.get("/staff/list")
async def list_delivery_staff(current_user: dict = Depends(require_admin)):
    """Admin: list all delivery staff."""
    staff = await db.users.find({"role": "delivery"}, {"_id": 0, "password": 0}).to_list(100)
    return staff
