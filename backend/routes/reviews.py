from fastapi import APIRouter, HTTPException, Depends
from motor.motor_asyncio import AsyncIOMotorClient
from models.review import Review, ReviewCreate
from middleware.auth_middleware import get_current_user
from utils.notifications import create_notification
from typing import List
import os

router = APIRouter(prefix="/reviews", tags=["Reviews"])

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]


@router.post("/", response_model=Review)
async def create_review(review_data: ReviewCreate, current_user: dict = Depends(get_current_user)):
    if review_data.rating < 1 or review_data.rating > 5:
        raise HTTPException(status_code=400, detail="Rating must be between 1 and 5")
    
    order = await db.orders.find_one(
        {"id": review_data.order_id, "user_id": current_user['user_id']},
        {"_id": 0}
    )
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order.get('status') != 'delivered':
        raise HTTPException(status_code=400, detail="Can only review delivered orders")
    
    item_in_order = any(item.get('item_id') == review_data.item_id for item in order.get('items', []))
    if not item_in_order:
        raise HTTPException(status_code=400, detail="Item not in this order")
    
    existing = await db.reviews.find_one({
        "user_id": current_user['user_id'],
        "item_id": review_data.item_id,
        "order_id": review_data.order_id
    })
    if existing:
        raise HTTPException(status_code=400, detail="You have already reviewed this item for this order")
    
    user = await db.users.find_one({"id": current_user['user_id']}, {"_id": 0, "name": 1})
    
    review_dict = review_data.model_dump()
    review_dict['user_id'] = current_user['user_id']
    review_dict['user_name'] = user.get('name', 'Anonymous')
    review_dict['is_verified'] = True
    
    review = Review(**review_dict)
    review_doc = review.model_dump()
    review_doc['created_at'] = review_doc['created_at'].isoformat()
    
    await db.reviews.insert_one(review_doc)
    
    await create_notification(
        type="new_review",
        title=f"New {review.rating}★ Review",
        message=f"{review.user_name} reviewed an item",
        link="/admin/orders",
        related_id=review.id
    )
    
    return review


@router.get("/item/{item_id}")
async def get_item_reviews(item_id: str):
    reviews = await db.reviews.find({"item_id": item_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    if not reviews:
        return {"reviews": [], "average_rating": 0, "total_reviews": 0}
    
    total_rating = sum(r['rating'] for r in reviews)
    average = round(total_rating / len(reviews), 1)
    
    return {
        "reviews": reviews,
        "average_rating": average,
        "total_reviews": len(reviews)
    }


@router.get("/item/{item_id}/summary")
async def get_item_review_summary(item_id: str):
    pipeline = [
        {"$match": {"item_id": item_id}},
        {"$group": {
            "_id": None,
            "average": {"$avg": "$rating"},
            "count": {"$sum": 1}
        }}
    ]
    result = await db.reviews.aggregate(pipeline).to_list(1)
    
    if not result:
        return {"average_rating": 0, "total_reviews": 0}
    
    return {
        "average_rating": round(result[0]['average'], 1),
        "total_reviews": result[0]['count']
    }


@router.get("/my")
async def get_my_reviews(current_user: dict = Depends(get_current_user)):
    reviews = await db.reviews.find(
        {"user_id": current_user['user_id']},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return reviews
