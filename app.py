import os
import time
from typing import Optional, List, Dict, Any
from urllib.parse import urlparse

import httpx
from fastapi import FastAPI, Request, HTTPException, status
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates
from pydantic import BaseModel, HttpUrl
from dotenv import load_dotenv

load_dotenv()

app = FastAPI(
    title="TeraBox Video Resolver API",
    description="Authorized resolver for public TeraBox media streams and web video playback",
    version="1.0.0",
)

# Mount static and template directories if present
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
static_dir = os.path.join(BASE_DIR, "static")
templates_dir = os.path.join(BASE_DIR, "templates")

if os.path.exists(static_dir):
    app.mount("/static", StaticFiles(directory=static_dir), name="static")

templates = Jinja2Templates(directory=templates_dir) if os.path.exists(templates_dir) else None

# In-memory rate limiting dictionary (IP -> list of timestamps)
rate_limit_cache: Dict[str, List[float]] = {}
RATE_LIMIT_WINDOW = 60.0  # seconds
MAX_REQUESTS_PER_WINDOW = 30


class ResolveRequest(BaseModel):
    url: str


class VideoSource(BaseModel):
    quality: Optional[str] = "Standard"
    format: Optional[str] = "mp4"
    is_hls: bool = False
    stream_url: str
    direct_url: Optional[str] = None


class ResolveResponse(BaseModel):
    success: bool
    title: str
    author: Optional[str] = "TeraBox Contributor"
    format: Optional[str] = "mp4"
    quality: Optional[str] = "HD"
    size: Optional[str] = None
    is_hls: bool = False
    stream_url: str
    direct_download_url: Optional[str] = None
    thumbnail: Optional[str] = None
    videos: Optional[List[Dict[str, Any]]] = []


def is_rate_limited(client_ip: str) -> bool:
    now = time.time()
    history = rate_limit_cache.get(client_ip, [])
    valid_history = [t for t in history if now - t < RATE_LIMIT_WINDOW]
    if len(valid_history) >= MAX_REQUESTS_PER_WINDOW:
        return True
    valid_history.append(now)
    rate_limit_cache[client_ip] = valid_history
    return False


def is_valid_url(url: str) -> bool:
    try:
        parsed = urlparse(url)
        return parsed.scheme in ("http", "https") and bool(parsed.netloc)
    except Exception:
        return False


async def fetch_dynamic_token(client: httpx.AsyncClient) -> str:
    """
    Dynamically requests the token endpoint using the current Unix timestamp in milliseconds.
    Extracts the request token securely from the response.
    """
    timestamp_ms = int(time.time() * 1000)
    token_url = f"https://getindevice.com/api/token/?_t={timestamp_ms}"

    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        "Accept": "application/json, text/plain, */*",
        "Referer": "https://getindevice.com/",
    }

    try:
        resp = await client.get(token_url, headers=headers, timeout=10.0)
        resp.raise_for_status()

        # Handle JSON and text formats
        content_type = resp.headers.get("content-type", "")
        if "application/json" in content_type:
            data = resp.json()
            if isinstance(data, str):
                return data
            if isinstance(data, dict):
                token = (
                    data.get("token")
                    or data.get("request_token")
                    or data.get("requestToken")
                    or data.get("auth_token")
                    or data.get("key")
                    or (data.get("data", {}).get("token") if isinstance(data.get("data"), dict) else data.get("data"))
                )
                if token and isinstance(token, str):
                    return token
        token_text = resp.text.strip()
        if token_text:
            return token_text
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Unable to obtain authorization token from resolver: {str(exc)}"
        )

    raise HTTPException(
        status_code=status.HTTP_502_BAD_GATEWAY,
        detail="Resolver token response did not contain a recognizable token format."
    )


@app.get("/", response_class=HTMLResponse)
async def read_root(request: Request):
    if templates and os.path.exists(os.path.join(templates_dir, "index.html")):
        return templates.TemplateResponse("index.html", {"request": request})
    return HTMLResponse("<h1>TeraBox Video Resolver</h1><p>API is active. Post to /api/resolve.</p>")


@app.post("/api/resolve", response_model=ResolveResponse)
async def resolve_video(payload: ResolveRequest, request: Request):
    client_ip = request.client.host if request.client else "127.0.0.1"

    if is_rate_limited(client_ip):
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit exceeded. Please wait before resolving more URLs."
        )

    url = payload.url.strip() if payload.url else ""

    if not url:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="TeraBox URL must not be empty."
        )

    if not is_valid_url(url):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="The submitted URL is not a valid HTTP/HTTPS link."
        )

    async with httpx.AsyncClient() as client:
        # Step 1: Obtain dynamic authorization token
        token = await fetch_dynamic_token(client)

        # Step 2: Query download resolver endpoint
        download_url = "https://getindevice.com/api/download/"
        headers = {
            "Content-Type": "application/json",
            "X-Request-Token": token,
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
            "Referer": "https://getindevice.com/",
            "Accept": "application/json, text/plain, */*",
        }

        try:
            download_resp = await client.post(
                download_url,
                json={"url": url},
                headers=headers,
                timeout=20.0
            )
        except httpx.TimeoutException:
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail="The resolver service timed out. Please try again."
            )
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail=f"Network error while connecting to resolver: {str(exc)}"
            )

        if download_resp.status_code != 200:
            raise HTTPException(
                status_code=download_resp.status_code,
                detail=f"Resolver returned status {download_resp.status_code}. The link might be expired or protected."
            )

        try:
            data = download_resp.json()
        except Exception:
            raise HTTPException(
                status_code=status.HTTP_502_BAD_GATEWAY,
                detail="Resolver returned non-JSON response."
            )

        videos = data.get("videos", []) if isinstance(data.get("videos"), list) else []
        primary = videos[0] if videos else {}

        title = data.get("title") or primary.get("title") or "TeraBox Video"
        author = data.get("author") or "TeraBox Contributor"
        format_name = primary.get("format") or data.get("format") or "mp4"
        quality = primary.get("quality") or data.get("quality") or "HD"
        size = primary.get("size") or data.get("size")
        is_hls = bool(primary.get("is_hls") or primary.get("hlsStreamUrl") or data.get("is_hls"))
        stream_url = primary.get("hlsStreamUrl") or primary.get("url") or data.get("stream_url") or ""

        # Direct download link only if it is an actual direct video url and not an HLS playlist
        direct_download_url = None
        if primary.get("url") and not primary.get("is_hls") and primary.get("url", "").startswith("http"):
            direct_download_url = primary.get("url")
        elif data.get("download_url"):
            direct_download_url = data.get("download_url")

        thumbnail = data.get("thumbnail") or primary.get("thumbnail")

        if not stream_url and not direct_download_url:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No playable video or stream URL could be resolved from this link."
            )

        return ResolveResponse(
            success=True,
            title=title,
            author=author,
            format=format_name,
            quality=str(quality) if quality else "HD",
            size=str(size) if size else None,
            is_hls=is_hls,
            stream_url=stream_url,
            direct_download_url=direct_download_url,
            thumbnail=thumbnail,
            videos=videos
        )


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)
