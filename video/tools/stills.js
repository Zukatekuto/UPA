/* node tools/stills.js <mgName> <durMs> <t1,t2,...> [dataJSON] -> contact sheet of stills */
const { Director } = require("../engine/director");
const { P, chapters } = require("../script/script");
const fs = require("fs");
const { execFileSync } = require("child_process");
(async () => {
  const [name, dur, ts, data] = process.argv.slice(2);
  const D = await Director.create({ fps: 60, page: "" });
  const people = [["lheo", ["Planned the Android-to-web conversion", "Connected pages to the data layer", "Node.js server and Render deployment"]], ["jaden", ["Web interface, animations and dark mode", "Map and barangay picker", "3D tour and AR viewer"]], ["mervin", ["App logic, validation and price check", "Integrated UPA AI", "Ran the system tests"]]].map(([k, does]) => ({ ...P[k], does }));
  D.set("chapters", chapters); D.set("gt0", 0);
  D.set("rail", { v: 1, t0: -9999 }); D.set("face", { v: 1, t0: -9999 });
  D.set("speaker", { name: P.lheo.name, role: P.lheo.role, ini: P.lheo.ini, t0: -9999 });
  D.set("win", { v: 0, t0: -9999, ms: 1 });
  if (process.env.MGONLY) { D.set("rail", { v: 0, t0: -9999 }); D.set("ptag", { v: 1, t0: -9999 }); }
  if (process.env.GROUP) { D.set("group", { v: 1, t0: -9999 }); D.set("face", { v: 0, t0: -9999 }); D.set("gtag", { key: "j", name: P.jaden.name, role: P.jaden.role, t0: -9999 }); }
  D.set("mg", [{ name, t0: 0, dur: +dur, data: Object.assign({ dur: +dur, people }, data ? JSON.parse(data) : {}) }]);
  const files = [];
  for (const t of ts.split(",").map(Number)) {
    for (let n = 0; n < 600; n++) { const r = await D.page.evaluate(a => window.STAGE.tick(a), { t: Math.max(0, t - 50), cam: D.cam, cur: { x: 0, y: 0, vis: 0, down: 0, s: 1 }, clicks: [], state: D.state }); if (!r || !r.busy) break; await D.page.waitForTimeout(100); }
    await D.page.waitForTimeout(300);
    await D.page.evaluate(a => window.STAGE.tick(a), { t, cam: D.cam, cur: { x: 0, y: 0, vis: 0, down: 0, s: 1 }, clicks: [], state: D.state });
    const f = `/tmp/claude-0/s/818832551087/scratchpad/shots/st_${name}_${t}.png`; await D.still(f); files.push(f);
  }
  await D.close();
  execFileSync("python3", ["-c", `
import sys
from PIL import Image
fs=sys.argv[2:]; out=sys.argv[1]
n=len(fs); cols=2 if n>1 else 1; rows=(n+cols-1)//cols
s=Image.new('RGB',(cols*960,rows*540))
for i,f in enumerate(fs): s.paste(Image.open(f).resize((960,540)),((i%cols)*960,(i//cols)*540))
s.save(out)`, `/tmp/claude-0/s/818832551087/scratchpad/shots/sheet_${name}.png`, ...files]);
  console.log(`/tmp/claude-0/s/818832551087/scratchpad/shots/sheet_${name}.png`);
})();
