from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import httpx
import random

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

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# ============== MODELS ==============

class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class GameProgress(BaseModel):
    user_id: str
    coins: int = 0
    total_taps: int = 0
    level: int = 1
    experience: int = 0
    coins_per_tap: int = 1
    tap_multiplier: float = 1.0
    active_boosts: List[Dict[str, Any]] = []
    permanent_upgrades: Dict[str, int] = {}
    last_updated: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DailyMission(BaseModel):
    mission_id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    mission_type: str
    description: str
    target: int
    progress: int = 0
    reward: int
    completed: bool = False
    claimed: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    expires_at: datetime

class Boost(BaseModel):
    boost_id: str
    name: str
    description: str
    boost_type: str  # 'temporary' or 'permanent'
    effect_type: str  # 'multiplier', 'coins_per_tap', 'auto_tap'
    effect_value: float
    duration: Optional[int] = None  # seconds, None for permanent
    cost: int
    icon: str

class LeaderboardEntry(BaseModel):
    user_id: str
    name: str
    picture: Optional[str]
    coins: int
    level: int
    rank: int = 0

class SessionData(BaseModel):
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AdReward(BaseModel):
    reward_type: str  # 'coins', 'boost'
    amount: int
    boost_id: Optional[str] = None

# ============== AUTH HELPERS ==============

async def get_session_token(request: Request) -> Optional[str]:
    # Check cookies first
    session_token = request.cookies.get("session_token")
    if session_token:
        return session_token
    # Fallback to Authorization header
    auth_header = request.headers.get("Authorization")
    if auth_header and auth_header.startswith("Bearer "):
        return auth_header[7:]
    return None

async def get_current_user(request: Request) -> Optional[User]:
    session_token = await get_session_token(request)
    if not session_token:
        return None
    
    session = await db.user_sessions.find_one(
        {"session_token": session_token},
        {"_id": 0}
    )
    if not session:
        return None
    
    # Check expiry with timezone awareness
    expires_at = session["expires_at"]
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at <= datetime.now(timezone.utc):
        return None
    
    user_doc = await db.users.find_one(
        {"user_id": session["user_id"]},
        {"_id": 0}
    )
    if user_doc:
        return User(**user_doc)
    return None

async def require_auth(request: Request) -> User:
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user

# ============== AVAILABLE BOOSTS ==============

AVAILABLE_BOOSTS = [
    # Temporary Boosts
    Boost(
        boost_id="double_coins",
        name="2x Coins",
        description="Double your coins for 30 seconds",
        boost_type="temporary",
        effect_type="multiplier",
        effect_value=2.0,
        duration=30,
        cost=100,
        icon="flash"
    ),
    Boost(
        boost_id="triple_coins",
        name="3x Coins",
        description="Triple your coins for 20 seconds",
        boost_type="temporary",
        effect_type="multiplier",
        effect_value=3.0,
        duration=20,
        cost=250,
        icon="flame"
    ),
    Boost(
        boost_id="mega_tap",
        name="Mega Tap",
        description="Get +5 coins per tap for 15 seconds",
        boost_type="temporary",
        effect_type="coins_per_tap",
        effect_value=5,
        duration=15,
        cost=150,
        icon="rocket"
    ),
    # Permanent Upgrades
    Boost(
        boost_id="tap_power_1",
        name="Tap Power I",
        description="Permanently get +1 coin per tap",
        boost_type="permanent",
        effect_type="coins_per_tap",
        effect_value=1,
        duration=None,
        cost=500,
        icon="hand-point-up"
    ),
    Boost(
        boost_id="tap_power_2",
        name="Tap Power II",
        description="Permanently get +2 coins per tap",
        boost_type="permanent",
        effect_type="coins_per_tap",
        effect_value=2,
        duration=None,
        cost=1500,
        icon="hand-fist"
    ),
    Boost(
        boost_id="coin_magnet",
        name="Coin Magnet",
        description="Permanently +10% coin multiplier",
        boost_type="permanent",
        effect_type="multiplier",
        effect_value=0.1,
        duration=None,
        cost=2000,
        icon="magnet"
    ),
    Boost(
        boost_id="lucky_tap",
        name="Lucky Tap",
        description="Permanently +20% coin multiplier",
        boost_type="permanent",
        effect_type="multiplier",
        effect_value=0.2,
        duration=None,
        cost=5000,
        icon="clover"
    ),
]

