from fastapi import APIRouter, HTTPException, Depends, Request
from motor.motor_asyncio import AsyncIOMotorClient
from middleware.auth_middleware import get_current_user
import os
import razorpay
import hmac
import hashlib

router = APIRouter(prefix="/payments", tags=["Payments"])

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

RAZORPAY_KEY_ID = os.environ.get('RAZORPAY_KEY_ID', 'rzp_test_dummy')
RAZORPAY_KEY_SECRET = os.environ.get('RAZORPAY_KEY_SECRET', 'test_secret')

razorpay_client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))

@router.post("/create-order")
async def create_payment_order(data: dict, current_user: dict = Depends(get_current_user)):
    try:
        amount = data.get('amount')
        order_id = data.get('order_id')
        
        if amount is None or not order_id:
            raise HTTPException(status_code=400, detail="amount and order_id are required")
        
        amount_in_paise = int(float(amount) * 100)
        
        razorpay_order = razorpay_client.order.create({
            "amount": amount_in_paise,
            "currency": "INR",
            "receipt": order_id[:40],
            "payment_capture": 1
        })
        
        await db.orders.update_one(
            {"id": order_id},
            {"$set": {"razorpay_order_id": razorpay_order['id']}}
        )
        
        return {
            "razorpay_order_id": razorpay_order['id'],
            "amount": amount_in_paise,
            "currency": "INR",
            "key_id": RAZORPAY_KEY_ID
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/cancel-order/{order_id}")
async def cancel_unpaid_order(order_id: str, current_user: dict = Depends(get_current_user)):
    """Delete or cancel an order that was created but payment was abandoned."""
    order = await db.orders.find_one({"id": order_id, "user_id": current_user['user_id']}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order.get('payment_status') == 'completed':
        raise HTTPException(status_code=400, detail="Cannot cancel a paid order via this endpoint")
    
    await db.orders.delete_one({"id": order_id, "user_id": current_user['user_id']})
    return {"message": "Abandoned order removed"}

@router.post("/verify")
async def verify_payment(payment_data: dict, current_user: dict = Depends(get_current_user)):
    try:
        razorpay_order_id = payment_data.get('razorpay_order_id')
        razorpay_payment_id = payment_data.get('razorpay_payment_id')
        razorpay_signature = payment_data.get('razorpay_signature')
        order_id = payment_data.get('order_id')
        
        generated_signature = hmac.new(
            RAZORPAY_KEY_SECRET.encode(),
            f"{razorpay_order_id}|{razorpay_payment_id}".encode(),
            hashlib.sha256
        ).hexdigest()
        
        if generated_signature == razorpay_signature:
            await db.orders.update_one(
                {"id": order_id},
                {"$set": {
                    "payment_status": "completed",
                    "razorpay_payment_id": razorpay_payment_id,
                    "status": "confirmed"
                }}
            )
            return {"status": "success", "message": "Payment verified successfully"}
        else:
            raise HTTPException(status_code=400, detail="Invalid signature")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/create-recurring-subscription")
async def create_recurring_subscription(data: dict, current_user: dict = Depends(get_current_user)):
    """Create a Razorpay Subscription for auto-recurring billing."""
    try:
        plan_id = data.get('plan_id')
        local_sub_id = data.get('subscription_id')
        total_count = int(data.get('total_count', 12))
        
        if not plan_id or not local_sub_id:
            raise HTTPException(status_code=400, detail="plan_id and subscription_id required")
        
        plan = await db.subscription_plans.find_one({"id": plan_id}, {"_id": 0})
        if not plan:
            raise HTTPException(status_code=404, detail="Plan not found")
        
        razorpay_plan_id = plan.get('razorpay_plan_id')
        if not razorpay_plan_id:
            raise HTTPException(status_code=400, detail="This plan does not support recurring billing. Please contact admin.")
        
        user = await db.users.find_one({"id": current_user['user_id']}, {"_id": 0})
        
        rzp_subscription = razorpay_client.subscription.create({
            "plan_id": razorpay_plan_id,
            "total_count": total_count,
            "customer_notify": 1,
            "notes": {
                "local_subscription_id": local_sub_id,
                "user_email": user.get('email', '')
            }
        })
        
        await db.subscriptions.update_one(
            {"id": local_sub_id},
            {"$set": {
                "razorpay_subscription_id": rzp_subscription['id'],
                "auto_renew": True
            }}
        )
        
        return {
            "razorpay_subscription_id": rzp_subscription['id'],
            "short_url": rzp_subscription.get('short_url'),
            "status": rzp_subscription.get('status'),
            "key_id": RAZORPAY_KEY_ID
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/cancel-recurring/{subscription_id}")
async def cancel_recurring_subscription(subscription_id: str, current_user: dict = Depends(get_current_user)):
    """Cancel a Razorpay recurring subscription."""
    sub = await db.subscriptions.find_one({"id": subscription_id, "user_id": current_user['user_id']}, {"_id": 0})
    if not sub:
        raise HTTPException(status_code=404, detail="Subscription not found")
    
    rzp_sub_id = sub.get('razorpay_subscription_id')
    if not rzp_sub_id:
        raise HTTPException(status_code=400, detail="No recurring billing for this subscription")
    
    try:
        razorpay_client.subscription.cancel(rzp_sub_id, {"cancel_at_cycle_end": 0})
        await db.subscriptions.update_one(
            {"id": subscription_id},
            {"$set": {"status": "cancelled", "auto_renew": False}}
        )
        return {"message": "Recurring subscription cancelled"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/config")
async def get_payment_config():
    return {"key_id": RAZORPAY_KEY_ID}


@router.post("/create-subscription-order")
async def create_subscription_order(data: dict, current_user: dict = Depends(get_current_user)):
    """Create a Razorpay order for subscription one-time payment."""
    try:
        amount = data.get('amount')
        subscription_id = data.get('subscription_id')
        
        if not amount or not subscription_id:
            raise HTTPException(status_code=400, detail="amount and subscription_id required")
        
        amount_in_paise = int(amount * 100)
        
        razorpay_order = razorpay_client.order.create({
            "amount": amount_in_paise,
            "currency": "INR",
            "receipt": f"sub_{subscription_id[:32]}",
            "payment_capture": 1,
            "notes": {"subscription_id": subscription_id}
        })
        
        await db.subscriptions.update_one(
            {"id": subscription_id},
            {"$set": {"razorpay_order_id": razorpay_order['id']}}
        )
        
        return {
            "razorpay_order_id": razorpay_order['id'],
            "amount": amount_in_paise,
            "currency": "INR",
            "key_id": RAZORPAY_KEY_ID
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/verify-subscription")
async def verify_subscription_payment(payment_data: dict, current_user: dict = Depends(get_current_user)):
    """Verify subscription payment signature."""
    try:
        razorpay_order_id = payment_data.get('razorpay_order_id')
        razorpay_payment_id = payment_data.get('razorpay_payment_id')
        razorpay_signature = payment_data.get('razorpay_signature')
        subscription_id = payment_data.get('subscription_id')
        
        generated_signature = hmac.new(
            RAZORPAY_KEY_SECRET.encode(),
            f"{razorpay_order_id}|{razorpay_payment_id}".encode(),
            hashlib.sha256
        ).hexdigest()
        
        if generated_signature == razorpay_signature:
            await db.subscriptions.update_one(
                {"id": subscription_id},
                {"$set": {
                    "payment_status": "completed",
                    "razorpay_payment_id": razorpay_payment_id,
                    "status": "active"
                }}
            )
            return {"status": "success", "message": "Subscription payment verified"}
        else:
            raise HTTPException(status_code=400, detail="Invalid signature")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
