from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import StreamingResponse
from motor.motor_asyncio import AsyncIOMotorClient
from middleware.auth_middleware import get_current_user, require_admin
from utils.invoice import generate_invoice_pdf
from io import BytesIO
import os

router = APIRouter(prefix="/invoices", tags=["Invoices"])

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]


async def _get_settings():
    settings = await db.business_settings.find_one({"id": "default"}, {"_id": 0})
    return settings or {}


@router.get("/order/{order_id}")
async def download_order_invoice(order_id: str, current_user: dict = Depends(get_current_user)):
    """Download invoice PDF for an order. Customer can download own, admin can download any."""
    order = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    is_owner = order.get('user_id') == current_user['user_id']
    is_admin = current_user.get('role') in ['admin', 'manager']
    if not is_owner and not is_admin:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    customer = await db.users.find_one({"id": order['user_id']}, {"_id": 0, "password": 0}) or {}
    settings = await _get_settings()
    
    pdf_bytes = generate_invoice_pdf(order, customer, settings)
    
    return StreamingResponse(
        BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="invoice-{order_id[:8]}.pdf"'
        }
    )


@router.get("/settings")
async def get_business_settings(current_user: dict = Depends(require_admin)):
    settings = await _get_settings()
    return settings


@router.put("/settings")
async def update_business_settings(settings_data: dict, current_user: dict = Depends(require_admin)):
    allowed_fields = {"business_name", "gstin", "address", "phone", "email", "pan", "state_code", "gst_rate"}
    updates = {k: v for k, v in settings_data.items() if k in allowed_fields}
    
    await db.business_settings.update_one(
        {"id": "default"},
        {"$set": {**updates, "id": "default"}},
        upsert=True
    )
    return {"message": "Settings updated", "settings": await _get_settings()}
