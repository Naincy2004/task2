from fastapi import FastAPI, HTTPException, Depends, status, Request, UploadFile, File
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
import socketio
import uvicorn
import os
import jwt
import bcrypt
import uuid
from datetime import datetime, timedelta
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, EmailStr
import logging
from dotenv import load_dotenv
import asyncio
from pathlib import Path
import sys
sys.path.append(os.path.join(os.path.dirname(__file__), 'ai_processor'))

# Load environment variables
load_dotenv()

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Import audio processing modules
try:
    import sys
    sys.path.append(os.path.join(os.path.dirname(__file__), 'ai-processor'))
    from audio_separator import AudioSeparator, create_separator, get_supported_formats
    AUDIO_PROCESSING_AVAILABLE = True
    logger.info("Real AI audio processing modules loaded successfully")
except ImportError as e:
    logger.warning(f"Real AI audio processing not available: {e}, using mock separator")
    try:
        from mock_audio_separator import MockAudioSeparator as AudioSeparator, create_separator, get_supported_formats
        AUDIO_PROCESSING_AVAILABLE = True
        logger.info("Mock audio processing modules loaded successfully")
    except ImportError as e2:
        logger.error(f"Mock audio processing also failed: {e2}")
        AUDIO_PROCESSING_AVAILABLE = False
        # Create dummy classes for type hints
        class AudioSeparator:
            pass
        def create_separator(*args, **kwargs):
            return None
        def get_supported_formats():
            return ['.mp3', '.wav', '.flac', '.m4a', '.aac']

# Initialize FastAPI app
app = FastAPI(
    title="AI Song Splitter Backend",
    description="A Python backend for AI-powered vocal and instrument separation",
    version="1.0.0"
)

# Initialize Socket.IO
sio = socketio.AsyncServer(
    async_mode='asgi',
    cors_allowed_origins=os.getenv('CLIENT_URL', 'http://localhost:3000')
)

# Rate limiting
limiter = Limiter(key_func=get_remote_address)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Configuration
JWT_SECRET = os.getenv('JWT_SECRET', 'your-secret-key')
JWT_EXPIRES_IN = os.getenv('JWT_EXPIRES_IN', '24h')
PORT = int(os.getenv('PORT', 3000))

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Compression middleware
app.add_middleware(GZipMiddleware, minimum_size=1000)

# Security
security = HTTPBearer()

# In-memory storage (replace with database in production)
users: List[Dict[str, Any]] = []
games: List[Dict[str, Any]] = []
scores: List[Dict[str, Any]] = []

# Audio processing
audio_separator: Optional[AudioSeparator] = None
processing_jobs: Dict[str, Dict[str, Any]] = {}

# Pydantic models
class UserRegister(BaseModel):
    username: str
    email: EmailStr
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class GameSettings(BaseModel):
    maxPlayers: int = 4
    difficulty: str = 'medium'
    trackDuration: int = 180

class GameCreate(BaseModel):
    settings: Optional[GameSettings] = None

class GameJoin(BaseModel):
    gameId: str
    username: str

class ScoreSubmit(BaseModel):
    gameId: str
    score: int
    accuracy: float

class AudioProcessRequest(BaseModel):
    file_path: str
    output_dir: Optional[str] = None
    quality: str = 'high'
    model_type: str = 'spleeter:2stems-16kHz'
    options: Optional[Dict[str, bool]] = None

class AudioProcessResponse(BaseModel):
    success: bool
    message: str
    output_files: Optional[Dict[str, str]] = None
    processing_time: Optional[float] = None

class User(BaseModel):
    id: str
    username: str
    email: str

class UserResponse(BaseModel):
    message: str
    user: User
    token: str

# Utility functions
def hash_password(password: str) -> str:
    """Hash a password using bcrypt"""
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    """Verify a password against its hash"""
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_jwt_token(user_id: str) -> str:
    """Create a JWT token for a user"""
    payload = {
        'userId': user_id,
        'exp': datetime.utcnow() + timedelta(hours=24)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm='HS256')

