import http from "node:http";

const PORT = Number(process.env.PORT || 10000);
const UPSTREAM = "https://map.rulercraft.com";
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || "*";
const CACHE = new Map();
const CACHE_TTL_MS = 2000;
const MAX_BODY_BYTES = 1024 * 1024;

function send(res, status, data, extra = {}) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": ALLOWED_ORIGIN,
    "access-control-allow-methods": "GET, OPTIONS",
    "access-control-allow-headers": "Content-Type",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    ...extra
  });
  res.end(JSON.stringify(data));
}

async function proxy(path) {
  const now = Date.now();
  const cached = CACHE.get(path);
  if (cached && now - cached.time < CACHE_TTL_MS) return cached.data;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch(UPSTREAM + path, {
      method: "GET",
      headers: { "accept": "application/json" },
      signal: controller.signal,
      redirect: "error"
    });
    if (!response.ok) throw new Error("Upstream HTTP " + response.status);
    const type = response.headers.get("content-type") || "(missing)";
    const text = await response.text();
    if (Buffer.byteLength(text, "utf8") > MAX_BODY_BYTES) throw new Error("Upstream response too large");
    let data;
    try {
      // Dynmap serves valid JSON as text/plain on this endpoint.
      // Parse the body instead of trusting the Content-Type header.
      data = JSON.parse(text);
    } catch {
      const preview = text.replace(/\\s+/g, " ").slice(0, 180);
      throw new Error("Upstream response is not valid JSON (content-type=" + type + "; preview=" + preview + ")");
    }
    CACHE.set(path, { time: now, data });
    return data;
  } finally {
    clearTimeout(timer);
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "access-control-allow-origin": ALLOWED_ORIGIN,
      "access-control-allow-methods": "GET, OPTIONS",
      "access-control-allow-headers": "Content-Type",
      "access-control-max-age": "600"
    });
    return res.end();
  }
  if (req.method !== "GET") return send(res, 405, { ok: false, error: "Method not allowed" });

  const url = new URL(req.url || "/", "http://localhost");
  if (url.pathname === "/health") {
    return send(res, 200, { ok: true, service: "satellite-api-proxy", upstream: UPSTREAM, time: new Date().toISOString() });
  }

  let upstreamPath;
  if (url.pathname === "/api/configuration") {
    upstreamPath = "/up/configuration";
  } else if (url.pathname === "/api/world") {
    const timestamp = url.searchParams.get("timestamp") || "0";
    if (!/^\d{1,16}$/.test(timestamp)) return send(res, 400, { ok: false, error: "Invalid timestamp" });
    upstreamPath = "/up/world/RulerEarth/" + timestamp;
  } else {
    return send(res, 404, { ok: false, error: "Not found" });
  }

  try {
    const data = await proxy(upstreamPath);
    return send(res, 200, data, { "x-proxy-cache": CACHE.has(upstreamPath) ? "enabled" : "miss" });
  } catch (error) {
    return send(res, 502, {
      ok: false,
      error: String(error?.message || error),
      upstream: UPSTREAM,
      path: upstreamPath
    });
  }
});

server.listen(PORT, "0.0.0.0", () => {
  console.log("Satellite API proxy listening on " + PORT);
});
