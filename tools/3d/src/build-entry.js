/* Runs inside headless Chromium (canvas is needed for the textures): builds every unit and returns GLB bytes. */
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { materials } from './kit.js';
import * as plans from './plans.js';

const b64 = ab => { const u = new Uint8Array(ab); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
window.buildAll = async names => {
  const out = {};
  for (const n of names) {
    const M = materials(), scene = plans[n](M);
    const ab = await new GLTFExporter().parseAsync(scene, { binary: true, maxTextureSize: 2048 });
    out[n] = { glb: b64(ab), triangles: scene.userData.triangles, meshes: scene.children.length };
  }
  return out;
};
