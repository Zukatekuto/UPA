/* Motion-graphics scenes, part 2: AR, Android-to-web conversion, stack, system, deployment, UPA AI flow, testing, outro.
   Same contract as mg.js: html(data), render(el, lt, data) with lt = ms since the scene began, optional init/busy. */
(() => {
  const MG = window.STAGE.mg, ic = MG.ic;
  const q = (el, s) => el.querySelector(s), qa = (el, s) => [...el.querySelectorAll(s)];
  const sty = document.createElement("style"); document.head.appendChild(sty);
  const css = s => { sty.textContent += s; };
  const PIN = `<path class="pp" d="M32,4C46,4 56,15 56,30C56,48 32,76 32,76C32,76 8,48 8,30C8,15 18,4 32,4Z"/><path class="ph" d="M32,15L45,25.5L45,41L37,41L37,31L27,31L27,41L19,41L19,25.5Z"/>`;
  const fadeOut = (el, lt, D, ms = 600) => { el.style.opacity = 1 - A.p(lt, D - ms, ms, "inOut"); };
  const hdr = (el, lt, t0 = 0) => { const e = q(el, ".hdr .ey"); if (e) A.show(e, lt, t0, { ms: 700, dy: 14 }); const h = q(el, ".hdr h2"); if (h) A.rise(h, lt, t0 + 100, { ms: 900, dy: 40, stagger: 60 }); };
  /* model-viewer, loaded on demand (the site ships it in js/vendor) */
  const needMV = () => {
    if (customElements.get("model-viewer") || document.getElementById("mvjs")) return;
    const s = document.createElement("script"); s.id = "mvjs"; s.src = "/js/vendor/model-viewer.min.js"; document.head.appendChild(s);
  };
  const mvBusy = el => !customElements.get("model-viewer") || qa(el, "model-viewer").some(m => !m.loaded);
  /* dots travelling along an svg path: k = 0..1 progress of the stream, n dots */
  function stream(path, dots, lt, t0, t1, { speed = 1300, rev = false } = {}) {
    const L = path.getTotalLength();
    const on = lt >= t0 && lt <= t1;
    dots.forEach((d, i) => {
      if (!on) { d.setAttribute("opacity", 0); return; }
      let u = ((lt - t0) / speed - i / dots.length) % 1; if (u < 0) { d.setAttribute("opacity", 0); return; }
      if (rev) u = 1 - u;
      const pt = path.getPointAtLength(u * L);
      d.setAttribute("cx", pt.x); d.setAttribute("cy", pt.y);
      const fade = Math.min(1, (lt - t0) / 300, (t1 - lt) / 300);
      d.setAttribute("opacity", Math.max(0, fade) * Math.sin(Math.PI * (rev ? 1 - u : u)) ** 0.5);
    });
  }
  function draw(path, lt, t0, ms = 700) { const L = path.getTotalLength(); path.style.strokeDasharray = L; path.style.strokeDashoffset = L * (1 - A.p(lt, t0, ms, "inOut")); }

  /* ======================= AR (19 s): phone, real model, simulated camera ======================= */
  css(`.mg-ar .l{position:absolute;left:120px;top:150px;width:640px}
  .mg-ar .steps{margin-top:36px;display:flex;flex-direction:column;gap:12px}
  .mg-ar .st{display:flex;align-items:center;gap:16px;padding:14px 18px;width:540px;border-radius:16px;background:rgba(255,255,255,.04);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);font-size:21px;font-weight:600;color:var(--mut)}
  .mg-ar .st b{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:16px;background:rgba(255,255,255,.1);color:#fff;flex:none}
  .mg-ar .st.on{background:rgba(24,95,165,.24);box-shadow:inset 0 0 0 1.5px rgba(140,196,255,.6);color:#fff}
  .mg-ar .st.on b{background:#2F7DE1}.mg-ar .st.done b{background:#1E9A5A}
  .mg-ar .plat{position:absolute;left:120px;top:806px;display:flex;gap:18px}
  .mg-ar .pc{display:flex;align-items:center;gap:16px;padding:16px 22px 16px 16px;width:330px}
  .mg-ar .pc h5{font-size:19px;font-weight:800;letter-spacing:-.01em}.mg-ar .pc small{display:block;font-size:14px;color:var(--mut);margin-top:3px;font-weight:500}
  .mg-ar .phone{left:830px;top:80px;width:410px;height:870px}
  .mg-ar .scr>.ly{position:absolute;inset:0;overflow:hidden}
  .mg-ar .sb{position:absolute;left:0;right:0;top:0;height:46px;display:flex;align-items:center;justify-content:space-between;padding:6px 28px 0 34px;font-size:15px;font-weight:700;z-index:6}
  .mg-ar .sb i{display:inline-block;width:22px;height:11px;border-radius:3px;box-shadow:inset 0 0 0 1.5px currentColor;position:relative}
  .mg-ar .sb i::after{content:"";position:absolute;left:2px;top:2px;bottom:2px;width:13px;border-radius:1px;background:currentColor}
  .mg-ar .v1{background:#F4F6FA;color:#12233A}
  .mg-ar .v1 .top{position:absolute;left:22px;right:22px;top:62px}
  .mg-ar .v1 .top small{display:flex;align-items:center;gap:6px;font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#185FA5}
  .mg-ar .v1 .top small svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2.2}
  .mg-ar .v1 .top b{display:block;margin-top:6px;font-size:21px;font-weight:800;letter-spacing:-.02em}
  .mg-ar .v1 .stg{position:absolute;left:0;right:0;top:136px;height:500px;background:radial-gradient(120% 90% at 50% 40%,#fff,#E3EAF4)}
  .mg-ar .v1 model-viewer{width:100%;height:100%;--poster-color:transparent;background:transparent}
  .mg-ar .v1 .sz{position:absolute;left:0;right:0;top:648px;text-align:center;font-size:13.5px;font-weight:600;color:#5b6b80}
  .mg-ar .v1 .btn{position:absolute;left:22px;right:22px;top:690px;height:58px;border-radius:16px;background:#185FA5;color:#fff;font-size:18px;font-weight:700;display:flex;align-items:center;justify-content:center;gap:10px;box-shadow:0 10px 24px rgba(24,95,165,.35)}
  .mg-ar .v1 .btn svg{width:22px;height:22px;fill:none;stroke:#fff;stroke-width:2}
  .mg-ar .v1 .hint{position:absolute;left:0;right:0;top:764px;text-align:center;font-size:13px;color:#7b8798}
  .mg-ar .cam{background:#111}
  .mg-ar .photo{position:absolute;left:-60px;top:-30px;width:1180px;height:906px;background:url(/images/listings/14-1.jpg) 0 0/100% 100%}
  .mg-ar .cam .shade{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.45),rgba(0,0,0,0) 22%,rgba(0,0,0,0) 70%,rgba(0,0,0,.35))}
  .mg-ar .cam .x{position:absolute;left:20px;top:58px;width:42px;height:42px;border-radius:50%;background:rgba(20,24,32,.55);display:grid;place-items:center;z-index:5}
  .mg-ar .cam .x svg{width:20px;height:20px;fill:none;stroke:#fff;stroke-width:2.4}
  .mg-ar .cam .pct{position:absolute;left:50%;top:62px;transform:translateX(-50%);padding:8px 14px;border-radius:999px;background:rgba(20,24,32,.6);color:#fff;font-size:14px;font-weight:700;z-index:5;white-space:nowrap}
  .mg-ar .cam .tip{position:absolute;left:30px;right:30px;bottom:58px;padding:16px 18px;border-radius:18px;background:rgba(20,24,32,.72);color:#fff;font-size:16px;font-weight:600;display:flex;align-items:center;gap:14px;z-index:5}
  .mg-ar .cam .tip svg{flex:none;width:34px;height:34px;fill:none;stroke:#fff;stroke-width:1.8}
  .mg-ar .ret{position:absolute;left:193px;top:640px;width:0;height:0;z-index:3}
  .mg-ar .ret i{position:absolute;left:-80px;top:-30px;width:160px;height:60px;border-radius:50%;box-shadow:0 0 0 3px #fff,0 0 18px rgba(255,255,255,.6),inset 0 0 18px rgba(255,255,255,.25)}
  .mg-ar .ret b{position:absolute;left:-6px;top:-3px;width:12px;height:6px;border-radius:50%;background:#fff}
  .mg-ar .mvb{position:absolute;left:-40px;right:-40px;top:300px;height:620px;z-index:2;transform-origin:50% 72%}
  .mg-ar .mvb model-viewer{width:100%;height:100%;background:transparent;--poster-color:transparent}
  .mg-ar .fing{position:absolute;left:0;top:0;width:70px;height:92px;margin:-24px 0 0 -30px;border-radius:46% 46% 40% 40%/38% 38% 62% 62%;z-index:9;opacity:0;
    background:radial-gradient(60% 45% at 50% 30%,rgba(255,226,206,.96),rgba(226,168,138,.95) 70%,rgba(196,136,108,.95));box-shadow:0 18px 30px rgba(0,0,0,.35),inset 0 -8px 14px rgba(120,60,40,.25);transform-origin:50% 20%}
  .mg-ar .fing::after{content:"";position:absolute;left:18px;top:8px;width:34px;height:26px;border-radius:50% 50% 45% 45%;background:linear-gradient(180deg,rgba(255,240,232,.85),rgba(240,200,184,.5))}
  .mg-ar .rip{position:absolute;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;border:3px solid rgba(255,255,255,.9);z-index:8;opacity:0}
  .mg-ar .sim{position:absolute;left:830px;width:410px;top:966px;text-align:center;font-size:14px;font-weight:600;color:var(--mut2);letter-spacing:.02em}
  .mg-ar .sim svg{display:inline-block;width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2;vertical-align:-2px;margin-right:6px}`);
  MG.ar = {
    html: () => `<div class="l"><p class="ey"><i></i>Emerging tech · Augmented reality</p>
      <h2 class="hd" style="margin-top:16px">View it in <span class="g">your space.</span></h2>
      <p class="lead" style="margin-top:22px">The room appears at <b>real size</b> where you stand, so you can walk around it before you visit.</p>
      <div class="steps"><div class="st"><b>1</b>Tap “View in your space”</div><div class="st"><b>2</b>Point the phone at the floor</div><div class="st"><b>3</b>Place it and walk around</div></div></div>
      <div class="plat"><div class="pc card"><span class="ico2 gr">${ic("phone")}</span><div><h5>Chrome on Android</h5><small>Scene Viewer · WebXR</small></div></div>
        <div class="pc card"><span class="ico2">${ic("phone")}</span><div><h5>Safari on iPhone</h5><small>AR Quick Look</small></div></div></div>
      <div class="dev phone abs"><div class="notch"></div><div class="scr">
        <div class="ly v1"><div class="sb"><span>9:41</span><i></i></div>
          <div class="top"><small>${ic("cube")}3D tour</small><b>Cobangbang studio near UCN</b></div>
          <div class="stg"><model-viewer id="mvA" src="/assets/models/studio.glb" camera-orbit="30deg 60deg auto" field-of-view="32deg" interaction-prompt="none" shadow-intensity="1" shadow-softness="0.9" exposure="1.05" environment-image="neutral"></model-viewer></div>
          <p class="sz">True to scale</p>
          <div class="btn">${ic("cube")}View in your space</div><p class="hint">Drag to turn · pinch to zoom</p></div>
        <div class="ly cam"><div class="photo"></div><div class="shade"></div><div class="sb" style="color:#fff"><span>9:41</span><i></i></div>
          <span class="x">${ic("x")}</span><span class="pct">Real size · 100%</span>
          <div class="ret"><i></i><b></b></div>
          <div class="mvb"><model-viewer id="mvB" src="/assets/models/studio.glb" camera-orbit="20deg 72deg 9m" max-camera-orbit="auto auto 60m" min-camera-orbit="auto auto 1m" field-of-view="38deg" interaction-prompt="none" shadow-intensity="1.4" shadow-softness="0.7" exposure="1.1" environment-image="neutral"></model-viewer></div>
          <div class="tip t1">${ic("phone", 1.8)}<span>Move your phone slowly to find the floor</span></div>
          <div class="tip t2">${ic("hand", 1.8)}<span>Tap to place the room</span></div>
          <div class="tip t3">${ic("route", 1.8)}<span>Walk around to explore it</span></div></div>
        <span class="rip"></span><span class="fing"></span>
      </div></div>
      <p class="sim">${ic("eye")}AR preview (simulated) · on a real phone the camera shows your room</p>`,
    init(el) { needMV(); },
    busy: mvBusy,
    render(el, lt, d) {
      const D = d.dur || 19000; fadeOut(el, lt, D);
      A.show(q(el, ".ey"), lt, 0, { ms: 700, dy: 14 }); A.rise(q(el, "h2"), lt, 100, { ms: 900, dy: 40 });
      A.show(q(el, ".lead"), lt, 600, { ms: 800, dy: 16 });
      const P2 = 3600, P3 = 6900, TAP1 = 2700, TAP2 = 6500;
      qa(el, ".st").forEach((s, i) => {
        A.show(s, lt, 900 + i * 140, { ms: 700, dy: 14 });
        const a = [0, P2, P3][i], b = [P2, P3, 1e9][i];
        s.classList.toggle("on", lt >= a && lt < b); s.classList.toggle("done", lt >= b);
      });
      qa(el, ".pc").forEach((p, i) => A.show(p, lt, 13400 + i * 700, { ms: 800, dy: 30, blur: 6 }));
      const ph = q(el, ".phone"), kp = A.p(lt, 150, 1300, "expo");
      ph.style.opacity = kp; ph.style.transform = `translateY(${(1 - kp) * 90}px) rotate(${(1 - kp) * 4}deg)`;
      A.show(q(el, ".sim"), lt, 1200, { ms: 700, dy: 8 });
      // phase 1: 3D viewer
      const mvA = q(el, "#mvA");
      if (mvA.loaded) { mvA.cameraOrbit = `${18 + lt * 0.012}deg 62deg auto`; mvA.jumpCameraToGoal(); }
      const sz = q(el, ".v1 .sz");
      if (mvA.loaded && !sz._set && mvA.getDimensions) { const z = mvA.getDimensions(); sz.textContent = `About ${z.x.toFixed(1)} m × ${z.z.toFixed(1)} m · true to scale`; sz._set = 1; }
      const btn = q(el, ".v1 .btn"); const press = A.p(lt, TAP1 - 60, 120) * (1 - A.p(lt, TAP1 + 120, 200));
      btn.style.transform = `scale(${1 - 0.04 * press})`; btn.style.filter = `brightness(${1 - 0.15 * press})`;
      const cam = q(el, ".cam"), kc = A.p(lt, P2, 500, "inOut");
      cam.style.opacity = kc; cam.style.visibility = kc > 0 ? "visible" : "hidden";
      /* a phone held in a hand: never quite still. Layered slow sines stand in for hand tremor. */
      const nz = (t, s) => Math.sin(t / (730 + s)) * .5 + Math.sin(t / (1270 + s * 2) + 1.3) * .32 + Math.sin(t / (2910 + s) + 2.1) * .28;
      const held = A.lerp(0.35, 1, kc);
      // looking for the floor: up at the wall, a glance left, then down to the floor, a small overshoot, settle
      const key = (t, ks) => { let i = 0; while (i < ks.length - 2 && t > ks[i + 1][0]) i++; const [t0, x0, y0] = ks[i], [t1, x1, y1] = ks[i + 1]; const k = A.E.inOut(A.cl((t - t0) / (t1 - t0))); return [A.lerp(x0, x1, k), A.lerp(y0, y1, k)]; };
      const [lx, ly] = key(lt, [[P2, -170, -150], [P2 + 500, -150, -150], [P2 + 1000, -215, -125], [P2 + 1500, -230, -120], [P2 + 2200, -262, 18], [P2 + 2450, -258, 4], [P2 + 2800, -250, 10], [1e9, -250, 10]]);
      // after placing: a swipe turns the room, then I walk around it, with a pause halfway
      const SW = P3 + 1800, swipe = A.p(lt, SW, 650, "out") * 38;
      const W0 = P3 + 3000, W1 = W0 + 2600, W2 = W1 + 700, W3 = D - 1500;
      const walkDeg = A.p(lt, W0, W1 - W0, "inOut") * 55 + A.p(lt, W2, W3 - W2, "inOut") * 50;
      const walking = (lt > W0 && lt < W1) || (lt > W2 && lt < W3) ? 1 : 0;
      const bob = walking * Math.sin(lt / 170) * 5, sway = walking * Math.sin(lt / 340) * 1.6;
      const hx = nz(lt, 0) * 9 * held, hy = nz(lt, 400) * 7 * held + bob, hr = nz(lt, 900) * 0.9 * held + sway;
      const kp2 = A.p(lt, 150, 1300, "expo");
      ph.style.transform = `translate(${hx * 0.5}px,${(1 - kp2) * 90 + hy * 0.45}px) rotate(${(1 - kp2) * 4 + hr}deg)`;
      q(el, ".photo").style.transform = `translate(${lx + hx * 1.6 - walkDeg * 2.6}px,${ly + hy * 1.4}px) rotate(${-hr * 0.6}deg) scale(${1 + A.p(lt, W0, W3 - W0, "inOut") * 0.03})`;
      // tips
      const t1 = q(el, ".t1"), t2 = q(el, ".t2"), t3 = q(el, ".t3");
      A.show(t1, lt, P2 + 400, { ms: 500, dy: 16, out: 5200, outMs: 250 });
      A.show(t2, lt, 5450, { ms: 500, dy: 16, out: P3 - 100, outMs: 250 });
      A.show(t3, lt, W0 - 200, { ms: 500, dy: 16, out: D - 2400, outMs: 300 });
      const icon = q(t1, "svg"); icon.style.transform = `rotate(${Math.sin(lt / 260) * 14}deg) translateX(${Math.sin(lt / 520) * 4}px)`;
      // reticle: stays on the floor while the phone moves
      const ret = q(el, ".ret"), kr = A.p(lt, 5100, 500, "back") * (1 - A.p(lt, P3 + 100, 500));
      const pulse = 1 + Math.sin(lt / 240) * 0.04;
      ret.style.opacity = Math.min(1, kr); ret.style.transform = `translate(${hx * 1.2}px,${hy * 1.1}px) scale(${kr * pulse * (1 + A.p(lt, P3, 600) * 0.6)})`;
      // placed model
      const mvB = q(el, "#mvB"), wrap = q(el, ".mvb");
      const km = A.p(lt, P3, 900, "back"), kmo = A.p(lt, P3, 350);
      wrap.style.opacity = kmo; wrap.style.transform = `translate(${hx * 1.2 - walkDeg * 0.5}px,${hy * 1.1 + (1 - km) * -40}px) rotate(${-hr * 0.6}deg) scale(${0.82 + 0.18 * km})`;
      if (mvB.loaded) { mvB.cameraOrbit = `${-8 + swipe + walkDeg}deg ${68 - A.p(lt, W0, W3 - W0, "inOut") * 5}deg 19m`; mvB.jumpCameraToGoal(); }
      A.show(q(el, ".pct"), lt, P3 + 500, { ms: 500, dy: -10 });
      /* the finger: comes in from the lower right, presses, lifts away; a ripple where it touched */
      const fing = q(el, ".fing"), rip = q(el, ".rip");
      const touch = (t0, x, y, dx = 0, slide = 0) => {
        const kin = A.p(lt, t0 - 520, 460, "out"), kout = A.p(lt, t0 + 200 + slide, 420, "in");
        if (kin <= 0 || kout >= 1) return null;
        const press = A.p(lt, t0 - 70, 90) * (1 - A.p(lt, t0 + 120 + slide, 120));
        const sx = slide ? A.p(lt, t0, slide, "inOut") * dx : 0;
        return { x: x + sx + (1 - kin) * 150 + kout * 170, y: y + (1 - kin) * 190 + kout * 220, o: Math.min(kin * 1.4, 1 - kout), press };
      };
      const f = touch(TAP1, 205, 742) || touch(TAP2, 205, 656) || touch(SW, 140, 560, 150, 650);
      if (f) { fing.style.opacity = f.o; fing.style.transform = `translate(${f.x}px,${f.y}px) rotate(-18deg) scale(${1 - 0.08 * f.press})`; fing.style.boxShadow = `0 ${18 - 12 * f.press}px ${30 - 16 * f.press}px rgba(0,0,0,.35),inset 0 -8px 14px rgba(120,60,40,.25)`; }
      else fing.style.opacity = 0;
      const rp = [[TAP1, 205, 742], [TAP2, 205, 656], [SW, 140, 560]].find(([t]) => lt >= t && lt < t + 600);
      if (rp) { const k = A.p(lt, rp[0], 600, "out"); rip.style.opacity = 1 - k; rip.style.left = rp[1] + "px"; rip.style.top = rp[2] + "px"; rip.style.transform = `scale(${1 + k * 3})`; } else rip.style.opacity = 0;
    }
  };

  /* ======================= shared: Android -> web mapping rows ======================= */
  css(`.mr{position:absolute;left:120px;width:1270px;height:150px;display:flex;align-items:center}
  .mr .side{width:560px;height:150px;padding:22px 24px;display:flex;gap:20px;align-items:center;position:relative;overflow:hidden}
  .mr .side .tg{position:absolute;right:18px;top:14px;font-size:11.5px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;color:var(--mut2)}
  .mr .side h4{font-size:26px;font-weight:800;letter-spacing:-.02em;line-height:1.15}
  .mr .side code{display:block;margin-top:10px;font-family:var(--mono);font-size:14.5px;color:#9FC6FF;white-space:nowrap}
  .mr .side.and code{color:#9EE6B8}
  .mr .side .ico2.and{background:linear-gradient(135deg,#5FCB7F,#2E8B57);box-shadow:0 10px 24px rgba(46,139,87,.4)}
  .mr .side .th{margin-left:auto;flex:none;width:118px;height:118px;border-radius:12px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,.14),0 10px 26px rgba(0,0,0,.35);background:#fff}
  .mr .side .th img{width:100%;height:100%;object-fit:cover}
  .mr .mid{position:relative;width:150px;height:150px}
  .mr .mid .arrow{left:24px;top:74px;width:100px}
  .mr .side.web{box-shadow:inset 0 0 0 1px rgba(140,196,255,.35),0 30px 80px rgba(0,0,0,.35)}`);
  const rowHTML = (r, top) => `<div class="mr" style="top:${top}px">
      <div class="side card and"><span class="tg">Android</span><span class="ico2 and">${ic(r.li || "phone")}</span><div><h4>${r.l}</h4>${r.lc ? `<code>${r.lc}</code>` : ""}</div>${r.lt ? `<span class="th"><img src="${r.lt}" style="object-position:${r.lp || "50% 0"}"></span>` : ""}</div>
      <div class="mid"><span class="arrow"></span></div>
      <div class="side card web"><span class="tg">Web</span><span class="ico2">${ic(r.ri || "globe")}</span><div><h4>${r.r}</h4>${r.rc ? `<code>${r.rc}</code>` : ""}</div>${r.rt ? `<span class="th"><img src="${r.rt}" style="object-position:${r.rp || "50% 0"}"></span>` : ""}</div></div>`;
  function rowsRender(el, lt, cues) {
    qa(el, ".mr").forEach((r, i) => {
      const c = cues[i];
      const [l, , rr] = r.children;
      A.show(l, lt, c, { ms: 800, dx: -40, dy: 0, blur: 6 });
      const ar = q(r, ".arrow"), k = A.p(lt, c + 350, 600, "inOut");
      ar.style.transform = `scaleX(${k})`; ar.style.opacity = k > 0 ? 1 : 0;
      A.show(rr, lt, c + 650, { ms: 800, dx: 40, dy: 0, blur: 6 });
    });
  }

  /* ======================= CONVERT (24 s) ======================= */
  css(`.mg-convert .hdr{position:absolute;left:120px;top:118px;width:1300px}
  .mg-convert .pa{position:absolute;left:0;top:0;width:1920px;height:1080px}
  .mg-convert .phs{position:absolute;left:120px;top:276px;display:flex;gap:22px}
  .mg-convert .mp{width:176px;height:372px;border-radius:28px;padding:7px;background:#0b0f17;box-shadow:inset 0 0 0 2px #2a3242,0 30px 70px rgba(0,0,0,.5)}
  .mg-convert .mp div{width:100%;height:100%;border-radius:22px;overflow:hidden;background:#fff}
  .mg-convert .mp img{width:100%;height:100%;object-fit:cover;object-position:50% 0}
  .mg-convert .tech{position:absolute;left:120px;top:686px;display:flex;gap:12px}
  .mg-convert .cnt{position:absolute;left:120px;top:778px;width:1180px}
  .mg-convert .cnt h5{display:flex;align-items:baseline;gap:14px;font-size:24px;font-weight:700;color:var(--mut)}
  .mg-convert .cnt h5 b{font-size:54px;font-weight:800;color:#fff;letter-spacing:-.03em;min-width:64px;font-variant-numeric:tabular-nums}
  .mg-convert .tiles{margin-top:16px;display:flex;gap:9px}
  .mg-convert .tiles i{width:46px;height:46px;border-radius:12px;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);display:grid;place-items:center}
  .mg-convert .tiles i svg{width:22px;height:22px;fill:none;stroke:#fff;stroke-width:3;opacity:0}
  .mg-convert .tiles i.on{background:linear-gradient(135deg,#3FD08A,#1E9A5A);box-shadow:0 6px 16px rgba(30,154,90,.35)}
  .mg-convert .tiles i.on svg{opacity:1}`);
  const CONV_ROWS = [
    { l: "Activities + XML layouts", lc: "<LinearLayout …>", r: "HTML pages & panels", rc: "<section class=\"card\">", li: "phone", ri: "code" },
    { l: "Bottom navigation bar", lc: "BottomNavigationView", r: "Top menu + side drawer", rc: "<nav class=\"top\">", li: "dash", ri: "dash" },
    { l: "Kotlin logic", lc: "fun filter(rooms: List<Room>)", r: "Plain JavaScript", rc: "const filter = rooms => …", li: "code", ri: "code" },
  ];
  const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const escRows = rows => rows.map(r => ({ ...r, lc: r.lc && esc(r.lc), rc: r.rc && esc(r.rc) }));
  MG.convert = {
    html: () => `<div class="hdr"><p class="ey"><i></i>Converting the app</p><h2 class="hd" style="margin-top:16px">From Android app <span class="g">to web app.</span></h2></div>
      <div class="pa"><div class="phs">${["splash.png", "signin.png", "browse.jpg", "detail.png", "schedule.png", "map.jpg"].map(f => `<div class="mp"><div><img src="/assets/android/${f}"></div></div>`).join("")}</div>
      <div class="tech"><span class="pill">${ic("phone")}Native Android app</span><span class="pill">${ic("code")}Kotlin</span><span class="pill">${ic("dash")}XML layouts</span></div>
      <div class="cnt"><h5><b>0</b>screens, each mapped to a web page or panel</h5><div class="tiles">${Array.from({ length: 21 }, () => `<i>${ic("check", 3)}</i>`).join("")}</div></div></div>
      <div class="pb">${escRows(CONV_ROWS).map((r, i) => rowHTML(r, 300 + i * 184)).join("")}</div>`,
    render(el, lt, d) {
      const D = d.dur || 24000; fadeOut(el, lt, D);
      hdr(el, lt);
      const SW = 13200;
      const pa = q(el, ".pa"), ko = A.p(lt, SW, 600, "in");
      pa.style.opacity = 1 - ko; pa.style.transform = `translateY(${-50 * ko}px)`;
      qa(el, ".mp").forEach((m, i) => { const k = A.p(lt, 700 + i * 140, 1000, "expo"); m.style.opacity = k; m.style.transform = `translateY(${(1 - k) * 70 + Math.sin((lt + i * 700) / 1500) * 5}px)`; });
      qa(el, ".tech .pill").forEach((p, i) => A.show(p, lt, 3300 + i * 450, { ms: 700, dy: 14, scale: .12, e: "back" }));
      const cnt = q(el, ".cnt"); A.show(cnt, lt, 8600, { ms: 700, dy: 20 });
      const n = Math.round(21 * A.p(lt, 9000, 3200, "inOut")); q(el, ".cnt b").textContent = n;
      qa(el, ".tiles i").forEach((t, i) => t.classList.toggle("on", i < n));
      rowsRender(q(el, ".pb"), lt, [13900, 15900, 18000]);
    }
  };
  /* ======================= CONVERT 2 (13 s) ======================= */
  css(`.mg-convert2 .hdr{position:absolute;left:120px;top:118px;width:1300px}`);
  const CONV2 = [
    { l: "SharedPreferences", lc: "prefs.putString(\"user\", …)", r: "localStorage + IndexedDB", rc: "localStorage.setItem(\"upa_…\")", li: "db", ri: "db" },
    { l: "Android date & time pickers", lc: "DatePickerDialog", r: "Custom calendar + time slots", rc: "30-minute slots", li: "cal", ri: "cal", lt: "/assets/android/date.png", lp: "50% 38%", rt: "/assets/docx/word/media/image8.jpg", rp: "88% 62%" },
    { l: "osmdroid map", lc: "org.osmdroid.views.MapView", r: "Our own SVG map of Daet", rc: "OpenStreetMap data", li: "map", ri: "map", lt: "/assets/android/map.jpg", lp: "50% 40%", rt: "/assets/docx/word/media/image10.jpg", rp: "40% 45%" },
  ];
  MG.convert2 = {
    html: () => `<div class="hdr"><p class="ey"><i></i>Converting the app</p><h2 class="hd" style="margin-top:16px">Android-only parts, <span class="g">rebuilt for the web.</span></h2></div>
      <div class="pb">${escRows(CONV2).map((r, i) => rowHTML(r, 352 + i * 184)).join("")}</div>`,
    render(el, lt, d) {
      const D = d.dur || 13000; fadeOut(el, lt, D);
      hdr(el, lt);
      rowsRender(q(el, ".pb"), lt, [700, 5900, 8300]);
    }
  };

  /* ======================= STACK (15 s) ======================= */
  css(`.mg-stack .hdr{position:absolute;left:120px;top:118px;width:1300px}
  .mg-stack .grid{position:absolute;left:120px;top:300px;display:grid;grid-template-columns:repeat(4,302px);gap:22px}
  .mg-stack .tile{height:220px;padding:26px;position:relative;overflow:hidden}
  .mg-stack .tile.w{grid-column:span 4;height:auto}
  .mg-stack .lg{width:64px;height:64px;border-radius:16px;display:grid;place-items:center;font-family:var(--mono);font-weight:800;font-size:19px;color:#fff;letter-spacing:-.02em}
  .mg-stack .lg svg{width:32px;height:32px;fill:none;stroke:#fff;stroke-width:2}
  .mg-stack h4{margin-top:22px;font-size:27px;font-weight:800;letter-spacing:-.02em}
  .mg-stack p{margin-top:8px;font-size:17px;line-height:1.4;color:var(--mut);font-weight:500}
  .mg-stack .row2{position:absolute;left:120px;top:566px;display:grid;grid-template-columns:repeat(3,410px);gap:22px}
  .mg-stack .row2 .tile{height:200px}
  .mg-stack .nof .lg{background:transparent;box-shadow:inset 0 0 0 2px rgba(255,255,255,.35);font-size:24px}
  .mg-stack .nof .x{position:absolute;left:26px;top:26px;width:64px;height:64px}
  .mg-stack .nof .x::before{content:"";position:absolute;left:-4px;right:-4px;top:30px;height:4px;border-radius:3px;background:#FF7A7A;transform:rotate(-35deg)}
  .mg-stack .note{position:absolute;left:120px;top:812px;display:flex;align-items:center;gap:12px}.mg-stack .note .lb{font-size:14px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--mut2);margin-right:8px}`);
  MG.stack = {
    html: () => `<div class="hdr"><p class="ey"><i></i>Technologies</p><h2 class="hd" style="margin-top:16px">Built on <span class="g">web standards.</span></h2></div>
      <div class="grid">
        <div class="tile card"><span class="lg" style="background:linear-gradient(135deg,#F06A3C,#D2401B)">HTML</span><h4>HTML</h4><p>Every page and panel</p></div>
        <div class="tile card"><span class="lg" style="background:linear-gradient(135deg,#3D8BFF,#1A5FD0)">CSS</span><h4>CSS</h4><p>Layout, light &amp; dark theme</p></div>
        <div class="tile card"><span class="lg" style="background:linear-gradient(135deg,#F7D84A,#E0B31B);color:#2a2200">JS</span><h4>JavaScript</h4><p>Plain JavaScript, all the logic</p></div>
        <div class="tile card nof"><span class="lg">{ }</span><span class="x"></span><h4>No framework</h4><p>No React, no build step</p></div>
      </div>
      <div class="row2">
        <div class="tile card"><span class="lg" style="background:linear-gradient(135deg,#38C9C0,#16938C)">${ic("cube")}</span><h4>model-viewer</h4><p>Google's component for 3D tours and AR</p></div>
        <div class="tile card"><span class="lg" style="background:linear-gradient(135deg,#8B7BFF,#4B63F0)">${ic("lock")}</span><h4>Web Crypto API</h4><p>Hashes passwords with SHA-256</p></div>
        <div class="tile card"><span class="lg" style="background:linear-gradient(135deg,#7CCB6B,#3E8E3A)">${ic("map")}</span><h4>OpenStreetMap</h4><p>Map data for our SVG map of Daet</p></div>
      </div>
      <div class="note"><span class="lb">Behind the scenes</span><span class="pill">${ic("server")}Node.js server</span><span class="pill">${ic("spark")}Groq AI API</span><span class="pill">${ic("cloud")}Render hosting</span><span class="pill">${ic("test")}Playwright tests</span></div>`,
    render(el, lt, d) {
      const D = d.dur || 15000; fadeOut(el, lt, D);
      hdr(el, lt);
      const cues = [1300, 1900, 2500, 4300, 6300, 9200, 11600];
      qa(el, ".tile").forEach((t, i) => A.show(t, lt, cues[i], { ms: 850, dy: 40, scale: .05, blur: 6 }));
      A.show(q(el, ".note .lb"), lt, 12900, { ms: 600, dy: 10 });
      qa(el, ".note .pill").forEach((p, i) => A.show(p, lt, 13100 + i * 160, { ms: 600, dy: 12, scale: .12, e: "back" }));
      const x = q(el, ".nof .x"); const kx = A.p(lt, cues[3] + 500, 400, "out"); x.style.clipPath = `inset(0 ${(1 - kx) * 100}% 0 0)`;
    }
  };

  /* ======================= SYSTEM (16 s) ======================= */
  css(`.mg-system .hdr{position:absolute;left:120px;top:118px;width:1300px}
  .mg-system .bx{position:absolute;padding:24px}
  .mg-system .bx>h5{display:flex;align-items:center;gap:12px;font-size:15px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--mut)}
  .mg-system .bx>h5 svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2}
  .mg-system .it{position:absolute;left:24px;right:24px;padding:18px 20px;border-radius:16px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);display:flex;gap:18px;align-items:center}
  .mg-system .it h4{font-size:23px;font-weight:800;letter-spacing:-.01em}.mg-system .it p{font-size:16px;color:var(--mut);margin-top:4px}
  .mg-system .it .ico2{width:50px;height:50px;border-radius:14px}
  .mg-system .chips{display:flex;gap:8px;margin-top:10px}
  .mg-system .chips span{font-size:15px;font-weight:700;padding:7px 12px;border-radius:999px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);color:var(--mut)}
  .mg-system .chips span.on{background:rgba(63,208,138,.18);box-shadow:inset 0 0 0 1.5px rgba(63,208,138,.7);color:#fff}
  .mg-system svg.wires{position:absolute;inset:0;width:1920px;height:1080px;overflow:visible}
  .mg-system .wires path{fill:none;stroke:rgba(255,255,255,.22);stroke-width:2.5;stroke-dasharray:6 8}
  .mg-system .wires circle{fill:#FFC98B}
  .mg-system .wires .ai{fill:#B9AEFF}
  .mg-system .lab{position:absolute;font-size:14px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--amber2);white-space:nowrap}
  .mg-system .lab.ai{color:#C9C2FF}
  .mg-system .stay{position:absolute;left:120px;top:930px;font-size:18px;color:var(--mut);display:flex;align-items:center;gap:10px}
  .mg-system .stay svg{width:20px;height:20px;fill:none;stroke:#7FE0D4;stroke-width:2.2}`);
  MG.system = {
    html: () => `<div class="hdr"><p class="ey"><i></i>How the system works</p><h2 class="hd" style="margin-top:16px">Data stays <span class="g">in the browser.</span></h2></div>
      <svg class="wires"><path id="w1" d="M900,420 C840,420 820,402 760,402"/><path id="w2" d="M760,440 C830,440 840,470 900,470"/><path id="w3" d="M1050,560 L1050,660"/>
        ${Array.from({ length: 5 }, () => `<circle class="d1" r="6" opacity="0"/>`).join("")}${Array.from({ length: 4 }, () => `<circle class="d2 ai" r="6" opacity="0"/>`).join("")}${Array.from({ length: 4 }, () => `<circle class="d3 ai" r="6" opacity="0"/>`).join("")}</svg>
      <div class="bx card br" style="left:120px;top:296px;width:640px;height:610px"><h5>${ic("laptop")}Browser · the user's device</h5>
        <div class="it i1" style="top:76px"><span class="ico2">${ic("code")}</span><div><h4>Pages</h4><p>HTML, CSS and JavaScript</p></div></div>
        <div class="it i2" style="top:206px"><span class="ico2 gr">${ic("db")}</span><div><h4>localStorage</h4><div class="chips"><span>Accounts</span><span>Listings</span><span>Messages</span><span>Viewings</span></div></div></div>
        <div class="it i3" style="top:354px"><span class="ico2 tl">${ic("cube")}</span><div><h4>IndexedDB</h4><p>Uploaded 3D scans (.glb)</p></div></div>
        <div class="it i4" style="top:466px"><span class="ico2 am">${ic("spark")}</span><div><h4>Offline AI engine</h4><p>Built-in answers when the AI can't be reached</p></div></div></div>
      <div class="bx card sv" style="left:900px;top:340px;width:300px;height:220px"><h5>${ic("server")}Our server</h5><div style="margin-top:20px"><h4 style="font-size:30px;font-weight:800">server.js</h4><p style="font-size:17px;color:var(--mut);margin-top:6px">Node.js on Render</p></div></div>
      <div class="bx card gq" style="left:900px;top:660px;width:300px;height:190px"><h5>${ic("spark")}AI service</h5><div style="margin-top:20px"><h4 style="font-size:30px;font-weight:800">Groq</h4><p style="font-size:17px;color:var(--mut);margin-top:6px">GPT-OSS 120B</p></div></div>
      <span class="lab l1" style="left:776px;top:366px">Pages</span><span class="lab ai l2" style="left:770px;top:478px">AI only</span>
      <p class="stay">${ic("lock")}Only AI questions leave the browser. Everything else is saved on the device.</p>`,
    render(el, lt, d) {
      const D = d.dur || 16000; fadeOut(el, lt, D);
      hdr(el, lt);
      A.show(q(el, ".br"), lt, 700, { ms: 900, dy: 40, blur: 6 });
      A.show(q(el, ".sv"), lt, 1500, { ms: 900, dy: 40, blur: 6 });
      A.show(q(el, ".i1"), lt, 2300, { ms: 700, dy: 16 });
      const w = id => q(el, "#" + id);
      draw(w("w1"), lt, 2300); stream(w("w1"), qa(el, ".d1"), lt, 2500, 6200, { speed: 1100 });
      A.show(q(el, ".l1"), lt, 2600, { ms: 600, dy: 8 });
      A.show(q(el, ".i2"), lt, 4200, { ms: 700, dy: 16 });
      qa(el, ".i2 .chips span").forEach((c, i) => { const on = lt > 5000 + i * 650; c.classList.toggle("on", on); A.show(c, lt, 4500 + i * 120, { ms: 500, dy: 8 }); });
      A.show(q(el, ".i3"), lt, 8600, { ms: 700, dy: 16 });
      A.show(q(el, ".i4"), lt, 9600, { ms: 700, dy: 16 });
      A.show(q(el, ".gq"), lt, 10600, { ms: 900, dy: 40, blur: 6 });
      draw(w("w2"), lt, 10900); draw(w("w3"), lt, 11300);
      A.show(q(el, ".l2"), lt, 11000, { ms: 600, dy: 8 });
      stream(w("w2"), qa(el, ".d2"), lt, 11200, 15400, { speed: 1000 }); stream(w("w3"), qa(el, ".d3"), lt, 11800, 15400, { speed: 800 });
      A.show(q(el, ".stay"), lt, 12400, { ms: 700, dy: 12 });
    }
  };

  /* ======================= DEPLOY (14 s) ======================= */
  css(`.mg-deploy .hdr{position:absolute;left:120px;top:118px;width:1300px}
  .mg-deploy .nd{position:absolute;padding:22px 24px;display:flex;gap:18px;align-items:center}
  .mg-deploy .nd h4{font-size:25px;font-weight:800;letter-spacing:-.02em}.mg-deploy .nd p{font-size:16px;color:var(--mut);margin-top:4px}
  .mg-deploy .sec{position:absolute;left:120px;font-size:14px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;color:var(--mut2)}
  .mg-deploy svg.wires{position:absolute;inset:0;width:1920px;height:1080px;overflow:visible}
  .mg-deploy .wires path{fill:none;stroke:rgba(255,255,255,.22);stroke-width:2.5;stroke-dasharray:6 8}
  .mg-deploy .wires circle{fill:#C9C2FF}.mg-deploy .wires .g{fill:#7FE0D4}
  .mg-deploy .key{position:absolute;left:520px;top:520px;display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:12px;background:rgba(0,0,0,.35);box-shadow:inset 0 0 0 1px rgba(255,201,139,.45);font-family:var(--mono);font-size:15px;color:var(--amber2)}
  .mg-deploy .key svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2}
  .mg-deploy .nokey{position:absolute;left:120px;top:520px;display:flex;align-items:center;gap:10px;font-size:16px;font-weight:600;color:var(--mut)}
  .mg-deploy .nokey svg{width:18px;height:18px;fill:none;stroke:#FF7A7A;stroke-width:2.6}
  .mg-deploy .term{position:absolute;left:120px;top:690px;width:330px;height:150px;border-radius:16px;background:#0A1220;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12),0 30px 80px rgba(0,0,0,.35);padding:18px 20px;font-family:var(--mono);font-size:16px;line-height:1.7;color:#cfe0f5}
  .mg-deploy .term .pr{color:#7FE0D4}
  .mg-deploy .bar{margin-top:12px;height:8px;border-radius:8px;background:rgba(255,255,255,.1);overflow:hidden}.mg-deploy .bar em{display:block;height:100%;width:0;background:linear-gradient(90deg,#5AA9FF,#7FE0D4)}
  .mg-deploy .live{display:inline-flex;align-items:center;gap:8px;margin-top:10px;font-size:15px;font-weight:700;color:#7FE0D4}
  .mg-deploy .live i{width:10px;height:10px;border-radius:50%;background:#3FD08A;box-shadow:0 0 0 4px rgba(63,208,138,.25)}`);
  MG.deploy = {
    html: () => `<div class="hdr"><p class="ey"><i></i>Server &amp; deployment</p><h2 class="hd" style="margin-top:16px">A small server <span class="g">guards the key.</span></h2></div>
      <p class="sec s1" style="top:296px">AI requests</p><p class="sec s2" style="top:640px">Every push redeploys</p>
      <svg class="wires"><path id="a1" d="M400,410 L520,410"/><path id="a2" d="M880,410 L1000,410"/><path id="b1" d="M450,765 L520,765"/><path id="b2" d="M800,765 L880,765"/>
        ${Array.from({ length: 4 }, () => `<circle class="da" r="6" opacity="0"/>`).join("")}${Array.from({ length: 4 }, () => `<circle class="db" r="6" opacity="0"/>`).join("")}${Array.from({ length: 3 }, () => `<circle class="dc g" r="6" opacity="0"/>`).join("")}${Array.from({ length: 3 }, () => `<circle class="dd g" r="6" opacity="0"/>`).join("")}</svg>
      <div class="nd card n1" style="left:120px;top:340px;width:280px;height:140px"><span class="ico2">${ic("laptop")}</span><div><h4>Browser</h4><p>Asks UPA AI</p></div></div>
      <div class="nd card n2" style="left:520px;top:340px;width:360px;height:140px"><span class="ico2 gr">${ic("server")}</span><div><h4>server.js</h4><p>Node.js on Render</p></div></div>
      <div class="nd card n3" style="left:1000px;top:340px;width:300px;height:140px"><span class="ico2 ai">${ic("spark")}</span><div><h4>Groq</h4><p>Free open models</p></div></div>
      <div class="key">${ic("lock")}GROQ_API_KEY = ••••••••••••</div>
      <div class="nokey">${ic("x", 2.6)}No key in the website files</div>
      <div class="term"><div><span class="pr">$</span> git add .</div><div><span class="pr">$</span> git commit -m "Update"</div><div><span class="pr">$</span> git push</div></div>
      <div class="nd card n4" style="left:520px;top:690px;width:280px;height:150px"><span class="ico2" style="background:linear-gradient(135deg,#3a4250,#1f242d)">${ic("git")}</span><div><h4>GitHub</h4><p>Code repository</p></div></div>
      <div class="nd card n5" style="left:880px;top:690px;width:420px;height:150px"><span class="ico2 tl">${ic("cloud")}</span><div style="flex:1"><h4>Render</h4><p>Builds &amp; deploys</p><div class="bar"><em></em></div><span class="live"><i></i>upa-daet.onrender.com</span></div></div>`,
    render(el, lt, d) {
      const D = d.dur || 14000; fadeOut(el, lt, D);
      hdr(el, lt);
      A.show(q(el, ".s1"), lt, 500, { ms: 600, dy: 10 });
      [".n1", ".n2", ".n3"].forEach((s, i) => A.show(q(el, s), lt, [700, 1200, 3000][i], { ms: 850, dy: 34, blur: 6 }));
      const w = id => q(el, "#" + id);
      draw(w("a1"), lt, 2400); draw(w("a2"), lt, 3200);
      stream(w("a1"), qa(el, ".da"), lt, 2600, 9000, { speed: 900 }); stream(w("a2"), qa(el, ".db"), lt, 3400, 9000, { speed: 900 });
      A.show(q(el, ".key"), lt, 5200, { ms: 700, dy: 12, scale: .1, e: "back" });
      A.show(q(el, ".nokey"), lt, 6200, { ms: 700, dy: 12 });
      A.show(q(el, ".s2"), lt, 8600, { ms: 600, dy: 10 });
      A.show(q(el, ".term"), lt, 8800, { ms: 800, dy: 30, blur: 6 });
      qa(el, ".term div").forEach((l, i) => { l.style.opacity = lt > 9200 + i * 380 ? 1 : 0; });
      A.show(q(el, ".n4"), lt, 9600, { ms: 800, dy: 30, blur: 6 }); draw(w("b1"), lt, 10200, 500);
      stream(w("b1"), qa(el, ".dc"), lt, 10300, 13600, { speed: 700 });
      A.show(q(el, ".n5"), lt, 10500, { ms: 800, dy: 30, blur: 6 }); draw(w("b2"), lt, 10900, 500);
      stream(w("b2"), qa(el, ".dd"), lt, 11000, 13600, { speed: 700 });
      q(el, ".bar em").style.width = (A.p(lt, 11200, 1700, "inOut") * 100) + "%";
      A.show(q(el, ".live"), lt, 12800, { ms: 500, dy: 8, scale: .2, e: "back" });
    }
  };

  /* ======================= AI FLOW (19 s) ======================= */
  css(`.mg-aiflow .hdr{position:absolute;left:120px;top:118px;width:1300px}
  .mg-aiflow .nd{position:absolute;padding:22px 24px}
  .mg-aiflow .nd h4{font-size:24px;font-weight:800;letter-spacing:-.02em}.mg-aiflow .nd p{font-size:16px;color:var(--mut);margin-top:4px}
  .mg-aiflow .bub{margin-top:14px;padding:12px 16px;border-radius:16px 16px 4px 16px;background:#2F7DE1;font-size:19px;font-weight:600;display:inline-block}
  .mg-aiflow .js{margin-top:12px;font-family:var(--mono);font-size:14px;color:#9FC6FF;padding:8px 12px;border-radius:10px;background:rgba(0,0,0,.3);display:inline-block}
  .mg-aiflow .grp{position:absolute;left:960px;top:286px;width:430px;height:440px;border-radius:24px;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.14);background:rgba(255,255,255,.02)}
  .mg-aiflow .grp>h5{position:absolute;left:24px;top:18px;display:flex;align-items:center;gap:10px;font-size:14px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--mut)}
  .mg-aiflow .grp>h5 svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2}
  .mg-aiflow .md{position:absolute;left:20px;right:20px;height:104px;padding:16px 18px;border-radius:16px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12);display:flex;align-items:center;gap:16px}
  .mg-aiflow .md .n{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:16px;background:rgba(255,255,255,.1);flex:none}
  .mg-aiflow .md h6{font-size:21px;font-weight:800;letter-spacing:-.01em}.mg-aiflow .md small{display:block;font-size:14.5px;color:var(--mut);margin-top:3px}
  .mg-aiflow .md .st{position:absolute;right:16px;top:50%;margin-top:-14px;font-size:12.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;padding:6px 10px;border-radius:999px;opacity:0;white-space:nowrap}
  .mg-aiflow .md.ok{background:rgba(63,208,138,.12);box-shadow:inset 0 0 0 1.5px rgba(63,208,138,.75)}
  .mg-aiflow .md.ok .n{background:#1E9A5A}
  .mg-aiflow .md.lim{background:rgba(244,162,89,.08);box-shadow:inset 0 0 0 1.5px rgba(244,162,89,.6)}
  .mg-aiflow .st.g{background:rgba(63,208,138,.2);color:#7FE9B0}.mg-aiflow .st.a{background:rgba(244,162,89,.2);color:var(--amber2)}
  .mg-aiflow .down{position:absolute;inset:0;border-radius:24px;background:rgb(12,20,34);display:flex;align-items:center;justify-content:center;gap:12px;font-size:20px;font-weight:700;color:#FF9A9A;opacity:0}
  .mg-aiflow .down svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:2}
  .mg-aiflow .off{position:absolute;left:120px;top:760px;width:760px;height:120px;padding:20px 24px;display:flex;gap:18px;align-items:center}
  .mg-aiflow .off.ok{box-shadow:inset 0 0 0 1.5px rgba(63,208,138,.75),0 30px 80px rgba(0,0,0,.35)}
  .mg-aiflow svg.wires{position:absolute;inset:0;width:1920px;height:1080px;overflow:visible}
  .mg-aiflow .wires path{fill:none;stroke:rgba(255,255,255,.2);stroke-width:2.5;stroke-dasharray:6 8}
  .mg-aiflow .wires circle{fill:#C9C2FF}.mg-aiflow .wires circle.g{fill:#7FE9B0}`);
  MG.aiflow = {
    html: () => `<div class="hdr"><p class="ey"><i></i>Under the hood</p><h2 class="hd" style="margin-top:16px">How <span class="g">UPA AI</span> answers.</h2></div>
      <svg class="wires"><path id="f1" d="M520,420 L600,420"/><path id="f2" d="M860,420 C910,420 920,385 980,385"/><path id="f3" d="M860,430 C920,430 920,505 980,505"/><path id="f4" d="M320,570 L320,760"/>
        ${["c1", "c2", "c3", "c4"].map(c => Array.from({ length: 4 }, () => `<circle class="${c}" r="6" opacity="0"/>`).join("")).join("")}${Array.from({ length: 4 }, () => `<circle class="c5 g" r="6" opacity="0"/>`).join("")}</svg>
      <div class="nd card rq" style="left:120px;top:300px;width:400px;height:270px"><h4>The renter's message</h4><span class="bub">malapit sa UNC, may aircon, below 5k</span><p style="margin-top:18px">plus the current listings</p><span class="js">[{ id: 9, price: 6500, … }] × 23</span></div>
      <div class="nd card sv" style="left:600px;top:350px;width:260px;height:150px"><h4>server.js</h4><p>/api/ai/chat</p><p style="font-size:14px;margin-top:10px;color:var(--mut2)">adds the secret key</p></div>
      <div class="grp"><h5>${ic("cloud")}Groq · free models</h5>
        <div class="md m1" style="top:62px"><span class="n">1</span><div><h6>GPT-OSS 120B</h6><small>Main model</small></div><span class="st g s1">Answering</span><span class="st a s1b">Limit reached</span></div>
        <div class="md m2" style="top:182px"><span class="n">2</span><div><h6>Qwen</h6><small>Next in line</small></div><span class="st g s2">Answering</span></div>
        <div class="md m3" style="top:302px"><span class="n">3</span><div><h6>GPT-OSS 20B</h6><small>Last backup</small></div></div>
        <div class="down">${ic("wifi")}Can't be reached</div></div>
      <div class="nd card off"><span class="ico2 am">${ic("bolt")}</span><div><h4>Built-in offline engine</h4><p>Runs in the browser, reads the same listings. The site keeps working.</p></div><span class="st g s3" style="margin-left:auto;font-size:12.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;padding:6px 10px;border-radius:999px;opacity:0;background:rgba(63,208,138,.2);color:#7FE9B0;white-space:nowrap">Answering</span></div>`,
    render(el, lt, d) {
      const D = d.dur || 19000; fadeOut(el, lt, D);
      hdr(el, lt);
      const w = id => q(el, "#" + id);
      A.show(q(el, ".rq"), lt, 600, { ms: 900, dy: 40, blur: 6 });
      A.show(q(el, ".sv"), lt, 2200, { ms: 900, dy: 30, blur: 6 }); draw(w("f1"), lt, 2400, 500);
      A.show(q(el, ".grp"), lt, 3600, { ms: 900, dy: 30, blur: 6 });
      qa(el, ".md").forEach((m, i) => A.show(m, lt, 3900 + i * 160, { ms: 700, dy: 16 }));
      draw(w("f2"), lt, 4300, 600);
      const P2 = 9200, P3 = 13300;
      stream(w("f1"), qa(el, ".c1"), lt, 2600, P3, { speed: 800 });
      stream(w("f2"), qa(el, ".c2"), lt, 4500, P2 + 300, { speed: 900 });
      const m1 = q(el, ".m1"), m2 = q(el, ".m2");
      m1.classList.toggle("ok", lt > 5200 && lt < P2); m1.classList.toggle("lim", lt >= P2);
      q(el, ".s1").style.opacity = lt > 5200 && lt < P2 ? 1 : 0; q(el, ".s1b").style.opacity = A.p(lt, P2, 300);
      draw(w("f3"), lt, P2 + 300, 600); stream(w("f3"), qa(el, ".c3"), lt, P2 + 500, P3, { speed: 900 });
      m2.classList.toggle("ok", lt > P2 + 1100 && lt < P3); q(el, ".s2").style.opacity = lt > P2 + 1100 && lt < P3 ? 1 : 0;
      const dn = q(el, ".down"); dn.style.opacity = A.p(lt, P3, 500);
      const off = q(el, ".off"); A.show(off, lt, 11800, { ms: 800, dy: 30, blur: 6 });
      draw(w("f4"), lt, P3 + 400, 500); stream(w("f4"), qa(el, ".c5"), lt, P3 + 600, D - 400, { speed: 800 });
      off.classList.toggle("ok", lt > P3 + 1300); q(el, ".s3").style.opacity = A.p(lt, P3 + 1300, 300);
    }
  };

  /* ======================= TESTING (12 s) ======================= */
  css(`.mg-testing .hdr{position:absolute;left:120px;top:118px;width:1300px}
  .mg-testing .term{position:absolute;left:120px;top:296px;width:700px;height:610px;border-radius:20px;background:#0A1220;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12),0 30px 80px rgba(0,0,0,.4);overflow:hidden}
  .mg-testing .term .tb{height:42px;display:flex;align-items:center;gap:8px;padding:0 16px;background:rgba(255,255,255,.05);font-family:var(--mono);font-size:13px;color:var(--mut2)}
  .mg-testing .term .tb i{width:11px;height:11px;border-radius:50%;background:#E5655B}.mg-testing .term .tb i:nth-child(2){background:#EDB740}.mg-testing .term .tb i:nth-child(3){background:#5DBB4F}
  .mg-testing .term .tb span{margin-left:10px}
  .mg-testing .lines{padding:16px 22px;font-family:var(--mono);font-size:15.5px;line-height:1.82;color:#cfe0f5}
  .mg-testing .lines .ok{color:#3FD08A;margin-right:10px}
  .mg-testing .lines .pr{color:#7FE0D4}
  .mg-testing .lines .ms{color:var(--mut2);margin-left:8px}
  .mg-testing .sum{color:#3FD08A;font-weight:700}
  .mg-testing .rc{position:absolute;left:870px;top:296px;width:520px}
  .mg-testing .rc h5{font-size:15px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--mut)}
  .mg-testing .sizes{margin-top:16px;display:flex;flex-direction:column;gap:9px}
  .mg-testing .sz{display:flex;align-items:center;gap:12px;font-family:var(--mono);font-size:14px;color:var(--mut)}
  .mg-testing .sz em{display:block;height:20px;border-radius:6px;background:linear-gradient(90deg,#2F7DE1,#5AA9FF);transform-origin:0 50%}
  .mg-testing .sz b{min-width:58px;color:#fff;font-weight:700}
  .mg-testing .th{margin-top:30px;display:flex;gap:14px}
  .mg-testing .th div{width:200px;height:96px;border-radius:16px;padding:14px;display:flex;flex-direction:column;justify-content:space-between;font-weight:800;font-size:17px}
  .mg-testing .th .lt{background:#F7F3EC;color:#12233A}.mg-testing .th .dk{background:#0E1726;color:#fff;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16)}
  .mg-testing .th svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:2}
  .mg-testing .pass{position:absolute;left:870px;top:770px;display:flex;align-items:center;gap:18px;padding:18px 26px 18px 18px;border-radius:20px;background:rgba(63,208,138,.12);box-shadow:inset 0 0 0 1.5px rgba(63,208,138,.7)}
  .mg-testing .pass .ico2{width:60px;height:60px}
  .mg-testing .pass h4{font-size:30px;font-weight:800;letter-spacing:-.02em}.mg-testing .pass p{font-size:16px;color:var(--mut);margin-top:3px}`);
  const TESTS = ["Filters and address", "AI search, online and offline", "Barangay picker", "Listing details and link", "Booking a viewing", "Messaging the owner", "Sign-up, verify, sign-in", "Landlord add, edit, delete", "AI listing writer", "UPA AI assistant", "Model limit fallback (429)", "3D tour viewer", "3D scan upload", "Responsive and dark mode", "Server security"];
  MG.testing = {
    html: () => `<div class="hdr"><p class="ey"><i></i>System testing</p><h2 class="hd" style="margin-top:16px">Tested like <span class="g">a real user.</span></h2></div>
      <div class="term"><div class="tb"><i></i><i></i><i></i><span>Playwright · Chromium</span></div><div class="lines"><div><span class="pr">$</span> npx playwright test</div>
      ${TESTS.map((t, i) => `<div class="tl"><span class="ok">✓</span>${t}</div>`).join("")}
      <div class="sum">All feature tests passed</div></div></div>
      <div class="rc"><h5>7 screen widths</h5><div class="sizes">${[320, 375, 414, 768, 1024, 1366, 1920].map(w => `<div class="sz"><b>${w}</b><em style="width:${Math.round(w / 1920 * 420)}px"></em></div>`).join("")}</div>
        <div class="th"><div class="lt">${ic("eye")}Light mode</div><div class="dk">${ic("moon")}Dark mode</div></div></div>
      <div class="pass"><span class="ico2 gr">${ic("check", 2.6)}</span><div><h4>All passed</h4><p>No console errors, no sideways scrolling</p></div></div>`,
    render(el, lt, d) {
      const D = d.dur || 12000; fadeOut(el, lt, D);
      hdr(el, lt);
      A.show(q(el, ".term"), lt, 500, { ms: 900, dy: 40, blur: 6 });
      const tl = qa(el, ".tl"); tl.forEach((l, i) => { l.style.opacity = lt > 1300 + i * 420 ? 1 : 0; });
      q(el, ".sum").style.opacity = lt > 1300 + tl.length * 420 + 200 ? 1 : 0;
      A.show(q(el, ".rc h5"), lt, 3300, { ms: 600, dy: 10 });
      qa(el, ".sz").forEach((s, i) => { A.show(s, lt, 3500 + i * 160, { ms: 500, dy: 8 }); q(s, "em").style.transform = `scaleX(${A.p(lt, 3600 + i * 160, 700, "expo")})`; });
      qa(el, ".th div").forEach((t, i) => A.show(t, lt, 6900 + i * 400, { ms: 700, dy: 20, scale: .08, e: "back" }));
      A.show(q(el, ".pass"), lt, 8600, { ms: 800, dy: 20, scale: .1, e: "back" });
    }
  };


  /* ======================= DEVICES (responsive, ~9 s): live site in a tablet and a phone ======================= */
  css(`.mg-devices .l{position:absolute;left:120px;top:250px;width:470px}
  .mg-devices .hd{font-size:64px}
  .mg-devices .chips{margin-top:30px;display:flex;flex-wrap:wrap;gap:10px}
  .mg-devices .tab{left:600px;top:150px;width:516px;height:732px;border-radius:34px;padding:14px}
  .mg-devices .tab .scr{border-radius:22px}
  .mg-devices .phn{left:1030px;top:262px;width:336px;height:712px;border-radius:46px;padding:11px}
  .mg-devices .scr iframe{position:absolute;left:0;top:0;border:0;background:#0E1726}`);
  MG.devices = {
    html: () => `<div class="l"><p class="ey"><i></i>Responsive · Dark mode</p><h2 class="hd" style="margin-top:16px">Every screen, <span class="g">light or dark.</span></h2>
      <div class="chips"><span class="pill">${ic("phone")}320 px phones</span><span class="pill">${ic("laptop")}1920 px desktops</span><span class="pill">${ic("moon")}Dark theme</span></div></div>
      <div class="dev tab abs"><div class="scr"><iframe class="fa" src="/rent.html" style="width:820px;height:1167px;transform:scale(.6)"></iframe></div></div>
      <div class="dev phn abs"><div class="notch" style="width:96px;height:26px;top:20px"></div><div class="scr"><iframe class="fb" src="/index.html" style="width:390px;height:844px;transform:scale(.805)"></iframe></div></div>`,
    busy: el => [...el.querySelectorAll("iframe")].some(f => { try { const d = f.contentDocument; return !d || d.readyState !== "complete" || !f.contentWindow.__vt || d.location.href === "about:blank" || f.contentWindow.__vt.pending() > 0; } catch (e) { return true; } }),
    render(el, lt, d) {
      const D = d.dur || 9000; fadeOut(el, lt, D, 500);
      A.show(q(el, ".ey"), lt, 0, { ms: 700, dy: 14 }); A.rise(q(el, "h2"), lt, 100, { ms: 900, dy: 40 });
      qa(el, ".chips .pill").forEach((p, i) => A.show(p, lt, 900 + i * 200, { ms: 700, dy: 14, scale: .12, e: "back" }));
      const t = q(el, ".tab"), kt = A.p(lt, 200, 1200, "expo"); t.style.opacity = kt; t.style.transform = `translateY(${(1 - kt) * 80}px) rotate(${(1 - kt) * -3}deg)`;
      const p = q(el, ".phn"), kp = A.p(lt, 550, 1200, "expo"); p.style.opacity = kp; p.style.transform = `translateY(${(1 - kp) * 90}px) rotate(${(1 - kp) * 4}deg)`;
      // the pages scroll by themselves, like someone reading
      try { const w = q(el, ".fb").contentWindow; w.scrollTo(0, 1400 * A.p(lt, 1800, D - 2600, "inOut")); } catch (e) {}
      try { const w = q(el, ".fa").contentWindow; w.scrollTo(0, 700 * A.p(lt, 2600, D - 3400, "inOut")); } catch (e) {}
    }
  };
  /* ======================= OUTRO (12 s) ======================= */
  css(`.mg-outro .c{position:absolute;left:120px;width:1280px;top:210px;display:flex;flex-direction:column;align-items:center;text-align:center}
  .mg-outro svg.pin{width:96px;height:120px;overflow:visible}.mg-outro .pp{fill:#185FA5;stroke:#8CC4FF;stroke-width:1.6}.mg-outro .ph{fill:#fff}
  .mg-outro h1{margin-top:14px;font-size:132px;font-weight:800;letter-spacing:-.05em;line-height:1}
  .mg-outro .tg{margin-top:10px;font-size:32px;font-weight:600;color:rgba(255,255,255,.85)}
  .mg-outro .kw{margin-top:34px;display:flex;gap:30px;font-size:30px;font-weight:800}
  .mg-outro .kw span:nth-child(1){color:#9CCBFF}.mg-outro .kw span:nth-child(2){color:#C9C2FF}.mg-outro .kw span:nth-child(3){color:#7FE0D4}.mg-outro .kw span:nth-child(4){color:var(--amber2)}
  .mg-outro .url{margin-top:40px}
  .mg-outro .ty{margin-top:56px;font-size:58px;font-weight:800;letter-spacing:-.03em}
  .mg-outro .by{margin-top:14px;font-size:20px;color:var(--mut);font-weight:500}
  .mg-outro .by b{color:#fff;font-weight:700}`);
  MG.outro = {
    html: d => `<div class="c"><svg class="pin" viewBox="0 0 64 80">${PIN}</svg><h1>UPA</h1><p class="tg">Rent a Property in Daet</p>
      <p class="kw"><span>Search.</span><span>Ask.</span><span>Tour.</span><span>Rent.</span></p>
      <span class="pill url">${ic("globe")}upa-daet.onrender.com</span>
      <p class="ty"><span class="g keep" style="background:linear-gradient(95deg,#A7D2FF 0%,#fff 48%,var(--amber2) 100%);-webkit-background-clip:text;background-clip:text;color:transparent">Thank you!</span></p>
      <p class="by"><b>${(d.people || []).map(p => p.name).join("</b> · <b>")}</b><br>IT2A · College of Computing and Multimedia Studies · University of Camarines Norte</p></div>`,
    render(el, lt, d) {
      const D = d.dur || 12000;
      const pp = q(el, ".pp"), L = pp.getTotalLength();
      pp.style.strokeDasharray = L; pp.style.strokeDashoffset = L * (1 - A.p(lt, 100, 1100, "inOut"));
      pp.style.fillOpacity = A.p(lt, 600, 600); q(el, ".ph").style.opacity = A.p(lt, 850, 500);
      A.rise(q(el, "h1"), lt, 600, { ms: 900, dy: 46, blur: 12 });
      A.show(q(el, ".tg"), lt, 1000, { ms: 800, dy: 18 });
      qa(el, ".kw span").forEach((s, i) => A.show(s, lt, 2000 + i * 420, { ms: 700, dy: 20, scale: .2, e: "back" }));
      A.show(q(el, ".url"), lt, 4200, { ms: 700, dy: 14 });
      A.show(q(el, ".ty"), lt, 6400, { ms: 900, dy: 30, blur: 10 });
      A.show(q(el, ".by"), lt, 7000, { ms: 800, dy: 14 });
    }
  };
})();
