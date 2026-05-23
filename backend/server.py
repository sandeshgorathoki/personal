from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import httpx
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Any, Dict
import uuid
from datetime import datetime, timezone


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

# MongoDB connection
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

# Pexels
PEXELS_API_KEY = os.environ.get("PEXELS_API_KEY", "")
PEXELS_PHOTOS_BASE = "https://api.pexels.com/v1"
PEXELS_VIDEOS_BASE = "https://api.pexels.com/videos"

app = FastAPI()
api_router = APIRouter(prefix="/api")

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


# ---------- Models ----------
class FavoriteCreate(BaseModel):
    device_id: str
    media_id: str
    media_type: str  # "photo" | "video"
    data: Dict[str, Any] = Field(default_factory=dict)


class Favorite(BaseModel):
    id: str
    device_id: str
    media_id: str
    media_type: str
    data: Dict[str, Any]
    created_at: str


# ---------- Helpers ----------
async def pexels_get(url: str) -> Dict[str, Any]:
    if not PEXELS_API_KEY:
        raise HTTPException(status_code=500, detail="PEXELS_API_KEY not configured")
    async with httpx.AsyncClient(timeout=20.0) as cli:
        r = await cli.get(url, headers={"Authorization": PEXELS_API_KEY})
        if r.status_code != 200:
            logger.error("Pexels %s -> %s %s", url, r.status_code, r.text[:200])
            raise HTTPException(status_code=r.status_code, detail="Pexels request failed")
        return r.json()


def normalize_photo(p: Dict[str, Any]) -> Dict[str, Any]:
    src = p.get("src", {}) or {}
    return {
        "id": p.get("id"),
        "width": p.get("width"),
        "height": p.get("height"),
        "url": p.get("url"),
        "photographer": p.get("photographer"),
        "photographer_url": p.get("photographer_url"),
        "avg_color": p.get("avg_color"),
        "alt": p.get("alt"),
        "src": {
            "full": src.get("original") or src.get("large2x") or src.get("large"),
            "large": src.get("large2x") or src.get("large"),
            "medium": src.get("large") or src.get("medium"),
            "thumb": src.get("medium") or src.get("small"),
            "tiny": src.get("tiny"),
        },
    }


