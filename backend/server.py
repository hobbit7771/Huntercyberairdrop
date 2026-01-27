from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt
import aiohttp

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
SECRET_KEY = os.environ.get('JWT_SECRET', 'neondrop_super_secret_key_2024')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

app = FastAPI(title="NeonDrop API", version="1.0.0")
api_router = APIRouter(prefix="/api")

# ==================== MODELS ====================

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    username: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: str
    username: str
    avatar_url: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    total_participations: int = 0
    total_rewards_earned: float = 0.0

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict

class WalletConnect(BaseModel):
    address: str
    chain_id: int
    connector_type: str

class Wallet(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    address: str
    chain_id: int
    chain_name: str
    connector_type: str
    balance: float = 0.0
    connected_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    is_active: bool = True

class Airdrop(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    symbol: str
    logo_url: str
    description: str
    category: str  # retroactive, task-based, snapshot, lottery
    status: str  # active, upcoming, ended, distributed
    reward_type: str
    estimated_reward: str
    potential: str  # low, medium, high
    reliability_score: int  # 1-100
    deadline: Optional[datetime] = None
    start_date: Optional[datetime] = None
    requirements: List[str]
    social_links: dict
    blockchain: str
    total_participants: int = 0
    tasks_count: int = 0
    difficulty: str  # easy, medium, hard
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Participation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    airdrop_id: str
    wallet_address: str
    status: str  # pending, completed, claimed
    tasks_completed: int = 0
    total_tasks: int = 0
    estimated_reward: str
    joined_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    title: str
    message: str
    type: str  # info, success, warning, airdrop
    is_read: bool = False
    airdrop_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ==================== AUTH HELPERS ====================

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "hashed_password": 0})
    if user is None:
        raise HTTPException(status_code=401, detail="User not found")
    return user

# ==================== AUTH ENDPOINTS ====================

@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(
        email=user_data.email,
        username=user_data.username
    )
    user_dict = user.model_dump()
    user_dict['hashed_password'] = get_password_hash(user_data.password)
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    # Create welcome notification
    notification = Notification(
        user_id=user.id,
        title="Welcome to NeonDrop!",
        message="Start hunting airdrops and maximize your crypto rewards.",
        type="success"
    )
    notif_dict = notification.model_dump()
    notif_dict['created_at'] = notif_dict['created_at'].isoformat()
    await db.notifications.insert_one(notif_dict)
    
    access_token = create_access_token(data={"sub": user.id})
    return Token(
        access_token=access_token,
        user={"id": user.id, "email": user.email, "username": user.username}
    )

@api_router.post("/auth/login", response_model=Token)
async def login(user_data: UserLogin):
    user = await db.users.find_one({"email": user_data.email})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(user_data.password, user.get('hashed_password', '')):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    access_token = create_access_token(data={"sub": user['id']})
    return Token(
        access_token=access_token,
        user={"id": user['id'], "email": user['email'], "username": user['username']}
    )

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return current_user

# ==================== WALLET ENDPOINTS ====================

@api_router.post("/wallets/connect", response_model=dict)
async def connect_wallet(wallet_data: WalletConnect, current_user: dict = Depends(get_current_user)):
    chain_names = {1: "Ethereum", 137: "Polygon", 56: "BSC", 42161: "Arbitrum", 10: "Optimism", 8453: "Base"}
    
    existing = await db.wallets.find_one({
        "user_id": current_user['id'],
        "address": wallet_data.address.lower()
    })
    if existing:
        return {"message": "Wallet already connected", "wallet_id": existing['id']}
    
    wallet = Wallet(
        user_id=current_user['id'],
        address=wallet_data.address.lower(),
        chain_id=wallet_data.chain_id,
        chain_name=chain_names.get(wallet_data.chain_id, "Unknown"),
        connector_type=wallet_data.connector_type
    )
    wallet_dict = wallet.model_dump()
    wallet_dict['connected_at'] = wallet_dict['connected_at'].isoformat()
    
    await db.wallets.insert_one(wallet_dict)
    return {"message": "Wallet connected successfully", "wallet_id": wallet.id}

