from fastapi import APIRouter, HTTPException, Depends
from motor.motor_asyncio import AsyncIOMotorClient
from middleware.auth_middleware import require_admin
from typing import Optional
import os

router = APIRouter(prefix="/notifications", tags=["Notifications"])

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]


@router.get("/admin")
async def get_admin_notifications(
    current_user: dict = Depends(require_admin),
    unread_only: bool = False,
    limit: int = 50
):
    query = {"target_role": "admin"}
    if unread_only:
        query["is_read"] = False
    
    notifications = await db.notifications.find(query, {"_id": 0}).sort("created_at", -1).limit(limit).to_list(limit)
    return notifications


@router.get("/admin/unread-count")
async def get_unread_count(current_user: dict = Depends(require_admin)):
    count = await db.notifications.count_documents({"target_role": "admin", "is_read": False})
    return {"count": count}


@router.put("/{notification_id}/read")
async def mark_read(notification_id: str, current_user: dict = Depends(require_admin)):
    result = await db.notifications.update_one(
        {"id": notification_id},
        {"$set": {"is_read": True}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"message": "Marked as read"}


@router.put("/admin/read-all")
async def mark_all_read(current_user: dict = Depends(require_admin)):
    await db.notifications.update_many(
        {"target_role": "admin", "is_read": False},
        {"$set": {"is_read": True}}
    )
    return {"message": "All notifications marked as read"}


@router.delete("/{notification_id}")
async def delete_notification(notification_id: str, current_user: dict = Depends(require_admin)):
    result = await db.notifications.delete_one({"id": notification_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Notification not found")
    return {"message": "Deleted"}
