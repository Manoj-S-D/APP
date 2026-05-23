from fastapi import APIRouter, HTTPException, Depends
from motor.motor_asyncio import AsyncIOMotorClient
from models.franchise import FranchiseApplication, FranchiseApplicationCreate
from middleware.auth_middleware import get_current_user, require_admin
from utils.notifications import create_notification
from typing import List
import os

router = APIRouter(prefix="/franchise", tags=["Franchise"])

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

@router.post("/apply", response_model=FranchiseApplication)
async def submit_franchise_application(application_data: FranchiseApplicationCreate):
    application = FranchiseApplication(**application_data.model_dump())
    application_doc = application.model_dump()
    application_doc['created_at'] = application_doc['created_at'].isoformat()
    
    await db.franchise_applications.insert_one(application_doc)
    
    await create_notification(
        type="new_franchise",
        title="New Franchise Application",
        message=f"{application.name} from {application.city} applied for franchise",
        link="/admin/franchise",
        related_id=application.id
    )
    
    return application

@router.get("/applications/all")
async def get_all_applications(current_user: dict = Depends(require_admin), status: str = None):
    query = {}
    if status:
        query['status'] = status
    
    applications = await db.franchise_applications.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    return applications

@router.put("/applications/{application_id}")
async def update_application(application_id: str, updates: dict, current_user: dict = Depends(require_admin)):
    result = await db.franchise_applications.update_one({"id": application_id}, {"$set": updates})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Application not found")
    return {"message": "Application updated successfully"}