def select_video_file(files: List[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
    if not files:
        return None
    # prefer HD with reasonable width <= 1920 to stream smoothly, else largest
    hd = [f for f in files if (f.get("quality") == "hd") and f.get("width") and f.get("width") <= 1920]
    pool = hd or [f for f in files if f.get("quality") == "hd"] or files
    return max(pool, key=lambda f: (f.get("width") or 0) * (f.get("height") or 0))


def normalize_video(v: Dict[str, Any]) -> Dict[str, Any]:
    files = v.get("video_files") or []
    picked = select_video_file(files)
    pictures = v.get("video_pictures") or []
    poster = (pictures[0].get("picture") if pictures else None) or v.get("image")
    user = v.get("user") or {}
    return {
        "id": v.get("id"),
        "width": v.get("width"),
        "height": v.get("height"),
        "duration": v.get("duration"),
        "url": v.get("url"),
        "image": v.get("image"),
        "poster": poster,
        "photographer": user.get("name"),
        "photographer_url": user.get("url"),
        "src": (
            {
                "url": picked.get("link"),
                "width": picked.get("width"),
                "height": picked.get("height"),
                "quality": picked.get("quality"),
                "file_type": picked.get("file_type"),
            }
            if picked
            else None
        ),
    }


# ---------- Routes ----------
@api_router.get("/")
async def root():
    return {"message": "Wallpaper API", "ok": True}


@api_router.get("/photos/curated")
async def photos_curated(
    page: int = Query(1, ge=1),
    per_page: int = Query(30, ge=1, le=80),
):
    data = await pexels_get(f"{PEXELS_PHOTOS_BASE}/curated?page={page}&per_page={per_page}")
    photos = [normalize_photo(p) for p in (data.get("photos") or [])]
    return {
        "page": data.get("page", page),
        "per_page": data.get("per_page", per_page),
        "total_results": data.get("total_results", 0),
        "next_page": data.get("next_page"),
        "photos": photos,
    }


@api_router.get("/photos/search")
async def photos_search(
    query: str = Query(...),
    page: int = Query(1, ge=1),
    per_page: int = Query(30, ge=1, le=80),
    orientation: Optional[str] = None,
    color: Optional[str] = None,
):
    from urllib.parse import urlencode

    params = {"query": query, "page": page, "per_page": per_page}
    if orientation:
        params["orientation"] = orientation
    if color:
        params["color"] = color
    data = await pexels_get(f"{PEXELS_PHOTOS_BASE}/search?{urlencode(params)}")
    photos = [normalize_photo(p) for p in (data.get("photos") or [])]
    return {
        "page": data.get("page", page),
        "per_page": data.get("per_page", per_page),
        "total_results": data.get("total_results", 0),
        "next_page": data.get("next_page"),
        "photos": photos,
    }


@api_router.get("/videos/popular")
async def videos_popular(
    page: int = Query(1, ge=1),
    per_page: int = Query(15, ge=1, le=80),
    min_width: int = Query(1280, ge=0),
    max_duration: int = Query(30, ge=0),
):
    from urllib.parse import urlencode

    params = {
        "page": page,
        "per_page": per_page,
        "min_width": min_width,
        "max_duration": max_duration,
    }
    data = await pexels_get(f"{PEXELS_VIDEOS_BASE}/popular?{urlencode(params)}")
    videos = [normalize_video(v) for v in (data.get("videos") or [])]
    return {
        "page": data.get("page", page),
        "per_page": data.get("per_page", per_page),
        "total_results": data.get("total_results", 0),
        "next_page": data.get("next_page"),
        "videos": videos,
    }


@api_router.get("/videos/search")
async def videos_search(
    query: str = Query(...),
    page: int = Query(1, ge=1),
    per_page: int = Query(15, ge=1, le=80),
    orientation: Optional[str] = None,
    min_width: int = Query(1280, ge=0),
    max_duration: int = Query(30, ge=0),
):
    from urllib.parse import urlencode

    params = {
        "query": query,
        "page": page,
        "per_page": per_page,
        "min_width": min_width,
        "max_duration": max_duration,
    }
    if orientation:
        params["orientation"] = orientation
    data = await pexels_get(f"{PEXELS_VIDEOS_BASE}/search?{urlencode(params)}")
    videos = [normalize_video(v) for v in (data.get("videos") or [])]
    return {
        "page": data.get("page", page),
        "per_page": data.get("per_page", per_page),
        "total_results": data.get("total_results", 0),
        "next_page": data.get("next_page"),
        "videos": videos,
    }


# ---------- Favorites ----------
@api_router.post("/favorites", response_model=Favorite)
async def create_favorite(payload: FavoriteCreate):
    if payload.media_type not in ("photo", "video"):
        raise HTTPException(status_code=400, detail="media_type must be 'photo' or 'video'")
    fav = {
        "id": str(uuid.uuid4()),
        "device_id": payload.device_id,
        "media_id": str(payload.media_id),
        "media_type": payload.media_type,
        "data": payload.data,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    # upsert per device+media
    await db.favorites.update_one(
        {"device_id": fav["device_id"], "media_id": fav["media_id"], "media_type": fav["media_type"]},
        {"$set": fav},
        upsert=True,
    )
    return Favorite(**fav)


@api_router.get("/favorites", response_model=List[Favorite])
async def list_favorites(device_id: str = Query(...)):
    cursor = db.favorites.find({"device_id": device_id}, {"_id": 0}).sort("created_at", -1).limit(500)
    items = await cursor.to_list(500)
    return [Favorite(**i) for i in items]


@api_router.delete("/favorites")
async def delete_favorite(
    device_id: str = Query(...),
    media_id: str = Query(...),
    media_type: str = Query(...),
):
    res = await db.favorites.delete_one(
        {"device_id": device_id, "media_id": media_id, "media_type": media_type}
    )
    return {"deleted": res.deleted_count}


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
