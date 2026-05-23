from pydantic import BaseModel, EmailStr, Field, ConfigDict
from typing import Optional
from datetime import datetime, timezone
import uuid

class FranchiseApplication(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    email: EmailStr
    phone: str
    city: str
    state: str
    business_experience: str
    investment_capacity: str
    preferred_location: str
    message: Optional[str] = None
    status: str = "pending"
    admin_notes: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class FranchiseApplicationCreate(BaseModel):
    name: str
    email: EmailStr
    phone: str
    city: str
    state: str
    business_experience: str
    investment_capacity: str
    preferred_location: str
    message: Optional[str] = None
