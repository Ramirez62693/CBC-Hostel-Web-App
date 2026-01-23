from pydantic import BaseModel, Field, EmailStr
from typing import Optional, List
from datetime import datetime
from enum import Enum
import uuid

class UserStatus(str, Enum):
    ACTIVE = "active"
    BANNED = "banned"
    PENDING = "pending"

class UserRole(str, Enum):
    ADMIN = "admin"
    USER = "user"

# User Models
class UserBase(BaseModel):
    email: EmailStr
    name: Optional[str] = None

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    name: Optional[str] = None
    invite_code: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: Optional[str] = None
    hashed_password: str
    role: UserRole = UserRole.USER
    status: UserStatus = UserStatus.ACTIVE
    invite_code_used: Optional[str] = None
    ip_address: Optional[str] = None
    last_login: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

class UserResponse(BaseModel):
    id: str
    email: str
    name: Optional[str] = None
    role: UserRole
    status: UserStatus
    ip_address: Optional[str] = None
    last_login: Optional[datetime] = None
    created_at: datetime

class UserAdminView(BaseModel):
    id: str
    email: str
    name: Optional[str] = None
    role: UserRole
    status: UserStatus
    invite_code_used: Optional[str] = None
    ip_address: Optional[str] = None
    last_login: Optional[datetime] = None
    created_at: datetime

# Invite Code Models
class InviteCodeCreate(BaseModel):
    max_uses: int = 1
    expires_in_days: Optional[int] = 7

class InviteCode(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    code: str = Field(default_factory=lambda: str(uuid.uuid4())[:8].upper())
    created_by: str  # admin user id
    max_uses: int = 1
    used_count: int = 0
    used_by: List[str] = []  # list of user emails
    is_active: bool = True
    expires_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

class InviteCodeResponse(BaseModel):
    id: str
    code: str
    max_uses: int
    used_count: int
    used_by: List[str]
    is_active: bool
    expires_at: Optional[datetime]
    created_at: datetime

# Auth Response Models
class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class MessageResponse(BaseModel):
    message: str
    success: bool = True

# Admin Action Models
class UserStatusUpdate(BaseModel):
    status: UserStatus

class AdminStats(BaseModel):
    total_users: int
    active_users: int
    banned_users: int
    total_invite_codes: int
    active_invite_codes: int
