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
async def create_payment_order(amount: float, order_id: str, current_user: dict = Depends(get_current_user)):
    try:
        amount_in_paise = int(amount * 100)
        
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
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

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
