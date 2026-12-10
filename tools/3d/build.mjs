/* Builds the UPA 3D files:
     1. js/vendor/three.bundle.min.js   three.js + GLTFLoader + RoomEnvironment for the viewer (js/tour3d.js)
     2. images/models/*.glb              the detailed demo interiors (src/plans.js)
   Usage (from tools/3d):  npm install   then   node build.mjs [room studio apt2br]
   Needs Playwright with Chromium (the textures are painted on <canvas>). */
import { build } from 'esbuild';
import { createRequire } from 'module';
import { writeFileSync, mkdirSync, statSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import os from 'os';
import { execFileSync } from 'child_process';

const here = path.dirname(fileURLToPath(import.meta.url)), site = path.join(here, '../../upa-website');
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = await import('playwright')); }
const names = process.argv.slice(2).length ? process.argv.slice(2) : ['room', 'studio', 'apt2br'];

await build({ entryPoints: [path.join(here, 'src/three-entry.js')], bundle: true, minify: true, format: 'esm', target: 'es2020', outfile: path.join(site, 'js/vendor/three.bundle.min.js'), legalComments: 'eof', logLevel: 'warning' });
console.log('three.bundle.min.js', (statSync(path.join(site, 'js/vendor/three.bundle.min.js')).size / 1024).toFixed(0), 'KB');

const res = await build({ entryPoints: [path.join(here, 'src/build-entry.js')], bundle: true, format: 'iife', write: false, logLevel: 'warning' });
const browser = await chromium.launch(), page = await browser.newPage();
page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') console.log('[page]', m.text()); });
page.on('pageerror', e => console.log('[page error]', e.message));
await page.setContent('<!doctype html><title>build</title>');
await page.addScriptTag({ content: res.outputFiles[0].text });
const out = await page.evaluate(n => window.buildAll(n), names);
await browser.close();
mkdirSync(path.join(site, 'images/models'), { recursive: true });
/* gltfpack: optimise vertex order and quantise attributes (KHR_mesh_quantization, read by three.js,
   <model-viewer>, Scene Viewer and Quick Look). No compression extension, so no decoder is needed. */
const tmp = path.join(os.tmpdir(), 'upa-3d'); mkdirSync(tmp, { recursive: true });
for (const [n, r] of Object.entries(out)) {
  const raw = path.join(tmp, n + '.raw.glb'), f = path.join(site, 'images/models', n + '.glb');
  writeFileSync(raw, Buffer.from(r.glb, 'base64'));
  execFileSync(path.join(here, 'node_modules/.bin/gltfpack'), ['-i', raw, '-o', f, '-kn', '-km', '-ke', '-vp', '16'], { stdio: 'inherit' });
  console.log(`${n}.glb  ${(statSync(raw).size / 1e6).toFixed(2)} MB -> ${(statSync(f).size / 1e6).toFixed(2)} MB  ${r.triangles} triangles  ${r.meshes} meshes`);
}
