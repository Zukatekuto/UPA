/* node render.js <scene> [--fps 60] [--out file.mp4] [--still t1,t2] */
const { Director } = require("./engine/director");
const path = require("path");
(async () => {
  const a = process.argv.slice(2), name = a[0];
  const arg = (k, d) => { const i = a.indexOf("--" + k); return i >= 0 ? a[i + 1] : d; };
  const scene = require(path.resolve(__dirname, "scenes", name));
  const fps = +arg("fps", 60);
  const out = arg("out", path.join(__dirname, "out", `${name}${fps === 60 ? "" : "_" + fps}.mkv`));
  const t0 = Date.now();
  const D = await Director.create({ fps, out, page: scene.page ?? "/index.html", storage: scene.storage, stageScene: scene.stageScene, crf: +arg("crf", 16), preset: arg("preset", "medium"),
    progress: (f, t) => process.stdout.write(`\r${name}: ${(t / 1000).toFixed(1)}s  ${(f / ((Date.now() - t0) / 1000)).toFixed(1)} fps   `) });
  try { await (scene.run || scene)(D); } catch (e) { console.error("\nSCENE ERROR", e); }
  await D.close();
  console.log(`\n${name}: ${D.frame} frames (${(D.t / 1000).toFixed(2)} s) in ${((Date.now() - t0) / 1000).toFixed(0)} s -> ${out}`);
  if (D.studio.log.length) console.log("AI calls:", JSON.stringify(D.studio.log));
})();
