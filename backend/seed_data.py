from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path
import os
import asyncio
from utils.auth import get_password_hash
from datetime import datetime, timedelta, timezone

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

async def seed_database():
    print("Starting database seeding...")
    
    existing_admin = await db.users.find_one({"email": "admin@swaadsadan.com"})
    if not existing_admin:
        admin_user = {
            "id": "admin-001",
            "email": "admin@swaadsadan.com",
            "password": get_password_hash("admin123"),
            "name": "Admin User",
            "phone": "+919876543210",
            "role": "admin",
            "addresses": [],
            "loyalty_points": 0,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "is_active": True
        }
        await db.users.insert_one(admin_user)
        print("✓ Admin user created")
    
    categories = [
        {"id": "cat-001", "name": "Thalis", "description": "Complete meal platters", "image_url": "https://images.unsplash.com/photo-1567337710282-00832b415979", "order": 1, "is_active": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": "cat-002", "name": "North Indian", "description": "Classic North Indian dishes", "image_url": None, "order": 2, "is_active": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": "cat-003", "name": "South Indian", "description": "Authentic South Indian cuisine", "image_url": None, "order": 3, "is_active": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": "cat-004", "name": "Snacks", "description": "Quick bites and snacks", "image_url": None, "order": 4, "is_active": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": "cat-005", "name": "Beverages", "description": "Refreshing drinks", "image_url": None, "order": 5, "is_active": True, "created_at": datetime.now(timezone.utc).isoformat()},
        {"id": "cat-006", "name": "Health Box Meals", "description": "Nutritious meal plans", "image_url": None, "order": 6, "is_active": True, "created_at": datetime.now(timezone.utc).isoformat()},
    ]
    
    if await db.menu_categories.count_documents({}) == 0:
        await db.menu_categories.insert_many(categories)
        print("✓ Menu categories created")
    
    menu_items = [
        {
            "id": "item-001", "category_id": "cat-001", "name": "Special Thali", "description": "Complete meal with 2 vegetables, dal, rice, roti, salad and dessert",
            "price": 199, "image_url": "https://images.unsplash.com/photo-1567337710282-00832b415979", "is_veg": True, "is_available": True,
            "is_bestseller": True, "is_health": False, "tags": ["popular", "complete-meal"], "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "item-002", "category_id": "cat-001", "name": "Mini Thali", "description": "Perfect for light eaters - 1 veg, dal, rice, 2 roti",
            "price": 129, "image_url": "https://images.unsplash.com/photo-1588644525273-f37b60d78512", "is_veg": True, "is_available": True,
            "is_bestseller": False, "is_health": False, "tags": ["light"], "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "item-003", "category_id": "cat-002", "name": "Paneer Butter Masala", "description": "Cottage cheese in rich tomato gravy",
            "price": 189, "image_url": None, "is_veg": True, "is_available": True,
            "is_bestseller": True, "is_health": False, "tags": ["popular", "paneer"], "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "item-004", "category_id": "cat-002", "name": "Dal Makhani", "description": "Creamy black lentils slow cooked",
            "price": 149, "image_url": None, "is_veg": True, "is_available": True,
            "is_bestseller": False, "is_health": False, "tags": ["dal"], "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "item-005", "category_id": "cat-003", "name": "Masala Dosa", "description": "Crispy rice crepe with potato filling",
            "price": 99, "image_url": None, "is_veg": True, "is_available": True,
            "is_bestseller": True, "is_health": False, "tags": ["south-indian", "popular"], "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "item-006", "category_id": "cat-003", "name": "Idli Sambar", "description": "Steamed rice cakes with sambar (3 pcs)",
            "price": 79, "image_url": None, "is_veg": True, "is_available": True,
            "is_bestseller": False, "is_health": True, "tags": ["healthy", "south-indian"], "calories": 180, "protein": 8, "carbs": 35, "fats": 2,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "item-007", "category_id": "cat-004", "name": "Samosa", "description": "Crispy pastry with spiced potato filling (2 pcs)",
            "price": 49, "image_url": None, "is_veg": True, "is_available": True,
            "is_bestseller": True, "is_health": False, "tags": ["snack", "popular"], "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "item-008", "category_id": "cat-005", "name": "Masala Chai", "description": "Traditional Indian spiced tea",
            "price": 29, "image_url": None, "is_veg": True, "is_available": True,
            "is_bestseller": True, "is_health": False, "tags": ["beverage"], "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "item-009", "category_id": "cat-006", "name": "Protein Bowl", "description": "Quinoa, chickpeas, grilled paneer with veggies",
            "price": 249, "image_url": None, "is_veg": True, "is_available": True,
            "is_bestseller": False, "is_health": True, "tags": ["health-box", "high-protein"], "calories": 420, "protein": 32, "carbs": 45, "fats": 12,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "item-010", "category_id": "cat-006", "name": "Weight Loss Meal", "description": "Low-calorie balanced meal with salad",
            "price": 199, "image_url": None, "is_veg": True, "is_available": True,
            "is_bestseller": False, "is_health": True, "tags": ["health-box", "weight-loss"], "calories": 320, "protein": 18, "carbs": 38, "fats": 8,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
    ]
    
    if await db.menu_items.count_documents({}) == 0:
        await db.menu_items.insert_many(menu_items)
        print("✓ Menu items created")
    
    subscription_plans = [
        {
            "id": "plan-001", "name": "Daily Lunch", "description": "Fresh lunch delivered daily",
            "duration": "monthly", "price": 3999, "meals_per_day": 1, "is_health_box": False,
            "features": ["Free delivery", "Skip anytime", "Customizable menu"], "is_active": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "plan-002", "name": "Health Box - Weight Loss", "description": "Calorie controlled meals for weight management",
            "duration": "monthly", "price": 5999, "meals_per_day": 2, "is_health_box": True, "goal_type": "weight_loss",
            "features": ["Nutritionist designed", "300-400 cal per meal", "Daily tracking"], "is_active": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "plan-003", "name": "Health Box - Muscle Gain", "description": "High protein meals for fitness enthusiasts",
            "duration": "monthly", "price": 6999, "meals_per_day": 3, "is_health_box": True, "goal_type": "muscle_gain",
            "features": ["High protein (30g+)", "Pre/post workout meals", "Fitness tracking"], "is_active": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
    ]
    
    if await db.subscription_plans.count_documents({}) == 0:
        await db.subscription_plans.insert_many(subscription_plans)
        print("✓ Subscription plans created")
    
    catering_packages = [
        {
            "id": "pack-001", "name": "Basic Catering Package", "description": "Perfect for small gatherings",
            "price_per_plate": 299, "min_guests": 25, "image_url": "https://static.prod-images.emergentagent.com/jobs/3033aae2-23e2-421d-ae2f-8c1d055f6d45/images/c216ef4cb8ec0bd66c5a5e8b7b0eef4643e8e2d4b2ad811f1403912d153adc99.png",
            "menu_items": ["2 Vegetables", "Dal", "Rice", "4 Roti", "Salad", "1 Sweet"], "is_active": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "pack-002", "name": "Premium Catering Package", "description": "For special celebrations",
            "price_per_plate": 499, "min_guests": 50, "image_url": "https://static.prod-images.emergentagent.com/jobs/3033aae2-23e2-421d-ae2f-8c1d055f6d45/images/c216ef4cb8ec0bd66c5a5e8b7b0eef4643e8e2d4b2ad811f1403912d153adc99.png",
            "menu_items": ["3 Vegetables", "Paneer Dish", "Dal", "Rice", "Pulao", "6 Roti", "Raita", "Salad", "2 Sweets"], "is_active": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        },
    ]
    
    if await db.catering_packages.count_documents({}) == 0:
        await db.catering_packages.insert_many(catering_packages)
        print("✓ Catering packages created")
    
    coupons = [
        {
            "id": "coup-001", "code": "FIRST50", "description": "50% off on first order",
            "discount_type": "percentage", "discount_value": 50, "min_order_value": 199,
            "max_discount": 150, "usage_limit": 1000, "used_count": 0,
            "valid_from": datetime.now(timezone.utc).isoformat(),
            "valid_until": (datetime.now(timezone.utc) + timedelta(days=90)).isoformat(),
            "is_active": True, "created_at": datetime.now(timezone.utc).isoformat()
        },
        {
            "id": "coup-002", "code": "WELCOME100", "description": "Flat ₹100 off on orders above ₹500",
            "discount_type": "fixed", "discount_value": 100, "min_order_value": 500,
            "usage_limit": None, "used_count": 0,
            "valid_from": datetime.now(timezone.utc).isoformat(),
            "valid_until": (datetime.now(timezone.utc) + timedelta(days=60)).isoformat(),
            "is_active": True, "created_at": datetime.now(timezone.utc).isoformat()
        },
    ]
    
    if await db.coupons.count_documents({}) == 0:
        await db.coupons.insert_many(coupons)
        print("✓ Coupons created")
    
    print("\n✅ Database seeding completed successfully!")
    print("\n🔑 Admin Credentials:")
    print("Email: admin@swaadsadan.com")
    print("Password: admin123")

if __name__ == "__main__":
    asyncio.run(seed_database())
