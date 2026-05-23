from fastapi import APIRouter, HTTPException, Depends
from fastapi.responses import StreamingResponse
from motor.motor_asyncio import AsyncIOMotorClient
from middleware.auth_middleware import get_current_user, require_admin
from utils.invoice import generate_invoice_pdf
from pydantic import BaseModel, Field
from typing import Optional
from io import BytesIO
import os
import re

router = APIRouter(prefix="/invoices", tags=["Invoices"])

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]


class BusinessSettingsUpdate(BaseModel):
    business_name: Optional[str] = None
    gstin: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    pan: Optional[str] = None
    state_code: Optional[str] = None
    gst_rate: Optional[float] = Field(None, ge=0, le=28)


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
async def update_business_settings(payload: BusinessSettingsUpdate, current_user: dict = Depends(require_admin)):
    updates = payload.model_dump(exclude_none=True)
    
    gstin = updates.get('gstin', '').strip()
    if gstin and not re.match(r'^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$', gstin):
        raise HTTPException(status_code=400, detail="Invalid GSTIN format (should be 15 chars, e.g., 27ABCDE1234F1Z5)")
    
    pan = updates.get('pan', '').strip()
    if pan and not re.match(r'^[A-Z]{5}[0-9]{4}[A-Z]$', pan):
        raise HTTPException(status_code=400, detail="Invalid PAN format (should be 10 chars, e.g., ABCDE1234F)")
    
    await db.business_settings.update_one(
        {"id": "default"},
        {"$set": {**updates, "id": "default"}},
        upsert=True
    )
    return {"message": "Settings updated", "settings": await _get_settings()}
