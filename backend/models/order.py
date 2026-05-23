from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from datetime import datetime, timezone
import uuid

class OrderItem(BaseModel):
    item_id: str
    item_name: str
    quantity: int
    price: float
    subtotal: float

class Order(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    items: List[OrderItem]
    subtotal: float
    discount: float = 0.0
    delivery_charges: float = 0.0
    total: float
    delivery_address: dict
    payment_method: str
    payment_status: str = "pending"
    razorpay_order_id: Optional[str] = None
    razorpay_payment_id: Optional[str] = None
    status: str = "pending"
    delivery_type: str = "delivery"
    coupon_code: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class OrderCreate(BaseModel):
    items: List[OrderItem]
    subtotal: float
    discount: float = 0.0
    delivery_charges: float = 0.0
    total: float
    delivery_address: dict
    payment_method: str
    delivery_type: str = "delivery"
    coupon_code: Optional[str] = None
    notes: Optional[str] = None

class OrderStatusUpdate(BaseModel):
    status: str

class OrderResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str
    user_id: str
    items: List[OrderItem]
    subtotal: float
    discount: float
    delivery_charges: float
    total: float
    delivery_address: dict
    payment_method: str
    payment_status: str
    status: str
    delivery_type: str
    coupon_code: Optional[str] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
