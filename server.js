/* UPA web server: serves the website in ./upa-website and relays UPA AI requests to Groq
   (and optionally OpenRouter) so the API key stays on the server and never reaches the browser.

   Run locally:   GROQ_API_KEY=gsk_... node server.js      then open http://localhost:3000
   On Render:     set GROQ_API_KEY under Environment (see render.yaml).

   Environment variables
     GROQ_API_KEY         required for online AI (without it the site uses offline mode)
     GROQ_MODELS          optional, comma-separated, first is the main model
                          default: openai/gpt-oss-120b,qwen/qwen3.8-27b,openai/gpt-oss-20b
     OPENROUTER_API_KEY   optional backup provider
     OPENROUTER_MODELS    optional, comma-separated model IDs for the backup (e.g. ending in :free)
     AI_RATE_PER_MIN      optional, AI requests allowed per visitor per minute (default 20)
     PORT                 set by Render automatically (default 3000)
   No npm packages are needed (Node 18 or newer). */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");

const ROOT = path.join(__dirname, "upa-website");
const PORT = +process.env.PORT || 3000;
const list = (v, d) => (v || d).split(",").map(s => s.trim()).filter(Boolean);
const PROVIDERS = {
  groq: { url: "https://api.groq.com/openai/v1/chat/completions", key: process.env.GROQ_API_KEY || "",
          models: list(process.env.GROQ_MODELS, "openai/gpt-oss-120b,qwen/qwen3.8-27b,openai/gpt-oss-20b") },
  openrouter: { url: "https://openrouter.ai/api/v1/chat/completions", key: process.env.OPENROUTER_API_KEY || "",
          models: list(process.env.OPENROUTER_MODELS, "") }
};
const RATE = +process.env.AI_RATE_PER_MIN || 20;

/* ---------- static files ---------- */
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".md": "text/plain; charset=utf-8", ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
  ".gif": "image/gif", ".ico": "image/x-icon", ".glb": "model/gltf-binary", ".gltf": "model/gltf+json",
  ".woff2": "font/woff2", ".woff": "font/woff" };
const ZIP = /^(text\/|application\/json|image\/svg|model\/gltf\+json)/;
const gzCache = new Map();

function security(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
}

function serveFile(req, res) {
  let rel;
  try { rel = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { return send(res, 400, "Bad request"); }
  if (rel.endsWith("/")) rel += "index.html";
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT + path.sep)) return send(res, 403, "Forbidden");
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      if (!path.extname(rel)) return serveFile(Object.assign(req, { url: rel.replace(/\/?$/, ".html") }), res);
      return notFound(res);
    }
    const type = TYPES[path.extname(file).toLowerCase()] || "application/octet-stream";
    const etag = `"${st.size.toString(36)}-${st.mtimeMs.toString(36)}"`;
    res.setHeader("Content-Type", type);
    res.setHeader("ETag", etag);
    res.setHeader("Cache-Control", type.startsWith("text/html") ? "no-cache" : "public, max-age=3600");
    if (req.headers["if-none-match"] === etag) { res.writeHead(304); return res.end(); }
    if (req.method === "HEAD") { res.writeHead(200); return res.end(); }
    if (ZIP.test(type) && /\bgzip\b/.test(req.headers["accept-encoding"] || "")) {
      const hit = gzCache.get(file);
      if (hit && hit.etag === etag) return sendGz(res, hit.buf);
      return fs.readFile(file, (e, buf) => {
        if (e) return notFound(res);
        zlib.gzip(buf, (e2, gz) => { if (e2) { res.writeHead(200); return res.end(buf); } gzCache.set(file, { etag, buf: gz }); sendGz(res, gz); });
      });
    }
    res.setHeader("Content-Length", st.size);
    res.writeHead(200);
    fs.createReadStream(file).pipe(res);
  });
}
const sendGz = (res, buf) => { res.setHeader("Content-Encoding", "gzip"); res.setHeader("Vary", "Accept-Encoding"); res.setHeader("Content-Length", buf.length); res.writeHead(200); res.end(buf); };
function send(res, code, text) { res.writeHead(code, { "Content-Type": "text/plain; charset=utf-8" }); res.end(text); }
function notFound(res) {
  fs.readFile(path.join(ROOT, "index.html"), () => {
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    res.end('<!doctype html><meta charset="utf-8"><title>Page not found · UPA</title><body style="font-family:system-ui;padding:40px;text-align:center"><h1>Page not found</h1><p><a href="/">Go to UPA home</a></p>');
  });
}
const json = (res, code, obj, extra = {}) => { res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...extra }); res.end(JSON.stringify(obj)); };

