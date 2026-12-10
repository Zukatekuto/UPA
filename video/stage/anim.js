/* Small animation kit. Every value is a pure function of time, so any frame can be rendered on its own. */
const A = (() => {
  const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const E = {
    lin: k => k,
    out: k => 1 - Math.pow(1 - k, 3),
    out4: k => 1 - Math.pow(1 - k, 4),
    expo: k => k >= 1 ? 1 : 1 - Math.pow(2, -10 * k),
    inOut: k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2,
    quint: k => k < .5 ? 16 * k ** 5 : 1 - Math.pow(-2 * k + 2, 5) / 2,
    in: k => k * k * k,
    back: k => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); },
  };
  /* progress 0..1 of a window [t0, t0+ms] with easing */
  const p = (t, t0, ms, e = "out") => (E[e] || E.out)(cl((t - t0) / ms));
  /* in/out envelope: rises over inMs from t0, falls over outMs ending at t1 */
  const env = (t, t0, t1, inMs = 500, outMs = 400, ei = "out", eo = "in") => {
    if (t1 != null && t > t1 - outMs) return 1 - (E[eo] || E.in)(cl((t - (t1 - outMs)) / outMs));
    return (E[ei] || E.out)(cl((t - t0) / inMs));
  };
  const lerp = (a, b, k) => a + (b - a) * k;
  const css = (el, o) => { for (const k in o) el.style[k] = o[k]; };
  /* split text of an element into word spans (keeps child elements like <span class="g">) */
  function words(el) {
    if (el._w) return el._w;
    const out = [];
    const walk = n => {
      for (const c of [...n.childNodes]) {
        if (c.nodeType === 3) {
          const f = document.createDocumentFragment();
          for (const part of c.textContent.split(/(\s+)/)) {
            if (!part) continue;
            if (/^\s+$/.test(part)) { f.appendChild(document.createTextNode(part)); continue; }
            const s = document.createElement("span"); s.className = "w"; s.textContent = part; f.appendChild(s); out.push(s);
          }
          c.replaceWith(f);
        } else if (c.nodeType === 1 && !c.classList.contains("w")) {
          if (c.classList.contains("keep") || c.classList.contains("g")) { c.classList.add("w"); out.push(c); } else walk(c);
        }
      }
    };
    walk(el); el._w = out; return out;
  }
  /* staggered rise of words */
  function rise(el, t, t0, { stagger = 45, ms = 700, dy = 34, blur = 8, e = "expo", out = null, outMs = 350 } = {}) {
    const ws = words(el);
    ws.forEach((w, i) => {
      let k = p(t, t0 + i * stagger, ms, e);
      if (out != null) k *= 1 - p(t, out + i * 12, outMs, "in");
      w.style.opacity = k;
      w.style.transform = `translateY(${(1 - k) * dy}px)`;
      w.style.filter = blur && k < 1 ? `blur(${(1 - k) * blur}px)` : "none";
    });
  }
  /* fade + rise of a whole block */
  function show(el, t, t0, { ms = 650, dy = 26, scale = 0, e = "expo", out = null, outMs = 350, blur = 0, dx = 0 } = {}) {
    let k = p(t, t0, ms, e);
    if (out != null) k *= 1 - p(t, out, outMs, "in");
    el.style.opacity = k;
    el.style.transform = `translate(${(1 - k) * dx}px,${(1 - k) * dy}px)` + (scale ? ` scale(${1 - (1 - k) * scale})` : "");
    if (blur) el.style.filter = k < 1 ? `blur(${(1 - k) * blur}px)` : "none";
    return k;
  }
  const mmss = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };
  const h = (html) => { const d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstElementChild; };
  return { cl, E, p, env, lerp, css, words, rise, show, mmss, h };
})();
