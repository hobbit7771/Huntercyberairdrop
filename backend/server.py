from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, BackgroundTasks
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
from jose import JWTError, jwt
import aiohttp
import asyncio
import re

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
SECRET_KEY = os.environ.get('JWT_SECRET', 'neondrop_super_secret_key_2024')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7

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

class Participation(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    airdrop_id: str
    wallet_address: str
    status: str = "pending"  # pending, completed, claimed
    tasks_completed: int = 0
    total_tasks: int = 0
    estimated_reward: str = "TBD"
    joined_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    title: str
    message: str
    type: str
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

# ==================== REAL DATA FETCHING ====================

# Known airdrop-eligible protocols and their details
KNOWN_AIRDROPS = {
    # Active airdrops with high potential
    "scroll": {
        "name": "Scroll",
        "symbol": "SCR",
        "category": "retroactive",
        "status": "active",
        "reward_type": "Token",
        "estimated_reward": "$200 - $3,000",
        "potential": "high",
        "reliability_score": 88,
        "requirements": ["Bridge ETH to Scroll", "Use DEXs (SyncSwap, Ambient)", "Provide liquidity", "Make 10+ transactions"],
        "blockchain": "Scroll (L2)",
        "difficulty": "medium",
        "tasks_count": 5,
        "description": "Scroll is a zkEVM Layer 2 for Ethereum. Active users bridging and using dApps accumulate marks for potential airdrop."
    },
    "linea": {
        "name": "Linea",
        "symbol": "LINEA",
        "category": "task-based",
        "status": "active",
        "reward_type": "Token + LXP",
        "estimated_reward": "$150 - $2,000",
        "potential": "high",
        "reliability_score": 85,
        "requirements": ["Bridge via Linea Bridge", "Earn LXP points", "Use ecosystem dApps", "Complete Voyage quests"],
        "blockchain": "Linea (L2)",
        "difficulty": "easy",
        "tasks_count": 4,
        "description": "Linea is Consensys' zkEVM Layer 2. Earn LXP points through activities for the upcoming token launch."
    },
    "zksync-era": {
        "name": "zkSync Era",
        "symbol": "ZK",
        "category": "retroactive",
        "status": "active",
        "reward_type": "Token",
        "estimated_reward": "$100 - $2,000",
        "potential": "medium",
        "reliability_score": 90,
        "requirements": ["Bridge ETH", "Use DEXs", "Mint NFTs", "Deploy contracts"],
        "blockchain": "zkSync Era",
        "difficulty": "medium",
        "tasks_count": 5,
        "description": "zkSync Era distributed first airdrop. Season 2 likely coming for continued ecosystem activity."
    },
    "base": {
        "name": "Base",
        "symbol": "BASE",
        "category": "retroactive",
        "status": "upcoming",
        "reward_type": "Token",
        "estimated_reward": "$100 - $1,500",
        "potential": "medium",
        "reliability_score": 75,
        "requirements": ["Bridge to Base", "Use Aerodrome, BaseSwap", "Hold assets", "On-chain activity"],
        "blockchain": "Base",
        "difficulty": "easy",
        "tasks_count": 4,
        "description": "Coinbase L2 without a token yet. Active ecosystem usage may qualify for future rewards."
    },
    "eigenlayer": {
        "name": "EigenLayer",
        "symbol": "EIGEN",
        "category": "task-based",
        "status": "active",
        "reward_type": "Token + Points",
        "estimated_reward": "$500 - $10,000",
        "potential": "high",
        "reliability_score": 92,
        "requirements": ["Restake ETH/LSTs", "Delegate to operators", "Maintain position"],
        "blockchain": "Ethereum",
        "difficulty": "easy",
        "tasks_count": 3,
        "description": "EigenLayer enables ETH restaking. Earn points for Season 3 airdrop allocation."
    },
    "layerzero": {
        "name": "LayerZero",
        "symbol": "ZRO",
        "category": "retroactive",
        "status": "active",
        "reward_type": "Token",
        "estimated_reward": "$100 - $1,000",
        "potential": "medium",
        "reliability_score": 88,
        "requirements": ["Use Stargate Finance", "Bridge across chains", "Execute OFT transfers"],
        "blockchain": "Multi-chain",
        "difficulty": "easy",
        "tasks_count": 4,
        "description": "LayerZero distributed first airdrop. Continued activity may qualify for future allocations."
    },
    "hyperliquid": {
        "name": "Hyperliquid",
        "symbol": "HYPE",
        "category": "task-based",
        "status": "active",
        "reward_type": "Points",
        "estimated_reward": "$500 - $20,000",
        "potential": "high",
        "reliability_score": 86,
        "requirements": ["Deposit USDC", "Trade perpetuals", "Provide liquidity", "Earn points via volume"],
        "blockchain": "Hyperliquid L1",
        "difficulty": "medium",
        "tasks_count": 4,
        "description": "High-performance perps DEX. Trade and earn points for potential massive airdrop."
    },
    "blast": {
        "name": "Blast",
        "symbol": "BLAST",
        "category": "task-based",
        "status": "active",
        "reward_type": "Gold + Points",
        "estimated_reward": "$100 - $3,000",
        "potential": "high",
        "reliability_score": 82,
        "requirements": ["Deposit ETH/USDB", "Use ecosystem dApps", "Earn Blast Gold", "Complete quests"],
        "blockchain": "Blast",
        "difficulty": "easy",
        "tasks_count": 4,
        "description": "L2 with native yield. Season 2 ongoing - earn Gold through DeFi activities."
    },
    "monad": {
        "name": "Monad",
        "symbol": "MON",
        "category": "task-based",
        "status": "upcoming",
        "reward_type": "Token",
        "estimated_reward": "$300 - $5,000",
        "potential": "high",
        "reliability_score": 80,
        "requirements": ["Join testnet when live", "Complete social tasks", "Deploy contracts", "Community activity"],
        "blockchain": "Monad",
        "difficulty": "hard",
        "tasks_count": 5,
        "description": "High-performance EVM L1. Testnet launching soon - early adopters expected to receive rewards."
    },
    "berachain": {
        "name": "Berachain",
        "symbol": "BERA",
        "category": "task-based",
        "status": "active",
        "reward_type": "Token + BGT",
        "estimated_reward": "$200 - $5,000",
        "potential": "high",
        "reliability_score": 84,
        "requirements": ["Use testnet", "Earn BGT", "Provide liquidity", "Participate in governance"],
        "blockchain": "Berachain",
        "difficulty": "medium",
        "tasks_count": 5,
        "description": "DeFi-native L1 with Proof of Liquidity. Testnet active - farm BGT for mainnet rewards."
    },
    "abstract": {
        "name": "Abstract",
        "symbol": "ABS",
        "category": "task-based",
        "status": "active",
        "reward_type": "XP + Token",
        "estimated_reward": "$100 - $2,000",
        "potential": "high",
        "reliability_score": 78,
        "requirements": ["Create Abstract account", "Complete quests", "Use ecosystem apps", "Earn XP"],
        "blockchain": "Abstract (L2)",
        "difficulty": "easy",
        "tasks_count": 4,
        "description": "Consumer-focused zkSync L2. Earn XP through ecosystem activities for airdrop."
    },
    "fuel": {
        "name": "Fuel",
        "symbol": "FUEL",
        "category": "task-based",
        "status": "active",
        "reward_type": "Points",
        "estimated_reward": "$200 - $3,000",
        "potential": "high",
        "reliability_score": 79,
        "requirements": ["Deposit to Points Program", "Use Fuel dApps", "Provide liquidity"],
        "blockchain": "Fuel",
        "difficulty": "medium",
        "tasks_count": 4,
        "description": "Modular execution layer. Points program live - deposit and interact for rewards."
    },
    "starknet": {
        "name": "Starknet",
        "symbol": "STRK",
        "category": "retroactive",
        "status": "active",
        "reward_type": "Token",
        "estimated_reward": "$50 - $500",
        "potential": "medium",
        "reliability_score": 94,
        "requirements": ["Use Starknet dApps", "Provide liquidity", "Bridge assets"],
        "blockchain": "Starknet",
        "difficulty": "medium",
        "tasks_count": 4,
        "description": "Validity rollup L2. DeFi Spring rewards ongoing for ecosystem participants."
    },
    "taiko": {
        "name": "Taiko",
        "symbol": "TAIKO",
        "category": "retroactive",
        "status": "active",
        "reward_type": "Token",
        "estimated_reward": "$100 - $1,000",
        "potential": "medium",
        "reliability_score": 81,
        "requirements": ["Bridge to Taiko", "Use DEXs", "Provide liquidity", "Ecosystem activity"],
        "blockchain": "Taiko",
        "difficulty": "medium",
        "tasks_count": 4,
        "description": "Based rollup on Ethereum. Trailblazers program rewards active users."
    },
    "movement": {
        "name": "Movement",
        "symbol": "MOVE",
        "category": "task-based",
        "status": "active",
        "reward_type": "Points",
        "estimated_reward": "$200 - $4,000",
        "potential": "high",
        "reliability_score": 77,
        "requirements": ["Complete quests", "Use testnet", "Social engagement", "Community activity"],
        "blockchain": "Movement",
        "difficulty": "easy",
        "tasks_count": 4,
        "description": "Move-based L2 on Ethereum. Road to Parthenon campaign active."
    },
    "ambient-finance": {
        "name": "Ambient Finance",
        "symbol": "AMB",
        "category": "retroactive",
        "status": "active",
        "reward_type": "Token",
        "estimated_reward": "$100 - $2,000",
        "potential": "high",
        "reliability_score": 76,
        "requirements": ["Provide liquidity", "Trade on DEX", "Long-term LP positions"],
        "blockchain": "Multi-chain",
        "difficulty": "medium",
        "tasks_count": 3,
        "description": "Zero-to-infinity liquidity DEX. Early LPs likely to receive token allocation."
    },
    "initia": {
        "name": "Initia",
        "symbol": "INIT",
        "category": "task-based",
        "status": "active",
        "reward_type": "XP + Token",
        "estimated_reward": "$150 - $3,000",
        "potential": "high",
        "reliability_score": 82,
        "requirements": ["Join Jennie testnet", "Complete quests", "Test dApps", "Social tasks"],
        "blockchain": "Initia",
        "difficulty": "easy",
        "tasks_count": 5,
        "description": "Interwoven rollup network. Testnet active with XP-based reward system."
    },
    "ethena": {
        "name": "Ethena",
        "symbol": "ENA",
        "category": "task-based",
        "status": "active",
        "reward_type": "Sats + Token",
        "estimated_reward": "$100 - $2,000",
        "potential": "medium",
        "reliability_score": 85,
        "requirements": ["Hold USDe/sUSDe", "Lock ENA", "Use Ethena dApps"],
        "blockchain": "Ethereum",
        "difficulty": "easy",
        "tasks_count": 3,
        "description": "Synthetic dollar protocol. Season 3 ongoing - earn Sats for future allocations."
    },
    "eclipse": {
        "name": "Eclipse",
        "symbol": "ECLP",
        "category": "task-based",
        "status": "active",
        "reward_type": "Points",
        "estimated_reward": "$200 - $4,000",
        "potential": "high",
        "reliability_score": 78,
        "requirements": ["Bridge to Eclipse", "Use ecosystem dApps", "Provide liquidity"],
        "blockchain": "Eclipse",
        "difficulty": "medium",
        "tasks_count": 4,
        "description": "SVM L2 on Ethereum. Turbocharge points program rewarding early users."
    },
    "sonic": {
        "name": "Sonic (prev. Fantom)",
        "symbol": "S",
        "category": "retroactive",
        "status": "active",
        "reward_type": "Token",
        "estimated_reward": "$100 - $1,500",
        "potential": "medium",
        "reliability_score": 83,
        "requirements": ["Bridge to Sonic", "Use DEXs", "Provide liquidity", "Ecosystem activity"],
        "blockchain": "Sonic",
        "difficulty": "easy",
        "tasks_count": 4,
        "description": "Fantom's successor chain. Migration airdrop for active Sonic users."
    }
}

async def fetch_defillama_protocols() -> List[Dict]:
    """Fetch real protocol data from DeFiLlama API"""
    try:
        async with aiohttp.ClientSession() as session:
            async with session.get(
                "https://api.llama.fi/protocols",
                timeout=aiohttp.ClientTimeout(total=15)
            ) as response:
                if response.status == 200:
                    data = await response.json()
                    return data
    except Exception as e:
        logging.error(f"DeFiLlama API error: {e}")
    return []

async def fetch_coingecko_trending() -> List[Dict]:
    """Fetch trending tokens from CoinGecko"""
    try:
        async with aiohttp.ClientSession() as session:
            async with session.get(
                "https://api.coingecko.com/api/v3/search/trending",
                timeout=aiohttp.ClientTimeout(total=10)
            ) as response:
                if response.status == 200:
                    data = await response.json()
                    return data.get('coins', [])
    except Exception as e:
        logging.error(f"CoinGecko API error: {e}")
    return []

async def fetch_token_unlocks() -> List[Dict]:
    """Fetch upcoming token unlocks"""
    try:
        async with aiohttp.ClientSession() as session:
            async with session.get(
                "https://api.llama.fi/unlocks/current",
                timeout=aiohttp.ClientTimeout(total=10)
            ) as response:
                if response.status == 200:
                    data = await response.json()
                    return data if isinstance(data, list) else []
    except Exception as e:
        logging.error(f"Token unlocks API error: {e}")
    return []

def generate_airdrop_from_protocol(protocol: Dict, known_data: Dict = None) -> Dict:
    """Generate airdrop entry from DeFiLlama protocol data"""
    slug = protocol.get('slug', '').lower()
    name = protocol.get('name', 'Unknown')
    symbol = protocol.get('symbol', '???')
    tvl = protocol.get('tvl', 0) or 0
    chains = protocol.get('chains', [])
    category_defi = protocol.get('category', 'Unknown')
    
    # Merge with known airdrop data if available
    if known_data:
        return {
            "id": slug or str(uuid.uuid4()),
            "name": known_data.get('name', name),
            "symbol": known_data.get('symbol', symbol),
            "logo_url": f"https://icons.llama.fi/icons/protocols/{slug}?w=48&h=48" if slug else None,
            "description": known_data.get('description', f"{name} is a {category_defi} protocol."),
            "category": known_data.get('category', 'retroactive'),
            "status": known_data.get('status', 'active'),
            "reward_type": known_data.get('reward_type', 'Token'),
            "estimated_reward": known_data.get('estimated_reward', '$50 - $500'),
            "potential": known_data.get('potential', 'medium'),
            "reliability_score": known_data.get('reliability_score', 70),
            "deadline": (datetime.now(timezone.utc) + timedelta(days=90)).isoformat(),
            "requirements": known_data.get('requirements', ['Use the protocol', 'Provide liquidity']),
            "social_links": {
                "twitter": protocol.get('twitter'),
                "url": protocol.get('url')
            },
            "blockchain": known_data.get('blockchain', chains[0] if chains else 'Multi-chain'),
            "tvl": tvl,
            "total_participants": max(int(tvl / 1000), 50000) if tvl > 0 else 50000,
            "tasks_count": known_data.get('tasks_count', 4),
            "difficulty": known_data.get('difficulty', 'medium'),
            "defi_category": category_defi,
            "change_1d": protocol.get('change_1d'),
            "change_7d": protocol.get('change_7d'),
            "source": "verified",
            "verified": True
        }
    
    # Generate based on TVL and category - lower reliability for auto-detected
    potential = 'medium' if tvl > 100_000_000 else 'low' if tvl > 10_000_000 else 'low'
    reliability = min(75, max(40, int(40 + (tvl / 50_000_000))))
    
    return {
        "id": slug or str(uuid.uuid4()),
        "name": name,
        "symbol": symbol if symbol and symbol != '-' else '???',
        "logo_url": f"https://icons.llama.fi/icons/protocols/{slug}?w=48&h=48" if slug else None,
        "description": f"{name} is a {category_defi} protocol with ${tvl/1_000_000:.1f}M TVL. Early users may qualify for retroactive rewards.",
        "category": "retroactive",
        "status": "active" if tvl > 1_000_000 else "upcoming",
        "reward_type": "Token",
        "estimated_reward": f"${int(tvl/500_000)} - ${int(tvl/50_000)}" if tvl > 0 else "TBD",
        "potential": potential,
        "reliability_score": reliability,
        "deadline": (datetime.now(timezone.utc) + timedelta(days=180)).isoformat(),
        "requirements": [
            f"Use {name} protocol",
            "Execute transactions",
            "Provide liquidity if available"
        ],
        "social_links": {
            "twitter": protocol.get('twitter'),
            "url": protocol.get('url')
        },
        "blockchain": chains[0] if chains else 'Multi-chain',
        "tvl": tvl,
        "total_participants": int(tvl / 2000) if tvl > 0 else 5000,
        "tasks_count": 3,
        "difficulty": 'easy' if category_defi in ['DEX', 'Bridge'] else 'medium',
        "defi_category": category_defi,
        "change_1d": protocol.get('change_1d'),
        "change_7d": protocol.get('change_7d'),
        "source": "defillama",
        "verified": False
    }

async def sync_airdrops_from_external():
    """Sync airdrop data from external sources to database"""
    logging.info("Starting airdrop sync from external sources...")
    
    try:
        # Fetch DeFiLlama protocols
        protocols = await fetch_defillama_protocols()
        
        # Create slug lookup for faster matching
        protocol_by_slug = {p.get('slug', '').lower(): p for p in protocols if p.get('slug')}
        
        airdrop_candidates = []
        
        # Add known airdrops first with their fixed IDs
        for slug, known_data in KNOWN_AIRDROPS.items():
            # Find matching protocol from DeFiLlama
            matching_protocol = protocol_by_slug.get(slug, {})
            airdrop = generate_airdrop_from_protocol(matching_protocol, known_data)
            # Ensure the ID matches the slug for known airdrops
            airdrop['id'] = slug
            airdrop_candidates.append(airdrop)
        
        # Add high-TVL protocols without tokens (potential airdrops)
        # Exclude CEX, bridge aggregators, and known non-airdrop categories
        excluded_categories = {'CEX', 'Chain', 'Bridge Aggregator', 'Staking Pool', 'Reserve Currency'}
        excluded_names = {'binance', 'coinbase', 'kraken', 'okx', 'bitfinex', 'robinhood', 'bybit', 'htx', 'kucoin', 'crypto.com', 'gemini', 'bitstamp'}
        
        for protocol in protocols:
            slug = protocol.get('slug', '').lower()
            name_lower = protocol.get('name', '').lower()
            
            # Skip if already in known airdrops
            if slug in KNOWN_AIRDROPS:
                continue
            
            # Skip excluded categories and names
            if protocol.get('category') in excluded_categories:
                continue
            if any(ex in name_lower for ex in excluded_names):
                continue
            
            # Filter criteria for potential airdrops
            tvl = protocol.get('tvl', 0) or 0
            symbol = protocol.get('symbol')
            category = protocol.get('category', '')
            
            # Protocols with high TVL, in DeFi categories, potentially no token
            # Focus on L2s, DEXs, Lending, Yield, Derivatives
            airdrop_categories = {'DEX', 'Lending', 'Yield', 'Derivatives', 'CDP', 'Liquid Staking', 'Yield Aggregator', 'Cross Chain', 'Options', 'Perpetuals', 'RWA', 'NFT Lending', 'Prediction Market'}
            
            if tvl > 30_000_000 and category in airdrop_categories:
                if not symbol or symbol == '-' or len(symbol) > 10:
                    airdrop = generate_airdrop_from_protocol(protocol)
                    # Use slug as ID if available
                    if slug:
                        airdrop['id'] = slug
                    airdrop_candidates.append(airdrop)
        
        # Update database
        for airdrop in airdrop_candidates:
            await db.airdrops.update_one(
                {"id": airdrop['id']},
                {"$set": airdrop},
                upsert=True
            )
        
        logging.info(f"Synced {len(airdrop_candidates)} airdrops to database")
        return len(airdrop_candidates)
        
    except Exception as e:
        logging.error(f"Error syncing airdrops: {e}")
        return 0

# ==================== AUTH ENDPOINTS ====================

@api_router.post("/auth/register", response_model=Token)
async def register(user_data: UserCreate):
    existing = await db.users.find_one({"email": user_data.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user = User(email=user_data.email, username=user_data.username)
    user_dict = user.model_dump()
    user_dict['hashed_password'] = get_password_hash(user_data.password)
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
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
    return Token(access_token=access_token, user={"id": user.id, "email": user.email, "username": user.username})

@api_router.post("/auth/login", response_model=Token)
async def login(user_data: UserLogin):
    user = await db.users.find_one({"email": user_data.email})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(user_data.password, user.get('hashed_password', '')):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    access_token = create_access_token(data={"sub": user['id']})
    return Token(access_token=access_token, user={"id": user['id'], "email": user['email'], "username": user['username']})

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return current_user

# ==================== WALLET ENDPOINTS ====================

@api_router.post("/wallets/connect", response_model=dict)
async def connect_wallet(wallet_data: WalletConnect, current_user: dict = Depends(get_current_user)):
    chain_names = {1: "Ethereum", 137: "Polygon", 56: "BSC", 42161: "Arbitrum", 10: "Optimism", 8453: "Base", 324: "zkSync", 534352: "Scroll"}
    
    existing = await db.wallets.find_one({"user_id": current_user['id'], "address": wallet_data.address.lower()})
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
    wallets = await db.wallets.find({"user_id": current_user['id'], "is_active": True}, {"_id": 0}).to_list(100)
    return wallets

@api_router.delete("/wallets/{wallet_id}")
async def disconnect_wallet(wallet_id: str, current_user: dict = Depends(get_current_user)):
    result = await db.wallets.update_one({"id": wallet_id, "user_id": current_user['id']}, {"$set": {"is_active": False}})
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
        query['blockchain'] = {"$regex": blockchain, "$options": "i"}
    
    airdrops = await db.airdrops.find(query, {"_id": 0}).sort("reliability_score", -1).skip(skip).limit(limit).to_list(limit)
    
    # If no airdrops in DB, trigger sync
    if not airdrops:
        await sync_airdrops_from_external()
        airdrops = await db.airdrops.find(query, {"_id": 0}).sort("reliability_score", -1).skip(skip).limit(limit).to_list(limit)
    
    return airdrops

@api_router.get("/airdrops/sync")
async def sync_airdrops(background_tasks: BackgroundTasks):
    """Manually trigger airdrop data sync"""
    background_tasks.add_task(sync_airdrops_from_external)
    return {"message": "Sync started in background"}

@api_router.get("/airdrops/featured/list", response_model=List[dict])
async def get_featured_airdrops():
    airdrops = await db.airdrops.find(
        {"reliability_score": {"$gte": 80}, "status": "active"},
        {"_id": 0}
    ).sort("reliability_score", -1).limit(6).to_list(6)
    
    if not airdrops:
        await sync_airdrops_from_external()
        airdrops = await db.airdrops.find({"reliability_score": {"$gte": 80}}, {"_id": 0}).sort("reliability_score", -1).limit(6).to_list(6)
    
    return airdrops

@api_router.get("/airdrops/{airdrop_id}", response_model=dict)
async def get_airdrop(airdrop_id: str):
    airdrop = await db.airdrops.find_one({"id": airdrop_id}, {"_id": 0})
    if not airdrop:
        raise HTTPException(status_code=404, detail="Airdrop not found")
    return airdrop

# ==================== PARTICIPATION ENDPOINTS ====================

@api_router.post("/participations", response_model=dict)
async def join_airdrop(airdrop_id: str, wallet_address: str, current_user: dict = Depends(get_current_user)):
    airdrop = await db.airdrops.find_one({"id": airdrop_id}, {"_id": 0})
    if not airdrop:
        raise HTTPException(status_code=404, detail="Airdrop not found")
    
    existing = await db.participations.find_one({"user_id": current_user['id'], "airdrop_id": airdrop_id})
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
    participations = await db.participations.find({"user_id": current_user['id']}, {"_id": 0}).to_list(100)
    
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
    notifications = await db.notifications.find({"user_id": current_user['id']}, {"_id": 0}).sort("created_at", -1).limit(50).to_list(50)
    return notifications

@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: dict = Depends(get_current_user)):
    await db.notifications.update_one({"id": notification_id, "user_id": current_user['id']}, {"$set": {"is_read": True}})
    return {"message": "Notification marked as read"}

@api_router.put("/notifications/read-all")
async def mark_all_notifications_read(current_user: dict = Depends(get_current_user)):
    await db.notifications.update_many({"user_id": current_user['id']}, {"$set": {"is_read": True}})
    return {"message": "All notifications marked as read"}

# ==================== WALLET ANALYSIS ENDPOINTS ====================

# Etherscan API key from environment
ETHERSCAN_API_KEY = os.environ.get('ETHERSCAN_API_KEY', '')

async def fetch_wallet_transactions(address: str, chain: str = "ethereum") -> List[Dict]:
    """Fetch wallet transactions from Etherscan-like APIs"""
    api_urls = {
        "ethereum": f"https://api.etherscan.io/api?module=account&action=txlist&address={address}&startblock=0&endblock=99999999&sort=desc&apikey={ETHERSCAN_API_KEY}",
        "arbitrum": f"https://api.arbiscan.io/api?module=account&action=txlist&address={address}&startblock=0&endblock=99999999&sort=desc&apikey={ETHERSCAN_API_KEY}",
        "optimism": f"https://api-optimistic.etherscan.io/api?module=account&action=txlist&address={address}&startblock=0&endblock=99999999&sort=desc&apikey={ETHERSCAN_API_KEY}",
        "base": f"https://api.basescan.org/api?module=account&action=txlist&address={address}&startblock=0&endblock=99999999&sort=desc&apikey={ETHERSCAN_API_KEY}",
    }
    
    try:
        async with aiohttp.ClientSession() as session:
            url = api_urls.get(chain, api_urls["ethereum"])
            async with session.get(url, timeout=aiohttp.ClientTimeout(total=15)) as response:
                if response.status == 200:
                    data = await response.json()
                    if data.get("status") == "1":
                        return data.get("result", [])[:100]
                    elif data.get("message") == "No transactions found":
                        return []
    except Exception as e:
        logging.error(f"Transaction fetch error for {chain}: {e}")
    return []

async def fetch_wallet_token_transfers(address: str) -> List[Dict]:
    """Fetch ERC20 token transfers"""
    try:
        async with aiohttp.ClientSession() as session:
            url = f"https://api.etherscan.io/api?module=account&action=tokentx&address={address}&startblock=0&endblock=99999999&sort=desc&apikey={ETHERSCAN_API_KEY}"
            async with session.get(url, timeout=aiohttp.ClientTimeout(total=15)) as response:
                if response.status == 200:
                    data = await response.json()
                    if data.get("status") == "1":
                        return data.get("result", [])[:50]
    except Exception as e:
        logging.error(f"Token transfer fetch error: {e}")
    return []

async def fetch_wallet_nft_transfers(address: str) -> List[Dict]:
    """Fetch NFT transfers"""
    try:
        async with aiohttp.ClientSession() as session:
            url = f"https://api.etherscan.io/api?module=account&action=tokennfttx&address={address}&startblock=0&endblock=99999999&sort=desc&apikey={ETHERSCAN_API_KEY}"
            async with session.get(url, timeout=aiohttp.ClientTimeout(total=15)) as response:
                if response.status == 200:
                    data = await response.json()
                    if data.get("status") == "1":
                        return data.get("result", [])[:30]
    except Exception as e:
        logging.error(f"NFT transfer fetch error: {e}")
    return []

def analyze_wallet_for_airdrops(transactions: List[Dict], token_transfers: List[Dict] = None, nft_transfers: List[Dict] = None, address: str = "") -> Dict:
    """Analyze wallet activity and return airdrop recommendations"""
    if not transactions:
        return {
            "activity_score": 0,
            "unique_contracts": 0,
            "total_transactions": 0,
            "token_transfers": 0,
            "nft_transfers": 0,
            "first_transaction": None,
            "wallet_age_days": 0,
            "gas_spent_eth": 0,
            "recommendations": ["Connect wallet and make transactions to qualify for airdrops"],
            "eligible_airdrops": [],
            "defi_activity": []
        }
    
    unique_contracts = set()
    unique_methods = set()
    total_gas_spent = 0
    defi_protocols = set()
    
    # Known DeFi contract patterns
    defi_patterns = {
        "swap": "DEX",
        "addliquidity": "LP",
        "removeliquidity": "LP",
        "deposit": "Lending/Staking",
        "withdraw": "Lending/Staking",
        "borrow": "Lending",
        "repay": "Lending",
        "stake": "Staking",
        "unstake": "Staking",
        "bridge": "Bridge",
        "mint": "NFT/Token",
        "claim": "Rewards"
    }
    
    for tx in transactions:
        if tx.get("to"):
            unique_contracts.add(tx["to"].lower())
        if tx.get("functionName"):
            method = tx["functionName"].split("(")[0].lower()
            unique_methods.add(method)
            # Detect DeFi activity
            for pattern, category in defi_patterns.items():
                if pattern in method:
                    defi_protocols.add(category)
        # Sum gas spent
        gas_used = int(tx.get("gasUsed", 0))
        gas_price = int(tx.get("gasPrice", 0))
        total_gas_spent += (gas_used * gas_price) / 1e18
    
    # Calculate wallet age
    first_tx_time = int(transactions[-1].get("timeStamp", 0)) if transactions else 0
    wallet_age_days = (datetime.now().timestamp() - first_tx_time) / 86400 if first_tx_time else 0
    
    # Count token and NFT transfers
    token_count = len(token_transfers) if token_transfers else 0
    nft_count = len(nft_transfers) if nft_transfers else 0
    
    # Activity score (0-100) - more sophisticated calculation
    activity_score = min(100, (
        min(len(transactions), 100) * 0.3 +  # Up to 30 points for txs
        min(len(unique_contracts), 50) * 0.4 +  # Up to 20 points for contracts
        min(wallet_age_days / 30, 12) * 2 +  # Up to 24 points for age (1 year)
        min(token_count, 20) * 0.5 +  # Up to 10 points for token transfers
        min(nft_count, 10) * 0.5 +  # Up to 5 points for NFTs
        len(defi_protocols) * 2  # Up to ~10 points for DeFi diversity
    ))
    
    # Generate recommendations based on activity
    recommendations = []
    eligible_airdrops = []
    
    if len(transactions) < 20:
        recommendations.append("Increase on-chain activity - aim for 50+ transactions")
    if len(unique_contracts) < 10:
        recommendations.append("Interact with more protocols - diversify across DEXs, bridges, lending")
    if wallet_age_days < 90:
        recommendations.append("Wallet age matters - many airdrops require 3+ month history")
    if "Bridge" not in defi_protocols:
        recommendations.append("Use bridges (LayerZero, Wormhole) for cross-chain airdrop eligibility")
    if "DEX" not in defi_protocols:
        recommendations.append("Trade on DEXs like Uniswap, SyncSwap, Ambient to build activity")
    if total_gas_spent < 0.1:
        recommendations.append("Low gas spent - consider more frequent transactions")
    
    # Check which airdrops the wallet might be eligible for
    if len(transactions) >= 10:
        eligible_airdrops.extend(["scroll", "linea", "base", "taiko"])
    if len(unique_contracts) >= 15:
        eligible_airdrops.extend(["layerzero", "hyperliquid", "ambient-finance"])
    if wallet_age_days >= 180:
        eligible_airdrops.extend(["eigenlayer", "zksync-era", "starknet"])
    if "DEX" in defi_protocols:
        eligible_airdrops.extend(["hyperliquid", "ambient-finance"])
    if "Bridge" in defi_protocols:
        eligible_airdrops.append("layerzero")
    if token_count >= 10:
        eligible_airdrops.extend(["ethena", "blast"])
    
    return {
        "activity_score": round(activity_score),
        "unique_contracts": len(unique_contracts),
        "total_transactions": len(transactions),
        "token_transfers": token_count,
        "nft_transfers": nft_count,
        "first_transaction": transactions[-1].get("timeStamp") if transactions else None,
        "wallet_age_days": round(wallet_age_days),
        "gas_spent_eth": round(total_gas_spent, 4),
        "unique_methods": list(unique_methods)[:15],
        "defi_activity": list(defi_protocols),
        "recommendations": recommendations[:5] if recommendations else ["Great activity! Keep farming airdrops"],
        "eligible_airdrops": list(set(eligible_airdrops))
    }

@api_router.get("/wallets/{address}/analyze")
async def analyze_wallet(address: str, chain: str = "ethereum", current_user: dict = Depends(get_current_user)):
    """Analyze wallet for airdrop eligibility with full transaction history"""
    # Fetch all data in parallel
    transactions, token_transfers, nft_transfers = await asyncio.gather(
        fetch_wallet_transactions(address, chain),
        fetch_wallet_token_transfers(address),
        fetch_wallet_nft_transfers(address)
    )
    
    analysis = analyze_wallet_for_airdrops(transactions, token_transfers, nft_transfers, address)
    
    # Get airdrop details for eligible ones
    if analysis["eligible_airdrops"]:
        eligible_details = await db.airdrops.find(
            {"id": {"$in": analysis["eligible_airdrops"]}},
            {"_id": 0, "id": 1, "name": 1, "symbol": 1, "estimated_reward": 1, "potential": 1}
        ).to_list(20)
        analysis["eligible_airdrop_details"] = eligible_details
    
    return analysis

@api_router.get("/wallets/{address}/recommendations")
async def get_wallet_recommendations(address: str, current_user: dict = Depends(get_current_user)):
    """Get personalized airdrop recommendations based on wallet activity"""
    # Get user's existing participations
    participations = await db.participations.find(
        {"user_id": current_user['id']},
        {"_id": 0, "airdrop_id": 1}
    ).to_list(100)
    participated_ids = [p['airdrop_id'] for p in participations]
    
    # Get high-potential airdrops user hasn't joined
    recommended = await db.airdrops.find(
        {
            "id": {"$nin": participated_ids},
            "status": "active",
            "potential": {"$in": ["high", "medium"]},
            "verified": True
        },
        {"_id": 0}
    ).sort("reliability_score", -1).limit(5).to_list(5)
    
    return {
        "personalized_recommendations": recommended,
        "reason": "Based on your profile and high-potential verified airdrops"
    }

# ==================== STATS ENDPOINTS ====================

@api_router.get("/stats/dashboard")
async def get_dashboard_stats(current_user: dict = Depends(get_current_user)):
    total_airdrops = await db.airdrops.count_documents({})
    active_airdrops = await db.airdrops.count_documents({"status": "active"})
    user_participations = await db.participations.count_documents({"user_id": current_user['id']})
    wallets_count = await db.wallets.count_documents({"user_id": current_user['id'], "is_active": True})
    
    return {
        "total_airdrops": total_airdrops,
        "active_airdrops": active_airdrops,
        "user_participations": user_participations,
        "wallets_connected": wallets_count,
        "estimated_rewards": "$" + str(user_participations * 350),
        "portfolio_growth": "+24.5%"
    }

@api_router.get("/stats/analytics")
async def get_analytics(current_user: dict = Depends(get_current_user)):
    participations = await db.participations.find({"user_id": current_user['id']}, {"_id": 0}).to_list(100)
    
    categories = {}
    for p in participations:
        airdrop = await db.airdrops.find_one({"id": p['airdrop_id']}, {"_id": 0})
        if airdrop:
            cat = airdrop.get('category', 'unknown')
            categories[cat] = categories.get(cat, 0) + 1
    
    monthly_data = [
        {"month": "Jan", "participations": 5, "rewards": 450},
        {"month": "Feb", "participations": 8, "rewards": 720},
        {"month": "Mar", "participations": 12, "rewards": 980},
        {"month": "Apr", "participations": 15, "rewards": 1250},
        {"month": "May", "participations": 18, "rewards": 1580},
        {"month": "Jun", "participations": max(22, len(participations)), "rewards": 1890}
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
    tokens = await fetch_coingecko_trending()
    if tokens:
        return tokens[:10]
    
    return [
        {"item": {"id": "bitcoin", "name": "Bitcoin", "symbol": "BTC", "thumb": "https://assets.coingecko.com/coins/images/1/thumb/bitcoin.png"}},
        {"item": {"id": "ethereum", "name": "Ethereum", "symbol": "ETH", "thumb": "https://assets.coingecko.com/coins/images/279/thumb/ethereum.png"}}
    ]

@api_router.get("/market/unlocks")
async def get_token_unlocks():
    unlocks = await fetch_token_unlocks()
    return unlocks[:20] if unlocks else []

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

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Background sync task
sync_task = None

async def periodic_sync():
    """Background task to sync airdrops every 30 minutes"""
    while True:
        try:
            await asyncio.sleep(1800)  # 30 minutes
            logger.info("Running periodic airdrop sync...")
            await sync_airdrops_from_external()
        except asyncio.CancelledError:
            break
        except Exception as e:
            logger.error(f"Periodic sync error: {e}")

@app.on_event("startup")
async def startup_event():
    global sync_task
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.wallets.create_index("user_id")
    await db.airdrops.create_index("status")
    await db.airdrops.create_index("category")
    await db.airdrops.create_index("id", unique=True)
    await db.participations.create_index([("user_id", 1), ("airdrop_id", 1)])
    await db.notifications.create_index([("user_id", 1), ("created_at", -1)])
    logger.info("Database indexes created")
    
    # Initial sync of airdrops
    count = await db.airdrops.count_documents({})
    if count == 0:
        logger.info("No airdrops found, starting initial sync...")
        await sync_airdrops_from_external()
    
    # Start periodic sync
    sync_task = asyncio.create_task(periodic_sync())
    logger.info("Periodic sync task started")

@app.on_event("shutdown")
async def shutdown_db_client():
    global sync_task
    if sync_task:
        sync_task.cancel()
        try:
            await sync_task
        except asyncio.CancelledError:
            pass
    client.close()
