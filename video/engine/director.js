/* Director: drives one scene frame by frame and pipes 1920x1080 PNG frames into ffmpeg at 60 fps.
   Scene scripts call blocking actions (move, click, type, wait...) that render frames as they go,
   and non-blocking tweens (camera) that play underneath them. */
"use strict";
const { chromium } = require("/opt/node22/lib/node_modules/playwright");
const { spawn } = require("child_process");
const fs = require("fs"), path = require("path");
const { Studio } = require("./studio");

const FPS = 60, DT = 1000 / FPS;
// layout of the browser window on the stage (stage px). The site renders at 1280x800 CSS px.
const L = { SW: 1280, SH: 800, TB: 44, S0: 1.0625, WX: 40, WY: 92 };
const base = (x, y) => [L.WX + L.S0 * x, L.WY + L.S0 * (L.TB + y)];   // site px -> stage px (camera at rest)
const EASE = {
  linear: k => k,
  inOut: k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
  out: k => 1 - Math.pow(1 - k, 3),
  expo: k => k === 1 ? 1 : 1 - Math.pow(2, -10 * k),
  quint: k => k < .5 ? 16 * k ** 5 : 1 - Math.pow(-2 * k + 2, 5) / 2,
};
const lerp = (a, b, k) => a + (b - a) * k;
const REST = { s: 1, fx: 960, fy: 540, qx: 960, qy: 540 };

