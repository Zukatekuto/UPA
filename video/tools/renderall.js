/* node tools/renderall.js [--fps 60] [--jobs 4] [names...]
   Renders the segments in parallel (browser-heavy ones first) and reports anything that went wrong. */
const { spawn } = require("child_process");
const fs = require("fs"), path = require("path");
const { SEGS } = require("./segments");
const a = process.argv.slice(2);
const arg = (k, d) => { const i = a.indexOf("--" + k); if (i < 0) return d; const v = a[i + 1]; a.splice(i, 2); return v; };
const fps = +arg("fps", 60), jobs = +arg("jobs", 4);
const ROOT = path.join(__dirname, ".."), LOGS = path.join(ROOT, "out", "logs");
fs.mkdirSync(LOGS, { recursive: true });
const ORDER = ["B3_tour", "C1_ai", "B1_discover", "B2_map", "C2_account", "C3_landlord", "C1b_aiwrite", "B4_pages", "A_intro", "D1_tech", "D2_end"];
const todo = (a.length ? a : ORDER).slice();
const t0 = Date.now(), results = [];
function run(name) {
  return new Promise(res => {
    const log = path.join(LOGS, `${name}_${fps}.log`), fd = fs.openSync(log, "w");
    const p = spawn("node", ["render.js", name, "--fps", String(fps)], { cwd: ROOT, stdio: ["ignore", fd, fd] });
    p.on("exit", code => {
      fs.closeSync(fd);
      const txt = fs.readFileSync(log, "utf8").replace(/\r/g, "\n");
      const seg = SEGS.find(s => s.name === name), m = txt.match(/: (\d+) frames \(([\d.]+) s\)/);
      const frames = m ? +m[1] : 0, want = Math.round(seg.dur * fps);
      const issues = [];
      if (code) issues.push("exit " + code);
      if (/SCENE ERROR/.test(txt)) issues.push("scene error");
      if (frames < want) issues.push(`short: ${frames}/${want} frames`);
      const late = (txt.match(/\[late\][^\n]*/g) || []);
      if (late.length) issues.push(late.length + " late cue(s)");
      results.push({ name, frames, want, issues, late });
      console.log(`${((Date.now() - t0) / 60000).toFixed(1)} min  ${name.padEnd(12)} ${frames}/${want}  ${issues.join(", ") || "ok"}`);
      res();
    });
  });
}
(async () => {
  await Promise.all(Array.from({ length: jobs }, async () => { while (todo.length) await run(todo.shift()); }));
  const bad = results.filter(r => r.issues.length);
  console.log(`\ndone in ${((Date.now() - t0) / 60000).toFixed(1)} min; ${bad.length ? bad.length + " segment(s) need a look" : "all segments clean"}`);
  for (const r of bad) { console.log(" ", r.name, r.issues.join(", ")); r.late.forEach(l => console.log("     ", l.slice(0, 160))); }
})();
