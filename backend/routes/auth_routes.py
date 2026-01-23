from fastapi import APIRouter, HTTPException, Depends, Request
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime, timedelta
from typing import Optional, List
import os
import logging

from models import (
    User, UserCreate, UserLogin, UserResponse, UserAdminView,
    InviteCode, InviteCodeCreate, InviteCodeResponse,
    TokenResponse, MessageResponse, UserStatus, UserRole,
    UserStatusUpdate, AdminStats
)
from auth import verify_password, get_password_hash, create_access_token, decode_token

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/auth", tags=["auth"])

# Database connection
mongo_url = os.environ.get('MONGO_URL')
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'netflix_clone')]

# Security
security = HTTPBearer(auto_error=False)

# Admin credentials from environment
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD")

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> Optional[User]:
    if not credentials:
        return None
    
    token = credentials.credentials
    payload = decode_token(token)
    
    if not payload:
        return None
    
    user_id = payload.get("sub")
    if not user_id:
        return None
    
    user_data = await db.users.find_one({"id": user_id})
    if not user_data:
        return None
    
    return User(**user_data)

async def require_auth(credentials: HTTPAuthorizationCredentials = Depends(security)) -> User:
    user = await get_current_user(credentials)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    if user.status == UserStatus.BANNED:
        raise HTTPException(status_code=403, detail="Your account has been banned")
    return user

async def require_admin(credentials: HTTPAuthorizationCredentials = Depends(security)) -> User:
    user = await require_auth(credentials)
    if user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# Initialize admin on startup
async def init_admin():
    if not ADMIN_EMAIL or not ADMIN_PASSWORD:
        logger.warning("ADMIN_EMAIL or ADMIN_PASSWORD not set in environment")
        return
    
    admin = await db.users.find_one({"email": ADMIN_EMAIL})
    if not admin:
        admin_user = User(
            email=ADMIN_EMAIL,
            name="Admin",
            hashed_password=get_password_hash(ADMIN_PASSWORD),
            role=UserRole.ADMIN,
            status=UserStatus.ACTIVE
        )
        await db.users.insert_one(admin_user.dict())
        logger.info(f"Admin user created: {ADMIN_EMAIL}")

# ==================== AUTH ROUTES ====================

@router.post("/register", response_model=TokenResponse)
async def register(user_data: UserCreate, request: Request):
    """Register with invite code"""
    # Check if email exists
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Validate invite code
    invite = await db.invite_codes.find_one({
        "code": user_data.invite_code.upper(),
        "is_active": True
    })
    
    if not invite:
        raise HTTPException(status_code=400, detail="Invalid invite code")
    
    invite_obj = InviteCode(**invite)
    
    # Check expiry
    if invite_obj.expires_at and invite_obj.expires_at < datetime.utcnow():
        raise HTTPException(status_code=400, detail="Invite code has expired")
    
    # Check max uses
    if invite_obj.used_count >= invite_obj.max_uses:
        raise HTTPException(status_code=400, detail="Invite code has reached maximum uses")
    
    # Get client IP
    client_ip = request.client.host if request.client else None
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        client_ip = forwarded.split(",")[0].strip()
    
    # Create user
    new_user = User(
        email=user_data.email,
        name=user_data.name or user_data.email.split("@")[0],
        hashed_password=get_password_hash(user_data.password),
        invite_code_used=user_data.invite_code.upper(),
        ip_address=client_ip,
        last_login=datetime.utcnow()
    )
    
    await db.users.insert_one(new_user.dict())
    
    # Update invite code usage
    await db.invite_codes.update_one(
        {"code": user_data.invite_code.upper()},
        {
            "$inc": {"used_count": 1},
            "$push": {"used_by": user_data.email}
        }
    )
    
    # Generate token
    token = create_access_token({"sub": new_user.id, "email": new_user.email})
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(**new_user.dict())
    )

@router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin, request: Request):
    """Login with email and password"""
    user_data = await db.users.find_one({"email": credentials.email})
    
    if not user_data:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    user = User(**user_data)
    
    if not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    
    if user.status == UserStatus.BANNED:
        raise HTTPException(status_code=403, detail="Your account has been banned")
    
    # Update IP and last login
    client_ip = request.client.host if request.client else None
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        client_ip = forwarded.split(",")[0].strip()
    
    await db.users.update_one(
        {"id": user.id},
        {"$set": {"ip_address": client_ip, "last_login": datetime.utcnow()}}
    )
    
    token = create_access_token({"sub": user.id, "email": user.email})
    
    user.ip_address = client_ip
    user.last_login = datetime.utcnow()
    
    return TokenResponse(
        access_token=token,
        user=UserResponse(**user.dict())
    )