@api_router.get("/wallets", response_model=List[dict])
async def get_wallets(current_user: dict = Depends(get_current_user)):
    wallets = await db.wallets.find(
        {"user_id": current_user['id'], "is_active": True},
        {"_id": 0}
    ).to_list(100)
    return wallets

@api_router.delete("/wallets/{wallet_id}")
async def disconnect_wallet(wallet_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.wallets.update_one(
        {"id": wallet_id, "user_id": current_user['id']},
        {"$set": {"is_active": False}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Wallet not found")
    return {"message": "Wallet disconnected"}

# ==================== AIRDROP ENDPOINTS ====================

@api_router.get("/airdrops", response_model=List[dict])
async def get_airdrops(
    status: Optional[str] = None,
    category: Optional[str] = None,
    potential: Optional[str] = None,
    blockchain: Optional[str] = None,
    limit: int = 50,
    skip: int = 0
):
    query = {}
    if status:
        query['status'] = status
    if category:
        query['category'] = category
    if potential:
        query['potential'] = potential
    if blockchain:
        query['blockchain'] = blockchain
    
    airdrops = await db.airdrops.find(query, {"_id": 0}).sort("reliability_score", -1).skip(skip).limit(limit).to_list(limit)
    return airdrops

@api_router.get("/airdrops/{airdrop_id}", response_model=dict)
async def get_airdrop(airdrop_id: str):
    airdrop = await db.airdrops.find_one({"id": airdrop_id}, {"_id": 0})
    if not airdrop:
        raise HTTPException(status_code=404, detail="Airdrop not found")
    return airdrop

@api_router.get("/airdrops/featured/list", response_model=List[dict])
async def get_featured_airdrops():
    airdrops = await db.airdrops.find(
        {"reliability_score": {"$gte": 80}},
        {"_id": 0}
    ).sort("reliability_score", -1).limit(5).to_list(5)
    return airdrops

# ==================== PARTICIPATION ENDPOINTS ====================

@api_router.post("/participations", response_model=dict)
async def join_airdrop(airdrop_id: str, wallet_address: str, current_user: dict = Depends(get_current_user)):
    airdrop = await db.airdrops.find_one({"id": airdrop_id}, {"_id": 0})
    if not airdrop:
        raise HTTPException(status_code=404, detail="Airdrop not found")
    
    existing = await db.participations.find_one({
        "user_id": current_user['id'],
        "airdrop_id": airdrop_id
    })
    if existing:
        raise HTTPException(status_code=400, detail="Already participating")
    
    participation = Participation(
        user_id=current_user['id'],
        airdrop_id=airdrop_id,
        wallet_address=wallet_address.lower(),
        total_tasks=airdrop.get('tasks_count', 0),
        estimated_reward=airdrop.get('estimated_reward', 'TBD')
    )
    part_dict = participation.model_dump()
    part_dict['joined_at'] = part_dict['joined_at'].isoformat()
    
    await db.participations.insert_one(part_dict)
    await db.airdrops.update_one({"id": airdrop_id}, {"$inc": {"total_participants": 1}})
    await db.users.update_one({"id": current_user['id']}, {"$inc": {"total_participations": 1}})
    
    # Create notification
    notification = Notification(
        user_id=current_user['id'],
        title=f"Joined {airdrop['name']}",
        message=f"You've successfully joined the {airdrop['name']} airdrop!",
        type="airdrop",
        airdrop_id=airdrop_id
    )
    notif_dict = notification.model_dump()
    notif_dict['created_at'] = notif_dict['created_at'].isoformat()
    await db.notifications.insert_one(notif_dict)
    
    return {"message": "Successfully joined airdrop", "participation_id": participation.id}

@api_router.get("/participations", response_model=List[dict])
async def get_participations(current_user: dict = Depends(get_current_user)):
    participations = await db.participations.find(
        {"user_id": current_user['id']},
        {"_id": 0}
    ).to_list(100)
    
    # Enrich with airdrop data
    for p in participations:
        airdrop = await db.airdrops.find_one({"id": p['airdrop_id']}, {"_id": 0})
        if airdrop:
            p['airdrop'] = airdrop
    
    return participations

@api_router.put("/participations/{participation_id}/progress")
async def update_progress(participation_id: str, tasks_completed: int, current_user: dict = Depends(get_current_user)):
    result = await db.participations.update_one(
        {"id": participation_id, "user_id": current_user['id']},
        {"$set": {"tasks_completed": tasks_completed}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Participation not found")
    return {"message": "Progress updated"}

# ==================== NOTIFICATION ENDPOINTS ====================

@api_router.get("/notifications", response_model=List[dict])
async def get_notifications(current_user: dict = Depends(get_current_user)):
    notifications = await db.notifications.find(
        {"user_id": current_user['id']},
        {"_id": 0}
    ).sort("created_at", -1).limit(50).to_list(50)
    return notifications

@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    await db.notifications.update_one(
        {"id": notification_id, "user_id": current_user['id']},
        {"$set": {"is_read": True}}
    )
    return {"message": "Notification marked as read"}

@api_router.put("/notifications/read-all")
async def mark_all_notifications_read(current_user: dict = Depends(get_current_user)):
    await db.notifications.update_many(
        {"user_id": current_user['id']},
        {"$set": {"is_read": True}}
    )
    return {"message": "All notifications marked as read"}

# ==================== STATS ENDPOINTS ====================

@api_router.get("/stats/dashboard")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    total_airdrops = await db.airdrops.count_documents({})
    active_airdrops = await db.airdrops.count_documents({"status": "active"})
    user_participations = await db.participations.count_documents({"user_id": current_user['id']})
    wallets_count = await db.wallets.count_documents({"user_id": current_user['id'], "is_active": True})
    
    # Calculate estimated rewards
    participations = await db.participations.find({"user_id": current_user['id']}, {"_id": 0}).to_list(100)
    
    return {
        "total_airdrops": total_airdrops,
        "active_airdrops": active_airdrops,
        "user_participations": user_participations,
        "wallets_connected": wallets_count,
        "estimated_rewards": "$" + str(len(participations) * 150),
        "portfolio_growth": "+24.5%"
    }

@api_router.get("/stats/analytics")
async def get_analytics(current_user: dict = Depends(get_current_user)):
    participations = await db.participations.find({"user_id": current_user['id']}, {"_id": 0}).to_list(100)
    
    # Category breakdown
    categories = {}
    for p in participations:
        airdrop = await db.airdrops.find_one({"id": p['airdrop_id']}, {"_id": 0})
        if airdrop:
            cat = airdrop.get('category', 'unknown')
            categories[cat] = categories.get(cat, 0) + 1
    
    # Monthly participation (mock data for now)
    monthly_data = [
        {"month": "Jan", "participations": 5, "rewards": 450},
        {"month": "Feb", "participations": 8, "rewards": 720},
        {"month": "Mar", "participations": 12, "rewards": 980},
        {"month": "Apr", "participations": 15, "rewards": 1250},
        {"month": "May", "participations": 18, "rewards": 1580},
        {"month": "Jun", "participations": 22, "rewards": 1890}
    ]
    
    return {
        "category_breakdown": categories,
        "monthly_data": monthly_data,
        "total_participations": len(participations),
        "success_rate": 78.5
    }

# ==================== MARKET DATA ====================

@api_router.get("/market/trending")
async def get_trending_tokens():
    # Fetch from CoinGecko
    try:
        async with aiohttp.ClientSession() as session:
            async with session.get(
                "https://api.coingecko.com/api/v3/search/trending",
                timeout=aiohttp.ClientTimeout(total=10)
            ) as response:
                if response.status == 200:
                    data = await response.json()
                    return data.get('coins', [])[:10]
    except Exception as e:
        logging.error(f"CoinGecko API error: {e}")
    
    # Fallback mock data
    return [
        {"item": {"id": "bitcoin", "name": "Bitcoin", "symbol": "BTC", "thumb": "https://assets.coingecko.com/coins/images/1/thumb/bitcoin.png"}},
        {"item": {"id": "ethereum", "name": "Ethereum", "symbol": "ETH", "thumb": "https://assets.coingecko.com/coins/images/279/thumb/ethereum.png"}},
        {"item": {"id": "solana", "name": "Solana", "symbol": "SOL", "thumb": "https://assets.coingecko.com/coins/images/4128/thumb/solana.png"}}
    ]

# ==================== SEED DATA ====================

@api_router.post("/seed")
async def seed_database():
    # Check if already seeded
    count = await db.airdrops.count_documents({})
    if count > 0:
        return {"message": "Database already seeded", "airdrops_count": count}
    
    airdrops_data = [
        {
            "name": "ZkSync Era",
            "symbol": "ZK",
            "logo_url": "https://cryptologos.cc/logos/zksync-zk-logo.png",
            "description": "ZkSync is a Layer 2 scaling solution for Ethereum using zkRollup technology. Users who bridge and interact with dApps may receive retroactive rewards.",
            "category": "retroactive",
            "status": "active",
            "reward_type": "Token",
            "estimated_reward": "$500 - $5,000",
            "potential": "high",
            "reliability_score": 92,
            "deadline": (datetime.now(timezone.utc) + timedelta(days=45)).isoformat(),
            "requirements": ["Bridge ETH to ZkSync Era", "Use 3+ dApps", "Make 10+ transactions", "Hold for 30+ days"],
            "social_links": {"twitter": "https://twitter.com/zaborskiy", "discord": "https://discord.gg/zksync"},
            "blockchain": "Ethereum L2",
            "total_participants": 245000,
            "tasks_count": 5,
            "difficulty": "medium"
        },
        {
            "name": "LayerZero",
            "symbol": "ZRO",
            "logo_url": "https://cryptologos.cc/logos/layerzero-zro-logo.png",
            "description": "LayerZero is an omnichain interoperability protocol. Active users of Stargate and other LayerZero dApps may qualify for rewards.",
            "category": "retroactive",
            "status": "active",
            "reward_type": "Token",
            "estimated_reward": "$300 - $3,000",
            "potential": "high",
            "reliability_score": 88,
            "deadline": (datetime.now(timezone.utc) + timedelta(days=60)).isoformat(),
            "requirements": ["Use Stargate Finance", "Bridge across 3+ chains", "Execute 20+ transactions"],
            "social_links": {"twitter": "https://twitter.com/LayerZero_Labs", "discord": "https://discord.gg/layerzero"},
            "blockchain": "Multi-chain",
            "total_participants": 189000,
            "tasks_count": 4,
            "difficulty": "easy"
        },
        {
            "name": "Scroll",
            "symbol": "SCR",
            "logo_url": "https://scroll.io/logo.png",
            "description": "Scroll is a zkEVM Layer 2 solution. Early adopters bridging and using dApps may receive retroactive rewards.",
            "category": "retroactive",
            "status": "active",
            "reward_type": "Token",
            "estimated_reward": "$200 - $2,000",
            "potential": "high",
            "reliability_score": 85,
            "deadline": (datetime.now(timezone.utc) + timedelta(days=90)).isoformat(),
            "requirements": ["Bridge to Scroll", "Interact with 5+ dApps", "Provide liquidity"],
            "social_links": {"twitter": "https://twitter.com/Scroll_ZKP", "discord": "https://discord.gg/scroll"},
            "blockchain": "Ethereum L2",
            "total_participants": 156000,
            "tasks_count": 6,
            "difficulty": "medium"
        },
        {
            "name": "Linea",
            "symbol": "LINEA",
            "logo_url": "https://linea.build/logo.png",
            "description": "Linea is Consensys' zkEVM Layer 2. Bridge and interact with the ecosystem for potential rewards.",
            "category": "retroactive",
            "status": "active",
            "reward_type": "Token",
            "estimated_reward": "$150 - $1,500",
            "potential": "medium",
            "reliability_score": 82,
            "deadline": (datetime.now(timezone.utc) + timedelta(days=75)).isoformat(),
            "requirements": ["Bridge via official bridge", "Use 3+ dApps", "Hold ETH on Linea"],
            "social_links": {"twitter": "https://twitter.com/LineaBuild", "discord": "https://discord.gg/linea"},
            "blockchain": "Ethereum L2",
            "total_participants": 134000,
            "tasks_count": 4,
            "difficulty": "easy"
        },
        {
            "name": "Blast",
            "symbol": "BLAST",
            "logo_url": "https://blast.io/logo.png",
            "description": "Blast is an L2 with native yield for ETH and stablecoins. Deposit and earn points for the upcoming airdrop.",
            "category": "task-based",
            "status": "active",
            "reward_type": "Token + Points",
            "estimated_reward": "$100 - $2,500",
            "potential": "high",
            "reliability_score": 79,
            "deadline": (datetime.now(timezone.utc) + timedelta(days=30)).isoformat(),
            "requirements": ["Deposit ETH or USDB", "Earn Blast Points", "Invite friends for bonus"],
            "social_links": {"twitter": "https://twitter.com/Blast_L2", "discord": "https://discord.gg/blast"},
            "blockchain": "Ethereum L2",
            "total_participants": 312000,
            "tasks_count": 3,
            "difficulty": "easy"
        },
        {
            "name": "Starknet",
            "symbol": "STRK",
            "logo_url": "https://starknet.io/logo.png",
            "description": "Starknet is a validity rollup Layer 2. Active participants in the ecosystem may receive additional allocations.",
            "category": "retroactive",
            "status": "active",
            "reward_type": "Token",
            "estimated_reward": "$100 - $1,000",
            "potential": "medium",
            "reliability_score": 95,
            "deadline": (datetime.now(timezone.utc) + timedelta(days=120)).isoformat(),
            "requirements": ["Use Starknet dApps", "Execute transactions", "Provide liquidity"],
            "social_links": {"twitter": "https://twitter.com/Starknet", "discord": "https://discord.gg/starknet"},
            "blockchain": "Ethereum L2",
            "total_participants": 278000,
            "tasks_count": 5,
            "difficulty": "medium"
        },
        {
            "name": "Eigenlayer",
            "symbol": "EIGEN",
            "logo_url": "https://eigenlayer.xyz/logo.png",
            "description": "EigenLayer enables restaking of ETH. Stake and earn points for the upcoming token launch.",
            "category": "task-based",
            "status": "active",
            "reward_type": "Token + Points",
            "estimated_reward": "$500 - $10,000",
            "potential": "high",
            "reliability_score": 91,
            "deadline": (datetime.now(timezone.utc) + timedelta(days=45)).isoformat(),
            "requirements": ["Deposit ETH or LSTs", "Restake on AVSs", "Maintain position"],
            "social_links": {"twitter": "https://twitter.com/eigenlayer", "discord": "https://discord.gg/eigenlayer"},
            "blockchain": "Ethereum",
            "total_participants": 198000,
            "tasks_count": 3,
            "difficulty": "easy"
        },
        {
            "name": "Monad",
            "symbol": "MON",
            "logo_url": "https://monad.xyz/logo.png",
            "description": "Monad is a high-performance EVM blockchain. Join testnet and complete tasks for potential rewards.",
            "category": "task-based",
            "status": "upcoming",
            "reward_type": "Token",
            "estimated_reward": "$200 - $3,000",
            "potential": "high",
            "reliability_score": 78,
            "start_date": (datetime.now(timezone.utc) + timedelta(days=15)).isoformat(),
            "requirements": ["Join testnet", "Complete social tasks", "Deploy contracts"],
            "social_links": {"twitter": "https://twitter.com/moaborskiy", "discord": "https://discord.gg/monad"},
            "blockchain": "Monad",
            "total_participants": 89000,
            "tasks_count": 6,
            "difficulty": "hard"
        },
        {
            "name": "Berachain",
            "symbol": "BERA",
            "logo_url": "https://berachain.com/logo.png",
            "description": "Berachain is a DeFi-focused L1 with Proof of Liquidity. Testnet participants may receive rewards.",
            "category": "task-based",
            "status": "upcoming",
            "reward_type": "Token",
            "estimated_reward": "$300 - $5,000",
            "potential": "high",
            "reliability_score": 83,
            "start_date": (datetime.now(timezone.utc) + timedelta(days=20)).isoformat(),
            "requirements": ["Get testnet tokens", "Use DEX", "Provide liquidity", "Mint NFTs"],
            "social_links": {"twitter": "https://twitter.com/beaborskiy", "discord": "https://discord.gg/berachain"},
            "blockchain": "Berachain",
            "total_participants": 156000,
            "tasks_count": 5,
            "difficulty": "medium"
        },
        {
            "name": "Sui",
            "symbol": "SUI",
            "logo_url": "https://sui.io/logo.png",
            "description": "Sui ecosystem airdrops from various projects. Active users on Sui may qualify.",
            "category": "retroactive",
            "status": "active",
            "reward_type": "Multiple Tokens",
            "estimated_reward": "$50 - $500",
            "potential": "medium",
            "reliability_score": 75,
            "deadline": (datetime.now(timezone.utc) + timedelta(days=180)).isoformat(),
            "requirements": ["Use Sui dApps", "Trade on DEXs", "Participate in DeFi"],
            "social_links": {"twitter": "https://twitter.com/SuiNetwork", "discord": "https://discord.gg/sui"},
            "blockchain": "Sui",
            "total_participants": 234000,
            "tasks_count": 4,
            "difficulty": "easy"
        },
        {
            "name": "Aptos",
            "symbol": "APT",
            "logo_url": "https://aptosfoundation.org/logo.png",
            "description": "Aptos ecosystem airdrops. Use dApps and protocols for potential rewards.",
            "category": "retroactive",
            "status": "active",
            "reward_type": "Multiple Tokens",
            "estimated_reward": "$30 - $300",
            "potential": "low",
            "reliability_score": 72,
            "deadline": (datetime.now(timezone.utc) + timedelta(days=150)).isoformat(),
            "requirements": ["Use Aptos dApps", "Stake APT", "Participate in governance"],
            "social_links": {"twitter": "https://twitter.com/Aptos", "discord": "https://discord.gg/aptos"},
            "blockchain": "Aptos",
            "total_participants": 189000,
            "tasks_count": 3,
            "difficulty": "easy"
        },
        {
            "name": "Celestia",
            "symbol": "TIA",
            "logo_url": "https://celestia.org/logo.png",
            "description": "Celestia ecosystem airdrops for TIA stakers. Stake and receive airdrops from rollups.",
            "category": "snapshot",
            "status": "active",
            "reward_type": "Multiple Tokens",
            "estimated_reward": "$100 - $1,000",
            "potential": "high",
            "reliability_score": 89,
            "deadline": (datetime.now(timezone.utc) + timedelta(days=365)).isoformat(),
            "requirements": ["Stake TIA", "Don't unstake", "Use native wallets"],
            "social_links": {"twitter": "https://twitter.com/CelestiaOrg", "discord": "https://discord.gg/celestia"},
            "blockchain": "Celestia",
            "total_participants": 145000,
            "tasks_count": 2,
            "difficulty": "easy"
        },
        {
            "name": "dYdX",
            "symbol": "DYDX",
            "logo_url": "https://dydx.exchange/logo.png",
            "description": "dYdX v4 trading rewards. Trade on the new chain and earn rewards.",
            "category": "task-based",
            "status": "active",
            "reward_type": "Token",
            "estimated_reward": "$50 - $500",
            "potential": "medium",
            "reliability_score": 94,
            "deadline": (datetime.now(timezone.utc) + timedelta(days=90)).isoformat(),
            "requirements": ["Trade on dYdX v4", "Reach trading volume", "Stake DYDX"],
            "social_links": {"twitter": "https://twitter.com/dYdX", "discord": "https://discord.gg/dydx"},
            "blockchain": "dYdX Chain",
            "total_participants": 167000,
            "tasks_count": 3,
            "difficulty": "medium"
        },
        {
            "name": "Jupiter",
            "symbol": "JUP",
            "logo_url": "https://jup.ag/logo.png",
            "description": "Jupiter ongoing rewards for Solana traders. Use Jupiter aggregator for future allocations.",
            "category": "retroactive",
            "status": "active",
            "reward_type": "Token",
            "estimated_reward": "$100 - $2,000",
            "potential": "high",
            "reliability_score": 93,
            "deadline": (datetime.now(timezone.utc) + timedelta(days=180)).isoformat(),
            "requirements": ["Trade on Jupiter", "Use limit orders", "Stake JUP"],
            "social_links": {"twitter": "https://twitter.com/JupiterExchange", "discord": "https://discord.gg/jupiter"},
            "blockchain": "Solana",
            "total_participants": 456000,
            "tasks_count": 4,
            "difficulty": "easy"
        },
        {
            "name": "Wormhole",
            "symbol": "W",
            "logo_url": "https://wormhole.com/logo.png",
            "description": "Wormhole cross-chain protocol. Bridge assets and use dApps for potential future rewards.",
            "category": "retroactive",
            "status": "distributed",
            "reward_type": "Token",
            "estimated_reward": "$200 - $5,000",
            "potential": "medium",
            "reliability_score": 90,
            "requirements": ["Bridge via Wormhole", "Use Portal", "Multi-chain activity"],
            "social_links": {"twitter": "https://twitter.com/wormhole", "discord": "https://discord.gg/wormhole"},
            "blockchain": "Multi-chain",
            "total_participants": 289000,
            "tasks_count": 4,
            "difficulty": "easy"
        },
        {
            "name": "Hyperliquid",
            "symbol": "HYPE",
            "logo_url": "https://hyperliquid.xyz/logo.png",
            "description": "Hyperliquid is a high-performance perps DEX. Trade and earn points for the upcoming airdrop.",
            "category": "task-based",
            "status": "active",
            "reward_type": "Token + Points",
            "estimated_reward": "$500 - $15,000",
            "potential": "high",
            "reliability_score": 86,
            "deadline": (datetime.now(timezone.utc) + timedelta(days=60)).isoformat(),
            "requirements": ["Deposit USDC", "Trade perpetuals", "Earn points via volume"],
            "social_links": {"twitter": "https://twitter.com/HyperliquidX", "discord": "https://discord.gg/hyperliquid"},
            "blockchain": "Hyperliquid L1",
            "total_participants": 78000,
            "tasks_count": 3,
            "difficulty": "medium"
        },
        {
            "name": "Pendle",
            "symbol": "PENDLE",
            "logo_url": "https://pendle.finance/logo.png",
            "description": "Pendle yield trading rewards. Provide liquidity and trade yield tokens.",
            "category": "task-based",
            "status": "active",
            "reward_type": "Token",
            "estimated_reward": "$50 - $500",
            "potential": "medium",
            "reliability_score": 87,
            "deadline": (datetime.now(timezone.utc) + timedelta(days=120)).isoformat(),
            "requirements": ["Provide LP", "Trade YT/PT tokens", "Lock PENDLE"],
            "social_links": {"twitter": "https://twitter.com/penaborskiy", "discord": "https://discord.gg/pendle"},
            "blockchain": "Multi-chain",
            "total_participants": 89000,
            "tasks_count": 4,
            "difficulty": "hard"
        },
        {
            "name": "Ethena",
            "symbol": "ENA",
            "logo_url": "https://ethena.fi/logo.png",
            "description": "Ethena synthetic dollar protocol. Stake USDe and sUSDe for ongoing rewards.",
            "category": "task-based",
            "status": "active",
            "reward_type": "Token + Points",
            "estimated_reward": "$100 - $3,000",
            "potential": "high",
            "reliability_score": 84,
            "deadline": (datetime.now(timezone.utc) + timedelta(days=90)).isoformat(),
            "requirements": ["Mint USDe", "Stake sUSDe", "Earn Sats points"],
            "social_links": {"twitter": "https://twitter.com/ethena_labs", "discord": "https://discord.gg/ethena"},
            "blockchain": "Ethereum",
            "total_participants": 134000,
            "tasks_count": 3,
            "difficulty": "easy"
        },
        {
            "name": "Taiko",
            "symbol": "TAIKO",
            "logo_url": "https://taiko.xyz/logo.png",
            "description": "Taiko is a decentralized zkEVM L2. Bridge and use dApps for potential rewards.",
            "category": "retroactive",
            "status": "active",
            "reward_type": "Token",
            "estimated_reward": "$100 - $1,500",
            "potential": "medium",
            "reliability_score": 80,
            "deadline": (datetime.now(timezone.utc) + timedelta(days=75)).isoformat(),
            "requirements": ["Bridge to Taiko", "Use DEXs", "Mint NFTs"],
            "social_links": {"twitter": "https://twitter.com/taikoxyz", "discord": "https://discord.gg/taiko"},
            "blockchain": "Ethereum L2",
            "total_participants": 112000,
            "tasks_count": 5,
            "difficulty": "medium"
        },
        {
            "name": "Mode Network",
            "symbol": "MODE",
            "logo_url": "https://mode.network/logo.png",
            "description": "Mode is an OP Stack L2 focused on DeFi. Earn points and participate in airdrops.",
            "category": "task-based",
            "status": "active",
            "reward_type": "Token + Points",
            "estimated_reward": "$50 - $800",
            "potential": "medium",
            "reliability_score": 76,
            "deadline": (datetime.now(timezone.utc) + timedelta(days=45)).isoformat(),
            "requirements": ["Bridge to Mode", "Use DeFi protocols", "Earn Mode Points"],
            "social_links": {"twitter": "https://twitter.com/modenetwork", "discord": "https://discord.gg/mode"},
            "blockchain": "Ethereum L2",
            "total_participants": 89000,
            "tasks_count": 4,
            "difficulty": "easy"
        }
    ]
    
    for airdrop_data in airdrops_data:
        airdrop = Airdrop(**airdrop_data)
        doc = airdrop.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        await db.airdrops.insert_one(doc)
    
    return {"message": "Database seeded successfully", "airdrops_count": len(airdrops_data)}

@api_router.get("/")
async def root():
    return {"message": "NeonDrop API v1.0", "status": "operational"}

# Include router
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

@app.on_event("startup")
async def startup_event():
    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.wallets.create_index("user_id")
    await db.airdrops.create_index("status")
    await db.airdrops.create_index("category")
    await db.participations.create_index([("user_id", 1), ("airdrop_id", 1)])
    await db.notifications.create_index([("user_id", 1), ("created_at", -1)])
    logger.info("Database indexes created")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
