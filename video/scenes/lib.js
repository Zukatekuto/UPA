/* Helpers shared by the segment scripts: timeline from script/script.js, stage state, fake dropdowns. */
const { P, BEATS, chapters, beat } = require("../script/script");

const CHAP = {
  ai:       { n: "02", ey: "Part 2 · System demonstration", title: "UPA AI", who: "mervin" },
  discover: { n: "02", ey: "Part 2 · System demonstration", title: "Discover &amp; 3D tours", who: "jaden" },
  owners:   { n: "02", ey: "Part 2 · System demonstration", title: "Accounts, booking &amp; owners", who: "mervin" },
  tech:     { n: "03", ey: "Part 3", title: "Technical explanation", who: "lheo" },
};

/* the members' responsibilities (from the project documentation), used by the team card */
const PEOPLE = [["lheo", ["Planned the Android-to-web conversion", "Connected pages to the data layer", "Node.js server and Render deployment"]],
  ["jaden", ["Web interface, animations and dark mode", "Map and barangay picker", "3D tour and AR viewer"]],
  ["mervin", ["App logic, validation and price check", "Integrated UPA AI", "Ran the system tests"]]].map(([k, does]) => ({ ...P[k], does }));

/* A segment renders beats [from..to] of the global timeline. Local time 0 = start of `from`. */
function segment(D, from, to) {
  const a = beat(from).a * 1000, b = beat(to).b * 1000;
  D.set("chapters", chapters); D.set("gt0", a);
  D.set("rail", { v: 1, t0: -9999 }); D.set("face", { v: 1, t0: -9999 }); D.set("win", { v: 1, t0: -9999, ms: 1 });
  D.set("group", { v: 0, t0: -9999 }); D.set("ptag", null); D.set("sub", beat(from).sub || "");
  const L = id => beat(id).a * 1000 - a;
  const s = {
    a, b, dur: b - a, L,
    E: id => beat(id).b * 1000 - a,
    at: (id, ms = 0) => D.until(L(id) + ms),
    end: () => D.until(b - a),
    speaker(who, t0 = -9999) { const p = P[who]; D.set("speaker", { name: p.name, role: p.role, ini: p.ini, t0 }); },
    /* full-screen chapter card at local time t0 */
    chapter(key, t0 = 0, dur = 3400) { const c = CHAP[key], p = P[c.who]; D.set("chap", { n: c.n, ey: c.ey, title: c.title, by: p.name, role: p.role, t0, dur }); },
    /* motion-graphics only: hide the rail, show the part tag at the top left */
    mgOnly(t0 = -9999) { D.set("rail", { v: 0, t0 }); D.set("ptag", { v: 1, t0 }); },
    /* feature card in the right rail */
    feat(id, t0, n, title, text, chips = []) {
      D.set("feat", { id, t0, html: `<div class="fn"><i></i>${n}</div><h3>${title}</h3><p>${text}</p><div class="chips">${chips.map(c => Array.isArray(c) ? `<span class="${c[1]}">${c[0]}</span>` : `<span>${c}</span>`).join("")}</div>` });
    },
    nofeat() { D.set("feat", null); },
    win(v, t0, ms) { D.set("win", { v: v ? 1 : 0, t0, ms: ms || (v ? 900 : 700) }); },
    mg(list) { D.set("mg", list); },
  };
  const first = beat(from); if (first.who && P[first.who]) s.speaker(first.who);
  return s;
}

/* Native <select> pop-ups are drawn by the OS and never reach a screenshot, so we show the same options as an
   in-page list, let the cursor pick one, then set the real select and fire its change event. */
