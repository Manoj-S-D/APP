from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from datetime import datetime, timezone, date
import uuid

class SubscriptionPlan(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    duration: str
    price: float
    meals_per_day: int
    is_health_box: bool = False
    allows_nonveg: bool = False
    goal_type: Optional[str] = None
    features: List[str] = []
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SubscriptionPlanCreate(BaseModel):
    name: str
    description: str
    duration: str
    price: float
    meals_per_day: int
    is_health_box: bool = False
    allows_nonveg: bool = False
    goal_type: Optional[str] = None
    features: List[str] = []

class Subscription(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    plan_id: str
    start_date: str
    end_date: str
    status: str = "active"
    delivery_address_id: str
    delivery_time: str
    auto_renew: bool = False
    paused_until: Optional[str] = None
    razorpay_subscription_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SubscriptionCreate(BaseModel):
    plan_id: str
    start_date: str
    delivery_address_id: str
    delivery_time: str
    auto_renew: bool = False

class SubscriptionAction(BaseModel):
    action: str
    paused_until: Optional[str] = None