# ============== MISSION TEMPLATES ==============

MISSION_TEMPLATES = [
    {"type": "taps", "description": "Tap {target} times", "targets": [50, 100, 200, 500], "rewards": [25, 50, 100, 250]},
    {"type": "coins", "description": "Earn {target} coins", "targets": [100, 250, 500, 1000], "rewards": [30, 75, 150, 300]},
    {"type": "level", "description": "Reach level {target}", "targets": [2, 3, 5, 10], "rewards": [100, 200, 500, 1000]},
    {"type": "boost", "description": "Use {target} boost(s)", "targets": [1, 2, 3, 5], "rewards": [50, 100, 150, 250]},
    {"type": "combo", "description": "Get a {target} tap combo", "targets": [10, 25, 50, 100], "rewards": [40, 80, 160, 320]},
]

# ============== AUTH ENDPOINTS ==============

@api_router.post("/auth/session")
async def create_session(request: Request, response: Response):
    """Exchange session_id for session_token and user data"""
    body = await request.json()
    session_id = body.get("session_id")
    
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id required")
    
    # Exchange session_id with Emergent Auth
    async with httpx.AsyncClient() as client_http:
        try:
            auth_response = await client_http.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": session_id}
            )
            if auth_response.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid session_id")
            
            user_data = auth_response.json()
        except Exception as e:
            logger.error(f"Auth error: {e}")
            raise HTTPException(status_code=500, detail="Authentication failed")
    
    # Check if user exists
    existing_user = await db.users.find_one({"email": user_data["email"]}, {"_id": 0})
    
    if existing_user:
        user_id = existing_user["user_id"]
    else:
        # Create new user
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        new_user = {
            "user_id": user_id,
            "email": user_data["email"],
            "name": user_data["name"],
            "picture": user_data.get("picture"),
            "created_at": datetime.now(timezone.utc)
        }
        await db.users.insert_one(new_user)
        
        # Initialize game progress for new user
        initial_progress = GameProgress(user_id=user_id).model_dump()
        await db.game_progress.insert_one(initial_progress)
        
        # Generate initial daily missions
        await generate_daily_missions(user_id)
    
    # Create session
    session_token = user_data.get("session_token", str(uuid.uuid4()))
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    
    session_doc = {
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at,
        "created_at": datetime.now(timezone.utc)
    }
    
    # Remove old sessions for this user
    await db.user_sessions.delete_many({"user_id": user_id})
    await db.user_sessions.insert_one(session_doc)
    
    # Set cookie
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=7*24*60*60,
        path="/"
    )
    
    user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    
    return {
        "user": user_doc,
        "session_token": session_token
    }

@api_router.get("/auth/me")
async def get_me(request: Request):
    """Get current authenticated user"""
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user.model_dump()

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    """Logout and clear session"""
    session_token = await get_session_token(request)
    if session_token:
        await db.user_sessions.delete_many({"session_token": session_token})
    
    response.delete_cookie(key="session_token", path="/")
    return {"message": "Logged out successfully"}

# ============== GAME ENDPOINTS ==============

@api_router.get("/game/progress")
async def get_progress(request: Request):
    """Get user's game progress"""
    user = await require_auth(request)
    
    progress = await db.game_progress.find_one(
        {"user_id": user.user_id},
        {"_id": 0}
    )
    
    if not progress:
        # Create initial progress
        progress = GameProgress(user_id=user.user_id).model_dump()
        await db.game_progress.insert_one(progress)
    
    # Clean expired boosts
    now = datetime.now(timezone.utc)
    active_boosts = []
    for boost in progress.get("active_boosts", []):
        expires = boost.get("expires_at")
        if isinstance(expires, str):
            expires = datetime.fromisoformat(expires.replace('Z', '+00:00'))
        if expires and expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        if expires and expires > now:
            active_boosts.append(boost)
    
    if len(active_boosts) != len(progress.get("active_boosts", [])):
        await db.game_progress.update_one(
            {"user_id": user.user_id},
            {"$set": {"active_boosts": active_boosts}}
        )
        progress["active_boosts"] = active_boosts
    
    return progress