/* ---------- AI relay ---------- */
const available = () => Object.entries(PROVIDERS).flatMap(([p, c]) => c.key ? c.models.map(m => p + "|" + m) : []);

const hits = new Map();   // visitor -> recent request times
function limited(ip) {
  const now = Date.now(), arr = (hits.get(ip) || []).filter(t => now - t < 60000);
  arr.push(now); hits.set(ip, arr);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some(t => now - t < 60000)) hits.delete(k);
  return arr.length > RATE;
}

function readBody(req, max = 120000) {
  return new Promise((ok, no) => {
    let size = 0; const parts = [];
    req.on("data", c => { size += c.length; if (size > max) { no(Object.assign(new Error("Request too large"), { code: 413 })); req.destroy(); } else parts.push(c); });
    req.on("end", () => ok(Buffer.concat(parts).toString("utf8")));
    req.on("error", no);
  });
}

async function relay(req, res) {
  const ip = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "").split(",")[0].trim();
  if (limited(ip)) return json(res, 429, { error: { message: "Too many AI requests from this device. Wait a minute." } }, { "Retry-After": "30" });
  let body;
  try { body = JSON.parse(await readBody(req)); } catch (e) { return json(res, e.code || 400, { error: { message: e.message || "Invalid JSON" } }); }
  const prov = PROVIDERS[body.provider] ? body.provider : "groq", cfg = PROVIDERS[prov];
  if (!cfg.key) return json(res, 503, { error: { message: "AI is not set up on this server." } });
  if (!cfg.models.includes(body.model)) return json(res, 400, { error: { message: "Model not allowed: " + body.model } });
  const msgs = Array.isArray(body.messages) ? body.messages : [];
  if (!msgs.length || msgs.length > 24 || msgs.some(m => !m || !["system", "user", "assistant"].includes(m.role) || typeof m.content !== "string" || m.content.length > 16000))
    return json(res, 400, { error: { message: "Invalid messages" } });

  const out = { model: body.model, messages: msgs.map(m => ({ role: m.role, content: m.content })),
    temperature: Math.min(1, Math.max(0, +body.temperature || 0)), max_tokens: Math.min(900, Math.max(16, +body.max_tokens || 500)), stream: !!body.stream };
  if (body.response_format && body.response_format.type === "json_object") out.response_format = { type: "json_object" };
  if (prov === "groq" && ["none", "low", "medium", "high"].includes(body.reasoning_effort)) out.reasoning_effort = body.reasoning_effort;

  const headers = { "Content-Type": "application/json", Authorization: "Bearer " + cfg.key };
  if (prov === "openrouter") { headers["HTTP-Referer"] = "https://" + (req.headers.host || "upa.local"); headers["X-Title"] = "UPA Daet Rentals"; }
  const ctrl = new AbortController();
  res.on("close", () => { if (!res.writableEnded) ctrl.abort(); });
  let up;
  try { up = await fetch(cfg.url, { method: "POST", headers, body: JSON.stringify(out), signal: ctrl.signal }); }
  catch (e) { if (!res.headersSent) json(res, 502, { error: { message: "Couldn't reach the AI service." } }); return; }

  const pass = { "Content-Type": up.headers.get("content-type") || "application/json", "Cache-Control": "no-store" };
  for (const h of ["retry-after", "x-ratelimit-reset-tokens", "x-ratelimit-reset-requests"]) { const v = up.headers.get(h); if (v) pass[h] = v; }
  res.writeHead(up.status, pass);
  try { for await (const chunk of up.body) res.write(chunk); } catch (e) { /* visitor left or upstream closed */ }
  res.end();
}

/* ---------- routes ---------- */
http.createServer((req, res) => {
  security(res);
  const url = req.url.split("?")[0];
  if (url === "/healthz") return send(res, 200, "ok");
  if (url === "/api/ai/status") return json(res, 200, { ok: available().length > 0, models: available() });
  if (url === "/api/ai/chat") {
    if (req.method !== "POST") return json(res, 405, { error: { message: "Use POST" } }, { Allow: "POST" });
    return relay(req, res).catch(() => { if (!res.headersSent) json(res, 500, { error: { message: "Server error" } }); else res.end(); });
  }
  if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, "Method not allowed");
  serveFile(req, res);
}).listen(PORT, () => {
  const m = available();
  console.log(`UPA running on http://localhost:${PORT}  ·  AI: ${m.length ? "online (" + m.join(", ") + ")" : "offline mode (set GROQ_API_KEY)"}`);
});
