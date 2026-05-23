from fastapi import FastAPI, APIRouter
from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging

from routes import auth, menu, users, orders, catering, subscriptions, loyalty, franchise, payments, admin, reviews, notifications, delivery, invoices

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI(title="Swaad Sadan API", version="1.0.0", redirect_slashes=False)

api_router = APIRouter(prefix="/api")

api_router.include_router(auth.router)
api_router.include_router(menu.router)
api_router.include_router(users.router)
api_router.include_router(orders.router)
api_router.include_router(catering.router)
api_router.include_router(subscriptions.router)
api_router.include_router(loyalty.router)
api_router.include_router(franchise.router)
api_router.include_router(payments.router)
api_router.include_router(admin.router)
api_router.include_router(reviews.router)
api_router.include_router(notifications.router)
api_router.include_router(delivery.router)
api_router.include_router(invoices.router)

@api_router.get("/")
async def root():
    return {"message": "Swaad Sadan API - Pure Vegetarian Food Platform"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
