/* Motion graphics, remake: introduction (group frame, problem, the old Android app, overview).
   Big type, real screenshots and hand-drawn notes instead of icon-card grids.
   The rail is hidden in these scenes, so they use the whole stage except the face-cam corner (x > 1450 and y > 630). */
(() => {
  const MG = window.STAGE.mg, ic = MG.ic;
  const q = (el, s) => el.querySelector(s), qa = (el, s) => [...el.querySelectorAll(s)];
  const sty = document.createElement("style"); document.head.appendChild(sty);
  const css = s => { sty.textContent += s; };
  const PIN = `<path class="pp" d="M32,4C46,4 56,15 56,30C56,48 32,76 32,76C32,76 8,48 8,30C8,15 18,4 32,4Z"/><path class="ph" d="M32,15L45,25.5L45,41L37,41L37,31L27,31L27,41L19,41L19,25.5Z"/>`;
  const draw = (path, lt, t0, ms = 700) => { const L = path.getTotalLength(); path.style.strokeDasharray = L; path.style.strokeDashoffset = L * (1 - A.p(lt, t0, ms, "inOut")); };
  /* handwriting appears left to right, like it is being written */
  const write = (el, lt, t0, ms = 700) => { const k = A.p(lt, t0, ms, "inOut"); el.style.clipPath = `inset(-20% ${(1 - k) * 100}% -20% -5%)`; el.style.opacity = k > 0 ? 1 : 0; };
  const fadeOut = (el, lt, D, ms = 600) => { el.style.opacity = 1 - A.p(lt, D - ms, ms, "inOut"); };
  MG.x = { draw, write, fadeOut, PIN };

  css(`.xh{font-size:88px;line-height:.98;font-weight:800;letter-spacing:-.045em}
  .xh .g,.xg{background:linear-gradient(95deg,#A7D2FF 0%,#fff 48%,var(--amber2) 100%);-webkit-background-clip:text;background-clip:text;color:transparent}
  .xl{font-size:30px;line-height:1.35;font-weight:500;color:rgba(255,255,255,.74)}.xl b{color:#fff;font-weight:700}
  .xk{font-size:19px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--amber)}
  .phn{position:absolute;border-radius:34px;background:#0b0f17;padding:9px;box-shadow:inset 0 0 0 2px #2a3242,0 0 0 1px rgba(255,255,255,.08),0 30px 80px rgba(0,0,0,.55)}
  .phn img{display:block;width:100%;height:100%;object-fit:cover;object-position:top;border-radius:26px}
  .shot{position:absolute;border-radius:14px;overflow:hidden;background:#fff;box-shadow:0 0 0 1px rgba(255,255,255,.12),0 30px 90px rgba(0,0,0,.55)}
  .shot .bb{height:28px;background:#EFEDE8;display:flex;align-items:center;gap:7px;padding:0 12px}
  .shot .bb i{width:10px;height:10px;border-radius:50%;background:#E5655B}.shot .bb i:nth-child(2){background:#EDB740}.shot .bb i:nth-child(3){background:#5DBB4F}
  .shot img{display:block;width:100%}
  svg.mk{position:absolute;overflow:visible;pointer-events:none}svg.mk path{fill:none;stroke:#FF8A5B;stroke-width:5;stroke-linecap:round;stroke-linejoin:round}
  .hn{position:absolute;font-family:"Caveat",cursive;font-weight:700;color:#FFB27A;white-space:nowrap;line-height:1}`);

  /* ======================= OPEN (5 s, music only) ======================= */
  css(`.mg-xopen .bgimg{position:absolute;inset:-4%;background:url(/images/hero.jpg) center/cover}
  .mg-xopen .dim{position:absolute;inset:0;background:radial-gradient(80% 80% at 50% 50%,rgba(6,13,25,.5),rgba(6,13,25,.93))}
  .mg-xopen .c{position:absolute;left:0;right:0;top:290px;display:flex;flex-direction:column;align-items:center}
  .mg-xopen svg.pin{width:118px;height:148px;overflow:visible}.mg-xopen .pp{fill:#185FA5;stroke:#8CC4FF;stroke-width:1.6}.mg-xopen .ph{fill:#fff}
  .mg-xopen h1{margin-top:18px;font-size:170px;font-weight:800;letter-spacing:-.05em;line-height:1}
  .mg-xopen .tg{margin-top:10px;font-size:44px;font-weight:700;color:#fff;letter-spacing:-.02em}
  .mg-xopen .sm{margin-top:26px;font-size:22px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:var(--amber2)}`);
  MG.xopen = {
    html: () => `<div class="bgimg"></div><div class="dim"></div><div class="c"><svg class="pin" viewBox="0 0 64 80">${PIN}</svg><h1>UPA</h1><p class="tg">Rent a Property in Daet</p><p class="sm">IT105 Final Project · Group UPA</p></div>`,
    render(el, lt, d) {
      const D = d.dur || 5000, out = D - 650;
      q(el, ".bgimg").style.transform = `scale(${1.12 - 0.06 * A.p(lt, 0, D, "lin")})`;
      el.style.opacity = 1 - A.p(lt, out, 650, "inOut");
      const pp = q(el, ".pp"); draw(pp, lt, 100, 1000);
      pp.style.fillOpacity = A.p(lt, 650, 550); q(el, ".ph").style.opacity = A.p(lt, 900, 450);
      const pin = q(el, "svg.pin"), kp = A.p(lt, 0, 1200, "expo");
      pin.style.transform = `translateY(${(1 - kp) * 30}px) scale(${0.9 + 0.1 * kp})`;
      A.rise(q(el, "h1"), lt, 700, { ms: 900, dy: 50, blur: 14 });
      A.show(q(el, ".tg"), lt, 1150, { ms: 900, dy: 20, blur: 6 });
      A.show(q(el, ".sm"), lt, 1900, { ms: 800, dy: 12 });
      q(el, ".c").style.transform = `translateY(${-A.p(lt, out, 650, "inOut") * 40}px)`;
    }
  };

  /* ======================= TITLE + SELF-INTRODUCTIONS (group frame on the right) ======================= */
  css(`.mg-xtitle .l{position:absolute;left:120px;top:150px;width:600px}
  .mg-xtitle .logo{display:flex;align-items:center;gap:20px}
  .mg-xtitle .logo svg{width:86px;height:108px}.mg-xtitle .pp{fill:#185FA5;stroke:#8CC4FF;stroke-width:1.4}.mg-xtitle .ph{fill:#fff}
  .mg-xtitle .logo b{font-size:132px;font-weight:800;letter-spacing:-.05em;line-height:1}
  .mg-xtitle h1{margin-top:20px;font-size:66px;line-height:1;font-weight:800;letter-spacing:-.04em}
  .mg-xtitle .pj{margin-top:22px;font-size:27px;font-weight:600;color:rgba(255,255,255,.78)}
  .mg-xtitle .team{position:absolute;left:120px;top:560px;width:600px;display:flex;flex-direction:column;gap:26px}
  .mg-xtitle .tm{position:relative;padding-left:26px}
  .mg-xtitle .tm::before{content:"";position:absolute;left:0;top:4px;bottom:4px;width:5px;border-radius:3px;background:rgba(255,255,255,.18)}
  .mg-xtitle .tm.on::before{background:var(--amber)}
  .mg-xtitle .tm b{display:block;font-size:40px;font-weight:800;letter-spacing:-.025em;line-height:1.05}
  .mg-xtitle .tm span{display:block;margin-top:6px;font-size:19px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--amber2)}
  .mg-xtitle .sch{position:absolute;left:762px;top:806px;width:1080px;font-size:26px;line-height:1.5;font-weight:600;color:rgba(255,255,255,.7)}
  .mg-xtitle .sch b{display:block;font-size:30px;font-weight:800;color:#fff;letter-spacing:-.01em}`);
  MG.xtitle = {
    html: d => `<div class="l"><div class="logo"><svg viewBox="0 0 64 80">${PIN}</svg><b>UPA</b></div>
      <h1>Rent a Property <span class="g xg">in Daet</span></h1>
      <p class="pj">IT105 Final Project · Website Conversion</p></div>
      <div class="team">${(d.people || []).map(p => `<div class="tm"><b>${p.name}</b><span>${p.role}</span></div>`).join("")}</div>
      <p class="sch"><b>Group UPA · BSIT 2A</b>College of Computing and Multimedia Studies · University of Camarines Norte</p>`,
    render(el, lt, d) {
      const D = d.dur, cues = d.cues || [];   // cues: when each member says their name
      fadeOut(el, lt, D, 500);
      const lg = q(el, ".logo"); A.show(lg, lt, 200, { ms: 1000, dy: 30, blur: 10 });
      draw(q(el, ".pp"), lt, 200, 900); q(el, ".pp").style.fillOpacity = A.p(lt, 700, 500); q(el, ".ph").style.opacity = A.p(lt, 900, 400);
      A.rise(q(el, "h1"), lt, 500, { ms: 900, stagger: 70, dy: 40 });
      A.show(q(el, ".pj"), lt, 1100, { ms: 800, dy: 14 });
      A.show(q(el, ".sch"), lt, 1600, { ms: 800, dy: 14 });
      qa(el, ".tm").forEach((m, i) => {
        const k = A.show(m, lt, 2200 + i * 260, { ms: 800, dy: 24, dx: -20 });
        const on = lt >= cues[i] && (i === cues.length - 1 ? lt < D : lt < cues[i + 1]);
        const anyOn = lt >= cues[0];
        m.classList.toggle("on", on);
        m.style.opacity = k * (anyOn && !on ? 0.42 : 1);
        m.style.transform += ` scale(${on ? 1.03 : 1})`; m.style.transformOrigin = "0 50%";
      });
    }
  };

  /* ======================= PROBLEM (15 s): posts everywhere, marked up by hand ======================= */
  css(`.mg-xproblem .hd1{position:absolute;left:120px;top:120px;width:1500px}
  .mg-xproblem .po{position:absolute;padding:16px 18px 14px;border-radius:14px;background:#fff;color:#1c2330;box-shadow:0 26px 60px rgba(0,0,0,.5);font-size:19px;line-height:1.35}
  .mg-xproblem .po .hh{display:flex;align-items:center;gap:11px;margin-bottom:10px}
  .mg-xproblem .po .av{width:40px;height:40px;border-radius:50%;flex:none}
  .mg-xproblem .po .hh b{display:block;font-size:16px}.mg-xproblem .po .hh small{display:block;color:#8a93a3;font-size:13px}
  .mg-xproblem .po img{display:block;width:100%;height:190px;object-fit:cover;border-radius:10px;margin-top:10px}
  .mg-xproblem .po .ft{display:flex;justify-content:space-between;margin-top:10px;font-size:14px;color:#8a93a3}
  .mg-xproblem .gc{background:#EEF1F6;width:430px}
  .mg-xproblem .gc .bub{display:block;width:max-content;max-width:330px;padding:10px 14px;border-radius:16px;background:#fff;margin:6px 0;box-shadow:0 1px 2px rgba(0,0,0,.08);font-size:18px}
  .mg-xproblem .gc .bub.me{background:#2F7DE1;color:#fff;margin-left:auto}
  .mg-xproblem .gc .bub i{display:block;font-style:normal;font-size:12px;font-weight:700;color:#5a6b85;margin-bottom:2px}
  .mg-xproblem .sign{position:absolute;width:330px;padding:24px 22px 26px;background:#f6efd9;color:#26211b;text-align:center;box-shadow:0 26px 60px rgba(0,0,0,.5);font-family:"Caveat",cursive;font-weight:700;font-size:74px;line-height:.9}
  .mg-xproblem .sign small{display:block;font-size:36px;margin-top:10px;font-weight:600}
  .mg-xproblem .sign::before{content:"";position:absolute;left:50%;top:-12px;width:110px;height:26px;margin-left:-55px;background:rgba(255,255,255,.55);transform:rotate(-3deg)}
  .mg-xproblem .route{position:absolute;left:120px;top:880px;width:1300px;height:130px}
  .mg-xproblem .route svg{position:absolute;inset:0;overflow:visible}
  .mg-xproblem .route .rp{fill:none;stroke:rgba(255,255,255,.55);stroke-width:4;stroke-dasharray:2 14;stroke-linecap:round}
  .mg-xproblem .route .hs{position:absolute;top:44px;width:56px;height:56px;margin-left:-28px;border-radius:16px;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 2px rgba(255,255,255,.3);display:grid;place-items:center}
  .mg-xproblem .route .hs svg{position:static;width:30px;height:30px;fill:none;stroke:#fff;stroke-width:2}
  .mg-xproblem .route .hs em{position:absolute;right:-8px;top:-8px;width:24px;height:24px;border-radius:50%;background:#D9434F;display:grid;place-items:center;font-style:normal;font-size:15px;font-weight:800}`);
  MG.xproblem = {
    html: () => `<h2 class="xh hd1">Rentals in Daet are <span class="g">all over the place.</span></h2>
      <div class="po p1" style="left:120px;top:360px;width:420px"><div class="hh"><span class="av" style="background:linear-gradient(135deg,#9fb6d6,#5d7598)"></span><span><b>Rooms for Rent · Daet CamNorte</b><small>Group post · 2 days ago</small></span></div>Room for rent <span class="k1">near UCN</span>! <span class="k2">PM for price</span>.<img src="/images/listings/3-1.jpg"><div class="ft"><span>14 reactions</span><span>23 comments</span></div></div>
      <div class="po gc p2" style="left:600px;top:330px"><div class="hh"><span class="av" style="background:linear-gradient(135deg,#9ad1c4,#4e9b8c)"></span><span><b>Boarding house hunt</b><small>Group chat · 5 members</small></span></div>
        <span class="bub"><i>Kyla</i>May alam ba kayong bedspace malapit sa UCN?</span><span class="bub me">Meron daw sa Lag-on, PM mo si ate</span><span class="bub"><i>Kyla</i>Magkano daw?</span><span class="bub me">Di ko alam eh</span></div>
      <div class="sign p3" style="left:1370px;top:330px">ROOM FOR RENT<small>inquire inside</small></div>
      <div class="po p4" style="left:1050px;top:620px;width:350px;font-size:18px"><div class="hh"><span class="av" style="background:linear-gradient(135deg,#e7b98d,#b97a45)"></span><span><b>Daet Buy &amp; Sell</b><small>Post · 5 days ago</small></span></div>Apartment for rent, 2BR. <span class="k3">Message me for details.</span></div>
      <svg class="mk m1" style="left:0;top:0;width:1920px;height:1080px"><path class="c1" d=""/><path class="c2" d=""/><path class="c3" d=""/></svg>
      <span class="hn n1" style="font-size:46px">where exactly?</span><span class="hn n2" style="font-size:46px">how much?!</span><span class="hn n3" style="font-size:42px">no price, no address</span>
      <div class="route"><svg><path class="rp" d="M30,72 C200,10 300,130 450,72 S700,10 850,72 S1100,130 1240,60"/></svg>
        ${[150, 450, 760, 1050].map((x, i) => `<span class="hs" style="left:${x}px">${ic("home")}<em>${i + 1}</em></span>`).join("")}
        <span class="hn n4" style="left:1000px;top:-40px;font-size:48px">house after house...</span></div>`,
    init(el) {
      // hand-drawn rings around the vague parts of the posts (measured once with the posts at their resting angle)
      [[".p1", -3], [".p2", 2], [".p3", -5], [".p4", 3]].forEach(([s, r]) => { q(el, s).style.transform = `rotate(${r}deg)`; });
      const ring = (sel, path, ox = 0) => {
        const r = q(el, sel).getBoundingClientRect(), cx = r.x + r.width / 2 + ox, cy = r.y + r.height / 2, rx = r.width / 2 + 16, ry = r.height / 2 + 12;
        path.setAttribute("d", `M${cx - rx * .2},${cy - ry * 1.05} C${cx + rx * .9},${cy - ry * 1.2} ${cx + rx * 1.15},${cy + ry * .9} ${cx},${cy + ry} C${cx - rx * 1.1},${cy + ry * 1.05} ${cx - rx * 1.12},${cy - ry * .9} ${cx + rx * .15},${cy - ry * 1.15}`);
        return { cx, cy, rx, ry };
      };
      el._r = [ring(".k1", q(el, ".c1")), ring(".k2", q(el, ".c2")), ring(".k3", q(el, ".c3"))];
      const [a, b, c] = el._r;
      Object.assign(q(el, ".n1").style, { left: "118px", top: "292px", transform: "rotate(-4deg)" });
      Object.assign(q(el, ".n2").style, { left: "390px", top: "286px", transform: "rotate(3deg)" });
      Object.assign(q(el, ".n3").style, { left: c.cx - 170 + "px", top: c.cy + c.ry + 16 + "px" });
    },
    render(el, lt, d) {
      const D = d.dur || 15000;
      fadeOut(el, lt, D, 500);
      A.rise(q(el, ".hd1"), lt, 100, { ms: 900, dy: 40, stagger: 60 });
      const items = [[".p1", 1700, -3], [".p2", 4900, 2], [".p3", 6200, -5], [".p4", 7000, 3]];
      for (const [s, c, r] of items) {
        const e = q(el, s), k = A.p(lt, c, 900, "back");
        e.style.opacity = A.p(lt, c, 350);
        e.style.transform = `translateY(${(1 - k) * 90 + Math.sin((lt + c) / 1500) * 4}px) rotate(${r * k + Math.sin((lt + c) / 2100) * 0.4}deg) scale(${0.86 + 0.14 * k})`;
      }
      // the marker: rings and notes, written while Lheo says "no exact place or price"
      draw(q(el, ".c1"), lt, 7900, 600); write(q(el, ".n1"), lt, 8400, 700);
      draw(q(el, ".c2"), lt, 9300, 600); write(q(el, ".n2"), lt, 9800, 600);
      draw(q(el, ".c3"), lt, 10300, 550); write(q(el, ".n3"), lt, 10700, 700);
      // house after house
      const rt = q(el, ".route"); rt.style.opacity = A.p(lt, 11000, 400);
      const rp = q(rt, ".rp"); const L = rp.getTotalLength(); rp.style.strokeDasharray = `2 14`; rp.style.clipPath = `inset(0 ${(1 - A.p(lt, 11000, 2600, "inOut")) * 100}% 0 0)`;
      qa(rt, ".hs").forEach((h, i) => A.show(h, lt, 11200 + i * 600, { ms: 600, dy: 14, scale: .3, e: "back" }));
      write(q(el, ".n4"), lt, 13000, 900);
    }
  };

  /* ======================= OLD APP (17 s): the midterm Android app ======================= */
  css(`.mg-xold .hd1{position:absolute;left:120px;top:120px;width:1500px}
  .mg-xold .sub{position:absolute;left:124px;top:228px}
  .mg-xold .phn{top:318px;width:272px;height:590px}
  .mg-xold .lab{position:absolute;top:926px;width:340px;margin-left:-34px;text-align:center;font-size:44px}
  .mg-xold .web{left:820px;top:318px;width:640px}
  .mg-xold .now{position:absolute;left:820px;top:776px;font-size:56px;font-weight:800;letter-spacing:-.03em}
  .mg-xold .arw{position:absolute;left:0;top:0;width:1920px;height:1080px}
  .mg-xold .arw path{stroke:var(--amber2);stroke-width:6}`);
  const OLD = [["browse.jpg", "browse rooms"], ["saved.jpg", "save them"], ["map.jpg", "see them on a map"], ["schedule.png", "book a viewing"]];
  MG.xold = {
    html: d => `<h2 class="xh hd1">It started as an <span class="g">Android app.</span></h2>
      <p class="xl sub">Our midterm project, built in <b>Kotlin</b> with <b>XML layouts</b>.</p>
      ${OLD.map(([img], i) => `<div class="phn ph${i}" style="left:${120 + i * 322}px"><img src="/assets/android/${img}"></div>`).join("")}
      ${OLD.map(([, t], i) => `<span class="hn lab lb${i}" style="left:${120 + i * 322}px">${t}</span>`).join("")}
      <div class="shot web"><div class="bb"><i></i><i></i><i></i></div><img src="${d.shot || "/assets/shots/home.jpg"}"></div>
      <p class="now">Now, <span class="xg">a website.</span></p>
      <svg class="mk arw"><path d="M700,560 C740,530 770,530 812,556 M790,538 L814,557 L786,566"/></svg>`,
    render(el, lt, d) {
      const D = d.dur || 17000, cues = d.cues || [3600, 6500, 7600, 9100], T = d.turn || 11300;
      fadeOut(el, lt, D, 500);
      A.rise(q(el, ".hd1"), lt, 100, { ms: 900, dy: 40, stagger: 60 });
      A.show(q(el, ".sub"), lt, 900, { ms: 800, dy: 14 });
      const kt = A.p(lt, T, 1200, "inOut");
      OLD.forEach((_, i) => {
        const ph = q(el, ".ph" + i), lb = q(el, ".lb" + i);
        const kin = A.p(lt, 600 + i * 220, 1000, "expo");
        const on = lt >= cues[i] && lt < (cues[i + 1] ?? T);
        const lift = A.p(lt, cues[i], 400, "out") * (1 - A.p(lt, cues[i + 1] ?? T, 400, "out"));
        // at the turn, the phones gather on the left to make room for the website
        const x0 = 120 + i * 322, x1 = 120 + i * 140, s1 = 0.58;
        const x = A.lerp(x0, x1, kt), s = A.lerp(1, s1, kt);
        ph.style.left = x + "px"; ph.style.opacity = kin;
        ph.style.transform = `translateY(${(1 - kin) * 80 - lift * 18 + kt * 40}px) scale(${s * (1 + lift * 0.03)}) rotate(${kt * (i - 1.5) * 2.5}deg)`;
        ph.style.transformOrigin = "0 0";
        ph.style.boxShadow = `inset 0 0 0 2px ${on ? "#F4A259" : "#2a3242"},0 0 0 1px rgba(255,255,255,.08),0 30px 80px rgba(0,0,0,.55)${on ? ",0 0 60px rgba(244,162,89,.35)" : ""}`;
        write(lb, lt, cues[i] + 150, 650);
        lb.style.opacity = (lt > cues[i] + 150 ? 1 : 0) * (1 - kt);
      });
      const web = q(el, ".web"), kw = A.p(lt, T + 500, 1200, "expo");
      web.style.opacity = kw; web.style.transform = `translateX(${(1 - kw) * 160}px) perspective(1600px) rotateY(${-10 * (1 - kw) - 4}deg)`;
      A.show(q(el, ".now"), lt, T + 1300, { ms: 800, dy: 20, blur: 6 });
      draw(q(el, ".arw path"), lt, T + 900, 700);
    }
  };

  /* ======================= OVERVIEW (21 s): UPA AI first, then the 3D tours ======================= */
  css(`.mg-xover .hd1{position:absolute;left:120px;top:120px;width:1700px}
  .mg-xover .ai{position:absolute;left:120px;top:300px;width:930px;height:700px;border-radius:28px;padding:36px 40px;
    background:linear-gradient(160deg,rgba(123,108,255,.22),rgba(63,100,240,.08) 55%,rgba(255,255,255,.03));box-shadow:inset 0 0 0 1.5px rgba(160,150,255,.45),0 40px 100px rgba(0,0,0,.4)}
  .mg-xover .ai .xk{color:#C9C2FF}
  .mg-xover .ai h3{margin-top:8px;font-size:112px;line-height:1.05;font-weight:800;letter-spacing:-.05em;color:#fff}
  .mg-xover .ai h3 .g{background:linear-gradient(95deg,#C9C2FF,#9CCBFF 55%,#fff);-webkit-background-clip:text;background-clip:text;color:transparent;padding-right:6px}
  .mg-xover .row{position:absolute;left:40px;width:850px;height:150px;display:flex;align-items:center;gap:30px}
  .mg-xover .row .th{flex:none;width:260px;height:150px;border-radius:14px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,.18),0 16px 40px rgba(0,0,0,.4);background:#fff}
  .mg-xover .row .th img{width:100%;height:100%;object-fit:cover}
  .mg-xover .row b{font-size:42px;font-weight:800;letter-spacing:-.03em;line-height:1.05}
  .mg-xover .t3{position:absolute;left:1090px;top:300px;width:710px;height:330px;border-radius:24px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,.14),0 40px 100px rgba(0,0,0,.45)}
  .mg-xover .t3 img{width:100%;height:100%;object-fit:cover}
  .mg-xover .t3 .cap{position:absolute;left:0;right:0;bottom:0;padding:70px 30px 24px;background:linear-gradient(180deg,rgba(6,12,24,0),rgba(6,12,24,.88))}
  .mg-xover .t3 .cap b{display:block;font-size:44px;font-weight:800;letter-spacing:-.03em;line-height:1.05}
  .mg-xover .t3 .cap span{display:block;margin-top:8px;font-size:22px;font-weight:600;color:rgba(255,255,255,.78)}
  .mg-xover .plus{position:absolute;left:1094px;top:676px;width:350px;font-size:31px;line-height:1.5;font-weight:600;color:rgba(255,255,255,.74)}
  .mg-xover .plus b{display:block;color:#fff;font-size:22px;letter-spacing:.14em;text-transform:uppercase;margin-bottom:8px;color:var(--amber)}`);
  MG.xover = {
    html: d => `<h2 class="xh hd1">Everything the app did, <span class="g">and more.</span></h2>
      <div class="ai"><p class="xk">Main emerging technology</p><h3>UPA <span class="g">AI</span></h3>
        ${[["ai_search", "Searches the way you talk"], ["ai_chat", "Answers questions"], ["ai_write", "Writes listings"]].map(([s, t], i) => `<div class="row r${i}" style="top:${226 + i * 158}px"><span class="th"><img src="/assets/shots/${s}.jpg"></span><b>${t}</b></div>`).join("")}</div>
      <div class="t3"><img src="/assets/shots/tour.jpg"><div class="cap"><b>Walk-inside 3D tours</b><span>and AR, to see a place at real size</span></div></div>
      <p class="plus"><b>Plus</b>A map of Daet, booking, messages and an owner dashboard</p>`,
    render(el, lt, d) {
      const D = d.dur || 21000;
      fadeOut(el, lt, D, 600);
      A.rise(q(el, ".hd1"), lt, 100, { ms: 900, dy: 40, stagger: 60 });
      const ai = q(el, ".ai"); A.show(ai, lt, 3000, { ms: 1000, dy: 50, blur: 8 });
      A.rise(q(ai, "h3"), lt, 3300, { ms: 900, dy: 50 });
      [6100, 8100, 9700].forEach((c, i) => A.show(q(el, ".r" + i), lt, c, { ms: 800, dy: 0, dx: -40, blur: 6 }));
      const t3 = q(el, ".t3"), k3 = A.show(t3, lt, 11500, { ms: 1100, dy: 60, blur: 8 });
      q(t3, "img").style.transform = `scale(${1.08 - 0.06 * A.p(lt, 11500, 8000, "out")})`;
      A.show(q(el, ".plus"), lt, 14200, { ms: 800, dy: 16 });
      // a gentle push-in on UPA AI while Lheo hands over to Mervin
      ai.style.boxShadow = `inset 0 0 0 ${1.5 + A.p(lt, 16000, 800) * 1.5}px rgba(160,150,255,${0.45 + 0.4 * A.p(lt, 16000, 800)}),0 40px 100px rgba(0,0,0,.4)`;
    }
  };
})();
