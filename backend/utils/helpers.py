from fastapi import HTTPException
from datetime import datetime, timezone

async def validate_coupon(db, code: str, order_value: float):
    coupon = await db.coupons.find_one({"code": code.upper()}, {"_id": 0})
    
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")
    
    if not coupon.get('is_active'):
        raise HTTPException(status_code=400, detail="Coupon is not active")
    
    valid_until = coupon['valid_until']
    if isinstance(valid_until, str):
        valid_until = datetime.fromisoformat(valid_until)
    if valid_until.tzinfo is None:
        valid_until = valid_until.replace(tzinfo=timezone.utc)
    
    if datetime.now(timezone.utc) > valid_until:
        raise HTTPException(status_code=400, detail="Coupon has expired")
    
    if order_value < coupon.get('min_order_value', 0):
        raise HTTPException(status_code=400, detail=f"Minimum order value is ₹{coupon.get('min_order_value', 0)}")
    
    usage_limit = coupon.get('usage_limit')
    if usage_limit and coupon.get('used_count', 0) >= usage_limit:
        raise HTTPException(status_code=400, detail="Coupon usage limit reached")
    
    discount = 0
    if coupon['discount_type'] == 'percentage':
        discount = (order_value * coupon['discount_value']) / 100
        max_discount = coupon.get('max_discount')
        if max_discount:
            discount = min(discount, max_discount)
    else:
        discount = coupon['discount_value']
    
    return {
        "valid": True,
        "discount": discount,
        "coupon": coupon
    }

async def calculate_loyalty_points(order_total: float) -> int:
    return int(order_total / 100)
