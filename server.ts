import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "2mb" }));

// In-memory rate limiting map (IP -> timestamps)
const rateLimitMap = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 30;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const timestamps = rateLimitMap.get(ip) || [];
  const validTimestamps = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);

  if (validTimestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    return false;
  }

  validTimestamps.push(now);
  rateLimitMap.set(ip, validTimestamps);
  return true;
}

// TeraBox supported domain patterns
const TERABOX_DOMAINS = [
  "terabox.com",
  "terabox.app",
  "teraboxapp.com",
  "teraboxshare.com",
  "1024tera.com",
  "1024terabox.com",
  "teraboxlink.com",
  "terafileshare.com",
  "nephobox.com",
  "4funbox.com",
  "mirrobox.com",
  "momerybox.com",
  "tibibox.com",
  "freeterabox.com",
];

function isValidUrl(urlString: string): boolean {
  try {
    const parsed = new URL(urlString);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Dynamic token fetch helper
async function fetchResolverToken(): Promise<string> {
  const timestamp = Date.now();
  const tokenUrl = `https://getindevice.com/api/token/?_t=${timestamp}`;

  const response = await fetch(tokenUrl, {
    method: "GET",
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
      Accept: "application/json, text/plain, */*",
      Referer: "https://getindevice.com/",
      "Sec-Fetch-Dest": "empty",
      "Sec-Fetch-Mode": "cors",
      "Sec-Fetch-Site": "same-origin",
    },
  });

  if (!response.ok) {
    throw new Error(`Token endpoint returned HTTP status ${response.status}`);
  }

  const contentType = response.headers.get("content-type") || "";
  let token = "";

  if (contentType.includes("application/json")) {
    const data = await response.json();
    if (typeof data === "string") {
      token = data;
    } else if (data && typeof data === "object") {
      token =
        data.token ||
        data.request_token ||
        data.requestToken ||
        data.auth_token ||
        data.key ||
        data.data?.token ||
        (data.data && typeof data.data === "string" ? data.data : "") ||
        "";
    }
  } else {
    token = (await response.text()).trim();
  }

  if (!token) {
    throw new Error("Unable to extract token from resolver token response");
  }

  return token;
}

// POST /api/resolve
app.post("/api/resolve", async (req, res) => {
  const clientIp = (req.headers["x-forwarded-for"] as string)?.split(",")[0] || req.socket.remoteAddress || "127.0.0.1";

  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({
      success: false,
      error: "Rate limit exceeded. Please wait a moment before trying again.",
    });
  }

  const { url } = req.body || {};

  if (!url || typeof url !== "string" || !url.trim()) {
    return res.status(400).json({
      success: false,
      error: "Please provide a valid TeraBox URL.",
    });
  }

  const cleanUrl = url.trim();

  if (!isValidUrl(cleanUrl)) {
    return res.status(400).json({
      success: false,
      error: "The provided link is not a valid HTTP/HTTPS URL.",
    });
  }

  try {
    // 1. Fetch fresh dynamic token
    let token = "";
    try {
      token = await fetchResolverToken();
    } catch (tokenErr: any) {
      console.warn("Failed to fetch fresh token from getindevice:", tokenErr.message);
      // Fallback or retry once
      try {
        await new Promise((r) => setTimeout(r, 400));
        token = await fetchResolverToken();
      } catch (retryErr: any) {
        return res.status(502).json({
          success: false,
          error: "Failed to establish a secure session with the video resolver service.",
          details: tokenErr.message,
        });
      }
    }

    // 2. Call download resolver endpoint
    const downloadEndpoint = "https://getindevice.com/api/download/";
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);

    const downloadResponse = await fetch(downloadEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Request-Token": token,
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        Referer: "https://getindevice.com/",
        Accept: "application/json, text/plain, */*",
      },
      body: JSON.stringify({ url: cleanUrl }),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!downloadResponse.ok) {
      const errorText = await downloadResponse.text().catch(() => "");
      return res.status(downloadResponse.status).json({
        success: false,
        error: `Resolver returned HTTP ${downloadResponse.status}. The link may be private, expired, or unavailable.`,
        details: errorText.slice(0, 300),
      });
    }

    const data: any = await downloadResponse.json();

    // Validate if data contains videos or media
    const videos = Array.isArray(data?.videos) ? data.videos : [];
    const primaryVideo = videos[0] || {};

    const title = data?.title || primaryVideo.title || "TeraBox Video";
    const author = data?.author || "TeraBox Contributor";
    const format = primaryVideo.format || data?.format || "mp4";
    const quality = primaryVideo.quality || primaryVideo.size || data?.quality || "HD";
    const size = primaryVideo.size || data?.size || null;
    const is_hls = Boolean(primaryVideo.is_hls || primaryVideo.hlsStreamUrl || data?.is_hls);
    const stream_url = primaryVideo.hlsStreamUrl || primaryVideo.url || data?.stream_url || data?.url || "";
    const direct_download_url =
      primaryVideo.url && !primaryVideo.is_hls && primaryVideo.url.startsWith("http")
        ? primaryVideo.url
        : data?.download_url || (primaryVideo.downloadUrl ? primaryVideo.downloadUrl : null);
    const thumbnail = data?.thumbnail || data?.cover || primaryVideo.thumbnail || null;

    if (!stream_url && !direct_download_url) {
      return res.status(404).json({
        success: false,
        error: "No playable stream or video file found for this URL. The content might require a login or is no longer shared.",
      });
    }

    return res.json({
      success: true,
      title,
      author,
      format,
      quality,
      size,
      is_hls,
      stream_url,
      direct_download_url,
      thumbnail,
      videos: videos.map((v: any) => ({
        quality: v.quality || "Standard",
        format: v.format || "mp4",
        is_hls: Boolean(v.is_hls || v.hlsStreamUrl),
        stream_url: v.hlsStreamUrl || v.url || "",
        direct_url: v.url && !v.is_hls ? v.url : null,
      })),
    });
  } catch (error: any) {
    if (error.name === "AbortError") {
      return res.status(504).json({
        success: false,
        error: "Resolver request timed out. The server took too long to respond.",
      });
    }

    console.error("Resolver error:", error);
    return res.status(500).json({
      success: false,
      error: "An unexpected error occurred while resolving the video.",
      details: error.message,
    });
  }
});

// Proxy stream helper for handling any CORS-restricted HLS m3u8 playlists
app.get("/api/proxy-hls", async (req, res) => {
  const streamUrl = req.query.url as string;
  if (!streamUrl || !isValidUrl(streamUrl)) {
    return res.status(400).send("Invalid stream URL");
  }

  try {
    const upstream = await fetch(streamUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        Referer: "https://getindevice.com/",
      },
    });

    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Content-Type", upstream.headers.get("content-type") || "application/vnd.apple.mpegurl");
    const body = await upstream.text();
    return res.send(body);
  } catch (err: any) {
    return res.status(502).send(`Proxy error: ${err.message}`);
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
