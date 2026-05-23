from fastapi import APIRouter, HTTPException, Depends
from motor.motor_asyncio import AsyncIOMotorClient
from models.catering import CateringRequest, CateringRequestCreate, CateringPackage, CateringPackageCreate
from middleware.auth_middleware import get_current_user, require_admin
from utils.notifications import create_notification
from typing import List, Optional
import os

router = APIRouter(prefix="/catering", tags=["Catering"])

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

@router.get("/packages", response_model=List[CateringPackage])
async def get_catering_packages():
    packages = await db.catering_packages.find({"is_active": True}, {"_id": 0}).to_list(100)
    return packages

@router.post("/packages", response_model=CateringPackage)
async def create_package(package_data: CateringPackageCreate, current_user: dict = Depends(require_admin)):
    package = CateringPackage(**package_data.model_dump())
    package_doc = package.model_dump()
    package_doc['created_at'] = package_doc['created_at'].isoformat()
    
    await db.catering_packages.insert_one(package_doc)
    return package

@router.post("/requests", response_model=CateringRequest)
async def create_catering_request(request_data: CateringRequestCreate, current_user: dict = Depends(get_current_user)):
    request_dict = request_data.model_dump()
    request_dict['user_id'] = current_user['user_id']
    
    catering_request = CateringRequest(**request_dict)
    request_doc = catering_request.model_dump()
    request_doc['created_at'] = request_doc['created_at'].isoformat()
    
    await db.catering_requests.insert_one(request_doc)
    
    await create_notification(
        type="new_catering",
        title="New Catering Request",
        message=f"{catering_request.name} requested catering for {catering_request.guest_count} guests on {catering_request.event_date}",
        link="/admin/catering",
        related_id=catering_request.id
    )
    
    return catering_request

@router.get("/requests/my")
async def get_my_catering_requests(current_user: dict = Depends(get_current_user)):
    requests = await db.catering_requests.find(
        {"user_id": current_user['user_id']},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return requests

@router.get("/requests/all")
async def get_all_catering_requests(current_user: dict = Depends(require_admin), status: str = None):
    query = {}
    if status:
        query['status'] = status
    
    requests = await db.catering_requests.find(query, {"_id": 0}).sort("created_at", -1).to_list(500)
    return requests

@router.put("/requests/{request_id}")
async def update_catering_request(request_id: str, updates: dict, current_user: dict = Depends(require_admin)):
    result = await db.catering_requests.update_one({"id": request_id}, {"$set": updates})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Request not found")
    return {"message": "Request updated successfully"}
