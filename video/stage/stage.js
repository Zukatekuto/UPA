/* Stage runtime. The renderer calls STAGE.tick({t, cam, cur, clicks, state}) once per frame.
   Everything visible is computed from t and the state, then page clocks advance to t. */
(() => {
  const $ = s => document.querySelector(s);
  const L = { S0: 1.0625, WX: 40, WY: 92, TB: 44 };
  const q = new URLSearchParams(location.search);
  const site = $("#site");
  if (q.get("site")) site.src = q.get("site"); else $("#cam").style.display = "none";

  const STAGE = window.STAGE = { ready: false, mg: {}, L };
  let cam = { s: 1, fx: 960, fy: 540, qx: 960, qy: 540 };
  const toStage = (x, y) => { const bx = L.WX + L.S0 * x, by = L.WY + L.S0 * (L.TB + y); return [cam.qx + cam.s * (bx - cam.fx), cam.qy + cam.s * (by - cam.fy)]; };
  STAGE.toStage = toStage;

  /* ---------- swapping slots (feature card, name tag) ---------- */
  function slots(a, b) { return { els: [a, b], cur: -1, key: null, tIn: 0, tOut: 0 }; }
  function swap(sl, key, html, t0) {
    if (key === sl.key) return;
    sl.key = key;
    const old = sl.cur;
    sl.cur = old === 0 ? 1 : 0;
    sl.prev = old; sl.tOut = t0;
    const el = sl.els[sl.cur];
    el.innerHTML = html || ""; el._w = null;
    el.querySelectorAll("*").forEach(n => n._w = null);
    sl.tIn = t0 + (old >= 0 && sl.els[old].innerHTML ? 260 : 0);
  }
  const feat = slots($("#featA"), $("#featB"));
  const tags = slots($("#tagA"), $("#tagB"));
  const gtags = slots($("#gltA"), $("#gltB"));
  function renderFeat(t) {
    feat.els.forEach((el, i) => {
      if (i === feat.cur) {
        const t0 = feat.tIn;
        const fn = el.querySelector(".fn"), h3 = el.querySelector("h3"), p = el.querySelector("p"), ch = el.querySelectorAll(".chips span");
        el.style.opacity = 1; el.style.transform = "none";
        if (fn) A.show(fn, t, t0, { ms: 600, dy: 14, dx: -10 });
        if (h3) A.rise(h3, t, t0 + 80, { stagger: 55, ms: 800, dy: 30 });
        if (p) A.show(p, t, t0 + 320, { ms: 800, dy: 18 });
        ch.forEach((c, j) => A.show(c, t, t0 + 520 + j * 70, { ms: 600, dy: 10, scale: .08 }));
      } else {
        const k = A.p(t, feat.tOut, 280, "in");
        el.style.opacity = 1 - k; el.style.transform = `translateY(${-14 * k}px)`;
        if (k >= 1 && el.innerHTML) el.innerHTML = "";
      }
    });
  }
  function renderTags(t) {
    tags.els.forEach((el, i) => {
      if (i === tags.cur) A.show(el, t, tags.tIn, { ms: 700, dy: 16, blur: 6 });
      else { const k = A.p(t, tags.tOut, 260, "in"); el.style.opacity = 1 - k; if (k >= 1) el.innerHTML = ""; }
    });
  }

  /* ---------- chapter progress ---------- */
  let progKey = "";
  function renderProg(S, gt) {
    const ch = S.chapters || []; const key = JSON.stringify(ch);
    const prog = $("#prog");
    if (key !== progKey) { progKey = key; const total = ch.length ? ch[ch.length - 1].b - ch[0].a : 1; prog.innerHTML = ch.map(c => `<i style="flex:${(c.b - c.a) / total}"><em></em></i>`).join(""); }
    [...prog.children].forEach((el, i) => { const c = ch[i]; const k = A.cl((gt - c.a) / (c.b - c.a)); el.firstChild.style.width = (k * 100).toFixed(2) + "%"; });
    const cur = ch.find(c => gt >= c.a && gt < c.b) || ch[ch.length - 1];
    if (cur) { $("#chN").textContent = cur.n; $("#chT").textContent = cur.title; }
    const sub = S.sub || ""; if ($("#chS").textContent !== sub) $("#chS").textContent = sub;
    $("#clk").textContent = A.mmss(gt);
    if (ch.length) $("#clkT").textContent = A.mmss(ch[ch.length - 1].b);
    // part tag, shown in motion-graphics scenes where the rail is hidden
    const pt = $("#ptag"), PT = S.ptag;
    if (cur) { const key = cur.n + "|" + sub; if (pt._k !== key) { pt._k = key; pt.innerHTML = `<b>${cur.n}</b><span>${cur.title}${sub ? " · " + sub : ""}</span><span class="dots">${ch.map(c => `<i class="${c === cur ? "on" : ""}"></i>`).join("")}</span>`; } }
    const kp = PT ? (PT.v ? A.p(S._t, PT.t0, 700, "expo") : 1 - A.p(S._t, PT.t0, 400, "in")) : 0;
    pt.style.opacity = kp; pt.style.transform = `translateY(${(1 - kp) * -10}px)`;
  }

  /* ---------- callouts & highlights ---------- */
  const coEls = new Map();
  function renderCallouts(S, t) {
    const list = S.co || [], seen = new Set();
    for (const c of list) {
      seen.add(c.id);
      let el = coEls.get(c.id);
      if (!el) { el = A.h(`<div class="co ${c.cls || ""}">${c.icon ? `<span class="ic">${c.icon}</span>` : ""}<span>${c.html}</span></div>`); $("#callouts").appendChild(el); coEls.set(c.id, el); }
      let [x, y] = c.site ? toStage(c.site[0], c.site[1]) : c.at;
      const k = A.env(t, c.t0, c.t1, 550, 300, "expo", "in");
      const w = el.offsetWidth, h = el.offsetHeight;
      const ax = c.ax ?? 0, ay = c.ay ?? 0.5;
      el.style.left = (x - w * ax) + "px"; el.style.top = (y - h * ay) + "px";
      el.style.opacity = k; el.style.transform = `translateY(${(1 - k) * 12}px) scale(${0.94 + 0.06 * k})`;
      el.style.display = k <= 0.001 && t > c.t0 ? "none" : "flex";
    }
    for (const [id, el] of coEls) if (!seen.has(id)) { el.remove(); coEls.delete(id); }
    const hlBox = $("#callouts");
    const hls = S.hl || [];
    hlBox.querySelectorAll(".hl").forEach(e => { if (!hls.some(h => "hl-" + h.id === e.id)) e.remove(); });
    for (const h of hls) {
      let el = document.getElementById("hl-" + h.id);
      if (!el) { el = A.h(`<div class="hl" id="hl-${h.id}"></div>`); hlBox.prepend(el); }
      const [x, y] = toStage(h.x, h.y), s = cam.s * L.S0, k = A.env(t, h.t0, h.t1, 450, 300);
      const pad = (h.pad ?? 6) * s;
      // keep the box inside the browser viewport, so a wide highlight never spills over the rail
      const vx0 = L.WX + 4, vy0 = L.WY + L.S0 * L.TB + 4, vx1 = L.WX + 1280 * L.S0 - 4, vy1 = L.WY + L.S0 * (L.TB + 800) - 4;
      const bx0 = Math.max(vx0, x - pad), by0 = Math.max(vy0, y - pad), bx1 = Math.min(vx1, x + h.w * s + pad), by1 = Math.min(vy1, y + h.h * s + pad);
      Object.assign(el.style, { left: bx0 + "px", top: by0 + "px", width: Math.max(0, bx1 - bx0) + "px", height: Math.max(0, by1 - by0) + "px", opacity: k, borderRadius: (h.r ?? 14) * s + "px" });
      el.style.transform = `scale(${1.04 - 0.04 * k})`;
    }
  }

  /* ---------- chapter card ---------- */
  let chapKey = "";
  function renderChap(S, t) {
    const c = S.chap, root = $("#chap");
    if (!c || t < c.t0 || t > c.t0 + c.dur) { root.style.display = "none"; return; }
    const key = c.t0 + c.title;
    if (key !== chapKey) {
      chapKey = key;
      root.innerHTML = `<div class="bgc"></div><div class="big">${c.n}</div><div class="in"><p class="ey"><i></i>${c.ey}</p><h2>${c.title}</h2><p class="by"><i></i><span>Presented by <b>${c.by}</b> · ${c.role}</span></p></div><div class="bar2"><em></em></div>`;
    }
    root.style.display = "block";
    const lt = t - c.t0, D = c.dur, outT = D - 650;
    const kin = A.p(lt, 0, 750, "expo"), kout = A.p(lt, outT, 650, "inOut");
    root.style.clipPath = `inset(${(1 - kin) * 100}% 0 ${kout * 100}% 0)`;
    const big = root.querySelector(".big");
    big.style.transform = `translateX(${(1 - A.p(lt, 0, 1600, "expo")) * -120 + lt * 0.012}px)`;
    big.style.opacity = A.p(lt, 100, 900);
    A.show(root.querySelector(".ey"), lt, 220, { ms: 700, dy: 18, dx: -20, out: outT - 150, outMs: 300 });
    A.rise(root.querySelector("h2"), lt, 320, { stagger: 70, ms: 900, dy: 60, blur: 12, out: outT - 200, outMs: 300 });
    A.show(root.querySelector(".by"), lt, 700, { ms: 700, dy: 16, out: outT - 120, outMs: 300 });
    root.querySelector(".bar2 em").style.width = (A.p(lt, 300, D - 900, "inOut") * 100) + "%";
  }

  /* ---------- motion graphics scenes ---------- */
  const mgLive = new Map();
  function renderMG(S, t) {
    const list = S.mg || [], keep = new Set();
    for (const m of list) {
      const key = m.name + "@" + m.t0;
      const alive = t >= m.t0 - 1 && t <= m.t0 + m.dur;
      if (!alive) continue;
      keep.add(key);
      let inst = mgLive.get(key);
      if (!inst) {
        const def = STAGE.mg[m.name]; if (!def) { console.error("no mg " + m.name); continue; }
        const el = A.h(`<div class="mgs mg-${m.name}" style="position:absolute;inset:0"></div>`);
        el.innerHTML = def.html(m.data || {});
        $("#mg").appendChild(el);
        inst = { el, def, m }; mgLive.set(key, inst);
        def.init && def.init(el, m.data || {}, m);
      }
      inst.def.render(inst.el, t - m.t0, m.data || {}, m, t);
    }
    for (const [key, inst] of mgLive) if (!keep.has(key)) { inst.def.destroy && inst.def.destroy(inst.el); inst.el.remove(); mgLive.delete(key); }
    let busy = false;
    for (const inst of mgLive.values()) if (inst.def.busy && inst.def.busy(inst.el)) busy = "mg:" + inst.m.name;
    return busy;
  }

  /* ---------- per-frame ---------- */
  STAGE.tick = async (a) => {
    const { t, cur, clicks, state: S } = a;
    cam = a.cam;
    // window
    const W = S.win || { v: 1, t0: -1e9, ms: 1 };
    const kw = W.v ? A.p(t, W.t0, W.ms || 900, "expo") : 1 - A.p(t, W.t0, W.ms || 700, "inOut");
    const es = 0.92 + 0.08 * kw, ey = (1 - kw) * 60;
    const camEl = $("#cam");
    camEl.style.opacity = kw;
    camEl.style.visibility = kw < 0.002 ? "hidden" : "visible";
    camEl.style.transform = `translate(${720 * (1 - es)}px,${540 * (1 - es) + ey}px) scale(${es})`;
    // the camera zooms the page inside the browser frame (the frame, rail and face cam never move)
    const Cx = L.WX, Cy = L.WY + L.S0 * L.TB;
    $("#zoom").style.transform = `translate(${(cam.qx - Cx + cam.s * (Cx - cam.fx)) / L.S0}px,${(cam.qy - Cy + cam.s * (Cy - cam.fy)) / L.S0}px) scale(${cam.s})`;
    try {
      const d = site.contentDocument;
      if (d && d.documentElement) {
        const loc = site.contentWindow.location;
        const path = (loc.pathname === "/index.html" ? "/" : loc.pathname) + loc.search + loc.hash;
        const pe = $("#path"); if (pe.textContent !== path) pe.textContent = path.length > 70 ? path.slice(0, 68) + "…" : path;
        const dark = d.documentElement.dataset.theme === "dark" || (!d.documentElement.dataset.theme && false);
        $("#win").classList.toggle("dark", dark);
      }
    } catch (e) {}
    // rail
    const rail = $("#rail");
    const R = S.rail || { v: 1, t0: -1e9 };
    const kr = R.v ? A.p(t, R.t0, 800, "expo") : 1 - A.p(t, R.t0, 500, "in");
    rail.style.opacity = kr; rail.style.transform = `translateX(${(1 - kr) * 40}px)`;
    S._t = t;
    renderProg(S, (S.gt0 || 0) + t);
    if (S.feat) swap(feat, S.feat.id, S.feat.html, S.feat.t0); else swap(feat, "none", "", t);
    renderFeat(t);
    // group frame (intro and outro): the three members together. It can grow out of / shrink into the face-cam circle.
    const G = S.group || { v: 0, t0: -1e9 };
    const gms = G.ms || 800, kg = G.v ? A.p(t, G.t0, gms, "inOut") : 1 - A.p(t, G.t0, gms, "inOut");
    const gb = $("#group .gbox"), RG = [760, 168, 1080, 608, 28], RC = [1516, 672, 280, 280, 140];
    if (G.morph) {
      const r = RG.map((v, i) => A.lerp(RC[i], v, kg));
      Object.assign(gb.style, { left: r[0] + "px", top: r[1] + "px", width: r[2] + "px", height: r[3] + "px", borderRadius: r[4] + "px", opacity: A.cl(kg * 4), transform: "none" });
    } else {
      Object.assign(gb.style, { left: RG[0] + "px", top: RG[1] + "px", width: RG[2] + "px", height: RG[3] + "px", borderRadius: RG[4] + "px", opacity: kg, transform: `translateY(${(1 - kg) * 40}px) scale(${0.96 + 0.04 * kg})` });
    }
    $("#group").style.visibility = kg < 0.002 ? "hidden" : "visible";
    $("#group .gph").style.opacity = A.cl((kg - 0.6) / 0.4);
    if (S.gtag) swap(gtags, S.gtag.key || S.gtag.name, S.gtag.name ? `<div><b>${S.gtag.name}</b><span>${S.gtag.role}</span></div>` : "", S.gtag.t0); else swap(gtags, "none", "", t);
    gtags.els.forEach((el, i) => {
      if (i === gtags.cur) { const k = A.show(el, t, gtags.tIn, { ms: 700, dx: -30, dy: 0 }); el.style.opacity = k * A.cl((kg - 0.8) / 0.2); }
      else { const k = A.p(t, gtags.tOut, 260, "in"); el.style.opacity = 1 - k; if (k >= 1) el.innerHTML = ""; }
    });
    // face cam + name tag
    const F = S.face || { v: 1, t0: -1e9 };
    const kf = F.v ? A.p(t, F.t0, 900, "expo") : 1 - A.p(t, F.t0, 500, "in");
    const face = $("#face");
    face.style.opacity = kf; face.style.transform = `translateY(${(1 - kf) * 40}px)`;
    face.querySelector(".spin").style.transform = `rotate(${(t * 0.018) % 360}deg)`;
    if (S.speaker) { swap(tags, S.speaker.name, `<div><b>${S.speaker.name}</b><span>${S.speaker.role}</span></div>`, S.speaker.t0); $("#faceIni").textContent = S.speaker.ini || ""; }
    renderTags(t);
    // background drift
    const o = document.querySelectorAll("#bg .orb");
    o[0].style.transform = `translate(${Math.sin(t / 9000) * 60}px,${Math.cos(t / 11000) * 40}px)`;
    o[1].style.transform = `translate(${Math.cos(t / 10000) * 70}px,${Math.sin(t / 8000) * 50}px)`;
    o[2].style.transform = `translate(${Math.sin(t / 7000) * 90}px,${Math.cos(t / 9500) * 60}px)`;
    // mg, callouts, chapter
    let busy = renderMG(S, t);
    for (const f of document.querySelectorAll("iframe")) { try { const w = f.contentWindow; if (w && w.__vt && w.__vt.pending && w.__vt.pending() > 0) busy = "frame:" + (f.id || f.className) + ":" + w.__vt.pendingList().join(" | "); } catch (e) {} }
    renderCallouts(S, t);
    renderChap(S, t);
    // cursor
    const ce = $("#cursor");
    ce.style.opacity = cur.vis * kw;
    const cs = Math.min(1.45, Math.max(1, cur.s)) * (cur.down ? 0.86 : 1);
    ce.style.transform = `translate(${cur.x - 3}px,${cur.y - 2.5}px) scale(${cs})`;
    const rp = $("#ripples");
    rp.innerHTML = clicks.map(c => { const r = 8 + 52 * A.E.out(Math.min(1, c.age / 600)), op = 1 - Math.min(1, c.age / 650); return `<i style="left:${c.x - r}px;top:${c.y - r}px;width:${2 * r}px;height:${2 * r}px;opacity:${op}"></i>`; }).join("");
    // fade
    const fd = S.fade; $("#fade").style.opacity = fd ? A.lerp(fd.from, fd.to, A.p(t, fd.t0, fd.ms, "inOut")) : 0;
    // advance page clocks to t (stage first: iframes read its clock on load)
    await window.__vt.advance(t);
    for (const f of document.querySelectorAll("iframe")) { try { const w = f.contentWindow; if (w && w.__vt) await w.__vt.advance(t); } catch (e) {} }
    return { busy };
  };

  STAGE.boot = async () => {
    await document.fonts.ready;
    await Promise.all(["800 40px 'Plus Jakarta Sans'", "500 20px 'Plus Jakarta Sans'", "700 14px 'JetBrains Mono'", "700 40px Caveat", "600 40px Caveat"].map(f => document.fonts.load(f)));
    STAGE.ready = true;
  };
  window.addEventListener("load", () => STAGE.boot());
})();
