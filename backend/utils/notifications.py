"""Helper to create notifications across the app."""
from motor.motor_asyncio import AsyncIOMotorClient
from models.notification import Notification
import os

mongo_url = os.environ['MONGO_URL']
_client = AsyncIOMotorClient(mongo_url)
_db = _client[os.environ['DB_NAME']]


async def create_notification(
    type: str,
    title: str,
    message: str,
    link: str = None,
    related_id: str = None,
    target_role: str = "admin"
):
    """Create a notification entry for admin/staff."""
    notif = Notification(
        type=type,
        title=title,
        message=message,
        link=link,
        related_id=related_id,
        target_role=target_role
    )
    doc = notif.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    await _db.notifications.insert_one(doc)
    return notif
