/* Virtual time for frame-exact capture.
   Injected into every frame before any page script runs. Page clocks (Date, performance.now,
   timers, requestAnimationFrame) and every CSS/Web animation stop following the wall clock and
   only move when the renderer calls __vt.advance(ms). Each video frame therefore shows the page
   exactly 1/60 s later than the last one, however long the frame took to capture. */
(() => {
  if (window.__vt) return;
  const EPOCH = 1796866200000; // Thu 10 Dec 2026, 09:30 Manila — a fixed date keeps renders identical
  const R = {
    setTimeout: window.setTimeout.bind(window), clearTimeout: window.clearTimeout.bind(window),
    now: performance.now.bind(performance), Date: window.Date, raf: window.requestAnimationFrame.bind(window)
  };
  let now = 0, seq = 1;
  try { if (window.top !== window && window.top.__vt) now = window.top.__vt.now; } catch (e) {}
  const timers = new Map();           // id -> {t, fn, args, every}
  let rafQ = new Map();               // id -> cb
  const mc = new MessageChannel();    // fast real macrotask yield, lets promise chains settle
  const yieldReal = () => new Promise(r => { mc.port1.onmessage = () => r(); mc.port2.postMessage(0); });

  // ---- Date ----
  const RD = R.Date;
  function VDate(...a) {
    if (!new.target) return new RD(EPOCH + now).toString();
    return a.length ? new RD(...a) : new RD(EPOCH + now);
  }
  VDate.prototype = RD.prototype;
  VDate.now = () => EPOCH + Math.floor(now);
  VDate.parse = RD.parse; VDate.UTC = RD.UTC;
  Object.defineProperty(VDate.prototype, 'constructor', { value: VDate });
  window.Date = VDate;
  performance.now = () => now;
  try { Object.defineProperty(document, 'timeline', { value: document.timeline }); } catch (e) {}

  // ---- timers ----
  window.setTimeout = (fn, d = 0, ...args) => { const id = seq++; timers.set(id, { t: now + Math.max(0, +d || 0), fn, args }); return id; };
  window.setInterval = (fn, d = 0, ...args) => { const id = seq++; const every = Math.max(4, +d || 0); timers.set(id, { t: now + every, fn, args, every }); return id; };
  window.clearTimeout = window.clearInterval = id => { timers.delete(id); };
  window.requestAnimationFrame = cb => { const id = seq++; rafQ.set(id, cb); return id; };
  window.cancelAnimationFrame = id => { rafQ.delete(id); };
  window.requestIdleCallback = (cb, o) => window.setTimeout(() => cb({ didTimeout: false, timeRemaining: () => 8 }), 1);
  window.cancelIdleCallback = id => window.clearTimeout(id);

  // ---- smooth scrolling in virtual time ----
  const css = document.createElement('style');
  css.textContent = '*,html{scroll-behavior:auto!important}';
  const addCss = () => (document.head || document.documentElement).appendChild(css);
  if (document.documentElement) addCss(); else document.addEventListener('DOMContentLoaded', addCss);
  const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const tweens = new Map(); // element -> tween
  function tween(el, from, to, ms = 650) {
    if (from[0] === to[0] && from[1] === to[1]) return;
    tweens.set(el, { from, to, t0: now, ms });
  }
  function stepTweens() {
    for (const [el, w] of tweens) {
      const k = Math.min(1, (now - w.t0) / w.ms), e = ease(k);
      el.scrollLeft = w.from[0] + (w.to[0] - w.from[0]) * e;
      el.scrollTop = w.from[1] + (w.to[1] - w.from[1]) * e;
      if (k >= 1) { tweens.delete(el); el.dispatchEvent(new Event('scrollend')); }
    }
  }
  const scrollers = el => {
    const out = [];
    for (let e = el.parentElement; e; e = e.parentElement) {
      const s = getComputedStyle(e);
      if ((e.scrollHeight > e.clientHeight && /(auto|scroll)/.test(s.overflowY)) || (e.scrollWidth > e.clientWidth && /(auto|scroll)/.test(s.overflowX))) out.push(e);
    }
    const se = document.scrollingElement; if (se && !out.includes(se)) out.push(se);
    return out;
  };
  const SIV = Element.prototype.scrollIntoView;
  Element.prototype.scrollIntoView = function (arg) {
    const smooth = arg && typeof arg === 'object' && arg.behavior === 'smooth';
    if (!smooth || !window.__vt.smooth) return SIV.call(this, arg && typeof arg === 'object' ? { ...arg, behavior: 'instant' } : arg);
    const ss = scrollers(this), before = ss.map(e => [e.scrollLeft, e.scrollTop]);
    SIV.call(this, { ...arg, behavior: 'instant' });
    const after = ss.map(e => [e.scrollLeft, e.scrollTop]);
    ss.forEach((e, i) => { e.scrollLeft = before[i][0]; e.scrollTop = before[i][1]; tween(e, before[i], after[i]); });
  };
  const patchScroll = (proto, name, isBy) => {
    const orig = proto[name];
    proto[name] = function (a, b) {
      const el = this === window ? document.scrollingElement : this;
      let o = a && typeof a === 'object' ? { ...a } : { left: a, top: b };
      if (o.behavior !== 'smooth' || !window.__vt.smooth) { if (typeof a === 'object' && a) a = { ...a, behavior: 'instant' }; return orig.call(this, a, b); }
      const from = [el.scrollLeft, el.scrollTop];
      let to = [o.left ?? (isBy ? 0 : from[0]), o.top ?? (isBy ? 0 : from[1])];
      if (isBy) to = [from[0] + to[0], from[1] + to[1]];
      const maxX = el.scrollWidth - el.clientWidth, maxY = el.scrollHeight - el.clientHeight;
      to = [Math.max(0, Math.min(maxX, to[0])), Math.max(0, Math.min(maxY, to[1]))];
      tween(el, from, to);
    };
  };
  patchScroll(window, 'scrollTo'); patchScroll(window, 'scroll'); patchScroll(window, 'scrollBy', true);
  patchScroll(Element.prototype, 'scrollTo'); patchScroll(Element.prototype, 'scroll'); patchScroll(Element.prototype, 'scrollBy', true);

  // ---- web / CSS animations follow virtual time ----
  const starts = new WeakMap();
  function syncAnims() {
    let list;
    try { list = document.getAnimations(); } catch (e) { return; }
    for (const a of list) {
      let st = starts.get(a);
      if (st === undefined) {
        const ct = a.currentTime == null ? 0 : +a.currentTime;
        st = now - ct / (a.playbackRate || 1);
        starts.set(a, st);
      }
      if (a.playState === 'running' || a.playState === 'pending') a.pause();
      if (a.playState === 'paused' || a.playState === 'finished') {
        try { a.currentTime = (now - st) * (a.playbackRate || 1); } catch (e) {}
      }
    }
  }

  async function advance(to) {
    // timers in order, each followed by a real yield so promise chains (await wait(55)) re-arm on time
    for (let guard = 0; guard < 5000; guard++) {
      let next = null;
      for (const [id, x] of timers) if (x.t <= to && (!next || x.t < next[1].t || (x.t === next[1].t && id < next[0]))) next = [id, x];
      if (!next) break;
      const [id, x] = next;
      now = Math.max(now, x.t);
      if (x.every) x.t += x.every; else timers.delete(id);
      try { typeof x.fn === 'function' ? x.fn(...x.args) : eval(String(x.fn)); } catch (e) { console.error(e); }
      await yieldReal();
    }
    now = to;
    stepTweens();
    const q = rafQ; rafQ = new Map();
    for (const cb of q.values()) { try { cb(now); } catch (e) { console.error(e); } }
    await yieldReal();
    syncAnims();
  }
  const scrollTo = (el, top, ms = 900) => { el = el || document.scrollingElement; tween(el, [el.scrollLeft, el.scrollTop], [el.scrollLeft, Math.max(0, Math.min(el.scrollHeight - el.clientHeight, top))], ms); };
  // lazy images would pop in on their own (real) schedule: load them all eagerly, and let the renderer wait for them
  const eager = n => { if (n.tagName === 'IMG' && n.loading === 'lazy') n.loading = 'eager'; if (n.querySelectorAll) n.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager'); };
  new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) eager(n); }).observe(document, { childList: true, subtree: true });
  const onScreen = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth; };
  const pendingEls = () => [...[...document.images].filter(i => !i.complete && i.getAttribute('src') && onScreen(i)), ...[...document.querySelectorAll('model-viewer')].filter(m => m.src && !m.loaded && onScreen(m)), ...[...document.querySelectorAll('.t3load')].filter(onScreen)];
  const pending = () => pendingEls().length;
  const pendingList = () => pendingEls().map(e => e.classList && e.classList.contains('t3load') ? 't3d:' + e.textContent.trim() : (e.tagName === 'IMG' ? e.loading + ':' : 'mv:') + String(e.src).slice(-50));
  window.__vt = { advance, get now() { return now; }, smooth: true, EPOCH, realTimeout: R.setTimeout, scrollTo, pending, pendingList };
})();
