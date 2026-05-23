from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from datetime import datetime, timezone
import uuid

class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type: str
    title: str
    message: str
    link: Optional[str] = None
    related_id: Optional[str] = None
    is_read: bool = False
    target_role: str = "admin"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