@router.get("/me", response_model=UserResponse)
async def get_me(user: User = Depends(require_auth)):
    """Get current user"""
    return UserResponse(**user.dict())

@router.post("/validate-code")
async def validate_invite_code(code: str):
    """Check if invite code is valid"""
    invite = await db.invite_codes.find_one({
        "code": code.upper(),
        "is_active": True
    })
    
    if not invite:
        return {"valid": False, "message": "Invalid invite code"}
    
    invite_obj = InviteCode(**invite)
    
    if invite_obj.expires_at and invite_obj.expires_at < datetime.utcnow():
        return {"valid": False, "message": "Invite code has expired"}
    
    if invite_obj.used_count >= invite_obj.max_uses:
        return {"valid": False, "message": "Invite code has reached maximum uses"}
    
    return {"valid": True, "message": "Valid invite code"}

# ==================== ADMIN ROUTES ====================

@router.post("/admin/invite-codes", response_model=InviteCodeResponse)
async def create_invite_code(
    data: InviteCodeCreate,
    admin: User = Depends(require_admin)
):
    """Generate new invite code (Admin only)"""
    expires_at = None
    if data.expires_in_days:
        expires_at = datetime.utcnow() + timedelta(days=data.expires_in_days)
    
    invite = InviteCode(
        created_by=admin.id,
        max_uses=data.max_uses,
        expires_at=expires_at
    )
    
    await db.invite_codes.insert_one(invite.dict())
    
    return InviteCodeResponse(**invite.dict())

@router.get("/admin/invite-codes", response_model=List[InviteCodeResponse])
async def list_invite_codes(admin: User = Depends(require_admin)):
    """List all invite codes (Admin only)"""
    codes = await db.invite_codes.find().sort("created_at", -1).to_list(100)
    return [InviteCodeResponse(**code) for code in codes]

@router.delete("/admin/invite-codes/{code_id}", response_model=MessageResponse)
async def deactivate_invite_code(
    code_id: str,
    admin: User = Depends(require_admin)
):
    """Deactivate invite code (Admin only)"""
    result = await db.invite_codes.update_one(
        {"id": code_id},
        {"$set": {"is_active": False}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Invite code not found")
    
    return MessageResponse(message="Invite code deactivated")

@router.get("/admin/users", response_model=List[UserAdminView])
async def list_users(admin: User = Depends(require_admin)):
    """List all users (Admin only)"""
    # Use projection to exclude sensitive data
    projection = {
        "hashed_password": 0
    }
    users = await db.users.find({}, projection).sort("created_at", -1).to_list(1000)
    return [UserAdminView(**user) for user in users]

@router.patch("/admin/users/{user_id}/status", response_model=MessageResponse)
async def update_user_status(
    user_id: str,
    status_update: UserStatusUpdate,
    admin: User = Depends(require_admin)
):
    """Ban or unban user (Admin only)"""
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot change your own status")
    
    result = await db.users.update_one(
        {"id": user_id},
        {"$set": {"status": status_update.status, "updated_at": datetime.utcnow()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return MessageResponse(message=f"User status updated to {status_update.status}")

@router.delete("/admin/users/{user_id}", response_model=MessageResponse)
async def delete_user(
    user_id: str,
    admin: User = Depends(require_admin)
):
    """Delete user (Admin only)"""
    if user_id == admin.id:
        raise HTTPException(status_code=400, detail="Cannot delete yourself")
    
    result = await db.users.delete_one({"id": user_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    
    return MessageResponse(message="User deleted")

@router.get("/admin/stats", response_model=AdminStats)
async def get_admin_stats(admin: User = Depends(require_admin)):
    """Get admin dashboard stats"""
    total_users = await db.users.count_documents({})
    active_users = await db.users.count_documents({"status": UserStatus.ACTIVE})
    banned_users = await db.users.count_documents({"status": UserStatus.BANNED})
    total_codes = await db.invite_codes.count_documents({})
    active_codes = await db.invite_codes.count_documents({"is_active": True})
    
    return AdminStats(
        total_users=total_users,
        active_users=active_users,
        banned_users=banned_users,
        total_invite_codes=total_codes,
        active_invite_codes=active_codes
    )
