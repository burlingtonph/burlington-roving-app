from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class Expense(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    photo_base64: str  # Receipt photo
    from_location: str
    to_location: str
    vehicle_type: str
    vehicle_other_specify: Optional[str] = None
    fare: Optional[float] = None
    odo_start: Optional[float] = None
    odo_end: Optional[float] = None
    odo_start_photo: Optional[str] = None
    odo_end_photo: Optional[str] = None
    odo_pending: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)

class StoreVisit(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    store_destination: str
    visit_date: datetime
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    check_in_photo: Optional[str] = None
    check_out_photo: Optional[str] = None
    expenses: List[Expense] = []
    meal_allowance: Optional[float] = None
    parking_fee: Optional[float] = None
    is_active: bool = True
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class Settings(BaseModel):
    id: str = "settings"
    full_name: str = ""
    fuel_rate_per_liter: float = 80.0
    km_per_liter: float = 25.0
    per_km_rate: float = 3.20
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class StoreVisitCreate(BaseModel):
    store_destination: str
    visit_date: datetime
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    check_in_photo: Optional[str] = None
    check_out_photo: Optional[str] = None
    meal_allowance: Optional[float] = None
    parking_fee: Optional[float] = None

class StoreVisitUpdate(BaseModel):
    store_destination: Optional[str] = None
    check_in_time: Optional[datetime] = None
    check_out_time: Optional[datetime] = None
    check_in_photo: Optional[str] = None
    check_out_photo: Optional[str] = None
    meal_allowance: Optional[float] = None
    parking_fee: Optional[float] = None
    is_active: Optional[bool] = None

class ExpenseCreate(BaseModel):
    photo_base64: str
    from_location: str
    to_location: str
    vehicle_type: str
    vehicle_other_specify: Optional[str] = None
    fare: Optional[float] = None
    odo_start: Optional[float] = None
    odo_end: Optional[float] = None
    odo_start_photo: Optional[str] = None
    odo_end_photo: Optional[str] = None
    odo_pending: Optional[bool] = False

class ExpenseUpdate(BaseModel):
    odo_end: Optional[float] = None
    odo_end_photo: Optional[str] = None
    fare: Optional[float] = None
    odo_pending: Optional[bool] = None

class SettingsUpdate(BaseModel):
    full_name: Optional[str] = None
    fuel_rate_per_liter: Optional[float] = None
    km_per_liter: Optional[float] = None
    per_km_rate: Optional[float] = None

class DateRangeFilter(BaseModel):
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None

# Add your routes to the router instead of directly to app
@api_router.get("/")
async def root():
    return {"message": "Roving Expense API"}

# Settings endpoints
@api_router.get("/settings")
async def get_settings():
    settings = await db.settings.find_one({"id": "settings"})
    if not settings:
        # Create default settings
        default_settings = Settings()
        await db.settings.insert_one(default_settings.dict())
        return default_settings
    return Settings(**settings)

@api_router.put("/settings")
async def update_settings(settings_update: SettingsUpdate):
    existing = await db.settings.find_one({"id": "settings"})
    if not existing:
        existing = Settings().dict()
    
    update_data = settings_update.dict(exclude_unset=True)
    update_data["updated_at"] = datetime.utcnow()
    
    # Calculate per_km_rate if fuel rate or km_per_liter changed
    if "fuel_rate_per_liter" in update_data or "km_per_liter" in update_data:
        fuel_rate = update_data.get("fuel_rate_per_liter", existing.get("fuel_rate_per_liter", 80.0))
        km_per_liter = update_data.get("km_per_liter", existing.get("km_per_liter", 25.0))
        update_data["per_km_rate"] = round(fuel_rate / km_per_liter, 2)
    
    await db.settings.update_one(
        {"id": "settings"},
        {"$set": update_data},
        upsert=True
    )
    
    updated = await db.settings.find_one({"id": "settings"})
    return Settings(**updated)

# Store Visit endpoints
@api_router.post("/store-visits")
async def create_store_visit(visit: StoreVisitCreate):
    # Check if meal allowance already used today
    if visit.meal_allowance and visit.meal_allowance > 0:
        start_of_day = visit.visit_date.replace(hour=0, minute=0, second=0, microsecond=0)
        end_of_day = visit.visit_date.replace(hour=23, minute=59, second=59, microsecond=999999)
        
        existing_with_meal = await db.store_visits.find_one({
            "visit_date": {"$gte": start_of_day, "$lte": end_of_day},
            "meal_allowance": {"$gt": 0}
        })
        
        if existing_with_meal:
            raise HTTPException(status_code=400, detail="Meal allowance already added for today")
    
    visit_dict = visit.dict()
    visit_obj = StoreVisit(**visit_dict)
    await db.store_visits.insert_one(visit_obj.dict())
    return visit_obj

@api_router.get("/store-visits")
async def get_store_visits(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    active_only: bool = False
):
    query = {}
    
    if start_date and end_date:
        start = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
        end = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
        query["visit_date"] = {"$gte": start, "$lte": end}
    
    if active_only:
        query["is_active"] = True
    
    visits = await db.store_visits.find(query).sort("visit_date", -1).to_list(1000)
    return [StoreVisit(**visit) for visit in visits]

@api_router.get("/store-visits/{visit_id}")
async def get_store_visit(visit_id: str):
    visit = await db.store_visits.find_one({"id": visit_id})
    if not visit:
        raise HTTPException(status_code=404, detail="Store visit not found")
    return StoreVisit(**visit)

@api_router.put("/store-visits/{visit_id}")
async def update_store_visit(visit_id: str, update: StoreVisitUpdate):
    visit = await db.store_visits.find_one({"id": visit_id})
    if not visit:
        raise HTTPException(status_code=404, detail="Store visit not found")
    
    update_data = update.dict(exclude_unset=True)
    update_data["updated_at"] = datetime.utcnow()
    
    await db.store_visits.update_one(
        {"id": visit_id},
        {"$set": update_data}
    )
    
    updated = await db.store_visits.find_one({"id": visit_id})
    return StoreVisit(**updated)

@api_router.delete("/store-visits/{visit_id}")
async def delete_store_visit(visit_id: str):
    result = await db.store_visits.delete_one({"id": visit_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Store visit not found")
    return {"message": "Store visit deleted successfully"}

# Expense endpoints
@api_router.post("/store-visits/{visit_id}/expenses")
async def add_expense(visit_id: str, expense: ExpenseCreate):
    visit = await db.store_visits.find_one({"id": visit_id})
    if not visit:
        raise HTTPException(status_code=404, detail="Store visit not found")
    
    # Check if there's a pending ODO end
    expenses = visit.get("expenses", [])
    has_pending_odo = any(exp.get("odo_pending", False) for exp in expenses)
    
    if has_pending_odo and expense.vehicle_type == "Personal Vehicle":
        raise HTTPException(
            status_code=400, 
            detail="Complete pending ODO End before adding new Personal Vehicle expense"
        )
    
    expense_obj = Expense(**expense.dict())
    
    await db.store_visits.update_one(
        {"id": visit_id},
        {
            "$push": {"expenses": expense_obj.dict()},
            "$set": {"updated_at": datetime.utcnow()}
        }
    )
    
    updated = await db.store_visits.find_one({"id": visit_id})
    return StoreVisit(**updated)

@api_router.put("/store-visits/{visit_id}/expenses/{expense_id}")
async def update_expense(visit_id: str, expense_id: str, update: ExpenseUpdate):
    visit = await db.store_visits.find_one({"id": visit_id})
    if not visit:
        raise HTTPException(status_code=404, detail="Store visit not found")
    
    expenses = visit.get("expenses", [])
    expense_found = False
    
    for i, exp in enumerate(expenses):
        if exp.get("id") == expense_id:
            expense_found = True
            update_data = update.dict(exclude_unset=True)
            
            # Calculate fare if ODO end is provided
            if "odo_end" in update_data and exp.get("odo_start"):
                settings = await get_settings()
                km_traveled = update_data["odo_end"] - exp["odo_start"]
                update_data["fare"] = round(km_traveled * settings.per_km_rate, 2)
                update_data["odo_pending"] = False
            
            expenses[i].update(update_data)
            break
    
    if not expense_found:
        raise HTTPException(status_code=404, detail="Expense not found")
    
    await db.store_visits.update_one(
        {"id": visit_id},
        {
            "$set": {
                "expenses": expenses,
                "updated_at": datetime.utcnow()
            }
        }
    )
    
    updated = await db.store_visits.find_one({"id": visit_id})
    return StoreVisit(**updated)

@api_router.delete("/store-visits/{visit_id}/expenses/{expense_id}")
async def delete_expense(visit_id: str, expense_id: str):
    visit = await db.store_visits.find_one({"id": visit_id})
    if not visit:
        raise HTTPException(status_code=404, detail="Store visit not found")
    
    expenses = visit.get("expenses", [])
    expenses = [exp for exp in expenses if exp.get("id") != expense_id]
    
    await db.store_visits.update_one(
        {"id": visit_id},
        {
            "$set": {
                "expenses": expenses,
                "updated_at": datetime.utcnow()
            }
        }
    )
    
    return {"message": "Expense deleted successfully"}

# Statistics endpoint
@api_router.get("/statistics")
async def get_statistics(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None
):
    query = {}
    
    if start_date and end_date:
        start = datetime.fromisoformat(start_date.replace('Z', '+00:00'))
        end = datetime.fromisoformat(end_date.replace('Z', '+00:00'))
        query["visit_date"] = {"$gte": start, "$lte": end}
    
    visits = await db.store_visits.find(query).to_list(1000)
    
    total_expenses = 0
    total_visits = len(visits)
    
    for visit in visits:
        # Add meal allowance
        if visit.get("meal_allowance"):
            total_expenses += visit["meal_allowance"]
        
        # Add parking fee
        if visit.get("parking_fee"):
            total_expenses += visit["parking_fee"]
        
        # Add expense fares
        for expense in visit.get("expenses", []):
            if expense.get("fare"):
                total_expenses += expense["fare"]
    
    return {
        "total_expenses": round(total_expenses, 2),
        "total_visits": total_visits
    }

# Backup endpoint
@api_router.get("/backup")
async def get_backup():
    visits = await db.store_visits.find().to_list(10000)
    settings = await db.settings.find_one({"id": "settings"})
    
    return {
        "store_visits": [StoreVisit(**v).dict() for v in visits],
        "settings": Settings(**settings).dict() if settings else Settings().dict(),
        "backup_date": datetime.utcnow().isoformat()
    }

# Helper function to parse datetime strings in backup data
def parse_datetime_fields(data: Dict[str, Any]) -> Dict[str, Any]:
    """Recursively parse datetime string fields back to datetime objects"""
    datetime_fields = ['visit_date', 'check_in_time', 'check_out_time', 'created_at', 'updated_at']
    
    for key, value in data.items():
        if key in datetime_fields and isinstance(value, str):
            try:
                # Handle ISO format datetime strings
                data[key] = datetime.fromisoformat(value.replace('Z', '+00:00'))
            except (ValueError, AttributeError):
                pass
        elif key == 'expenses' and isinstance(value, list):
            # Parse datetime fields in nested expenses
            for expense in value:
                if isinstance(expense, dict):
                    if 'created_at' in expense and isinstance(expense['created_at'], str):
                        try:
                            expense['created_at'] = datetime.fromisoformat(expense['created_at'].replace('Z', '+00:00'))
                        except (ValueError, AttributeError):
                            pass
    
    return data

# Restore endpoint
@api_router.post("/restore")
async def restore_backup(backup: Dict[str, Any]):
    try:
        # Clear existing data
        await db.store_visits.delete_many({})
        await db.settings.delete_many({})
        
        restored_visits = 0
        
        # Restore store visits
        if "store_visits" in backup and backup["store_visits"]:
            visits_to_insert = []
            for visit in backup["store_visits"]:
                # Remove MongoDB _id field if present to avoid conflicts
                if '_id' in visit:
                    del visit['_id']
                
                # Parse datetime strings back to datetime objects
                visit = parse_datetime_fields(visit)
                
                # Also remove _id from nested expenses
                if 'expenses' in visit and isinstance(visit['expenses'], list):
                    for expense in visit['expenses']:
                        if isinstance(expense, dict) and '_id' in expense:
                            del expense['_id']
                
                visits_to_insert.append(visit)
            
            if visits_to_insert:
                await db.store_visits.insert_many(visits_to_insert)
                restored_visits = len(visits_to_insert)
        
        # Restore settings
        if "settings" in backup:
            settings_data = backup["settings"]
            # Remove MongoDB _id field if present
            if '_id' in settings_data:
                del settings_data['_id']
            
            # Parse datetime in settings
            if 'updated_at' in settings_data and isinstance(settings_data['updated_at'], str):
                try:
                    settings_data['updated_at'] = datetime.fromisoformat(settings_data['updated_at'].replace('Z', '+00:00'))
                except (ValueError, AttributeError):
                    pass
            
            await db.settings.insert_one(settings_data)
        
        logger.info(f"Backup restored successfully: {restored_visits} store visits")
        return {"message": f"Backup restored successfully. {restored_visits} store visits restored."}
    
    except Exception as e:
        logger.error(f"Error restoring backup: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to restore backup: {str(e)}")

# Clear data endpoint
@api_router.post("/clear-data")
async def clear_data(date_range: Optional[DateRangeFilter] = None):
    if date_range and date_range.start_date and date_range.end_date:
        # Delete by date range
        result = await db.store_visits.delete_many({
            "visit_date": {
                "$gte": date_range.start_date,
                "$lte": date_range.end_date
            }
        })
        return {"message": f"Deleted {result.deleted_count} store visits"}
    else:
        # Delete all
        result = await db.store_visits.delete_many({})
        return {"message": f"Deleted all {result.deleted_count} store visits"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