def verify_jwt_token(token: str) -> Dict[str, Any]:
    """Verify and decode a JWT token"""
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=['HS256'])
        return payload
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token has expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Authentication dependency
async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Get current authenticated user"""
    try:
        payload = verify_jwt_token(credentials.credentials)
        user_id = payload.get('userId')
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = next((u for u in users if u['id'] == user_id), None)
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        return user
    except Exception as e:
        raise HTTPException(status_code=401, detail="Could not validate credentials")

# Routes

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "OK",
        "timestamp": datetime.utcnow().isoformat(),
        "message": "Simple Music Game Backend is running!"
    }

@app.post("/api/auth/register", response_model=UserResponse)
@limiter.limit("5/minute")
async def register_user(request: Request, user_data: UserRegister):
    """Register a new user"""
    # Check if user already exists
    existing_user = next((u for u in users if u['email'] == user_data.email), None)
    if existing_user:
        raise HTTPException(status_code=400, detail="User already exists")
    
    # Hash password
    hashed_password = hash_password(user_data.password)
    
    # Create user
    user = {
        'id': str(uuid.uuid4()),
        'username': user_data.username,
        'email': user_data.email,
        'password': hashed_password,
        'createdAt': datetime.utcnow()
    }
    
    users.append(user)
    
    # Generate JWT token
    token = create_jwt_token(user['id'])
    
    return UserResponse(
        message="User registered successfully",
        user=User(id=user['id'], username=user['username'], email=user['email']),
        token=token
    )

@app.post("/api/auth/login", response_model=UserResponse)
@limiter.limit("10/minute")
async def login_user(request: Request, login_data: UserLogin):
    """Login a user"""
    # Find user
    user = next((u for u in users if u['email'] == login_data.email), None)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Verify password
    if not verify_password(login_data.password, user['password']):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Generate JWT token
    token = create_jwt_token(user['id'])
    
    return UserResponse(
        message="Login successful",
        user=User(id=user['id'], username=user['username'], email=user['email']),
        token=token
    )

@app.get("/api/auth/me")
async def get_user_profile(current_user: dict = Depends(get_current_user)):
    """Get current user profile"""
    return {
        "user": {
            "id": current_user['id'],
            "username": current_user['username'],
            "email": current_user['email']
        }
    }

@app.post("/api/game/create")
async def create_game(game_data: GameCreate):
    """Create a new game"""
    settings = game_data.settings.dict() if game_data.settings else {
        'maxPlayers': 4,
        'difficulty': 'medium',
        'trackDuration': 180
    }
    
    game = {
        'id': str(uuid.uuid4()),
        'hostId': 'guest-user',
        'players': [],
        'status': 'waiting',
        'settings': settings,
        'createdAt': datetime.utcnow()
    }
    
    games.append(game)
    
    return {
        "message": "Game created successfully",
        "game": game
    }

@app.post("/api/game/join")
async def join_game(join_data: GameJoin):
    """Join an existing game"""
    game = next((g for g in games if g['id'] == join_data.gameId), None)
    if not game:
        raise HTTPException(status_code=404, detail="Game not found")
    
    if len(game['players']) >= game['settings']['maxPlayers']:
        raise HTTPException(status_code=400, detail="Game is full")
    
    player = {
        'userId': 'guest-' + str(uuid.uuid4())[:8],
        'username': join_data.username,
        'isReady': False,
        'score': 0
    }
    
    game['players'].append(player)
    
    return {
        "message": "Joined game successfully",
        "game": game
    }

@app.get("/api/game/active")
async def get_active_games():
    """Get all active games"""
    active_games = [g for g in games if g['status'] == 'waiting']
    return {"games": active_games}

@app.post("/api/game/score")
async def submit_score(score_data: ScoreSubmit):
    """Submit a game score"""
    score_entry = {
        'id': str(uuid.uuid4()),
        'gameId': score_data.gameId,
        'playerId': 'guest-' + str(uuid.uuid4())[:8],
        'score': score_data.score,
        'accuracy': score_data.accuracy,
        'timestamp': datetime.utcnow()
    }
    
    scores.append(score_entry)
    
    return {
        "message": "Score submitted successfully",
        "score": score_entry
    }

@app.get("/api/leaderboard")
async def get_leaderboard():
    """Get the leaderboard"""
    leaderboard = sorted(scores, key=lambda x: x['score'], reverse=True)[:10]
    
    return {
        "leaderboard": [
            {
                "playerId": score['playerId'],
                "score": score['score'],
                "accuracy": score['accuracy'],
                "timestamp": score['timestamp']
            }
            for score in leaderboard
        ]
    }

# Audio Processing Endpoints

@app.post("/api/audio/process", response_model=AudioProcessResponse)
async def process_audio(request: AudioProcessRequest):
    """Process audio file for source separation"""
    if not AUDIO_PROCESSING_AVAILABLE:
        raise HTTPException(status_code=503, detail="Audio processing not available")
    
    try:
        global audio_separator
        
        # Initialize audio separator if not already done
        if not audio_separator or not audio_separator.is_initialized:
            audio_separator = await create_separator(request.model_type)
        
        # Validate file path
        if not os.path.exists(request.file_path):
            raise HTTPException(status_code=404, detail="Audio file not found")
        
        # Set output directory
        output_dir = request.output_dir or os.path.join("output", "guest")
        
        # Create job ID for tracking
        job_id = str(uuid.uuid4())
        processing_jobs[job_id] = {
            'status': 'processing',
            'user_id': 'guest',
            'file_path': request.file_path,
            'started_at': datetime.utcnow()
        }
        
        # Process audio
        logger.info(f"Starting audio processing with options: {request.options}")
        start_time = datetime.utcnow()
        
        try:
            output_files = await audio_separator.separate_audio(
                request.file_path, 
                output_dir, 
                request.quality,
                request.options
            )
            logger.info(f"Audio processing completed. Output files: {output_files}")
        except Exception as e:
            logger.error(f"Audio processing failed: {str(e)}")
            raise HTTPException(status_code=500, detail=f"Audio processing failed: {str(e)}")
            
        end_time = datetime.utcnow()
        
        processing_time = (end_time - start_time).total_seconds()
        
        # Update job status
        processing_jobs[job_id].update({
            'status': 'completed',
            'output_files': output_files,
            'completed_at': end_time,
            'processing_time': processing_time
        })
        
        return AudioProcessResponse(
            success=True,
            message="Audio processing completed successfully",
            output_files=output_files,
            processing_time=processing_time
        )
        
    except Exception as e:
        # Update job status on error
        if 'job_id' in locals():
            processing_jobs[job_id].update({
                'status': 'failed',
                'error': str(e),
                'failed_at': datetime.utcnow()
            })
        
        logger.error(f"Audio processing failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Audio processing failed: {str(e)}")

@app.get("/api/audio/info/{file_path:path}")
async def get_audio_info(file_path: str):
    """Get information about an audio file"""
    if not AUDIO_PROCESSING_AVAILABLE:
        raise HTTPException(status_code=503, detail="Audio processing not available")
    
    try:
        global audio_separator
        
        if not audio_separator:
            audio_separator = await create_separator()
        
        if not os.path.exists(file_path):
            raise HTTPException(status_code=404, detail="Audio file not found")
        
        audio_info = audio_separator.get_audio_info(file_path)
        return {"file_info": audio_info}
        
    except Exception as e:
        logger.error(f"Failed to get audio info: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Failed to get audio info: {str(e)}")

@app.get("/api/audio/jobs")
async def get_processing_jobs():
    """Get all audio processing jobs"""
    return {"jobs": processing_jobs}

@app.get("/api/audio/jobs/{job_id}")
async def get_processing_job(job_id: str):
    """Get specific processing job status"""
    if job_id not in processing_jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job = processing_jobs[job_id]
    return {"job": job}

@app.get("/api/audio/formats")
async def get_supported_audio_formats():
    """Get list of supported audio formats"""
    if not AUDIO_PROCESSING_AVAILABLE:
        raise HTTPException(status_code=503, detail="Audio processing not available")
    return {"supported_formats": get_supported_formats()}

@app.post("/api/audio/upload")
async def upload_audio_file(audio_file: UploadFile = File(...)):
    """Upload an audio file for processing"""
    
    # Validate file type
    allowed_extensions = ['.mp3', '.wav', '.flac', '.m4a', '.aac']
    file_extension = '.' + audio_file.filename.split('.')[-1].lower()
    
    if file_extension not in allowed_extensions:
        raise HTTPException(
            status_code=400, 
            detail=f"Unsupported file format. Allowed: {', '.join(allowed_extensions)}"
        )
    
    # Create uploads directory
    upload_dir = "uploads"
    os.makedirs(upload_dir, exist_ok=True)
    
    # Generate unique filename
    file_id = str(uuid.uuid4())
    filename = f"{file_id}_{audio_file.filename}"
    file_path = os.path.join(upload_dir, filename)
    
    try:
        # Save uploaded file
        with open(file_path, "wb") as buffer:
            content = await audio_file.read()
            buffer.write(content)
        
        return {
            "message": "File uploaded successfully",
            "file_path": file_path,
            "file_id": file_id,
            "original_filename": audio_file.filename,
            "file_size": len(content)
        }
        
    except Exception as e:
        logger.error(f"File upload failed: {str(e)}")
        raise HTTPException(status_code=500, detail=f"File upload failed: {str(e)}")

@app.get("/api/audio/download/{file_path:path}")
async def download_audio_file(file_path: str):
    """Download a processed audio file"""
    
    # Decode URL-encoded path and normalize path separators
    import urllib.parse
    decoded_path = urllib.parse.unquote(file_path)
    normalized_path = os.path.normpath(decoded_path)
    
    logger.info(f"Download request - Original: {file_path}, Decoded: {decoded_path}, Normalized: {normalized_path}")
    
    # Security check - ensure file is in allowed directory (handle both forward and back slashes)
    allowed_prefixes = ['output/', 'output\\', 'uploads/', 'uploads\\']
    if not any(normalized_path.startswith(prefix) for prefix in allowed_prefixes):
        logger.error(f"Access denied for path: {normalized_path}")
        raise HTTPException(status_code=403, detail=f"Access denied. Path must start with output/ or uploads/. Got: {normalized_path}")
    
    if not os.path.exists(normalized_path):
        logger.error(f"File not found: {normalized_path}")
        raise HTTPException(status_code=404, detail=f"File not found: {normalized_path}")
    
    logger.info(f"Serving file: {normalized_path}")
    return FileResponse(
        path=normalized_path,
        media_type='audio/wav',
        filename=os.path.basename(normalized_path),
        headers={
            "Accept-Ranges": "bytes",
            "Content-Disposition": f"inline; filename={os.path.basename(normalized_path)}",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
            "Access-Control-Allow-Headers": "*"
        }
    )

# Socket.IO event handlers
@sio.event
async def connect(sid, environ):
    """Handle client connection"""
    print(f"User connected: {sid}")

@sio.event
async def disconnect(sid):
    """Handle client disconnection"""
    print(f"User disconnected: {sid}")

@sio.event
async def join_game(sid, data):
    """Handle joining a game room"""
    try:
        game_id = data.get('gameId')
        user_id = data.get('userId')
        
        await sio.enter_room(sid, f"game-{game_id}")
        await sio.emit('joined-game', {'gameId': game_id, 'status': 'success'}, room=sid)
        print(f"User {user_id} joined game {game_id}")
    except Exception as e:
        await sio.emit('error', {'message': 'Failed to join game'}, room=sid)

@sio.event
async def score_update(sid, data):
    """Handle real-time score updates"""
    try:
        game_id = data.get('gameId')
        player_id = data.get('playerId')
        score = data.get('score')
        accuracy = data.get('accuracy')
        
        # Broadcast score to all players in the game
        await sio.emit('score-update', {
            'playerId': player_id,
            'score': score,
            'accuracy': accuracy,
            'timestamp': datetime.utcnow().isoformat()
        }, room=f"game-{game_id}")
    except Exception as e:
        await sio.emit('error', {'message': 'Score update failed'}, room=sid)

@sio.event
async def game_action(sid, data):
    """Handle game actions"""
    try:
        game_id = data.get('gameId')
        action = data.get('action')
        payload = data.get('payload')
        
        # Broadcast action to all players in the game
        await sio.emit('game-action', {
            'action': action,
            'payload': payload,
            'timestamp': datetime.utcnow().isoformat()
        }, room=f"game-{game_id}")
    except Exception as e:
        await sio.emit('error', {'message': 'Game action failed'}, room=sid)

# Error handlers
@app.exception_handler(500)
async def internal_error_handler(request: Request, exc: HTTPException):
    return {"error": "Something went wrong!"}

if __name__ == "__main__":
    print(f"AI Song Splitter Backend running on port {PORT}")
    print(f"Health check: http://localhost:{PORT}/health")
    print(f"API Documentation: http://localhost:{PORT}/docs")
    print(f"Audio Processing Status: {'Available' if AUDIO_PROCESSING_AVAILABLE else 'Mock Mode'}")
    print(f"")
    print(f"Song Splitter API Routes:")
    print(f"   File Management:")
    print(f"     POST /api/audio/upload - Upload audio file")
    print(f"     GET  /api/audio/download/{{path}} - Download processed file")
    print(f"   Audio Processing:")
    print(f"     POST /api/audio/process - Separate vocals/instruments")
    print(f"     GET  /api/audio/info/{{file_path}} - Get audio file info")
    print(f"     GET  /api/audio/jobs - Get processing jobs")
    print(f"     GET  /api/audio/formats - Get supported formats")
    print(f"")
    print(f"Frontend: http://localhost:8081")
    
    uvicorn.run(app, host="0.0.0.0", port=PORT)
