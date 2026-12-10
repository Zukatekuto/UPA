/* Studio server: one origin for the UPA site (iframe), the stage page and video assets, so the stage
   can drive the site directly. UPA AI requests go to the real UPA server (server.js on :3000, which
   relays to Groq). Answers are cached on disk so every re-render shows the same real answer, and they are
   released in virtual time: a short "thinking" pause, then the streamed text at a readable pace. */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), crypto = require("crypto");

const SITE = path.join(__dirname, "..", "..", "upa-website");
const VIDEO = path.join(__dirname, "..");
const CACHE = path.join(VIDEO, "cache", "ai");
fs.mkdirSync(CACHE, { recursive: true });
const UPSTREAM = process.env.UPA_SERVER || "http://localhost:3000";
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".glb": "model/gltf-binary",
  ".woff2": "font/woff2", ".mp4": "video/mp4", ".txt": "text/plain" };

function serve(root, rel, res) {
  const file = path.normalize(path.join(root, rel));
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (e, buf) => {
    if (e) { res.writeHead(404); return res.end("not found"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream", "Cache-Control": "max-age=3600" });
    res.end(buf);
  });
}

class Studio {
  constructor() {
    this.vt = 0;               // the renderer's current virtual time
    this.streams = [];         // AI answers being released
    this.upstreamBusy = 0;     // requests waiting for a live answer (renderer pauses meanwhile)
    this.pace = { think: 1100, cps: 75 };   // thinking pause (ms) and characters per second
    this.log = [];
    this.lastPath = "";
  }
  listen(port = 4100) {
    this.server = http.createServer((req, res) => this.route(req, res));
    return new Promise(ok => this.server.listen(port, () => ok(port)));
  }
  close() { this.server?.close(); }
  route(req, res) {
    const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname);
    if (p.startsWith("/api/ai/chat")) return this.chat(req, res);
    if (p.startsWith("/api/ai/status")) return this.forward(req, res);
    if (p.startsWith("/stage/") || p.startsWith("/assets/") || p.startsWith("/engine/")) return serve(VIDEO, p, res);
    if (p.endsWith("/")) p += "index.html";
    if (!path.extname(p)) p += ".html";
    serve(SITE, p, res);
  }
  forward(req, res) {
    const up = http.request(UPSTREAM + req.url, { method: req.method, headers: req.headers }, r => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
    up.on("error", () => { res.writeHead(502); res.end(); });
    req.pipe(up);
  }
  async chat(req, res) {
    const chunks = []; for await (const c of req) chunks.push(c);
    const body = Buffer.concat(chunks).toString("utf8");
    let j = {}; try { j = JSON.parse(body); } catch (e) {}
    const key = crypto.createHash("sha1").update(body).digest("hex").slice(0, 16);
    const file = path.join(CACHE, key + ".json");
    const t0 = this.vt;
    let rec;
    if (fs.existsSync(file)) rec = JSON.parse(fs.readFileSync(file, "utf8"));
    else {
      this.upstreamBusy++;
      try {
        for (let attempt = 0; attempt < 6; attempt++) {
          const r = await fetch(UPSTREAM + "/api/ai/chat", { method: "POST", headers: { "Content-Type": "application/json" }, body });
          const text = await r.text();
          rec = { status: r.status, type: r.headers.get("content-type") || "application/json", text, model: j.model, stream: !!j.stream };
          if (r.status === 429 || r.status >= 500) { await new Promise(o => setTimeout(o, 4000 * (attempt + 1))); continue; }
          break;
        }
        if (rec.status === 200) fs.writeFileSync(file, JSON.stringify(rec));
      } finally { this.upstreamBusy--; }
    }
    this.log.push({ key, model: j.model, status: rec.status, stream: rec.stream, at: t0 });
    if (rec.status !== 200) { res.writeHead(rec.status, { "Content-Type": rec.type }); return res.end(rec.text); }
    // split into SSE events with the amount of visible text each one adds
    let events = [];
    if (rec.stream) {
      let total = 0;
      for (const ev of rec.text.split(/\n\n/)) {
        if (!ev.trim()) continue;
        let add = 0;
        const m = ev.match(/^data:\s*(.*)$/m);
        if (m && m[1] !== "[DONE]") { try { add = (JSON.parse(m[1]).choices?.[0]?.delta?.content || "").length; } catch (e) {} }
        total += add; events.push({ s: ev + "\n\n", at: total });
      }
    }
    res.writeHead(200, { "Content-Type": rec.type, "Cache-Control": "no-store" });
    this.streams.push({ res, rec, events, i: 0, t0, think: this.pace.think * (rec.stream ? 1 : 0.9), cps: this.pace.cps });
  }
  /* called by the renderer once per frame; returns true if anything was sent */
  pump(vt) {
    this.vt = vt; let sent = false;
    for (const s of this.streams) {
      const el = vt - s.t0 - s.think;
      if (el < 0) continue;
      if (!s.rec.stream) { s.res.end(s.rec.text); s.done = true; sent = true; continue; }
      const chars = el * s.cps / 1000;
      let out = "";
      while (s.i < s.events.length && s.events[s.i].at <= chars) out += s.events[s.i++].s;
      if (out) { s.res.write(out); sent = true; }
      if (s.i >= s.events.length) { s.res.end(); s.done = true; }
    }
    this.streams = this.streams.filter(s => !s.done);
    return sent;
  }
}
module.exports = { Studio };