@api_router.post("/game/tap")
async def handle_tap(request: Request):
    """Handle a tap and return updated progress"""
    user = await require_auth(request)
    
    body = await request.json()
    tap_count = body.get("tap_count", 1)
    
    progress = await db.game_progress.find_one(
        {"user_id": user.user_id},
        {"_id": 0}
    )
    
    if not progress:
        progress = GameProgress(user_id=user.user_id).model_dump()
        await db.game_progress.insert_one(progress)
    
    # Calculate coins earned
    base_coins_per_tap = progress.get("coins_per_tap", 1)
    base_multiplier = progress.get("tap_multiplier", 1.0)
    
    # Apply active boosts
    now = datetime.now(timezone.utc)
    extra_coins = 0
    multiplier = base_multiplier
    active_boosts = []
    
    for boost in progress.get("active_boosts", []):
        expires = boost.get("expires_at")
        if isinstance(expires, str):
            expires = datetime.fromisoformat(expires.replace('Z', '+00:00'))
        if expires and expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        
        if expires and expires > now:
            active_boosts.append(boost)
            if boost.get("effect_type") == "multiplier":
                multiplier *= boost.get("effect_value", 1)
            elif boost.get("effect_type") == "coins_per_tap":
                extra_coins += boost.get("effect_value", 0)
    
    coins_earned = int((base_coins_per_tap + extra_coins) * multiplier * tap_count)
    new_total_taps = progress.get("total_taps", 0) + tap_count
    new_coins = progress.get("coins", 0) + coins_earned
    
    # Calculate experience and level
    new_experience = progress.get("experience", 0) + coins_earned
    current_level = progress.get("level", 1)
    
    # Level up formula: 100 * level^1.5
    exp_for_next_level = int(100 * (current_level ** 1.5))
    new_level = current_level
    level_up = False
    
    while new_experience >= exp_for_next_level:
        new_experience -= exp_for_next_level
        new_level += 1
        level_up = True
        exp_for_next_level = int(100 * (new_level ** 1.5))
    
    # Update progress
    await db.game_progress.update_one(
        {"user_id": user.user_id},
        {"$set": {
            "coins": new_coins,
            "total_taps": new_total_taps,
            "experience": new_experience,
            "level": new_level,
            "active_boosts": active_boosts,
            "last_updated": datetime.now(timezone.utc)
        }}
    )
    
    # Update mission progress
    await update_mission_progress(user.user_id, "taps", tap_count)
    await update_mission_progress(user.user_id, "coins", coins_earned)
    if level_up:
        await update_mission_progress(user.user_id, "level", new_level)
    
    return {
        "coins_earned": coins_earned,
        "total_coins": new_coins,
        "total_taps": new_total_taps,
        "level": new_level,
        "experience": new_experience,
        "exp_for_next_level": exp_for_next_level,
        "level_up": level_up,
        "active_boosts": active_boosts
    }

# ============== BOOST ENDPOINTS ==============

@api_router.get("/boosts")
async def get_boosts(request: Request):
    """Get all available boosts"""
    await require_auth(request)
    return [boost.model_dump() for boost in AVAILABLE_BOOSTS]

