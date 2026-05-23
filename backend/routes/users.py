from fastapi import APIRouter, HTTPException, Depends
from motor.motor_asyncio import AsyncIOMotorClient
from models.user import UserResponse, AddressCreate, Address
from middleware.auth_middleware import get_current_user
import os
import uuid

router = APIRouter(prefix="/users", tags=["Users"])

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

@router.get("/me", response_model=UserResponse)
async def get_current_user_profile(current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user['user_id']}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user

@router.post("/addresses", response_model=Address)
async def add_address(address_data: AddressCreate, current_user: dict = Depends(get_current_user)):
    address = Address(**address_data.model_dump())
    address_dict = address.model_dump()
    
    if address.is_default:
        await db.users.update_one(
            {"id": current_user['user_id']},
            {"$set": {"addresses.$[].is_default": False}}
        )
    
    await db.users.update_one(
        {"id": current_user['user_id']},
        {"$push": {"addresses": address_dict}}
    )
    
    return address

@router.get("/addresses")
async def get_addresses(current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user['user_id']}, {"_id": 0, "addresses": 1})
    return user.get('addresses', [])

@router.delete("/addresses/{address_id}")
async def delete_address(address_id: str, current_user: dict = Depends(get_current_user)):
    await db.users.update_one(
        {"id": current_user['user_id']},
        {"$pull": {"addresses": {"id": address_id}}}
    )
    return {"message": "Address deleted successfully"}

@router.get("/loyalty")
async def get_loyalty_info(current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user['user_id']}, {"_id": 0, "loyalty_points": 1})
    
    transactions = await db.loyalty_transactions.find(
        {"user_id": current_user['user_id']},
        {"_id": 0}
    ).sort("created_at", -1).limit(20).to_list(20)
    
    return {
        "points": user.get('loyalty_points', 0),
        "transactions": transactions
    }
