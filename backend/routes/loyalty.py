from fastapi import APIRouter, HTTPException, Depends
from motor.motor_asyncio import AsyncIOMotorClient
from models.loyalty import Coupon, CouponCreate, CouponValidate
from middleware.auth_middleware import get_current_user, require_admin
from utils.helpers import validate_coupon
from typing import List
from datetime import datetime
import os

router = APIRouter(prefix="/loyalty", tags=["Loyalty & Coupons"])

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

@router.get("/coupons", response_model=List[Coupon])
async def get_active_coupons():
    coupons = await db.coupons.find({"is_active": True}, {"_id": 0}).to_list(100)
    return coupons

@router.post("/coupons", response_model=Coupon)
async def create_coupon(coupon_data: CouponCreate, current_user: dict = Depends(require_admin)):
    existing = await db.coupons.find_one({"code": coupon_data.code.upper()})
    if existing:
        raise HTTPException(status_code=400, detail="Coupon code already exists")
    
    coupon_dict = coupon_data.model_dump()
    coupon_dict['code'] = coupon_dict['code'].upper()
    coupon_dict['valid_until'] = datetime.fromisoformat(coupon_dict['valid_until'])
    
    coupon = Coupon(**coupon_dict)
    coupon_doc = coupon.model_dump()
    coupon_doc['valid_from'] = coupon_doc['valid_from'].isoformat()
    coupon_doc['valid_until'] = coupon_doc['valid_until'].isoformat()
    coupon_doc['created_at'] = coupon_doc['created_at'].isoformat()
    
    await db.coupons.insert_one(coupon_doc)
    return coupon

@router.post("/validate-coupon")
async def validate_coupon_endpoint(coupon_data: CouponValidate, current_user: dict = Depends(get_current_user)):
    result = await validate_coupon(db, coupon_data.code, coupon_data.order_value)
    return result

@router.get("/admin/coupons")
async def get_all_coupons(current_user: dict = Depends(require_admin)):
    coupons = await db.coupons.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return coupons