class Director {
  static async create(opt) { const d = new Director(opt); await d.init(); return d; }
  constructor(opt) {
    this.opt = Object.assign({ fps: FPS, crf: 16, preset: "medium", page: "/index.html", port: 4100 + Math.floor(Math.random() * 800) }, opt);
    this.t = 0; this.frame = 0; this.dt = 1000 / this.opt.fps;
    this.cam = { ...REST }; this.camTw = null;
    this.cur = { x: 640, y: 420, vis: 0, down: 0, live: true }; this.curTw = null; this.clicks = [];
    this.lastMouse = null;
    this.state = {};
  }
  async init() {
    this.studio = new Studio();
    if (this.opt.pace) Object.assign(this.studio.pace, this.opt.pace);
    await this.studio.listen(this.opt.port);
    this.browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--ignore-gpu-blocklist", "--enable-gpu-rasterization", "--hide-scrollbars", "--font-render-hinting=none", "--disable-lcd-text"] });
    this.ctx = await this.browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, timezoneId: "Asia/Manila", locale: "en-PH", colorScheme: "light", reducedMotion: "no-preference" });
    await this.ctx.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
    await this.ctx.addInitScript({ path: path.join(__dirname, "vt.js") });
    if (this.opt.storage) await this.ctx.addInitScript(this.opt.storage);
    this.page = await this.ctx.newPage();
    this.page.on("pageerror", e => console.error("[page error]", e.message));
    this.page.on("console", m => { if (m.type() === "error" && !/favicon|Failed to load resource/.test(m.text())) console.error("[console]", m.text().slice(0, 300)); });
    const q = new URLSearchParams({ site: this.opt.page || "", scene: this.opt.stageScene || "" });
    await this.page.goto(`http://localhost:${this.opt.port}/stage/stage.html?${q}`, { waitUntil: "load" });
    // poll from node: in-page polling (rAF/timers) runs on the virtual clock and would never fire
    for (let i = 0; !(await this.page.evaluate(() => !!(window.STAGE && window.STAGE.ready))); i++) { if (i > 1200) throw new Error("stage did not boot"); await new Promise(o => setTimeout(o, 50)); }
    if (this.opt.page) { await this.waitSite(); }
    this.cdp = await this.ctx.newCDPSession(this.page);
    if (this.opt.out) this.startEncoder(this.opt.out);
  }
  get site() { return this.page.frame({ name: "site" }); }
  async waitSite() {
    for (let i = 0; ; i++) {
      const ok = await this.page.evaluate(() => { const f = document.getElementById("site"); return !!(f && f.contentWindow && f.contentWindow.__vt && f.contentDocument.readyState === "complete" && f.contentWindow.location.href !== "about:blank"); });
      if (ok) break; if (i > 1200) throw new Error("site did not load"); await new Promise(o => setTimeout(o, 50));
    }
    await this.page.evaluate(() => document.getElementById("site").contentDocument.fonts.ready);
  }
  startEncoder(out) {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    // frames are stored as captured (JPEG stream copy, no encode cost); the final encode happens once, at assembly
    const args = ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(this.opt.fps), "-c:v", "mjpeg", "-i", "-", "-c:v", "copy", out];
    this.ff = spawn("ffmpeg", args, { stdio: ["pipe", "inherit", "inherit"] });
    this.ffDone = new Promise(ok => this.ff.on("close", ok));
  }

  /* ---------- camera ---------- */
  camAt(t) {
    const w = this.camTw; if (!w) return this.cam;
    const k = Math.min(1, Math.max(0, (t - w.t0) / w.ms)), e = (EASE[w.ease] || EASE.inOut)(k), a = w.from, b = w.to;
    const c = { s: Math.exp(lerp(Math.log(a.s), Math.log(b.s), e)), fx: lerp(a.fx, b.fx, e), fy: lerp(a.fy, b.fy, e), qx: lerp(a.qx, b.qx, e), qy: lerp(a.qy, b.qy, e) };
    if (k >= 1) { this.cam = { ...b }; this.camTw = null; }
    return c;
  }
  toStage([x, y], cam = this.curCam || this.cam) { const [bx, by] = base(x, y); return [cam.qx + cam.s * (bx - cam.fx), cam.qy + cam.s * (by - cam.fy)]; }
  /* camera: zoom s on site rect (or point) so it lands at stage point q */
  camTo(target, ms = 1200, ease = "inOut") {
    let to;
    if (target === "rest" || !target) to = { ...REST };
    else {
      const { x, y, w = 0, h = 0, s = 1.4, q = [720, 540] } = target;
      const [fx, fy] = base(x + w / 2, y + h / 2);
      to = { s, fx, fy, qx: q[0], qy: q[1] };
      // keep the zoomed page covering the whole browser viewport (no empty edges)
      const Cx = L.WX, Cy = L.WY + L.S0 * L.TB;
      let tx = (to.qx - Cx + s * (Cx - fx)) / L.S0, ty = (to.qy - Cy + s * (Cy - fy)) / L.S0;
      tx = Math.min(0, Math.max(L.SW * (1 - s), tx)); ty = Math.min(0, Math.max(L.SH * (1 - s), ty));
      to.qx = Cx + L.S0 * tx - s * (Cx - fx); to.qy = Cy + L.S0 * ty - s * (Cy - fy);
    }
    this.camTw = { from: { ...this.camAt(this.t) }, to, t0: this.t, ms, ease };
  }
  async camOn(sel, { s = 1.45, q = [720, 540], ms = 1200, pad = 0, wait = false, ease } = {}) {
    const r = await this.rect(sel);
    this.camTo({ x: r.x - pad, y: r.y - pad, w: r.w + 2 * pad, h: r.h + 2 * pad, s, q }, ms, ease);
    if (wait) await this.wait(ms);
  }

  /* ---------- site helpers ---------- */
  async rect(sel, frame) {
    const f = frame || this.site;
    const loc = typeof sel === "string" ? f.locator(sel).first() : sel;
    const r = await loc.evaluate(e => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }, null, { timeout: 15000 });
    return r;
  }
  async ev(fn, arg) { return this.site.evaluate(fn, arg); }
  async stage(fn, arg) { return this.page.evaluate(fn, arg); }
  set(k, v) { this.state[k] = v; }

  /* ---------- cursor ---------- */
  async show(on = true, ms = 300) { this.curFade = { from: this.cur.vis, to: on ? 1 : 0, t0: this.t, ms }; }
  curAt(t) {
    if (this.curFade) { const f = this.curFade, k = Math.min(1, (t - f.t0) / f.ms); this.cur.vis = lerp(f.from, f.to, EASE.out(k)); if (k >= 1) this.curFade = null; }
    const w = this.curTw; if (!w) return this.cur;
    const k = Math.min(1, (t - w.t0) / w.ms), e = EASE.inOut(k);
    // gentle arc: control point offset perpendicular to the path
    const mx = (w.ax + w.bx) / 2 - (w.by - w.ay) * 0.12, my = (w.ay + w.by) / 2 + (w.bx - w.ax) * 0.12;
    const u = 1 - e;
    this.cur.x = u * u * w.ax + 2 * u * e * mx + e * e * w.bx;
    this.cur.y = u * u * w.ay + 2 * u * e * my + e * e * w.by;
    if (k >= 1) this.curTw = null;
    return this.cur;
  }
  /* move the pointer (site coords) to an element or point */
  async move(target, ms, opt = {}) {
    let x, y;
    if (Array.isArray(target)) [x, y] = target;
    else { const r = await this.rect(target); x = r.x + r.w * (opt.ax ?? 0.5); y = r.y + r.h * (opt.ay ?? 0.5); }
    if (opt.dx) x += opt.dx; if (opt.dy) y += opt.dy;
    const d = Math.hypot(x - this.cur.x, y - this.cur.y);
    ms = ms ?? Math.max(380, Math.min(1100, 300 + d * 0.9));
    if (this.cur.vis < 0.5) this.show(true);
    this.curTw = { ax: this.cur.x, ay: this.cur.y, bx: x, by: y, t0: this.t, ms };
    await this.until(this.t + ms);
    return [x, y];
  }
  async click(target, opt = {}) {
    if (target) await this.move(target, opt.ms, opt);
    await this.wait(opt.pre ?? 90);
    const [sx, sy] = this.toStage([this.cur.x, this.cur.y], this.curCam);
    await this.page.mouse.move(sx, sy);
    if (!opt.fake) await this.page.mouse.down();
    this.cur.down = 1; this.clicks.push({ x: this.cur.x, y: this.cur.y, t0: this.t });
    await this.wait(85);
    if (opt.nav) await this.page.evaluate(() => { window.__oldDoc = document.getElementById("site").contentDocument; });
    if (!opt.fake) await this.page.mouse.up();
    this.cur.down = 0;
    if (opt.nav) await this.waitNav();
    await this.wait(opt.post ?? 260);
  }
  async type(text, { cps = 15, jitter = 0.35, after = 250 } = {}) {
    for (const ch of text) {
      await this.page.keyboard.type(ch);
      const base = 1000 / cps * (ch === " " ? 1.15 : 1);
      await this.wait(base * (1 - jitter / 2 + this.rand() * jitter));
    }
    await this.wait(after);
  }
  /* press at the current point, move to target while holding, release */
  async drag(target, ms = 1200, opt = {}) {
    const [sx, sy] = this.toStage([this.cur.x, this.cur.y], this.curCam);
    await this.page.mouse.move(sx, sy); await this.page.mouse.down(); this.cur.down = 1;
    await this.wait(120);
    await this.move(target, ms, opt);
    await this.wait(120);
    await this.page.mouse.up(); this.cur.down = 0;
    await this.wait(opt.post ?? 200);
  }
  /* mouse wheel in small steps over ms (negative dy zooms in on most viewers) */
  async wheel(dy, ms = 800, steps = 8) {
    for (let i = 0; i < steps; i++) { await this.page.mouse.wheel(0, dy / steps); await this.wait(ms / steps); }
  }
  async press(key, after = 200) { await this.page.keyboard.press(key); await this.wait(after); }
  rand() { this._r = (this._r || 12345) * 16807 % 2147483647; return this._r / 2147483647; }
  async scroll(to, ms = 1100) {
    let top = to;
    if (typeof to === "string") top = await this.ev(([s]) => { const e = document.querySelector(s); return e.getBoundingClientRect().top + scrollY - 70; }, [to]);
    await this.ev(([top, ms]) => window.__vt.scrollTo(null, top, ms), [top, ms]);
    await this.wait(ms);
  }
  async scrollIn(sel, top, ms = 900) {   // scroll an inner scroller (e.g. an overlay)
    await this.ev(([sel, top, ms]) => window.__vt.scrollTo(document.querySelector(sel), top, ms), [sel, top, ms]);
    await this.wait(ms);
  }
  /* a click started a page load in the site frame: hold the clock until the new page is ready */
  async waitNav() {
    // poll from node: the stage page runs on virtual time, so in-page polling timers would never fire
    for (let i = 0; ; i++) {
      const ok = await this.page.evaluate(() => { const f = document.getElementById("site"), d = f.contentDocument; return !!(d && d !== window.__oldDoc && d.readyState === "complete" && f.contentWindow.__vt); });
      if (ok) break; if (i > 1200) throw new Error("navigation did not finish"); await new Promise(o => setTimeout(o, 50));
    }
    await this.page.evaluate(() => document.getElementById("site").contentDocument.fonts.ready);
    await this.page.waitForTimeout(150);
  }
  async goto(page, settle = 400) {
    await this.ev(p => { location.href = p; }, page).catch(() => {});
    await this.page.waitForTimeout(150);
    await this.waitSite();
    await this.wait(settle);
  }

  /* ---------- frames ---------- */
  async wait(ms) { return this.until(this.t + ms); }
  async until(tEnd) {
    if (this.t - tEnd > 150) console.error(`\n[late] ${Math.round(this.t - tEnd)} ms past ${(tEnd / 1000).toFixed(2)}s (${new Error().stack.split("\n")[3]?.trim()})`);
    while (this.t + this.dt / 2 < tEnd) await this.renderFrame();
  }
  async renderFrame() {
    // a live AI answer is still on its way: hold the clock so the wait never shows
    while (this.studio.upstreamBusy > 0) await new Promise(o => setTimeout(o, 100));
    const t = (this.frame + 1) * this.dt;
    const P = this.prof || (this.prof = { mouse: 0, tick: 0, shot: 0, write: 0, n: 0 }); let q0 = Date.now();
    const cam = this.camAt(t); this.curCam = cam;
    const cur = this.curAt(t);
    const [sx, sy] = this.toStage([cur.x, cur.y], cam);
    if (cur.vis > 0.01 && this.cur.live) {
      const key = Math.round(sx * 4) + "," + Math.round(sy * 4);
      if (key !== this.lastMouse) { this.lastMouse = key; await this.page.mouse.move(sx, sy); }
    }
    P.mouse += Date.now() - q0; q0 = Date.now();
    if (this.studio.pump(t)) await new Promise(o => setTimeout(o, 25));
    const clicks = this.clicks.filter(c => t - c.t0 < 700).map(c => { const [x, y] = this.toStage([c.x, c.y], cam); return { x, y, age: t - c.t0 }; });
    this.clicks = this.clicks.filter(c => t - c.t0 < 700);
    const ta = { t, cam, cur: { x: sx, y: sy, vis: cur.vis, down: cur.down, s: cam.s }, clicks, state: this.state };
    let r = await this.page.evaluate(a => window.STAGE.tick(a), ta);
    // something on the stage is still loading (a 3D model): hold the clock and draw the same moment again
    for (let n = 0; r && r.busy && n < 150; n++) {
      if (n === 50) console.error(`\n[busy ${(t / 1000).toFixed(2)}s] ${String(r.busy).slice(0, 300)}`);
      await new Promise(o => setTimeout(o, 100)); r = await this.page.evaluate(a => window.STAGE.tick(a), ta);
    }
    P.tick += Date.now() - q0; q0 = Date.now();
    if (this.ff) {
      const r = await this.cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 95, optimizeForSpeed: true });
      P.shot += Date.now() - q0; q0 = Date.now();
      const buf = Buffer.from(r.data, "base64");
      if (!this.ff.stdin.write(buf)) await new Promise(o => this.ff.stdin.once("drain", o));
      P.write += Date.now() - q0;
    }
    P.n++;
    if (process.env.PROF && P.n % 60 === 0) console.log("\nprof/frame ms", Object.fromEntries(Object.entries(P).filter(([k]) => k !== "n").map(([k, v]) => [k, +(v / P.n).toFixed(1)])));
    this.frame++; this.t = t;
    if (this.opt.progress && this.frame % 120 === 0) this.opt.progress(this.frame, t);
  }
  async still(file) { const r = await this.cdp.send("Page.captureScreenshot", { format: "png" }); fs.writeFileSync(file, Buffer.from(r.data, "base64")); }
  async close() {
    if (this.ff) { this.ff.stdin.end(); await this.ffDone; }
    await this.browser.close(); this.studio.close();
  }
}
module.exports = { Director, L, base, EASE, DT, FPS };