async function pick(D, sel, value, { open = 650, dwell = 450, post = 500 } = {}) {
  await D.click(sel, { fake: true, post: 60 });
  await D.ev(([sel, value]) => {
    const s = document.querySelector(sel), r = s.getBoundingClientRect();
    const dark = document.documentElement.dataset.theme === "dark";
    const dd = document.createElement("div"); dd.id = "__dd";
    dd.style.cssText = `position:fixed;left:${r.left}px;top:${r.bottom + 6}px;min-width:${Math.max(r.width, 220)}px;max-height:360px;overflow:hidden;z-index:2147483000;border-radius:14px;padding:6px;font:500 15px/1.2 inherit;font-family:inherit;` +
      (dark ? "background:#1A2333;color:#E8EEF6;box-shadow:0 18px 40px rgba(0,0,0,.5),0 0 0 1px rgba(255,255,255,.1)" : "background:#fff;color:#17212F;box-shadow:0 18px 40px rgba(16,30,54,.2),0 0 0 1px rgba(16,30,54,.08)");
    for (const o of s.options) {
      const d = document.createElement("div"); d.textContent = o.text; d.dataset.v = o.value;
      d.style.cssText = `padding:10px 12px;border-radius:9px;white-space:nowrap;cursor:pointer;${o.selected ? "font-weight:700;" : ""}`;
      d.addEventListener("mouseenter", () => { d.style.background = dark ? "rgba(140,196,255,.16)" : "#E9F1FB"; d.style.color = dark ? "#fff" : "#185FA5"; });
      d.addEventListener("mouseleave", () => { d.style.background = ""; d.style.color = ""; });
      d.addEventListener("click", () => { s.value = d.dataset.v; s.dispatchEvent(new Event("input", { bubbles: true })); s.dispatchEvent(new Event("change", { bubbles: true })); dd.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "forwards" }); setTimeout(() => dd.remove(), 170); });
      dd.appendChild(d);
    }
    document.body.appendChild(dd);
    dd.animate([{ opacity: 0, transform: "translateY(-8px) scale(.98)" }, { opacity: 1, transform: "none" }], { duration: 200, easing: "cubic-bezier(.2,.8,.2,1)" });
    // keep the chosen option in view for long lists
    const t = [...dd.children].find(c => c.dataset.v === value); if (t && t.offsetTop > 300) dd.scrollTop = t.offsetTop - 150;
  }, [sel, value]);
  await D.wait(open);
  await D.move(`#__dd [data-v="${value}"]`, 650, { ax: 0.3 });
  await D.wait(dwell);
  await D.click(null, { post });
}

/* scroll the nearest scrollable container of `sel` (or the page) so that `sel` sits `off` px below its top */
async function scrollTo(D, sel, ms = 1100, off = 90) {
  await D.ev(([sel, ms, off]) => {
    const e = typeof sel === "string" ? [...document.querySelectorAll(sel)].find(x => x.getBoundingClientRect().height > 0) || document.querySelector(sel) : null;
    let c = e.parentElement;
    while (c && c !== document.body) { const st = getComputedStyle(c); if (/(auto|scroll)/.test(st.overflowY) && c.scrollHeight > c.clientHeight + 2) break; c = c.parentElement; }
    if (!c || c === document.body) c = document.scrollingElement;
    const top = e.getBoundingClientRect().top - (c === document.scrollingElement ? 0 : c.getBoundingClientRect().top) + c.scrollTop - off;
    window.__vt.scrollTo(c, top, ms);
  }, [sel, ms, off]);
  await D.wait(ms);
}
/* find an element by text and tag it so selectors can reach it */
async function tag(D, sel, re, name) {
  return D.ev(([sel, re, name]) => { const e = [...document.querySelectorAll(sel)].find(x => new RegExp(re, "i").test(x.textContent)); if (e) e.setAttribute("data-k", name); return !!e; }, [sel, re, name]);
}
/* reveal-on-scroll elements above a section, so a long scroll doesn't pass through empty bands */
async function revealUpTo(D, sel) {
  await D.ev(sel => { const lim = document.querySelector(sel).getBoundingClientRect().top + scrollY; document.querySelectorAll(".reveal,[data-split]").forEach(e => { if (e.getBoundingClientRect().top + scrollY < lim - 40) e.classList.add("in"); }); }, sel);
}
const signedIn = id => `(() => { try { if (!localStorage.getItem("upa3_sess") && !sessionStorage.getItem("__seed")) { localStorage.setItem("upa3_sess", "${id}"); } sessionStorage.setItem("__seed", "1"); } catch (e) {} })();`;
module.exports = { segment, pick, scrollTo, tag, revealUpTo, signedIn, PEOPLE, CHAP, P, beat, BEATS, chapters };
