from fastapi import APIRouter, HTTPException, Depends
from motor.motor_asyncio import AsyncIOMotorClient
from models.subscription import SubscriptionPlan, SubscriptionPlanCreate, Subscription, SubscriptionCreate, SubscriptionAction
from middleware.auth_middleware import get_current_user, require_admin
from typing import List
import os
import razorpay

router = APIRouter(prefix="/subscriptions", tags=["Subscriptions"])

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

RAZORPAY_KEY_ID = os.environ.get('RAZORPAY_KEY_ID', '')
RAZORPAY_KEY_SECRET = os.environ.get('RAZORPAY_KEY_SECRET', '')
razorpay_client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET)) if RAZORPAY_KEY_ID else None


def _razorpay_period(duration: str):
    """Map our duration to Razorpay's plan period config."""
    mapping = {
        "daily": ("daily", 1),
        "weekly": ("weekly", 1),
        "monthly": ("monthly", 1),
        "quarterly": ("monthly", 3),
        "6-month": ("monthly", 6),
        "yearly": ("yearly", 1)
    }
    return mapping.get(duration.lower(), ("monthly", 1))

@router.get("/plans", response_model=List[SubscriptionPlan])
async def get_subscription_plans(is_health_box: bool = None):
    query = {"is_active": True}
    if is_health_box is not None:
        query['is_health_box'] = is_health_box
    
    plans = await db.subscription_plans.find(query, {"_id": 0}).to_list(100)
    return plans

@router.post("/plans", response_model=SubscriptionPlan)
async def create_subscription_plan(plan_data: SubscriptionPlanCreate, current_user: dict = Depends(require_admin)):
    plan = SubscriptionPlan(**plan_data.model_dump())
    plan_doc = plan.model_dump()
    plan_doc['created_at'] = plan_doc['created_at'].isoformat()
    
    razorpay_plan_id = None
    if razorpay_client:
        try:
            period, interval = _razorpay_period(plan.duration)
            rzp = razorpay_client.plan.create({
                "period": period,
                "interval": interval,
                "item": {
                    "name": plan.name[:50],
                    "amount": int(plan.price * 100),
                    "currency": "INR",
                    "description": (plan.description or plan.name)[:200]
                },
                "notes": {"local_plan_id": plan.id}
            })
            razorpay_plan_id = rzp['id']
        except Exception as e:
            import logging
            logging.warning(f"Razorpay plan creation failed: {e}")
    
    plan_doc['razorpay_plan_id'] = razorpay_plan_id
    
    await db.subscription_plans.insert_one(plan_doc)
    return plan

@router.post("/", response_model=Subscription)
async def create_subscription(subscription_data: SubscriptionCreate, current_user: dict = Depends(get_current_user)):
    from datetime import datetime, timedelta
    
    plan = await db.subscription_plans.find_one({"id": subscription_data.plan_id}, {"_id": 0})
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")
    
    duration_map = {
        "daily": 1, "weekly": 7, "monthly": 30,
        "quarterly": 90, "6-month": 180, "yearly": 365
    }
    days = duration_map.get(plan['duration'].lower(), 30)
    
    start = datetime.fromisoformat(subscription_data.start_date) if isinstance(subscription_data.start_date, str) else subscription_data.start_date
    end_date = (start + timedelta(days=days)).isoformat()[:10]
    
    subscription_dict = subscription_data.model_dump()
    subscription_dict['user_id'] = current_user['user_id']
    subscription_dict['end_date'] = end_date
    
    subscription = Subscription(**subscription_dict)
    subscription_doc = subscription.model_dump()
    subscription_doc['created_at'] = subscription_doc['created_at'].isoformat()
    
    await db.subscriptions.insert_one(subscription_doc)
    return subscription

@router.get("/my")
async def get_my_subscriptions(current_user: dict = Depends(get_current_user)):
    subscriptions = await db.subscriptions.find(
        {"user_id": current_user['user_id']},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return subscriptions

@router.put("/{subscription_id}/action")
async def subscription_action(subscription_id: str, action_data: SubscriptionAction, current_user: dict = Depends(get_current_user)):
    subscription = await db.subscriptions.find_one({"id": subscription_id, "user_id": current_user['user_id']}, {"_id": 0})
    if not subscription:
        raise HTTPException(status_code=404, detail="Subscription not found")
    
    updates = {}
    if action_data.action == "pause":
        updates['status'] = 'paused'
        if action_data.paused_until:
            updates['paused_until'] = action_data.paused_until
    elif action_data.action == "resume":
        updates['status'] = 'active'
        updates['paused_until'] = None
    elif action_data.action == "cancel":
        updates['status'] = 'cancelled'
    
    await db.subscriptions.update_one({"id": subscription_id}, {"$set": updates})
    return {"message": f"Subscription {action_data.action}d successfully"}

@router.get("/admin/plans")
async def get_all_plans(current_user: dict = Depends(require_admin)):
    plans = await db.subscription_plans.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return plans

@router.put("/plans/{plan_id}")
async def update_plan(plan_id: str, updates: dict, current_user: dict = Depends(require_admin)):
    result = await db.subscription_plans.update_one({"id": plan_id}, {"$set": updates})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Plan not found")
    return {"message": "Plan updated successfully"}

@router.delete("/plans/{plan_id}")
async def delete_plan(plan_id: str, current_user: dict = Depends(require_admin)):
    result = await db.subscription_plans.update_one({"id": plan_id}, {"$set": {"is_active": False}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Plan not found")
    return {"message": "Plan deactivated successfully"}

@router.get("/admin/all")
async def get_all_subscriptions(current_user: dict = Depends(require_admin)):
    subscriptions = await db.subscriptions.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return subscriptions
