from fastapi import APIRouter, HTTPException, Depends
from motor.motor_asyncio import AsyncIOMotorClient
from models.menu import MenuCategory, MenuCategoryCreate, MenuItem, MenuItemCreate
from middleware.auth_middleware import get_current_user, require_admin
from typing import List
import os

router = APIRouter(prefix="/menu", tags=["Menu"])

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

@router.get("/categories", response_model=List[MenuCategory])
async def get_categories():
    categories = await db.menu_categories.find({"is_active": True}, {"_id": 0}).sort("order", 1).to_list(100)
    for cat in categories:
        if isinstance(cat.get('created_at'), str):
            cat['created_at'] = cat['created_at']
    return categories

@router.post("/categories", response_model=MenuCategory)
async def create_category(category_data: MenuCategoryCreate, current_user: dict = Depends(require_admin)):
    category = MenuCategory(**category_data.model_dump())
    category_doc = category.model_dump()
    category_doc['created_at'] = category_doc['created_at'].isoformat()
    
    await db.menu_categories.insert_one(category_doc)
    return category

@router.get("/items", response_model=List[MenuItem])
async def get_menu_items(category_id: str = None):
    query = {"is_available": True}
    if category_id:
        query["category_id"] = category_id
    
    items = await db.menu_items.find(query, {"_id": 0}).to_list(500)
    return items

@router.get("/items/{item_id}", response_model=MenuItem)
async def get_menu_item(item_id: str):
    item = await db.menu_items.find_one({"id": item_id}, {"_id": 0})
    if not item:
        raise HTTPException(status_code=404, detail="Item not found")
    return item

@router.post("/items", response_model=MenuItem)
async def create_menu_item(item_data: MenuItemCreate, current_user: dict = Depends(require_admin)):
    item = MenuItem(**item_data.model_dump())
    item_doc = item.model_dump()
    item_doc['created_at'] = item_doc['created_at'].isoformat()
    
    await db.menu_items.insert_one(item_doc)
    return item

@router.put("/items/{item_id}")
async def update_menu_item(item_id: str, updates: dict, current_user: dict = Depends(require_admin)):
    result = await db.menu_items.update_one({"id": item_id}, {"$set": updates})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Item not found")
    return {"message": "Item updated successfully"}

@router.delete("/items/{item_id}")
async def delete_menu_item(item_id: str, current_user: dict = Depends(require_admin)):
    await db.menu_items.update_one({"id": item_id}, {"$set": {"is_available": False}})
    return {"message": "Item deleted successfully"}
