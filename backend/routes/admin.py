from fastapi import APIRouter, Depends
from motor.motor_asyncio import AsyncIOMotorClient
from middleware.auth_middleware import require_admin
from datetime import datetime, timedelta, timezone
import os

router = APIRouter(prefix="/admin", tags=["Admin"])

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

@router.get("/stats")
async def get_admin_stats(current_user: dict = Depends(require_admin)):
    total_users = await db.users.count_documents({"role": "customer"})
    total_orders = await db.orders.count_documents({})
    pending_orders = await db.orders.count_documents({"status": "pending"})
    
    revenue_pipeline = [
        {"$match": {"payment_status": "completed"}},
        {"$group": {"_id": None, "total": {"$sum": "$total"}}}
    ]
    revenue_result = await db.orders.aggregate(revenue_pipeline).to_list(1)
    total_revenue = revenue_result[0]['total'] if revenue_result else 0
    
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
    today_orders = await db.orders.count_documents({
        "created_at": {"$gte": today.isoformat()}
    })
    
    active_subscriptions = await db.subscriptions.count_documents({"status": "active"})
    pending_catering = await db.catering_requests.count_documents({"status": "pending"})
    pending_franchise = await db.franchise_applications.count_documents({"status": "pending"})
    
    return {
        "total_users": total_users,
        "total_orders": total_orders,
        "pending_orders": pending_orders,
        "total_revenue": round(total_revenue, 2),
        "today_orders": today_orders,
        "active_subscriptions": active_subscriptions,
        "pending_catering": pending_catering,
        "pending_franchise": pending_franchise
    }

@router.get("/recent-orders")
async def get_recent_orders(current_user: dict = Depends(require_admin), limit: int = 10):
    orders = await db.orders.find({}, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return orders

@router.get("/revenue-chart")
async def get_revenue_chart(current_user: dict = Depends(require_admin), days: int = 7):
    end_date = datetime.now(timezone.utc)
    start_date = end_date - timedelta(days=days)
    
    pipeline = [
        {
            "$match": {
                "payment_status": "completed",
                "created_at": {"$gte": start_date.isoformat()}
            }
        },
        {
            "$group": {
                "_id": {"$substr": ["$created_at", 0, 10]},
                "revenue": {"$sum": "$total"},
                "count": {"$sum": 1}
            }
        },
        {"$sort": {"_id": 1}}
    ]
    
    result = await db.orders.aggregate(pipeline).to_list(days)
    return result
