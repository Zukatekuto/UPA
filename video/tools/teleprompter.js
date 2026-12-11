/* node tools/teleprompter.js [lheo|jaden|mervin]  ->  deliver/UPA_Teleprompter_<Name>.html
   A black, text-only prompter page for one member, filled from script/script.js so its times match the video. */
const fs = require("fs"), path = require("path");
const { P, BEATS, TOTAL } = require("../script/script");
const me = process.argv[2] || "jaden";
if (!P[me]) { console.error("unknown member: " + me); process.exit(1); }
const ROOT = path.join(__dirname, "..");
const first = s => s.split(/\s+/)[0];
const names = Object.fromEntries(Object.entries(P).map(([k, p]) => [k, p.short || first(p.name)]));
const lastSentence = s => { const parts = (s || "").split(/(?<=[.!?])\s+/); return parts[parts.length - 1] || ""; };
const beats = BEATS.map(b => {
  const o = { id: b.id, a: b.a, b: b.b, who: b.who || null, frame: b.frame || "none" };
  if (b.who === me || b.who === "all") o.text = b.text; else if (b.text) o.last = lastSentence(b.text);
  return o;
});
const data = JSON.stringify({ me, total: TOTAL, names, beats }).replace(/</g, "\\u003c").replace(/[\u2028\u2029]/g, "");
const title = `${names[me]}'s teleprompter`;
const html = fs.readFileSync(path.join(__dirname, "teleprompter.template.html"), "utf8")
  .replace("__TITLE__", title).replace("__DATA__", data);
const out = path.join(ROOT, "deliver", `UPA_Teleprompter_${names[me]}.html`);
fs.writeFileSync(out, html);
console.log(out, (html.length / 1024).toFixed(1) + " KB");
