from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import Optional, List
from datetime import datetime, timezone, date
import uuid

class CateringRequest(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: Optional[str] = None
    name: str
    email: EmailStr
    phone: str
    event_type: str
    event_date: str
    guest_count: int
    venue_address: str
    menu_preferences: str
    special_requirements: Optional[str] = None
    budget_range: Optional[str] = None
    status: str = "pending"
    quotation: Optional[float] = None
    admin_notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CateringRequestCreate(BaseModel):
    name: str
    email: EmailStr
    phone: str
    event_type: str
    event_date: str
    guest_count: int
    venue_address: str
    menu_preferences: str
    special_requirements: Optional[str] = None
    budget_range: Optional[str] = None

class CateringPackage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: str
    price_per_plate: float
    min_guests: int
    image_url: Optional[str] = None
    menu_items: List[str]
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CateringPackageCreate(BaseModel):
    name: str
    description: str
    price_per_plate: float
    min_guests: int
    image_url: Optional[str] = None
    menu_items: List[str]
