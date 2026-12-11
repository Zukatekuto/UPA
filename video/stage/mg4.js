/* Motion graphics, remake: technical explanation, UPA AI under the hood, testing, outro.
   Large type that fills the stage. The rail is hidden; keep clear of the face-cam corner (x > 1450 and y > 630). */
(() => {
  const MG = window.STAGE.mg, ic = MG.ic, { draw, write, fadeOut, PIN } = MG.x;
  const q = (el, s) => el.querySelector(s), qa = (el, s) => [...el.querySelectorAll(s)];
  const sty = document.createElement("style"); document.head.appendChild(sty);
  const css = s => { sty.textContent += s; };
  /* dots travelling along an svg path */
  function stream(path, dots, lt, t0, t1, { speed = 1300 } = {}) {
    const L = path.getTotalLength(), on = lt >= t0 && lt <= t1;
    dots.forEach((d, i) => {
      if (!on) { d.setAttribute("opacity", 0); return; }
      const u = ((lt - t0) / speed - i / dots.length) % 1; if (u < 0) { d.setAttribute("opacity", 0); return; }
      const pt = path.getPointAtLength(u * L); d.setAttribute("cx", pt.x); d.setAttribute("cy", pt.y);
      d.setAttribute("opacity", Math.max(0, Math.min(1, (lt - t0) / 300, (t1 - lt) / 300)) * Math.sin(Math.PI * u) ** 0.5);
    });
  }
  const TX = ":is(.mg-xconvert,.mg-xconvert2,.mg-xstack,.mg-xsystem,.mg-xdeploy,.mg-xaiflow,.mg-xtesting,.mg-xoutro)";
  const dots = (n, cls = "") => Array.from({ length: n }, () => `<circle class="dot ${cls}" r="7" opacity="0"/>`).join("");

  css(`${TX} .hd1{position:absolute;left:120px;top:110px;width:1700px}
  ${TX} .bx{position:absolute;border-radius:22px;background:linear-gradient(180deg,rgba(255,255,255,.09),rgba(255,255,255,.035));box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.14),0 30px 80px rgba(0,0,0,.35)}
  ${TX} .tagA,${TX} .tagW{display:inline-block;font-size:16px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;padding:5px 10px;border-radius:8px}
  ${TX} .tagA{color:#8EF0B4;background:rgba(61,220,132,.14);box-shadow:inset 0 0 0 1px rgba(61,220,132,.4)}
  ${TX} .tagW{color:#A7D2FF;background:rgba(47,125,225,.18);box-shadow:inset 0 0 0 1px rgba(140,196,255,.45)}
  ${TX} svg.wire{position:absolute;left:0;top:0;width:1920px;height:1080px;overflow:visible}
  ${TX} svg.wire path{fill:none;stroke:rgba(255,255,255,.28);stroke-width:4;stroke-linecap:round}
  ${TX} svg.wire .dot{fill:#FFC98B}${TX} svg.wire .dot.b{fill:#8CC4FF}
  ${TX} .arr{position:absolute;height:6px;border-radius:3px;background:linear-gradient(90deg,rgba(255,255,255,.2),var(--amber2));transform-origin:0 50%}
  ${TX} .arr::after{content:"";position:absolute;right:-4px;top:-8px;border-left:16px solid var(--amber2);border-top:11px solid transparent;border-bottom:11px solid transparent}`);

  /* ======================= CONVERT (Android -> web) ======================= */
  css(`.mg-xconvert .phn{top:270px;width:176px;height:382px}
  .mg-xconvert .cnt{position:absolute;left:806px;top:300px;width:250px;text-align:center}
  .mg-xconvert .cnt b{display:block;font-size:170px;line-height:.9;font-weight:800;letter-spacing:-.06em}
  .mg-xconvert .cnt span{display:block;margin-top:8px;font-size:28px;font-weight:700;color:rgba(255,255,255,.8)}
  .mg-xconvert .cnt .hn{position:static;display:block;margin-top:6px;font-size:40px}
  .mg-xconvert .web{left:1092px;top:250px;width:566px}
  .mg-xconvert .rw{position:absolute;left:120px;width:1320px;height:86px}
  .mg-xconvert .rw .bx{top:0;height:86px;display:flex;align-items:center;gap:18px;padding:0 26px;font-size:36px;font-weight:800;letter-spacing:-.02em}
  .mg-xconvert .rw .a{left:0;width:624px}.mg-xconvert .rw .w{left:748px;width:572px;background:linear-gradient(180deg,rgba(47,125,225,.22),rgba(47,125,225,.08));box-shadow:inset 0 0 0 1.5px rgba(140,196,255,.4)}
  .mg-xconvert .rw .arr{left:646px;top:40px;width:80px}`);
  const MAP = [["Activities + XML layouts", "HTML pages + CSS"], ["Bottom navigation", "Top menu"], ["Kotlin code", "JavaScript"]];
  MG.xconvert = {
    html: d => `<h2 class="xh hd1">From Android app <span class="g">to website.</span></h2>
      ${["splash.png", "signin.png", "browse.jpg", "detail.png", "schedule.png"].map((s, i) => `<div class="phn p${i}" style="left:${120 + i * 128}px;z-index:${5 - Math.abs(i - 2)}"><img src="/assets/android/${s}"></div>`).join("")}
      <div class="cnt"><b>0</b><span>screens</span><span class="hn">each one mapped</span></div>
      <div class="shot web"><div class="bb"><i></i><i></i><i></i></div><img src="/assets/shots/rent.jpg"></div>
      ${MAP.map(([a, w], i) => `<div class="rw r${i}" style="top:${720 + i * 100}px"><div class="bx a"><span class="tagA">Android</span>${a}</div><span class="arr"></span><div class="bx w"><span class="tagW">Web</span>${w}</div></div>`).join("")}`,
    render(el, lt, d) {
      const D = d.dur, o = d.off || 0, c = t => t - o;   // cues are written against the beat; the scene starts `off` ms in
      fadeOut(el, lt, D, 500);
      A.rise(q(el, ".hd1"), lt, 100, { ms: 900, dy: 40, stagger: 60 });
      qa(el, ".phn").forEach((p, i) => { const k = A.p(lt, c(3200) + i * 160, 1000, "expo"); p.style.opacity = k; p.style.transform = `translateY(${(1 - k) * 80}px) rotate(${(i - 2) * 3 * k}deg)`; });
      const cnt = q(el, ".cnt"); A.show(cnt, lt, c(6400), { ms: 700, dy: 20 });
      q(cnt, "b").textContent = Math.round(21 * A.p(lt, c(6600), 2600, "inOut"));
      write(q(cnt, ".hn"), lt, c(9600), 800);
      const web = q(el, ".web"), kw = A.p(lt, c(9200), 1200, "expo");
      web.style.opacity = kw; web.style.transform = `translateX(${(1 - kw) * 140}px) perspective(1600px) rotateY(${-6 * (1 - kw) - 3}deg)`;
      [12000, 14600, 17200].forEach((t, i) => {
        const r = q(el, ".r" + i);
        A.show(q(r, ".a"), lt, c(t), { ms: 700, dx: -40, dy: 0 });
        const ka = A.p(lt, c(t) + 350, 500, "out"); q(r, ".arr").style.transform = `scaleX(${ka})`; q(r, ".arr").style.opacity = ka;
        A.show(q(r, ".w"), lt, c(t) + 650, { ms: 700, dx: 40, dy: 0 });
      });
    }
  };

  /* ======================= CONVERT 2: Android-only parts rebuilt ======================= */
  css(`.mg-xconvert2 .data{position:absolute;left:120px;top:262px;width:1680px;height:110px}
  .mg-xconvert2 .data .bx{top:0;height:110px;display:flex;flex-direction:column;justify-content:center;gap:8px;padding:0 28px;font-size:40px;font-weight:800;letter-spacing:-.02em}
  .mg-xconvert2 .data .a{left:0;width:640px}.mg-xconvert2 .data .w{left:800px;width:880px;background:linear-gradient(180deg,rgba(47,125,225,.22),rgba(47,125,225,.08));box-shadow:inset 0 0 0 1.5px rgba(140,196,255,.4)}
  .mg-xconvert2 .data .tagA,.mg-xconvert2 .data .tagW{align-self:flex-start}
  .mg-xconvert2 .data .arr{left:668px;top:52px;width:104px}
  .mg-xconvert2 .pair{position:absolute;top:404px;width:700px;height:620px}
  .mg-xconvert2 .pair .phn{left:0;top:0;width:250px;height:540px}
  .mg-xconvert2 .pair .arr{left:268px;top:262px;width:70px}
  .mg-xconvert2 .pair .wb{position:absolute;left:358px;top:20px;width:320px;height:500px;border-radius:18px;overflow:hidden;background:#fff;box-shadow:0 0 0 1px rgba(255,255,255,.14),0 30px 80px rgba(0,0,0,.5)}
  .mg-xconvert2 .pair .wb img{width:100%;height:100%;object-fit:cover}
  .mg-xconvert2 .pair .lab{position:absolute;left:0;top:560px;width:700px;font-size:32px;font-weight:700;color:rgba(255,255,255,.85)}
  .mg-xconvert2 .pair .lab b{color:#fff}`);
  MG.xconvert2 = {
    html: () => `<h2 class="xh hd1">Android-only parts, <span class="g">rebuilt for the web.</span></h2>
      <div class="data"><div class="bx a"><span class="tagA">Android</span>SharedPreferences</div><span class="arr"></span><div class="bx w"><span class="tagW">Web</span>localStorage + IndexedDB</div></div>
      <div class="pair q0" style="left:120px"><div class="phn"><img src="/assets/android/date.png"></div><span class="arr"></span><div class="wb"><img src="/assets/shots/calendar.jpg"></div><p class="lab">Android date picker → <b>our calendar</b></p></div>
      <div class="pair q1" style="left:828px"><div class="phn"><img src="/assets/android/map.jpg"></div><span class="arr"></span><div class="wb"><img src="/assets/shots/webmap.jpg"></div><p class="lab">osmdroid map → <b>our own map</b></p></div>`,
    render(el, lt, d) {
      const D = d.dur; fadeOut(el, lt, D, 500);
      A.rise(q(el, ".hd1"), lt, 100, { ms: 900, dy: 40, stagger: 60 });
      const dt = q(el, ".data");
      A.show(q(dt, ".a"), lt, 500, { ms: 700, dx: -40, dy: 0 });
      const ka = A.p(lt, 1600, 500); q(dt, ".arr").style.transform = `scaleX(${ka})`; q(dt, ".arr").style.opacity = ka;
      A.show(q(dt, ".w"), lt, 1900, { ms: 700, dx: 40, dy: 0 });
      [[".q0", 5200], [".q1", 8400]].forEach(([s, t]) => {
        const p = q(el, s);
        A.show(q(p, ".phn"), lt, t, { ms: 800, dy: 50 });
        const k = A.p(lt, t + 600, 500); q(p, ".arr").style.transform = `scaleX(${k})`; q(p, ".arr").style.opacity = k;
        A.show(q(p, ".wb"), lt, t + 900, { ms: 800, dy: 0, dx: 40, blur: 6 });
        A.show(q(p, ".lab"), lt, t + 1100, { ms: 700, dy: 12 });
      });
    }
  };

  /* ======================= STACK ======================= */
  css(`.mg-xstack .big{position:absolute;top:262px;width:410px;height:200px;padding:26px 30px;overflow:hidden}
  .mg-xstack .big::before{content:"";position:absolute;left:0;right:0;top:0;height:8px}
  .mg-xstack .big b{display:block;font-size:72px;font-weight:800;letter-spacing:-.04em;line-height:1}
  .mg-xstack .big span{display:block;margin-top:14px;font-size:25px;font-weight:600;color:rgba(255,255,255,.72)}
  .mg-xstack .b0::before{background:#E96A3C}.mg-xstack .b1::before{background:#3E8BEF}.mg-xstack .b2::before{background:#F2C94C}
  .mg-xstack .nofw{position:absolute;left:1450px;top:300px;font-size:50px;transform:rotate(-4deg)}
  .mg-xstack .nofw2{position:absolute;left:1470px;top:368px;font-size:40px;transform:rotate(-4deg)}
  .mg-xstack .lib{position:absolute;width:650px;height:200px;padding:30px 34px;display:flex;gap:26px;align-items:center}
  .mg-xstack .lib .ico2{width:84px;height:84px;border-radius:22px;flex:none}.mg-xstack .lib .ico2 svg{width:42px;height:42px}
  .mg-xstack .lib b{display:block;font-size:46px;font-weight:800;letter-spacing:-.03em;line-height:1}
  .mg-xstack .lib span{display:block;margin-top:10px;font-size:28px;font-weight:600;color:rgba(255,255,255,.78)}`);
  MG.xstack = {
    html: () => `<h2 class="xh hd1">Plain web tech. <span class="g">No framework.</span></h2>
      ${[["HTML", "every page and panel"], ["CSS", "layout, light and dark"], ["JavaScript", "all the app logic"]].map(([a, b], i) => `<div class="bx big b${i}" style="left:${120 + i * 445}px"><b>${a}</b><span>${b}</span></div>`).join("")}
      <span class="hn nofw">no React,</span><span class="hn nofw2">no build step</span>
      ${[["tl", "cube", "Three.js", "walk-inside 3D tours"], ["", "phone", "model-viewer", "AR on phones"], ["ai", "lock", "Web Crypto API", "password hashing"], ["gr", "map", "OpenStreetMap", "our map of Daet"]].map(([c, i, a, b], j) => `<div class="bx lib l${j}" style="left:${120 + (j % 2) * 680}px;top:${510 + Math.floor(j / 2) * 240}px"><span class="ico2 ${c}">${ic(i)}</span><div><b>${a}</b><span>${b}</span></div></div>`).join("")}`,
    render(el, lt, d) {
      const D = d.dur; fadeOut(el, lt, D, 500);
      A.rise(q(el, ".hd1"), lt, 100, { ms: 900, dy: 40, stagger: 60 });
      qa(el, ".big").forEach((b, i) => A.show(b, lt, 600 + i * 450, { ms: 800, dy: 40, blur: 6 }));
      write(q(el, ".nofw"), lt, 2900, 600); write(q(el, ".nofw2"), lt, 3500, 700);
      [4600, 7600, 9700, 12600].forEach((t, i) => A.show(q(el, ".l" + i), lt, t, { ms: 800, dy: 40, scale: .04, blur: 6 }));
    }
  };

  /* ======================= SYSTEM: how it fits together ======================= */
  css(`.mg-xsystem .br{left:120px;top:262px;width:880px;height:748px;padding:30px 34px;display:flex;flex-direction:column}
  .mg-xsystem h4{display:flex;align-items:center;gap:14px;font-size:24px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:rgba(255,255,255,.7)}
  .mg-xsystem h4 svg{width:30px;height:30px;fill:none;stroke:currentColor;stroke-width:2}
  .mg-xsystem .pn{flex:1;display:flex;flex-direction:column;justify-content:center;margin-top:22px;padding:18px 28px;border-radius:18px;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1)}
  .mg-xsystem .pn b{display:block;font-size:46px;font-weight:800;letter-spacing:-.025em;line-height:1.05}
  .mg-xsystem .pn small{display:block;margin-top:6px;font-size:26px;font-weight:600;color:rgba(255,255,255,.7)}
  .mg-xsystem .chips{display:flex;flex-wrap:wrap;gap:12px;margin-top:16px}
  .mg-xsystem .chips span{font-size:30px;font-weight:700;padding:10px 22px;border-radius:999px;background:rgba(61,220,132,.14);box-shadow:inset 0 0 0 1.5px rgba(61,220,132,.45);color:#C9F7DB}
  .mg-xsystem .chips.idb span{background:rgba(56,201,192,.14);box-shadow:inset 0 0 0 1.5px rgba(56,201,192,.5);color:#C4F2EE}
  .mg-xsystem .sv{left:1180px;top:262px;width:620px;height:320px;padding:30px 34px}
  .mg-xsystem .sv b{display:block;margin-top:22px;font-size:64px;font-weight:800;letter-spacing:-.035em;line-height:1}
  .mg-xsystem .sv small{display:block;margin-top:12px;font-size:28px;font-weight:600;color:rgba(255,255,255,.72)}
  .mg-xsystem .ai{left:1180px;top:690px;width:262px;height:320px;padding:28px 28px;box-shadow:inset 0 0 0 2px rgba(244,162,89,.55),0 30px 80px rgba(0,0,0,.35)}
  .mg-xsystem .ai b{display:block;margin-top:26px;font-size:56px;font-weight:800;letter-spacing:-.035em;line-height:1}
  .mg-xsystem .ai small{display:block;margin-top:12px;font-size:26px;font-weight:600;line-height:1.25;color:rgba(255,255,255,.72)}
  .mg-xsystem .lb{position:absolute;font-size:28px;font-weight:800;letter-spacing:-.01em;line-height:1.1}
  .mg-xsystem .lb.p{left:1040px;top:306px;color:#A7D2FF}.mg-xsystem .lb.a{left:1018px;top:494px;width:180px;font-size:26px;color:var(--amber2)}`);
  MG.xsystem = {
    html: () => `<h2 class="xh hd1">How it <span class="g">fits together.</span></h2>
      <div class="bx br"><h4>${ic("laptop")}The browser · the user's phone or laptop</h4>
        <div class="pn s1"><b>Pages</b><small>HTML, CSS and JavaScript, sent by our server</small></div>
        <div class="pn s2"><b>localStorage</b><div class="chips">${["Accounts", "Listings", "Messages", "Viewings"].map(c => `<span>${c}</span>`).join("")}</div></div>
        <div class="pn s3"><b>IndexedDB</b><div class="chips idb">${["3D scans", "360° photos"].map(c => `<span>${c}</span>`).join("")}</div></div></div>
      <div class="bx sv"><h4>${ic("server")}Our server</h4><b>server.js</b><small>Node.js, on Render</small></div>
      <div class="bx ai"><h4>${ic("bolt")}UPA AI</h4><b>Groq</b><small>and backup<br>AI models</small></div>
      <svg class="wire"><path class="w1" d="M1180,350 L1000,350"/><path class="w2" d="M1000,470 L1180,470"/><path class="w3" d="M1311,582 L1311,690"/>${dots(4, "b")}${dots(4)}${dots(3)}</svg>
      <span class="lb p">pages</span><span class="lb a">AI requests only</span>`,
    render(el, lt, d) {
      const D = d.dur; fadeOut(el, lt, D, 500);
      A.rise(q(el, ".hd1"), lt, 100, { ms: 900, dy: 40, stagger: 60 });
      A.show(q(el, ".br"), lt, 500, { ms: 900, dy: 40, blur: 6 });
      A.show(q(el, ".sv"), lt, 1800, { ms: 900, dy: 40, blur: 6 });
      A.show(q(el, ".s1"), lt, 2400, { ms: 700, dy: 20 });
      draw(q(el, ".w1"), lt, 2400, 500); A.show(q(el, ".lb.p"), lt, 2700, { ms: 500, dy: 10 });
      const ds = qa(el, ".dot");
      stream(q(el, ".w1"), ds.slice(0, 4), lt, 2700, 5200, { speed: 900 });
      A.show(q(el, ".s2"), lt, 4600, { ms: 700, dy: 20 });
      qa(el, ".s2 .chips span").forEach((c, i) => A.show(c, lt, 5000 + i * 420, { ms: 600, dy: 10, scale: .2, e: "back" }));
      A.show(q(el, ".s3"), lt, 8900, { ms: 700, dy: 20 });
      qa(el, ".s3 .chips span").forEach((c, i) => A.show(c, lt, 9400 + i * 700, { ms: 600, dy: 10, scale: .2, e: "back" }));
      draw(q(el, ".w2"), lt, 12000, 500); A.show(q(el, ".lb.a"), lt, 12300, { ms: 500, dy: 10 });
      stream(q(el, ".w2"), ds.slice(4, 8), lt, 12300, D, { speed: 900 });
      draw(q(el, ".w3"), lt, 12700, 400); A.show(q(el, ".ai"), lt, 12900, { ms: 800, dy: 30, blur: 6 });
      stream(q(el, ".w3"), ds.slice(8), lt, 13300, D, { speed: 700 });
    }
  };

  /* ======================= DEPLOY ======================= */
  css(`.mg-xdeploy .nd{position:absolute;top:270px;height:220px;padding:28px 30px}
  .mg-xdeploy .nd h4{font-size:20px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.6)}
  .mg-xdeploy .nd b{display:block;margin-top:16px;font-size:50px;font-weight:800;letter-spacing:-.035em;line-height:1}
  .mg-xdeploy .nd small{display:block;margin-top:10px;font-size:25px;font-weight:600;color:rgba(255,255,255,.7)}
  .mg-xdeploy .nd.sv{box-shadow:inset 0 0 0 2px rgba(244,162,89,.7),0 30px 80px rgba(0,0,0,.35),0 0 70px rgba(244,162,89,.14)}
  .mg-xdeploy .key{position:absolute;left:640px;top:516px;display:flex;align-items:center;gap:14px;padding:14px 22px;border-radius:16px;background:rgba(244,162,89,.14);box-shadow:inset 0 0 0 1.5px rgba(244,162,89,.5);font-size:28px;font-weight:800;color:var(--amber2)}
  .mg-xdeploy .key svg{width:30px;height:30px;fill:none;stroke:currentColor;stroke-width:2.2}
  .mg-xdeploy .gl{position:absolute;left:120px;top:676px;font-size:22px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.6)}
  .mg-xdeploy .st{position:absolute;top:724px;width:290px;height:150px;padding:24px 26px;overflow:hidden}
  .mg-xdeploy .st b{display:block;font-size:40px;font-weight:800;letter-spacing:-.03em}
  .mg-xdeploy .st small{display:block;margin-top:8px;font-size:23px;font-weight:600;color:rgba(255,255,255,.7)}
  .mg-xdeploy .st em{position:absolute;left:0;bottom:0;height:6px;background:linear-gradient(90deg,#34C27A,#8EF0B4)}
  .mg-xdeploy .st .ok{position:absolute;right:20px;top:20px;width:40px;height:40px;border-radius:50%;background:#1E9A5A;display:grid;place-items:center}
  .mg-xdeploy .st .ok svg{width:22px;height:22px;fill:none;stroke:#fff;stroke-width:3}`);
  MG.xdeploy = {
    html: () => `<h2 class="xh hd1">A small server <span class="g">keeps the keys safe.</span></h2>
      <div class="bx nd n0" style="left:120px;width:400px"><h4>Browser</h4><b>UPA website</b><small>asks UPA AI</small></div>
      <div class="bx nd sv n1" style="left:640px;width:460px"><h4>Render</h4><b>server.js</b><small>a small Node.js app</small></div>
      <div class="bx nd n2" style="left:1220px;width:560px"><h4>AI providers</h4><b>Groq and backups</b><small>free AI models</small></div>
      <span class="key">${ic("lock")}API keys stay here</span>
      <svg class="wire"><path class="w1" d="M520,380 L640,380"/><path class="w2" d="M1100,380 L1220,380"/>${dots(3)}${dots(3)}</svg>
      <p class="gl">Every push redeploys the site</p>
      ${[["git push", "from our laptops"], ["GitHub", "the code"], ["Render", "builds it"], ["Live site", "updated"]].map(([a, b], i) => `<div class="bx st s${i}" style="left:${120 + i * 340}px"><b>${a}</b><small>${b}</small><em></em>${i === 3 ? `<span class="ok">${ic("check", 3)}</span>` : ""}</div>`).join("")}`,
    render(el, lt, d) {
      const D = d.dur; fadeOut(el, lt, D, 500);
      A.rise(q(el, ".hd1"), lt, 100, { ms: 900, dy: 40, stagger: 60 });
      A.show(q(el, ".n1"), lt, 500, { ms: 800, dy: 40, blur: 6 });
      A.show(q(el, ".n0"), lt, 3400, { ms: 700, dx: -30, dy: 0 }); A.show(q(el, ".n2"), lt, 3800, { ms: 700, dx: 30, dy: 0 });
      draw(q(el, ".w1"), lt, 3700, 400); draw(q(el, ".w2"), lt, 4100, 400);
      const ds = qa(el, ".dot"); stream(q(el, ".w1"), ds.slice(0, 3), lt, 4100, D, { speed: 800 }); stream(q(el, ".w2"), ds.slice(3), lt, 4500, D, { speed: 800 });
      A.show(q(el, ".key"), lt, 5700, { ms: 700, dy: -16, scale: .2, e: "back" });
      A.show(q(el, ".gl"), lt, 7900, { ms: 600, dy: 10 });
      [0, 1, 2, 3].forEach(i => {
        const s = q(el, ".s" + i), t = 8200 + i * 800;
        A.show(s, lt, t, { ms: 600, dy: 30 });
        q(s, "em").style.width = A.p(lt, t + 300, 700, "inOut") * 100 + "%";
        const ok = q(s, ".ok"); if (ok) { const k = A.p(lt, t + 900, 500, "back"); ok.style.transform = `scale(${k})`; ok.style.opacity = Math.min(1, k); }
      });
    }
  };

  /* ======================= UPA AI: how it answers, and what happens when a model is not available ======================= */
  css(`.mg-xaiflow .msg{left:120px;top:262px;width:560px;height:320px;padding:28px 30px}
  .mg-xaiflow .msg h4,.mg-xaiflow .srv h4{font-size:20px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.6)}
  .mg-xaiflow .bub{margin-top:20px;padding:18px 22px;border-radius:20px 20px 6px 20px;background:#2F7DE1;font-size:34px;font-weight:700;line-height:1.25}
  .mg-xaiflow .lst{margin-top:20px;font-family:var(--mono);font-size:24px;color:#A7D2FF}
  .mg-xaiflow .srv{left:120px;top:660px;width:560px;height:320px;padding:28px 30px}
  .mg-xaiflow .srv b{display:block;margin-top:14px;font-size:58px;font-weight:800;letter-spacing:-.03em}
  .mg-xaiflow .srv p{margin-top:14px;font-size:27px;font-weight:600;line-height:1.45;color:rgba(255,255,255,.78)}.mg-xaiflow .srv p i{font-style:normal;color:var(--amber2);margin-right:10px}
  .mg-xaiflow .ld{position:absolute;left:820px;width:620px;height:160px;padding:22px 28px 22px 100px}
  .mg-xaiflow .ld .n{position:absolute;left:26px;top:50%;margin-top:-28px;width:56px;height:56px;border-radius:50%;display:grid;place-items:center;font-size:26px;font-weight:800;background:rgba(255,255,255,.1)}
  .mg-xaiflow .ld b{display:block;font-size:42px;font-weight:800;letter-spacing:-.03em;line-height:1.05}
  .mg-xaiflow .ld small{display:block;margin-top:8px;font-size:24px;font-weight:600;color:rgba(255,255,255,.7)}
  .mg-xaiflow .ld .bd{position:absolute;right:20px;bottom:20px;font-size:17px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;padding:6px 12px;border-radius:8px;opacity:0}
  .mg-xaiflow .ld .bd.on{background:rgba(52,194,122,.2);color:#8EF0B4;box-shadow:inset 0 0 0 1px rgba(52,194,122,.6)}
  .mg-xaiflow .ld .bd.off{background:rgba(244,162,89,.16);color:var(--amber2);box-shadow:inset 0 0 0 1px rgba(244,162,89,.5)}
  .mg-xaiflow .ld.act{box-shadow:inset 0 0 0 2.5px rgba(52,194,122,.8),0 30px 80px rgba(0,0,0,.35),0 0 60px rgba(52,194,122,.18)}
  .mg-xaiflow .ld.act .n{background:#1E9A5A}`);
  const LAD = [["GPT-OSS 120B", "on Groq · the main model", "free limit"], ["Backup models", "Qwen and GPT-OSS 20B on Groq", "free limit"], ["Gemini or OpenRouter", "free backup providers", "can't connect"], ["Offline engine", "built into the website", ""]];
  MG.xaiflow = {
    html: () => `<h2 class="xh hd1">How UPA AI <span class="g">answers.</span></h2>
      <div class="bx msg"><h4>The renter's message</h4><div class="bub">malapit sa UCN, may aircon, below 5k</div><p class="lst">+ the current listings</p></div>
      <div class="bx srv"><h4>Our server</h4><b>server.js</b><p><i>→</i>adds the current listings<br><i>→</i>tries each model in order</p></div>
      ${LAD.map(([a, b, x], i) => `<div class="bx ld l${i}" style="top:${262 + i * 186}px"><span class="n">${i + 1}</span><b>${a}</b><small>${b}</small><span class="bd on">answering</span>${x ? `<span class="bd off">${x}</span>` : ""}</div>`).join("")}
      <svg class="wire"><path class="w1" d="M400,582 L400,660"/><path class="w2" d="M680,820 C750,820 760,342 820,342"/>${dots(3)}${dots(4)}</svg>`,
    render(el, lt, d) {
      const D = d.dur; fadeOut(el, lt, D, 500);
      A.rise(q(el, ".hd1"), lt, 100, { ms: 900, dy: 40, stagger: 60 });
      A.show(q(el, ".msg"), lt, 400, { ms: 800, dy: 30, blur: 6 });
      A.show(q(el, ".lst"), lt, 2300, { ms: 600, dy: 10 });
      A.show(q(el, ".srv"), lt, 1300, { ms: 800, dy: 30, blur: 6 });
      draw(q(el, ".w1"), lt, 1800, 400);
      const ds = qa(el, ".dot"); stream(q(el, ".w1"), ds.slice(0, 3), lt, 2200, D, { speed: 700 });
      qa(el, ".ld").forEach((l, i) => A.show(l, lt, 3000 + i * 180, { ms: 700, dx: 40, dy: 0 }));
      // which step answers: 1 until the free limit, then 2, then 3, then the offline engine
      const steps = [4000, 6800, 10200, 12400];
      const ends = [6800, 10200, 12400, 1e9];
      // the wire follows the active step
      const cur = steps.reduce((a, t, i) => lt >= t ? i : a, -1);
      const y = 342 + Math.max(0, cur) * 186;
      q(el, ".w2").setAttribute("d", `M680,820 C750,820 760,${y} 820,${y}`);
      if (cur >= 0) { draw(q(el, ".w2"), lt, steps[cur], 400); stream(q(el, ".w2"), ds.slice(3), lt, steps[cur] + 300, ends[cur], { speed: 800 }); } else { q(el, ".w2").style.strokeDashoffset = 9999; }
      LAD.forEach((_, i) => {
        const l = q(el, ".l" + i), act = lt >= steps[i] && lt < ends[i], past = lt >= ends[i];
        l.classList.toggle("act", act);
        l.style.opacity = Math.min(parseFloat(l.style.opacity || 1), past ? 0.5 : 1);
        q(l, ".bd.on").style.opacity = act ? A.p(lt, steps[i], 300) : 0;
        const off = q(l, ".bd.off"); if (off) off.style.opacity = past ? A.p(lt, ends[i], 300) : 0;
      });
    }
  };

  /* ======================= TESTING ======================= */
  css(`.mg-xtesting .dv{position:absolute;bottom:${1080 - 590}px;border-radius:10px;border:4px solid rgba(255,255,255,.75);background:#F4F6FA;overflow:hidden}
  .mg-xtesting .dv::before{content:"";position:absolute;left:10%;right:10%;top:10%;height:12%;border-radius:4px;background:#185FA5;opacity:.75}
  .mg-xtesting .dv::after{content:"";position:absolute;left:10%;right:10%;top:30%;bottom:12%;border-radius:4px;background:repeating-linear-gradient(180deg,#C9D4E3 0 10px,transparent 10px 20px)}
  .mg-xtesting .dv.dk{background:#121A28}.mg-xtesting .dv.dk::after{background:repeating-linear-gradient(180deg,#2B3A52 0 10px,transparent 10px 20px)}
  .mg-xtesting .dv .ok{position:absolute;right:6px;top:6px;width:30px;height:30px;border-radius:50%;background:#1E9A5A;display:grid;place-items:center;z-index:2}
  .mg-xtesting .dv .ok svg{width:17px;height:17px;fill:none;stroke:#fff;stroke-width:3.4}
  .mg-xtesting .px{position:absolute;top:602px;font-size:30px;font-weight:800;letter-spacing:-.02em;text-align:center}
  .mg-xtesting .px small{display:block;font-size:16px;font-weight:700;letter-spacing:.1em;color:rgba(255,255,255,.5)}
  .mg-xtesting .term{left:120px;top:730px;width:780px;height:210px;padding:26px 30px;font-family:var(--mono);font-size:27px;line-height:1.5;color:#C9D4E3}
  .mg-xtesting .term i{font-style:normal;color:#8EF0B4}
  .mg-xtesting .pass{position:absolute;left:950px;top:790px;display:flex;align-items:center;gap:20px;font-size:58px;font-weight:800;letter-spacing:-.035em;color:#8EF0B4}
  .mg-xtesting .pass span{width:84px;height:84px;border-radius:50%;background:#1E9A5A;display:grid;place-items:center;box-shadow:0 0 50px rgba(52,194,122,.5)}
  .mg-xtesting .pass svg{width:46px;height:46px;fill:none;stroke:#fff;stroke-width:3.2}
  .mg-xtesting .ld{position:absolute;left:1180px;top:300px;font-size:36px}`);
  const SZ = [[320, 568, "phone"], [375, 667, "phone"], [414, 896, "phone"], [768, 1024, "tablet"], [1024, 768, "tablet"], [1366, 768, "laptop"], [1920, 1080, "desktop"]];
  MG.xtesting = {
    html: () => {
      const s = 0.245; let x = 120;
      const parts = SZ.map(([w, h, k], i) => { const W = w * s, H = h * s, html = `<div class="dv d${i}" style="left:${x}px;width:${W}px;height:${H}px"><span class="ok">${ic("check", 3.4)}</span></div><p class="px x${i}" style="left:${x + W / 2 - 60}px;width:120px">${w}<small>${k}</small></p>`; x += W + 22; return html; });
      return `<h2 class="xh hd1">Tested on <span class="g">seven screen sizes.</span></h2>${parts.join("")}
        <div class="bx term"><span>$ npx playwright test</span><br><i class="t1">✓ every feature, 7 screen sizes</i><br><i class="t2">✓ 320 to 1920 px · light and dark</i></div>
        <p class="pass"><span>${ic("check", 3.2)}</span>All tests passed</p>`;
    },
    render(el, lt, d) {
      const D = d.dur; fadeOut(el, lt, D, 500);
      A.rise(q(el, ".hd1"), lt, 100, { ms: 900, dy: 40, stagger: 60 });
      A.show(q(el, ".term"), lt, 900, { ms: 700, dy: 20 });
      SZ.forEach((_, i) => {
        const dv = q(el, ".d" + i), t = 3800 + i * 520;
        A.show(dv, lt, t, { ms: 700, dy: 40, scale: .1 }); dv.style.transformOrigin = "50% 100%";
        A.show(q(el, ".x" + i), lt, t + 150, { ms: 600, dy: 10 });
        dv.classList.toggle("dk", lt >= 8000 + i * 120 && lt < 8000 + i * 120 + 1200 || lt >= 10600);
        const ok = q(dv, ".ok"), k = A.p(lt, 9600 + i * 90, 450, "back"); ok.style.transform = `scale(${k})`; ok.style.opacity = Math.min(1, k);
      });
      A.show(q(el, ".t1"), lt, 6000, { ms: 500, dy: 6 }); A.show(q(el, ".t2"), lt, 8200, { ms: 500, dy: 6 });
      A.show(q(el, ".pass"), lt, 9800, { ms: 800, dy: 20, scale: .1, e: "back" });
    }
  };

  /* ======================= OUTRO (group frame on the right) ======================= */
  css(`.mg-xoutro .l{position:absolute;left:120px;top:170px;width:600px}
  .mg-xoutro .logo{display:flex;align-items:center;gap:20px}
  .mg-xoutro .logo svg{width:80px;height:100px}.mg-xoutro .pp{fill:#185FA5;stroke:#8CC4FF;stroke-width:1.4}.mg-xoutro .ph{fill:#fff}
  .mg-xoutro .logo b{font-size:120px;font-weight:800;letter-spacing:-.05em;line-height:1}
  .mg-xoutro .tg{margin-top:14px;font-size:44px;font-weight:800;letter-spacing:-.03em}
  .mg-xoutro .ty{margin-top:56px;font-size:118px;line-height:.95;font-weight:800;letter-spacing:-.05em}
  .mg-xoutro .gb{margin-top:18px;font-size:58px}
  .mg-xoutro .by{position:absolute;left:762px;top:806px;width:1080px;font-size:26px;line-height:1.5;font-weight:600;color:rgba(255,255,255,.72)}
  .mg-xoutro .by b{display:block;font-size:30px;font-weight:800;color:#fff;letter-spacing:-.01em}
  .mg-xoutro .tm{position:absolute;left:120px;top:690px;width:600px}
  .mg-xoutro .tm .k{font-size:20px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--amber2)}
  .mg-xoutro .tm .p{margin-top:18px;padding-left:20px;border-left:4px solid rgba(255,255,255,.18)}
  .mg-xoutro .tm .p b{display:block;font-size:34px;font-weight:800;letter-spacing:-.02em;line-height:1.1}
  .mg-xoutro .tm .p span{display:block;margin-top:4px;font-size:18px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:rgba(255,255,255,.6)}`);
  MG.xoutro = {
    html: d => `<div class="l"><div class="logo"><svg viewBox="0 0 64 80">${PIN}</svg><b>UPA</b></div><p class="tg">Rent a Property in Daet</p>
      <p class="ty"><span class="xg keep">Thank you!</span></p><p class="hn gb" style="position:static">and God bless</p></div>
      <div class="tm"><p class="k">Presented by</p>${(d.people || []).map((p, i) => `<div class="p p${i}"><b>${p.name}</b><span>${p.role}</span></div>`).join("")}</div>
      <p class="by"><b>Group UPA · BSIT 2A · IT105 Final Project</b>College of Computing and Multimedia Studies · University of Camarines Norte</p>`,
    render(el, lt, d) {
      const D = d.dur;
      draw(q(el, ".pp"), lt, 300, 900); q(el, ".pp").style.fillOpacity = A.p(lt, 800, 500); q(el, ".ph").style.opacity = A.p(lt, 1000, 400);
      A.show(q(el, ".logo"), lt, 300, { ms: 900, dy: 30, blur: 10 });
      A.show(q(el, ".tg"), lt, 900, { ms: 800, dy: 16 });
      A.show(q(el, ".by"), lt, 1500, { ms: 800, dy: 14 });
      A.show(q(el, ".tm .k"), lt, 1700, { ms: 600, dy: 10 });
      qa(el, ".tm .p").forEach((p, i) => A.show(p, lt, 1900 + i * 220, { ms: 700, dx: -30, dy: 0 }));
      A.show(q(el, ".ty"), lt, 5200, { ms: 900, dy: 40, blur: 10, scale: .06 });
      write(q(el, ".gb"), lt, 6400, 900);
    }
  };
})();