@api_router.post("/boosts/purchase/{boost_id}")
async def purchase_boost(boost_id: str, request: Request):
    """Purchase and activate a boost"""
    user = await require_auth(request)
    
    # Find the boost
    boost = next((b for b in AVAILABLE_BOOSTS if b.boost_id == boost_id), None)
    if not boost:
        raise HTTPException(status_code=404, detail="Boost not found")
    
    # Get user progress
    progress = await db.game_progress.find_one(
        {"user_id": user.user_id},
        {"_id": 0}
    )
    
    if not progress:
        raise HTTPException(status_code=404, detail="Progress not found")
    
    # Check if user has enough coins
    if progress.get("coins", 0) < boost.cost:
        raise HTTPException(status_code=400, detail="Not enough coins")
    
    # Deduct coins
    new_coins = progress.get("coins", 0) - boost.cost
    
    update_data = {"coins": new_coins, "last_updated": datetime.now(timezone.utc)}
    
    if boost.boost_type == "temporary":
        # Add to active boosts
        expires_at = datetime.now(timezone.utc) + timedelta(seconds=boost.duration)
        active_boost = {
            "boost_id": boost.boost_id,
            "name": boost.name,
            "effect_type": boost.effect_type,
            "effect_value": boost.effect_value,
            "expires_at": expires_at.isoformat()
        }
        active_boosts = progress.get("active_boosts", []) + [active_boost]
        update_data["active_boosts"] = active_boosts
    else:
        # Permanent upgrade
        permanent_upgrades = progress.get("permanent_upgrades", {})
        current_count = permanent_upgrades.get(boost_id, 0)
        permanent_upgrades[boost_id] = current_count + 1
        update_data["permanent_upgrades"] = permanent_upgrades
        
        # Update base stats
        if boost.effect_type == "coins_per_tap":
            new_cpt = progress.get("coins_per_tap", 1) + int(boost.effect_value)
            update_data["coins_per_tap"] = new_cpt
        elif boost.effect_type == "multiplier":
            new_mult = progress.get("tap_multiplier", 1.0) + boost.effect_value
            update_data["tap_multiplier"] = new_mult
    
    await db.game_progress.update_one(
        {"user_id": user.user_id},
        {"$set": update_data}
    )
    
    # Update mission progress for boost usage
    await update_mission_progress(user.user_id, "boost", 1)
    
    return {"success": True, "new_coins": new_coins}

# ============== MISSION ENDPOINTS ==============

async def generate_daily_missions(user_id: str):
    """Generate 3 random daily missions for a user"""
    expires_at = datetime.now(timezone.utc).replace(hour=23, minute=59, second=59) + timedelta(days=1)
    
    # Delete old missions
    await db.missions.delete_many({"user_id": user_id})
    
    # Select 3 random mission types
    selected_templates = random.sample(MISSION_TEMPLATES, min(3, len(MISSION_TEMPLATES)))
    
    missions = []
    for template in selected_templates:
        difficulty = random.randint(0, len(template["targets"]) - 1)
        target = template["targets"][difficulty]
        reward = template["rewards"][difficulty]
        
        mission = DailyMission(
            user_id=user_id,
            mission_type=template["type"],
            description=template["description"].format(target=target),
            target=target,
            reward=reward,
            expires_at=expires_at
        )
        missions.append(mission.model_dump())
    
    if missions:
        await db.missions.insert_many(missions)
        # Return missions from database to ensure consistency
        return await db.missions.find(
            {"user_id": user_id},
            {"_id": 0}
        ).to_list(10)
    
    return missions

async def update_mission_progress(user_id: str, mission_type: str, value: int):
    """Update progress for missions of a specific type"""
    missions = await db.missions.find(
        {"user_id": user_id, "mission_type": mission_type, "completed": False},
        {"_id": 0}
    ).to_list(10)
    
    for mission in missions:
        if mission_type == "level":
            # For level missions, set progress to current level
            new_progress = value
        else:
            # For other missions, increment progress
            new_progress = mission.get("progress", 0) + value
        
        completed = new_progress >= mission.get("target", 1)
        
        await db.missions.update_one(
            {"mission_id": mission["mission_id"]},
            {"$set": {"progress": new_progress, "completed": completed}}
        )

@api_router.get("/missions")
async def get_missions(request: Request):
    """Get user's daily missions"""
    user = await require_auth(request)
    
    missions = await db.missions.find(
        {"user_id": user.user_id},
        {"_id": 0}
    ).to_list(10)
    
    # Check if missions need to be regenerated (expired)
    now = datetime.now(timezone.utc)
    should_regenerate = False
    
    if not missions:
        should_regenerate = True
    else:
        for mission in missions:
            expires = mission.get("expires_at")
            if expires and expires.tzinfo is None:
                expires = expires.replace(tzinfo=timezone.utc)
            if expires and expires < now:
                should_regenerate = True
                break
    
    if should_regenerate:
        missions = await generate_daily_missions(user.user_id)
    
    return missions

