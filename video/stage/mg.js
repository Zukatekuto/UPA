/* Motion-graphics scenes. Each scene: html(data) -> markup, render(el, lt, data) with lt = ms since the scene began.
   Content stays left of x=1400 so the right rail and the face-cam circle are never covered. */
(() => {
  const MG = window.STAGE.mg;
  const ICON = {
    search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M20 20l-3.5-3.5",
    spark: "M12 3l1.8 4.6L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.9zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z",
    map: "M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14",
    cube: "M12 2.5l8.5 4.75v9.5L12 21.5l-8.5-4.75v-9.5zM3.5 7.25L12 12l8.5-4.75M12 12v9.5",
    chat: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z",
    cal: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
    dash: "M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z",
    pin: "M12 22s-7-6.4-7-12a7 7 0 0 1 14 0c0 5.6-7 12-7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5",
    peso: "M7 20V4h6a4.5 4.5 0 0 1 0 9H7M4 8h14M4 11h14",
    route: "M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 17h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7",
    user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6",
    users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c.8-3.6 3.4-5.5 7-5.5s6.2 1.9 7 5.5M16 3.5a4 4 0 0 1 0 7.5M18 15.5c2 .6 3.4 2.4 4 5.5",
    home: "M3 11l9-7 9 7M5 9.5V20h14V9.5M10 20v-6h4v6",
    brief: "M4 8h16v11H4zM9 8V5h6v3M4 13h16",
    key: "M14 10a4 4 0 1 0-3.9 4H11l1.5 1.5L14 14l1.5 1.5L17 14l1.5 1.5L21 13l-4-4h-3",
    lock: "M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9.5h-13z",
    server: "M4 4h16v6H4zM4 14h16v6H4zM8 7h.01M8 17h.01",
    cloud: "M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 8a4 4 0 0 1 0 10z",
    db: "M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.6-3 8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3",
    check: "M5 12.5l4.5 4.5L19 7.5",
    x: "M6 6l12 12M18 6L6 18",
    phone: "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2",
    laptop: "M5 5h14v10H5zM2 19h20",
    code: "M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16",
    git: "M6 3v12M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 9a9 9 0 0 1-9 9",
    bolt: "M13 2L4 14h7l-1 8 9-12h-7z",
    shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z",
    globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9S14.5 18.3 12 21c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3",
    eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6",
    sign: "M4 4h16v10H4zM12 14v7M8 21h8",
    heart: "M12 20.5s-8-4.9-8-11A4.5 4.5 0 0 1 12 6.6a4.5 4.5 0 0 1 8 2.9c0 6.1-8 11-8 11z",
    wifi: "M2 9a15 15 0 0 1 20 0M5.5 12.5a10 10 0 0 1 13 0M9 16a5 5 0 0 1 6 0M12 19.5h.01",
    test: "M9 3h6M10 3v6L5 19a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2L14 9V3",
    moon: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z",
    hand: "M9 11V5a2 2 0 0 1 4 0v6m0-1a2 2 0 0 1 4 0v3a7 7 0 0 1-7 7h-.5A5.5 5.5 0 0 1 4 14.5V13a2 2 0 0 1 4 0",
  };
  const ic = (k, sw = 2) => `<svg viewBox="0 0 24 24" style="stroke-width:${sw}"><path d="${ICON[k]}"/></svg>`;
  MG.ICON = ICON; MG.ic = ic;
  const PIN = `<path class="pp" d="M32,4C46,4 56,15 56,30C56,48 32,76 32,76C32,76 8,48 8,30C8,15 18,4 32,4Z"/><path class="ph" d="M32,15L45,25.5L45,41L37,41L37,31L27,31L27,41L19,41L19,25.5Z"/>`;
  const q = (el, s) => el.querySelector(s), qa = (el, s) => [...el.querySelectorAll(s)];
  const sty = document.createElement("style"); document.head.appendChild(sty);
  const css = s => { sty.textContent += s; };

  /* ======================= OPEN (6 s, music only) ======================= */
  css(`.mg-open .bgimg{position:absolute;inset:-4%;background:url(/images/hero.jpg) center/cover}
  .mg-open .dim{position:absolute;inset:0;background:radial-gradient(80% 80% at 50% 50%,rgba(6,13,25,.55),rgba(6,13,25,.92))}
  .mg-open .c{position:absolute;left:0;right:0;top:300px;display:flex;flex-direction:column;align-items:center}
  .mg-open svg.pin{width:118px;height:148px;overflow:visible}
  .mg-open .pp{fill:#185FA5;stroke:#8CC4FF;stroke-width:1.6}.mg-open .ph{fill:#fff}
  .mg-open h1{margin-top:20px;font-size:150px;font-weight:800;letter-spacing:-.05em;line-height:1}
  .mg-open .tg{margin-top:12px;font-size:34px;font-weight:600;color:rgba(255,255,255,.85);letter-spacing:-.01em}
  .mg-open .kw{margin-top:46px;display:flex;gap:34px;font-size:30px;font-weight:800;letter-spacing:-.01em}
  .mg-open .kw span:nth-child(1){color:#9CCBFF}.mg-open .kw span:nth-child(2){color:#C9C2FF}.mg-open .kw span:nth-child(3){color:#7FE0D4}.mg-open .kw span:nth-child(4){color:var(--amber2)}`);
  MG.open = {
    html: () => `<div class="bgimg"></div><div class="dim"></div><div class="c"><svg class="pin" viewBox="0 0 64 80">${PIN}</svg><h1>UPA</h1><p class="tg">Rent a property in Daet</p><p class="kw"><span>Search.</span><span>Ask.</span><span>Tour.</span><span>Rent.</span></p></div>`,
    render(el, lt, d) {
      const D = d.dur || 6000, out = D - 700;
      q(el, ".bgimg").style.transform = `scale(${1.12 - 0.06 * A.p(lt, 0, D, "lin")})`;
      el.style.opacity = 1 - A.p(lt, out, 700, "inOut");
      const pp = q(el, ".pp"), L = pp.getTotalLength();
      pp.style.strokeDasharray = L; pp.style.strokeDashoffset = L * (1 - A.p(lt, 100, 1100, "inOut"));
      pp.style.fillOpacity = A.p(lt, 700, 600); q(el, ".ph").style.opacity = A.p(lt, 950, 500);
      const pin = q(el, "svg.pin"); const kp = A.p(lt, 0, 1300, "expo");
      pin.style.transform = `translateY(${(1 - kp) * 30}px) scale(${0.9 + 0.1 * kp})`;
      A.rise(q(el, "h1"), lt, 800, { ms: 900, dy: 50, blur: 14 });
      A.show(q(el, ".tg"), lt, 1250, { ms: 900, dy: 20, blur: 6 });
      qa(el, ".kw span").forEach((s, i) => A.show(s, lt, 2300 + i * 380, { ms: 700, dy: 22, scale: .2, e: "back" }));
      q(el, ".c").style.transform = `translateY(${-A.p(lt, out, 700, "inOut") * 40}px) scale(${1 + A.p(lt, out, 700, "in") * 0.04})`;
    }
  };

  /* ======================= TITLE (18 s) ======================= */
  css(`.mg-title .l{position:absolute;left:120px;top:190px;width:760px}
  .mg-title .logo{display:flex;align-items:center;gap:22px}
  .mg-title .logo svg{width:84px;height:105px}.mg-title .pp{fill:#185FA5;stroke:#8CC4FF;stroke-width:1.4}.mg-title .ph{fill:#fff}
  .mg-title .logo b{font-size:120px;font-weight:800;letter-spacing:-.05em;line-height:1}
  .mg-title h1{margin-top:18px;font-size:68px;line-height:1.02;font-weight:800;letter-spacing:-.04em}
  .mg-title .lead{margin-top:24px;max-width:700px}
  .mg-title .meta{margin-top:34px;display:flex;flex-wrap:wrap;gap:10px}
  .mg-title .meta span{font-size:16px;font-weight:600;padding:8px 14px;border-radius:999px;background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);color:#dbe5f2}
  .mg-title .shot{left:930px;top:150px;width:860px;transform-origin:0 50%}
  .mg-title .ph1{left:905px;top:350px;width:236px;height:500px;border-radius:34px;padding:9px}
  .mg-title .ph1 .scr{border-radius:26px}.mg-title .ph1 img{width:100%;height:100%;object-fit:cover}
  .mg-title .tag{left:1000px;top:880px}
  .mg-title .tag .pill b{color:var(--amber2)}`);
  MG.title = {
    html: () => `<div class="l"><p class="ey"><i></i>IT105 Final Project · Website Conversion</p>
      <div class="logo" style="margin-top:26px"><svg viewBox="0 0 64 80">${PIN}</svg><b>UPA</b></div>
      <h1>Rent a Property <span class="g">in Daet</span></h1>
      <p class="lead">Our midterm Android app, rebuilt as a responsive web application with <b>AI</b> and <b>3D tours with AR</b>.</p>
      <div class="meta"><span>University of Camarines Norte</span><span>College of Computing and Multimedia Studies</span><span>Block IT2A</span></div></div>
      <div class="bwin shot abs"><div class="bb"><i></i><i></i><i></i><span>upa-daet.onrender.com</span></div><img src="/assets/docx/word/media/image2.jpg"></div>
      <div class="dev ph1 abs"><div class="scr"><img src="/assets/android/splash.png"></div></div>
      <div class="tag abs"><span class="pill">${ic("phone")} Android app <b>→</b> ${ic("globe")} Web app</span></div>`,
    render(el, lt, d) {
      const D = d.dur || 18000, out = D - 600;
      const fo = 1 - A.p(lt, out, 600, "inOut");
      el.style.opacity = fo;
      A.show(q(el, ".ey"), lt, 150, { ms: 800, dy: 16, dx: -20 });
      const lg = q(el, ".logo"); A.show(lg, lt, 250, { ms: 1000, dy: 30, blur: 10 });
      A.rise(q(el, "h1"), lt, 550, { ms: 900, stagger: 70, dy: 40 });
      A.show(q(el, ".lead"), lt, 1100, { ms: 900, dy: 18 });
      qa(el, ".meta span").forEach((s, i) => A.show(s, lt, 1500 + i * 120, { ms: 700, dy: 12 }));
      const sh = q(el, ".shot"); const ks = A.p(lt, 400, 1600, "expo");
      sh.style.opacity = ks;
      sh.style.transform = `perspective(1800px) rotateY(${-16 + 6 * A.p(lt, 0, D, "inOut")}deg) rotateX(4deg) translateX(${(1 - ks) * 120}px) translateY(${-8 * Math.sin(lt / 1800)}px)`;
      const ph = q(el, ".ph1"), kp = A.p(lt, 9200, 1100, "expo");
      ph.style.opacity = kp; ph.style.transform = `translate(${(1 - kp) * -60}px,${(1 - kp) * 40}px) rotate(${-6 + 2 * kp}deg)`;
      A.show(q(el, ".tag"), lt, 10200, { ms: 800, dy: 16, scale: .1, e: "back" });
    }
  };

  /* ======================= MEMBERS (10 s) ======================= */
  css(`.mg-members .hdr{position:absolute;left:120px;top:150px}
  .mg-members .row{position:absolute;left:120px;top:330px;display:flex;gap:30px}
  .mg-members .m{width:400px;height:470px;padding:34px 32px;position:relative;overflow:hidden}
  .mg-members .av{width:118px;height:118px;border-radius:50%;padding:4px;background:conic-gradient(from 210deg,#5AA9FF,#7B6CFF,#F4A259,#5AA9FF)}
  .mg-members .av div{width:100%;height:100%;border-radius:50%;background:radial-gradient(circle at 30% 25%,#1f3a60,#0b1729);display:grid;place-items:center;font-size:40px;font-weight:800;letter-spacing:-.02em}
  .mg-members h4{margin-top:24px;font-size:30px;font-weight:800;letter-spacing:-.02em}
  .mg-members .rl{margin-top:6px;font-size:14px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--amber2)}
  .mg-members ul{margin-top:22px;list-style:none;display:flex;flex-direction:column;gap:11px;border-top:1px solid rgba(255,255,255,.1);padding-top:20px}
  .mg-members li{display:flex;gap:10px;font-size:17px;line-height:1.35;color:var(--mut);font-weight:500}
  .mg-members li svg{flex:none;width:18px;height:18px;margin-top:2px;fill:none;stroke:#7FE0D4;stroke-width:2.4}
  .mg-members .m.on{box-shadow:inset 0 0 0 1.5px rgba(244,162,89,.75),0 30px 80px rgba(0,0,0,.35),0 0 60px rgba(244,162,89,.12)}`);
  MG.members = {
    html: d => `<div class="hdr"><p class="ey"><i></i>Group UPA · IT2A</p><h2 class="hd" style="margin-top:16px">Meet the <span class="g">team</span></h2></div>
      <div class="row">${d.people.map(p => `<div class="m card"><div class="av"><div>${p.ini}</div></div><h4>${p.name}</h4><p class="rl">${p.role}</p><ul>${p.does.map(x => `<li>${ic("check", 2.4)}<span>${x}</span></li>`).join("")}</ul></div>`).join("")}</div>`,
    render(el, lt, d) {
      const D = d.dur || 10000;
      el.style.opacity = 1 - A.p(lt, D - 500, 500, "inOut");
      A.show(q(el, ".hdr .ey"), lt, 0, { ms: 700, dy: 14 }); A.rise(q(el, ".hdr h2"), lt, 100, { ms: 800, dy: 40 });
      const cues = d.cues || [200, 4300, 7000];
      qa(el, ".m").forEach((m, i) => {
        const k = A.show(m, lt, cues[i], { ms: 900, dy: 60, blur: 8 });
        m.classList.toggle("on", lt >= cues[i] && (i === 2 || lt < cues[i + 1]));
        qa(m, "li").forEach((li, j) => A.show(li, lt, cues[i] + 400 + j * 110, { ms: 600, dy: 10 }));
      });
    }
  };

  /* ======================= PROBLEM (18 s) ======================= */
  css(`.mg-problem .hdr{position:absolute;left:120px;top:130px;width:620px}
  .mg-problem .cl{position:absolute;left:760px;top:150px;width:640px;height:520px}
  .mg-problem .po{position:absolute;width:330px;padding:16px 18px;border-radius:16px;background:#fff;color:#1c2330;box-shadow:0 24px 60px rgba(0,0,0,.45);font-size:15px;line-height:1.4}
  .mg-problem .po .hh{display:flex;align-items:center;gap:10px;margin-bottom:10px}
  .mg-problem .po .av{width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,#9fb6d6,#5d7598)}
  .mg-problem .po .hh b{display:block;font-size:14px}.mg-problem .po .hh small{color:#8a93a3;font-size:12px}
  .mg-problem .po .ph{height:90px;border-radius:10px;margin-top:10px;background:linear-gradient(135deg,#d9dee6,#b9c3d1)}
  .mg-problem .gc{background:#f2f4f8}.mg-problem .gc .bub{display:inline-block;padding:8px 12px;border-radius:14px;background:#fff;margin:3px 0;box-shadow:0 1px 2px rgba(0,0,0,.08)}
  .mg-problem .gc .bub.me{background:#2F7DE1;color:#fff;float:right}
  .mg-problem .sign{width:250px;padding:22px 20px;border-radius:6px;background:#f6efd9;color:#2a2520;font-weight:800;text-align:center;font-size:40px;letter-spacing:-.02em;box-shadow:0 24px 60px rgba(0,0,0,.45)}
  .mg-problem .sign small{display:block;font-size:17px;font-weight:600;margin-top:6px;letter-spacing:0}
  .mg-problem .sign::before{content:"";position:absolute;left:50%;top:-10px;width:90px;height:22px;margin-left:-45px;background:rgba(255,255,255,.55);transform:rotate(-3deg)}
  .mg-problem .pts{position:absolute;left:120px;top:700px;display:flex;gap:28px}
  .mg-problem .pt{width:410px;padding:24px 26px;display:flex;gap:18px;align-items:flex-start}
  .mg-problem .pt h4{font-size:24px;font-weight:800;letter-spacing:-.02em}.mg-problem .pt p{margin-top:6px;font-size:17px;color:var(--mut);line-height:1.4}
  .mg-problem .xmark{position:absolute;right:-10px;top:-12px;width:34px;height:34px;border-radius:50%;background:#D9434F;display:grid;place-items:center;box-shadow:0 6px 16px rgba(217,67,79,.5)}
  .mg-problem .xmark svg{width:18px;height:18px;fill:none;stroke:#fff;stroke-width:3}`);
  MG.problem = {
    html: () => `<div class="hdr"><p class="ey"><i></i>The problem</p><h2 class="hd" style="margin-top:16px">Renting in Daet is <span class="g">scattered.</span></h2>
      <p class="lead" style="margin-top:22px">Facebook groups, group chats and paper signs. No single place to compare.</p></div>
      <div class="cl">
        <div class="po p1" style="left:0;top:30px"><div class="hh"><span class="av"></span><span><b>Rooms for rent · Daet</b><small>Group post · 2d</small></span></div>Room for rent near UNC! PM for price.<div class="ph"></div><span class="xmark">${ic("x", 3)}</span></div>
        <div class="po gc p2" style="left:300px;top:0"><div class="hh"><span class="av" style="background:linear-gradient(135deg,#9ad1c4,#4e9b8c)"></span><span><b>Boarding house hunt</b><small>Group chat</small></span></div><span class="bub">May alam ba kayong bedspace malapit sa UNC?</span><br><span class="bub me">Meron daw sa Lag-on, PM mo si ate</span><div style="clear:both"></div></div>
        <div class="sign p3 abs" style="left:350px;top:250px">FOR RENT<small>Room · Inquire inside</small></div>
        <div class="po p4" style="left:40px;top:300px"><div class="hh"><span class="av" style="background:linear-gradient(135deg,#e7b98d,#b97a45)"></span><span><b>Daet buy &amp; sell</b><small>Post · 5d</small></span></div>Apartment for rent, 2BR. Message me for details.<span class="xmark">${ic("x", 3)}</span></div>
      </div>
      <div class="pts">
        <div class="pt card"><span class="ico2 rd">${ic("pin")}</span><div><h4>No exact location</h4><p>"Near UNC" isn't an address.</p></div></div>
        <div class="pt card"><span class="ico2 am">${ic("peso")}</span><div><h4>No fair price</h4><p>Hard to tell if the rent is right.</p></div></div>
        <div class="pt card"><span class="ico2 ai">${ic("route")}</span><div><h4>Wasted trips</h4><p>Visiting place after place.</p></div></div>
      </div>`,
    render(el, lt, d) {
      const D = d.dur || 18000;
      el.style.opacity = 1 - A.p(lt, D - 500, 500, "inOut");
      A.show(q(el, ".hdr .ey"), lt, 0, { ms: 700, dy: 14 }); A.rise(q(el, ".hdr h2"), lt, 100, { ms: 900, dy: 40 });
      A.show(q(el, ".hdr .lead"), lt, 3200, { ms: 800, dy: 14 });
      const items = [[".p1", 3600, -4], [".p2", 4700, 3], [".p3", 6300, -6], [".p4", 7300, 2]];
      for (const [s, c, r] of items) {
        const e = q(el, s), k = A.p(lt, c, 900, "back");
        e.style.opacity = A.p(lt, c, 400);
        e.style.transform = `translateY(${(1 - k) * 80 + Math.sin((lt + c) / 1400) * 5}px) rotate(${r * k}deg) scale(${0.85 + 0.15 * k})`;
      }
      qa(el, ".xmark").forEach((x, i) => { const k = A.p(lt, 9300 + i * 300, 500, "back"); x.style.transform = `scale(${k})`; x.style.opacity = Math.min(1, k); });
      const cues = [9200, 11600, 13800];
      qa(el, ".pt").forEach((p, i) => A.show(p, lt, cues[i], { ms: 900, dy: 40, blur: 6 }));
    }
  };

  /* ======================= SOLUTION (26 s) ======================= */
  css(`.mg-solution .hdr{position:absolute;left:120px;top:120px;width:1240px}
  .mg-solution .grid{position:absolute;left:120px;top:330px;display:grid;grid-template-columns:repeat(3,404px);gap:24px}
  .mg-solution .f{height:150px;padding:24px;display:flex;gap:18px;align-items:flex-start}
  .mg-solution .f h4{font-size:24px;font-weight:800;letter-spacing:-.02em;line-height:1.15}.mg-solution .f p{margin-top:8px;font-size:16.5px;color:var(--mut);line-height:1.4}
  .mg-solution .who{position:absolute;left:120px;top:730px;width:1260px}
  .mg-solution .who .chips{display:flex;flex-wrap:wrap;gap:12px;margin-top:16px}
  .mg-solution .who .pill{font-size:20px}`);
  MG.solution = {
    html: () => {
      const F = [["ai", "spark", "Search the way you talk", "UPA AI turns a sentence into filters."], ["", "map", "Every place on a map", "Price pins on our own map of Daet."], ["tl", "cube", "3D tour + AR", "See the layout at real size."],
        ["gr", "chat", "Message the owner", "Chat right on the listing."], ["am", "cal", "Book a viewing", "Pick a slot in the owner's hours."], ["", "dash", "Owner dashboard", "List, reply and confirm viewings."]];
      return `<div class="hdr"><p class="ey"><i></i>Our solution</p><h2 class="hd" style="margin-top:16px">One website for <span class="g">every rental in Daet.</span></h2></div>
      <div class="grid">${F.map(([c, i, h, p]) => `<div class="f card"><span class="ico2 ${c}">${ic(i)}</span><div><h4>${h}</h4><p>${p}</p></div></div>`).join("")}</div>
      <div class="who"><p class="ey"><i></i>Made for</p><div class="chips">${[["users", "Students"], ["brief", "Young workers"], ["home", "Families"], ["sign", "Business owners"], ["key", "Landlords"]].map(([i, t]) => `<span class="pill">${ic(i)}${t}</span>`).join("")}</div></div>`;
    },
    render(el, lt, d) {
      const D = d.dur || 26000;
      el.style.opacity = 1 - A.p(lt, D - 600, 600, "inOut");
      A.show(q(el, ".hdr .ey"), lt, 0, { ms: 700, dy: 14 }); A.rise(q(el, ".hdr h2"), lt, 100, { ms: 900, dy: 40, stagger: 60 });
      const cues = [3600, 5600, 7700, 9200, 10600, 12600];
      qa(el, ".f").forEach((f, i) => A.show(f, lt, cues[i], { ms: 800, dy: 34, scale: .04, blur: 6 }));
      A.show(q(el, ".who .ey"), lt, 15200, { ms: 700, dy: 12 });
      const wc = [15600, 16600, 17500, 18400, 19400];
      qa(el, ".who .pill").forEach((p, i) => A.show(p, lt, wc[i], { ms: 700, dy: 14, scale: .15, e: "back" }));
    }
  };
})();
