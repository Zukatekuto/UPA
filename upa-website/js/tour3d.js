/* UPA 3D tour viewer (classic script, loaded on demand by app.js after js/vendor/three.bundle.min.js;
   it works from a web address and when the site is opened from the files).
   - "Walk inside": first-person view at eye height. Joystick (or WASD / arrow keys) to walk,
     drag to look around, pinch or scroll to zoom, optional "Motion" mode that follows the phone's gyroscope.
   - "Dollhouse": the whole unit from above with the ceiling lifted off; tap a room to walk into it.
   - 360° photos: an equirectangular photo wrapped around you, drag or move the phone to look around.
   The demo interiors (images/models/*.glb) carry their floor plan in the scene extras (walkable areas,
   furniture footprints, lights and named viewpoints). Owner-uploaded scans are fitted automatically. */
(() => {
const THREE = window.THREE;

const coarse = matchMedia('(pointer:coarse)').matches;
const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
const RAD = Math.PI / 180, R = .18; /* body radius for collisions, metres */
const ICON = {
  walk: 'M13 4a1.5 1.5 0 1 0 0-.01M9 21l2-6 2.5 2V21M7 12.5l2.5-3.5h3.5l2 3 2.5 1M11.2 9.3L10 14',
  doll: 'M3 10.5L12 4l9 6.5M5 9v10h14V9M9 19v-5h6v5',
  gyro: 'M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2M2 9c0-2 1-4 3-5M22 9c0-2-1-4-3-5',
  ar: 'M12 2.5l8.5 4.75v9.5L12 21.5l-8.5-4.75v-9.5zM3.5 7.25L12 12l8.5-4.75M12 12v9.5',
  pin: 'M12 22s-7-6.4-7-12a7 7 0 0 1 14 0c0 5.6-7 12-7 12z',
};
const ic = d => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };

async function mount(stage, opts) {
  const { src, kind = 'model', onReady, onError, arSlot, loadModelViewer } = opts;
  const root = document.createElement('div'); root.className = 't3d' + (kind === 'pano' ? ' pano' : '');
  root.innerHTML = `<canvas class="t3c" tabindex="0" aria-label="${kind === 'pano' ? '360 degree photo' : '3D view'}. Drag to look around${kind === 'pano' ? '' : ', use the joystick or W A S D keys to walk'}."></canvas>
   <div class="t3top">${kind === 'pano' ? '' : `<div class="t3seg" role="group" aria-label="View"><button type="button" data-m="walk" aria-pressed="true">${ic(ICON.walk)}<span>Walk inside</span></button><button type="button" data-m="doll" aria-pressed="false">${ic(ICON.doll)}<span>Dollhouse</span></button></div>`}
    <span class="sp"></span><button type="button" class="t3btn" data-a="gyro" aria-pressed="false" hidden>${ic(ICON.gyro)}<span>Motion</span></button></div>
   <canvas class="t3map" hidden aria-hidden="true"></canvas>
   <div class="t3joy" hidden aria-hidden="true"><i></i></div>
   <div class="t3spots" role="toolbar" aria-label="Go to a room" hidden></div>
   <p class="t3tip" role="status"></p>
   <div class="t3load"><span class="spin"></span><span class="t3pct">Loading 3D tour…</span></div>`;
  stage.appendChild(root);
  const $ = s => root.querySelector(s);
  const canvas = $('.t3c'), mapC = $('.t3map'), joy = $('.t3joy'), knob = joy.firstElementChild, tip = $('.t3tip');

  /* ---------- renderer ---------- */
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { root.remove(); onError?.(new Error('WebGL is turned off or not supported in this browser.')); return { dispose() {} }; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(70, 1, .03, 400);
  camera.rotation.order = 'YXZ';
  const pmrem = new THREE.PMREMGenerator(renderer);
  const disposers = [];

  /* ---------- state ---------- */
  const S = { mode: kind === 'pano' ? 'pano' : 'walk', x: 0, z: 0, floor: 0, eye: 1.6, yaw: 0, pitch: 0, zoom: 1, tx: 0, tz: 0, tyaw: null, tpitch: null,
    joy: { x: 0, y: 0 }, keys: new Set(), bob: 0, gyro: false, yawOff: 0, orbit: { th: .7, ph: .72, r: 10, c: new THREE.Vector3() }, anim: null, dirty: true, meta: null, walkable: false };
  let raf = 0, last = performance.now(), alive = true, model = null;

  const resize = () => {
    const w = stage.clientWidth || 1, h = stage.clientHeight || 1; renderer.setSize(w, h, false); camera.aspect = w / h; setFov(); S.dirty = true;
    const r = Math.round(Math.min(140, Math.max(96, w * .26))), dpr = Math.min(2, devicePixelRatio || 1); mapC.width = mapC.height = r * dpr; mapC.style.width = mapC.style.height = r + 'px';
  };
  /* a wider view on tall phone screens so the room doesn't feel cramped */
  const setFov = () => { const base = camera.aspect < 1 ? 80 : 66; camera.fov = clamp(base / S.zoom, 22, 100); camera.updateProjectionMatrix(); };
  const ro = new ResizeObserver(resize); ro.observe(stage);

  async function loadPano() {
    const tex = await new THREE.TextureLoader().loadAsync(src); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const geo = new THREE.SphereGeometry(60, 72, 40); geo.scale(-1, 1, 1);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex })); scene.add(m); disposers.push(geo, m.material, tex);
    S.eye = 0; S.floor = 0; S.yaw = Math.PI / 2; S.pitch = 0; /* start facing the centre of the photo */
    onReady?.({ kind: 'pano' });
  }

  async function loadModel() {
    const pct = $('.t3pct');
    const gltf = await new THREE.GLTFLoader().loadAsync(src, e => { if (pct) pct.textContent = e.total ? `Loading 3D tour… ${Math.round(e.loaded / e.total * 100)}%` : `Loading 3D tour… ${(e.loaded / 1e6).toFixed(1)} MB`; });
    model = gltf.scene; scene.add(model);
    const meta = model.userData?.upa || null; S.meta = meta;
    scene.environment = pmrem.fromScene(new THREE.RoomEnvironment(), .04).texture; disposers.push(scene.environment);
    scene.environmentIntensity = meta ? .42 : .9;
    scene.background = new THREE.Color(meta ? '#dfe8ee' : '#eef2f5');
    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    model.traverse(o => {
      if (!o.isMesh) return;
      let layer = 'main', p = o; while (p && p !== model) { const m = /^(main|ceil|ao|out)_/.exec(p.name || ''); if (m) { layer = m[1]; break; } p = p.parent; }
      o.userData.layer = layer;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const mt of mats) { for (const k of ['map', 'emissiveMap', 'normalMap', 'roughnessMap']) if (mt[k]) mt[k].anisotropy = maxAniso; disposers.push(mt); }
      disposers.push(o.geometry);
      const unlit = mats.some(m => m.isMeshBasicMaterial), clear = mats.some(m => m.transparent);
      o.castShadow = !!meta && (layer === 'main' || layer === 'ceil') && !unlit && !clear;
      o.receiveShadow = !unlit;
      if (layer === 'ao') { o.renderOrder = 1; for (const m of mats) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -2; } }
      if (clear) o.renderOrder = 2;
      if (layer === 'out') o.frustumCulled = false;
    });
    /* size of the unit itself (not the sky around it) */
    const box = new THREE.Box3(); model.updateMatrixWorld(true); model.traverse(o => { if (o.isMesh && o.userData.layer !== 'out') box.expandByObject(o); });
    const size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
    /* lights */
    scene.add(new THREE.HemisphereLight('#fff6ea', '#7b6a58', meta ? .55 : 1.1));
    if (meta) {
      const sunDir = new THREE.Vector3(...(meta.sun || [.4, -.6, .7])).normalize(), sun = new THREE.DirectionalLight('#fff0d8', 4.2);
      const span = Math.max(size.x, size.z) * .75 + 1;
      sun.position.copy(ctr).addScaledVector(sunDir, -20); sun.target.position.copy(ctr); scene.add(sun, sun.target);
      sun.castShadow = true; const sc = sun.shadow.camera; sc.left = -span; sc.right = span; sc.top = span; sc.bottom = -span; sc.near = 1; sc.far = 45;
      sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .025; sun.shadow.radius = 4;
      const lights = [...(meta.lights || [])].sort((a, b) => b[3] - a[3]).slice(0, coarse ? 6 : 10);
      for (const [x, y, z, k] of lights) { const l = new THREE.PointLight('#ffdcb0', 2.6 * k, 9, 2); l.position.set(x, y, z); scene.add(l); }
      S.floor = 0; S.eye = meta.eye || 1.6;
    } else {
      const d = new THREE.DirectionalLight('#ffffff', 1.6); d.position.set(ctr.x + 3, box.max.y + 6, ctr.z + 4); scene.add(d);
      S.floor = box.min.y; S.eye = 1.55;
    }
    /* walking: demo units use their floor plan; an uploaded scan that looks like a room gets a box around it */
    const roomLike = size.y > 1.7 && size.y < 6 && size.x > 1.6 && size.z > 1.6;
    if (meta?.walk?.length) S.walkable = true;
    else if (roomLike) { S.meta = { walk: [[box.min.x + .35, box.min.z + .35, box.max.x - .35, box.max.z - .35]], blocks: [], spots: [], eye: 1.55 }; S.walkable = true; }
    S.orbit.c.copy(ctr); S.orbit.c.y = Math.min(ctr.y, S.floor + 1);
    S.orbit.r = clamp(Math.max(size.x, size.z) * 1.0 + 2.2, 3, 60); S.orbit.rMin = S.orbit.r * .35; S.orbit.rMax = S.orbit.r * 2.2;
    S.bounds = { x0: box.min.x, z0: box.min.z, x1: box.max.x, z1: box.max.z };
    if (S.walkable) { const sp = S.meta.spots?.[S.meta.start || 0]; if (sp) place(sp.x, sp.z, sp.yaw * RAD); else place(ctr.x, ctr.z, 0); }
    else setMode('doll', true);
    renderer.shadowMap.needsUpdate = true;
    /* room shortcuts */
    const spots = S.meta?.spots || [];
    if (spots.length) { const bar = $('.t3spots'); bar.innerHTML = spots.map((s, i) => `<button type="button" class="chip sm" data-spot="${i}">${ic(ICON.pin)}${esc(s.name)}</button>`).join(''); bar.hidden = false; }
    if (S.walkable) { joy.hidden = false; mapC.hidden = false; } else root.querySelector('.t3seg')?.setAttribute('hidden', '');
    const dims = meta?.size || [size.x, size.z];
    onReady?.({ kind: 'model', size: dims, meta: !!meta });
    setupAR();
  }

  /* ---------- walking & collisions ---------- */
  function free(x, z) {
    const m = S.meta; if (!m) return true;
    if (!m.walk.some(r => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3])) return false;
    return !(m.blocks || []).some(b => x > b[0] - R && x < b[2] + R && z > b[1] - R && z < b[3] + R);
  }
  function nearestFree(x, z) {
    if (free(x, z)) return [x, z];
    for (let r = .1; r < 3; r += .1) for (let a = 0; a < 16; a++) { const nx = x + Math.cos(a / 16 * Math.PI * 2) * r, nz = z + Math.sin(a / 16 * Math.PI * 2) * r; if (free(nx, nz)) return [nx, nz]; }
    const w = S.meta.walk[0]; return [(w[0] + w[2]) / 2, (w[1] + w[3]) / 2];
  }
  function place(x, z, yaw) { [S.x, S.z] = nearestFree(x, z); S.yaw = yaw; S.pitch = -.05; S.dirty = true; }
  function move(dx, dz) {
    if (!dx && !dz) return false;
    const x = S.x + dx, z = S.z + dz;
    if (free(x, z)) { S.x = x; S.z = z; return true; }
    if (free(x, S.z)) { S.x = x; return true; }
    if (free(S.x, z)) { S.z = z; return true; }
    return false;
  }
  function heading() { if (!S.gyro) return S.yaw; const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ'); return e.y; }
  function goSpot(i) {
    const s = S.meta?.spots?.[i]; if (!s) return; if (S.mode !== 'walk') setMode('walk');
    const [x, z] = nearestFree(s.x, s.z), y0 = heading(), dy = angDiff(y0, s.yaw * RAD);
    const from = { x: S.x, z: S.z, yaw: y0, pitch: S.pitch }, t0 = performance.now(), dur = reduce ? 1 : 650;
    if (S.gyro) S.yawOff += dy;
    S.anim = t => { const k = clamp((t - t0) / dur, 0, 1), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; S.x = from.x + (x - from.x) * e; S.z = from.z + (z - from.z) * e; if (!S.gyro) { S.yaw = from.yaw + dy * e; S.pitch = from.pitch * (1 - e) - .05 * e; } if (k >= 1) S.anim = null; };
    root.querySelectorAll('[data-spot]').forEach(b => b.setAttribute('aria-current', b.dataset.spot == i ? 'true' : 'false'));
  }
  function setMode(m, quiet) {
    if (S.mode === m || kind === 'pano') return; S.mode = m;
    root.querySelectorAll('[data-m]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === m)));
    root.classList.toggle('doll', m === 'doll');
    model?.traverse(o => { if (o.isMesh && (o.userData.layer === 'ceil' || o.userData.layer === 'out')) o.visible = m === 'walk'; });
    joy.hidden = m !== 'walk' || !S.walkable; mapC.hidden = m !== 'walk' || !S.walkable;
    if (m === 'doll') { S.orbit.th = Math.atan2(S.x - S.orbit.c.x, S.z - S.orbit.c.z) || .7; if (S.gyro) toggleGyro(false); if (!quiet) showTip(S.walkable ? 'Drag to turn · tap a room to walk into it' : 'Drag to turn · pinch or scroll to zoom'); }
    else if (!quiet) showTip('Joystick to walk · drag to look around');
    S.zoom = 1; setFov(); S.dirty = true;
  }

  /* ---------- gyroscope ("Motion") ---------- */
  const ori = { a: null, b: 0, g: 0 }, gq = new THREE.Quaternion(), q1 = new THREE.Quaternion(-Math.sqrt(.5), 0, 0, Math.sqrt(.5)), zee = new THREE.Vector3(0, 0, 1), eul = new THREE.Euler(), q0 = new THREE.Quaternion(), qy = new THREE.Quaternion();
  const onOri = e => { if (e.alpha == null) return; ori.a = e.alpha; ori.b = e.beta; ori.g = e.gamma; S.dirty = true; };
  function deviceQ(out) {
    const so = (screen.orientation?.angle ?? window.orientation ?? 0) * RAD;
    eul.set(ori.b * RAD, ori.a * RAD, -ori.g * RAD, 'YXZ'); out.setFromEuler(eul); out.multiply(q1); out.multiply(q0.setFromAxisAngle(zee, -so)); return out;
  }
  const gyroBtn = $('[data-a="gyro"]');
  if (coarse && 'DeviceOrientationEvent' in window) gyroBtn.hidden = false;
  async function toggleGyro(on) {
    if (on) {
      try { if (typeof DeviceOrientationEvent.requestPermission === 'function' && await DeviceOrientationEvent.requestPermission() !== 'granted') return showTip('Motion access was not allowed. You can still drag to look around.'); }
      catch { return showTip('Motion access was not allowed. You can still drag to look around.'); }
      addEventListener('deviceorientation', onOri);
      const t0 = performance.now(); while (ori.a == null && performance.now() - t0 < 1200) await new Promise(r => setTimeout(r, 60));
      if (ori.a == null) { removeEventListener('deviceorientation', onOri); return showTip("This phone isn't sharing motion data with the browser. Drag to look around instead."); }
      S.yawOff = S.yaw - new THREE.Euler().setFromQuaternion(deviceQ(gq), 'YXZ').y; S.gyro = true; showTip('Move your phone to look around');
    } else {
      if (S.gyro) { const e = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ'); S.yaw = e.y; S.pitch = clamp(e.x, -1.3, 1.3); }
      S.gyro = false; removeEventListener('deviceorientation', onOri); ori.a = null;
    }
    gyroBtn.setAttribute('aria-pressed', String(S.gyro)); S.dirty = true;
  }

  /* ---------- input ---------- */
  const ptrs = new Map(); let pinch0 = 0, zoom0 = 1, r0 = 0, tap = null;
  function bind() {
    canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); tap = ptrs.size === 1 ? { x: e.clientX, y: e.clientY, t: performance.now() } : null; if (ptrs.size === 2) { pinch0 = dist(); zoom0 = S.zoom; r0 = S.orbit.r; } root.classList.add('busy'); });
    canvas.addEventListener('pointermove', e => {
      const p = ptrs.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 8) tap = null;
      if (ptrs.size === 2) { const d = dist(); if (pinch0 > 0) { if (S.mode === 'doll') S.orbit.r = clamp(r0 * pinch0 / d, S.orbit.rMin, S.orbit.rMax); else { S.zoom = clamp(zoom0 * d / pinch0, 1, 3); setFov(); } } S.dirty = true; return; }
      const k = camera.fov * RAD / (stage.clientHeight || 600);
      if (S.mode === 'doll') { S.orbit.th -= dx * .008; S.orbit.ph = clamp(S.orbit.ph - dy * .006, .25, 1.45); }
      else if (S.gyro) S.yawOff += dx * k;
      else { S.yaw += dx * k; S.pitch = clamp(S.pitch + dy * k, -1.35, 1.35); }
      S.anim = null; S.dirty = true;
    });
    const up = e => {
      ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch0 = 0; if (!ptrs.size) root.classList.remove('busy');
      if (tap && performance.now() - tap.t < 400 && S.mode === 'doll' && S.walkable) walkInto(e);
      tap = null;
    };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { e.preventDefault(); if (S.mode === 'doll') S.orbit.r = clamp(S.orbit.r * Math.exp(e.deltaY * .0012), S.orbit.rMin, S.orbit.rMax); else { S.zoom = clamp(S.zoom * Math.exp(-e.deltaY * .0015), 1, 3); setFov(); } S.dirty = true; }, { passive: false });
    canvas.addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { e.preventDefault(); S.keys.add(k); } });
    canvas.addEventListener('keyup', e => S.keys.delete(e.key.toLowerCase()));
    canvas.addEventListener('blur', () => S.keys.clear());
    /* joystick */
    let jid = null;
    const jset = e => { const r = joy.getBoundingClientRect(), rad = r.width / 2; let x = (e.clientX - r.left - rad) / rad, y = (e.clientY - r.top - rad) / rad; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } S.joy.x = x; S.joy.y = y; knob.style.transform = `translate(${x * rad * .55}px,${y * rad * .55}px)`; };
    joy.addEventListener('pointerdown', e => { e.preventDefault(); jid = e.pointerId; joy.setPointerCapture(jid); joy.classList.add('on'); jset(e); S.anim = null; hideTip(); });
    joy.addEventListener('pointermove', e => { if (e.pointerId === jid) jset(e); });
    const jend = e => { if (e.pointerId !== jid) return; jid = null; S.joy.x = S.joy.y = 0; knob.style.transform = ''; joy.classList.remove('on'); };
    joy.addEventListener('pointerup', jend); joy.addEventListener('pointercancel', jend);
    root.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.m) setMode(b.dataset.m);
      else if (b.dataset.spot) goSpot(+b.dataset.spot);
      else if (b.dataset.a === 'gyro') toggleGyro(!S.gyro);
    });
    document.addEventListener('visibilitychange', onVis);
  }
  const dist = () => { const [a, b] = [...ptrs.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  const onVis = () => { if (document.hidden) { cancelAnimationFrame(raf); raf = 0; } else if (alive && !raf) { last = performance.now(); loop(); } };
  const ray = new THREE.Raycaster();
  function walkInto(e) {
    const r = canvas.getBoundingClientRect(); ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1), camera);
    const hits = ray.intersectObject(model, true).filter(h => h.object.visible && h.object.userData.layer === 'main');
    if (!hits.length) return;
    const p = hits[0].point, d = p.clone().sub(camera.position); setMode('walk'); place(p.x, p.z, Math.atan2(-d.x, -d.z));
  }

  /* ---------- frame loop ---------- */
  const v = new THREE.Vector3();
  function loop() {
    raf = requestAnimationFrame(loop);
    const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now;
    if (S.anim) { S.anim(now); S.dirty = true; }
    if (S.mode === 'walk' && S.walkable) {
      const K = S.keys; let f = -S.joy.y, s = S.joy.x, turn = 0;
      if (K.has('w') || K.has('arrowup')) f += 1; if (K.has('s') || K.has('arrowdown')) f -= 1;
      if (K.has('d')) s += 1; if (K.has('a')) s -= 1;
      if (K.has('arrowleft') || K.has('q')) turn += 1; if (K.has('arrowright') || K.has('e')) turn -= 1;
      if (turn) { if (S.gyro) S.yawOff += turn * 1.8 * dt; else S.yaw += turn * 1.8 * dt; S.dirty = true; }
      const mag = Math.min(1, Math.hypot(f, s));
      if (mag > .08) {
        const h = heading(), sp = (mag > .92 ? 1.9 : 1.35) * dt / Math.max(1, Math.hypot(f, s));
        const fx = -Math.sin(h), fz = -Math.cos(h), rx = Math.cos(h), rz = -Math.sin(h);
        if (move((fx * f + rx * s) * sp, (fz * f + rz * s) * sp)) S.bob += dt * 9 * mag;
        S.anim = null; S.dirty = true;
      } else if (S.bob % Math.PI > .05) { S.bob += dt * 6; S.dirty = true; }
    }
    if (S.gyro) S.dirty = true;
    if (!S.dirty) return;
    S.dirty = false;
    if (S.mode === 'doll') {
      const o = S.orbit; v.set(Math.sin(o.th) * Math.sin(o.ph), Math.cos(o.ph), Math.cos(o.th) * Math.sin(o.ph)).multiplyScalar(o.r);
      camera.position.copy(o.c).add(v); camera.lookAt(o.c);
    } else {
      const bob = reduce ? 0 : Math.sin(S.bob) * .018;
      camera.position.set(S.x, S.floor + S.eye + bob, S.z);
      if (S.gyro && ori.a != null) { deviceQ(gq); qy.setFromAxisAngle(new THREE.Vector3(0, 1, 0), S.yawOff); camera.quaternion.slerp(qy.multiply(gq), .35); }
      else camera.rotation.set(S.pitch, S.yaw, 0);
      drawMap();
    }
    renderer.render(scene, camera);
  }

  /* ---------- mini map ---------- */
  let mapScale = null;
  function drawMap() {
    if (mapC.hidden || !S.meta) return;
    const g = mapC.getContext('2d'), W = mapC.width, pad = W * .1, m = S.meta;
    if (!mapScale) { const xs = m.walk.flatMap(r => [r[0], r[2]]), zs = m.walk.flatMap(r => [r[1], r[3]]); const x0 = Math.min(...xs) - .3, x1 = Math.max(...xs) + .3, z0 = Math.min(...zs) - .3, z1 = Math.max(...zs) + .3, s = (W - pad * 2) / Math.max(x1 - x0, z1 - z0); mapScale = { s, ox: pad + ((W - pad * 2) - (x1 - x0) * s) / 2 - x0 * s, oz: pad + ((W - pad * 2) - (z1 - z0) * s) / 2 - z0 * s }; }
    const { s, ox, oz } = mapScale, X = x => ox + x * s, Z = z => oz + z * s;
    g.clearRect(0, 0, W, W);
    g.fillStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.roundRect(0, 0, W, W, W * .14); g.fill();
    g.fillStyle = '#dbe6f1'; for (const r of m.walk) g.fillRect(X(r[0] - .25), Z(r[1] - .25), (r[2] - r[0] + .5) * s, (r[3] - r[1] + .5) * s);
    g.fillStyle = '#9aa8b5'; for (const b of m.blocks || []) g.fillRect(X(b[0]), Z(b[1]), Math.max(1, (b[2] - b[0]) * s), Math.max(1, (b[3] - b[1]) * s));
    const h = heading(), px = X(S.x), pz = Z(S.z), fov = camera.fov * RAD * camera.aspect * .5, L = W * .2;
    g.fillStyle = 'rgba(24,95,165,.25)'; g.beginPath(); g.moveTo(px, pz); g.arc(px, pz, L, -Math.PI / 2 - h - Math.min(fov, 1), -Math.PI / 2 - h + Math.min(fov, 1)); g.closePath(); g.fill();
    g.fillStyle = '#185fa5'; g.strokeStyle = '#fff'; g.lineWidth = W * .02; g.beginPath(); g.arc(px, pz, W * .045, 0, 7); g.fill(); g.stroke();
  }

  /* ---------- AR (phones): Google's <model-viewer> places the same file at real size ---------- */
  async function setupAR() {
    if (!arSlot) return;
    if (!coarse) { arSlot.innerHTML = `<p class="v3note">${ic(ICON.ar)}<span><b>See it in AR on your phone.</b> Open this listing on an Android phone or an iPhone and tap <b>View in AR</b> to place the unit, at real size, where you're standing.</span></p>`; return; }
    try {
      await loadModelViewer?.(); if (!alive) return;
      const mv = document.createElement('model-viewer');
      Object.entries({ src, ar: '', 'ar-modes': 'webxr scene-viewer quick-look', 'ar-scale': 'auto', 'ar-placement': 'floor', loading: 'eager', reveal: 'auto', 'interaction-prompt': 'none', 'aria-hidden': 'true', tabindex: '-1' }).forEach(([k, v]) => mv.setAttribute(k, v));
      mv.className = 't3mv'; root.appendChild(mv);
      mv.addEventListener('load', () => {
        if (!alive) return;
        if (mv.canActivateAR) { arSlot.innerHTML = `<button type="button" class="btn primary sm t3ar">${ic(ICON.ar)}View in AR</button>`; arSlot.querySelector('button').addEventListener('click', () => mv.activateAR()); }
        else arSlot.innerHTML = `<p class="v3note">${ic(ICON.ar)}<span>AR needs Chrome on Android (with Google AR) or Safari on iPhone.</span></p>`;
      }, { once: true });
    } catch { /* AR is optional */ }
  }

  let tipT = 0;
  function showTip(t) { tip.textContent = t; tip.classList.add('on'); clearTimeout(tipT); tipT = setTimeout(hideTip, 4200); }
  function hideTip() { tip.classList.remove('on'); }

  function dispose() {
    alive = false; cancelAnimationFrame(raf); ro.disconnect(); clearTimeout(tipT);
    removeEventListener('deviceorientation', onOri); document.removeEventListener('visibilitychange', onVis);
    for (const d of disposers) d?.dispose?.();
    model?.traverse(o => { if (o.isMesh) { o.geometry.dispose(); const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) for (const k in m) if (m[k]?.isTexture) m[k].dispose(); } });
    pmrem.dispose(); renderer.dispose(); renderer.forceContextLoss(); root.remove();
  }
  /* ---------- loading ---------- */
  try {
    if (kind === 'pano') await loadPano(); else await loadModel();
  } catch (e) { console.error(e); if (alive) { root.remove(); onError?.(e); } return { dispose }; }
  if (!alive) return { dispose };
  $('.t3load').remove();
  resize(); bind(); loop();
  showTip(kind === 'pano' ? (coarse ? 'Drag, or turn on Motion and move your phone, to look around' : 'Drag to look around · scroll to zoom')
    : S.walkable ? (coarse ? 'Joystick to walk · drag to look around' : 'Joystick or W A S D to walk · drag to look around') : 'Drag to turn · pinch or scroll to zoom');

  return { dispose, get state() { return S; }, goSpot, setMode, render: () => { S.dirty = true; } };
}

window.UPA3D = { mount };
})();