@api_router.post("/missions/{mission_id}/claim")
async def claim_mission_reward(mission_id: str, request: Request):
    """Claim reward for completed mission"""
    user = await require_auth(request)
    
    mission = await db.missions.find_one(
        {"mission_id": mission_id, "user_id": user.user_id},
        {"_id": 0}
    )
    
    if not mission:
        raise HTTPException(status_code=404, detail="Mission not found")
    
    if not mission.get("completed"):
        raise HTTPException(status_code=400, detail="Mission not completed")
    
    if mission.get("claimed"):
        raise HTTPException(status_code=400, detail="Reward already claimed")
    
    # Award coins
    reward = mission.get("reward", 0)
    await db.game_progress.update_one(
        {"user_id": user.user_id},
        {"$inc": {"coins": reward}}
    )
    
    # Mark as claimed
    await db.missions.update_one(
        {"mission_id": mission_id},
        {"$set": {"claimed": True}}
    )
    
    return {"success": True, "reward": reward}

# ============== LEADERBOARD ENDPOINTS ==============

@api_router.get("/leaderboard")
async def get_leaderboard(request: Request):
    """Get top players leaderboard"""
    await require_auth(request)
    
    # Get top 50 players by coins
    pipeline = [
        {"$sort": {"coins": -1}},
        {"$limit": 50},
        {"$lookup": {
            "from": "users",
            "localField": "user_id",
            "foreignField": "user_id",
            "as": "user"
        }},
        {"$unwind": {"path": "$user", "preserveNullAndEmptyArrays": True}},
        {"$project": {
            "_id": 0,
            "user_id": 1,
            "coins": 1,
            "level": 1,
            "name": "$user.name",
            "picture": "$user.picture"
        }}
    ]
    
    results = await db.game_progress.aggregate(pipeline).to_list(50)
    
    # Add ranks
    leaderboard = []
    for i, entry in enumerate(results):
        entry["rank"] = i + 1
        leaderboard.append(entry)
    
    return leaderboard

@api_router.get("/leaderboard/me")
async def get_my_rank(request: Request):
    """Get current user's rank"""
    user = await require_auth(request)
    
    progress = await db.game_progress.find_one(
        {"user_id": user.user_id},
        {"_id": 0}
    )
    
    if not progress:
        return {"rank": 0, "coins": 0, "level": 1}
    
    # Count users with more coins
    rank = await db.game_progress.count_documents(
        {"coins": {"$gt": progress.get("coins", 0)}}
    ) + 1
    
    return {
        "rank": rank,
        "coins": progress.get("coins", 0),
        "level": progress.get("level", 1)
    }

# ============== AD REWARDS ENDPOINTS ==============

@api_router.post("/ads/rewarded")
async def claim_ad_reward(request: Request):
    """Claim reward for watching a rewarded ad"""
    user = await require_auth(request)
    
    body = await request.json()
    ad_type = body.get("ad_type", "coins")  # 'coins' or 'boost'
    
    if ad_type == "coins":
        # Random coins between 50-150
        reward_amount = random.randint(50, 150)
        await db.game_progress.update_one(
            {"user_id": user.user_id},
            {"$inc": {"coins": reward_amount}}
        )
        return {"reward_type": "coins", "amount": reward_amount}
    elif ad_type == "boost":
        # Give a temporary 2x multiplier for 60 seconds
        expires_at = datetime.now(timezone.utc) + timedelta(seconds=60)
        active_boost = {
            "boost_id": "ad_boost",
            "name": "Ad Boost",
            "effect_type": "multiplier",
            "effect_value": 2.0,
            "expires_at": expires_at.isoformat()
        }
        
        await db.game_progress.update_one(
            {"user_id": user.user_id},
            {"$push": {"active_boosts": active_boost}}
        )
        return {"reward_type": "boost", "amount": 60, "boost_name": "2x Coins for 60s"}
    
    raise HTTPException(status_code=400, detail="Invalid ad type")

@api_router.post("/ads/interstitial")
async def log_interstitial_ad(request: Request):
    """Log that an interstitial ad was shown"""
    user = await require_auth(request)
    
    # Small bonus for enduring an interstitial
    bonus = random.randint(5, 15)
    await db.game_progress.update_one(
        {"user_id": user.user_id},
        {"$inc": {"coins": bonus}}
    )
    
    return {"bonus_coins": bonus}

# ============== STATUS ENDPOINTS ==============

@api_router.get("/")
async def root():
    return {"message": "CoinTijuana API v1.0"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": datetime.now(timezone.utc).isoformat()}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
