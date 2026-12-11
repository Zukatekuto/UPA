/* node tools/docs.js  ->  deliver/UPA_Video_Script_and_Recording_Guide.pdf (+ .html) and deliver/UPA_Showcase_captions.srt
   Everything comes from script/script.js, so the documents always match the video's timeline. */
const fs = require("fs"), path = require("path");
const { chromium } = require("playwright");
const { P, SECTIONS, beat, TOTAL, chapters } = require("../script/script");
const ROOT = path.join(__dirname, ".."), OUT = path.join(ROOT, "deliver");
fs.mkdirSync(OUT, { recursive: true });

const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const srtT = s => { const ms = Math.round(s * 1000), h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, ss = Math.floor(ms / 1000) % 60, r = ms % 1000; return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(ss).padStart(2, "0")},${String(r).padStart(3, "0")}`; };
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const words = s => (s.match(/\S+/g) || []).length;

/* ---------- beats in order ---------- */
const beats = [];
for (const sec of SECTIONS) for (const b of sec.beats) { const x = beat(b.id); beats.push({ ...b, a: x.a, b: x.b, who: sec.who, ch: sec.ch, sec: sec.id }); }

/* ---------- speaker turns (for the face-cam swaps and the assignment table) ---------- */
const turns = [];
for (const b of beats) { if (!b.who) continue; const t = turns[turns.length - 1]; if (t && t.who === b.who && t.sec === b.sec) { t.b = b.b; t.beats.push(b); } else turns.push({ who: b.who, sec: b.sec, frame: b.frame, a: b.a, b: b.b, beats: [b] }); }
const per = {};
for (const k of Object.keys(P)) per[k] = { secs: 0, words: 0, parts: [] };
for (const t of turns) { for (const k of t.who === "all" ? Object.keys(P) : [t.who]) { const p = per[k]; p.secs += t.b - t.a; p.words += t.beats.reduce((n, b) => n + words((b.text || "").replace(/^(Lheo|All three):\s*/g, "")), 0); p.parts.push(t); } }
const unlabel = s => s.replace(/(^|\s)(Lheo|All three):\s*/g, "$1");
const PART_NAMES = { hello: "Greeting and project title (group shot)", selfL: "Says own name and role (group shot)", selfJ: "Says own name and role (group shot)", selfM: "Says own name and role (group shot)",
  intro: "Introduction: the problem, the old Android app, overview", ai: "Demo: UPA AI (search, assistant, listing writer)", discover: "Demo: browsing, map, listing, 3D tour, AR, pages",
  owners: "Demo: accounts, booking, messages, landlord tools", tech: "Technical explanation: conversion, technologies, how it works, deployment", under: "How UPA AI answers, and testing", close: "Closing thank-you (all three, group shot)" };
const partName = t => PART_NAMES[t.beats[0].sec] || t.beats[0].sec;

/* ---------- SRT: each beat's lines split by sentence, timed by length ---------- */
let srt = "", n = 0;
for (const b of beats) {
  if (!b.text) continue;
  const sents = unlabel(b.text).match(/[^.!?]+[.!?]+["”’)]*\s*|[^.!?]+$/g).map(s => s.trim()).filter(Boolean);
  // join very short sentences, split very long ones at a comma
  const cues = [];
  for (const s of sents) {
    if (s.length > 90) { const parts = s.split(/(?<=,)\s+/); let cur = ""; for (const p of parts) { if ((cur + " " + p).trim().length > 84 && cur) { cues.push(cur.trim()); cur = p; } else cur = (cur + " " + p).trim(); } if (cur) cues.push(cur); }
    else if (cues.length && cues[cues.length - 1].length + s.length < 60) cues[cues.length - 1] += " " + s; else cues.push(s);
  }
  const a = b.a + 0.4, span = b.b - b.a - 0.8, total = cues.reduce((t, c) => t + c.length, 0);
  let t = a;
  for (const c of cues) {
    const d = span * c.length / total;
    const wrap = c.length > 42 ? (() => { const mid = c.length / 2; let best = -1; for (let i = 0; i < c.length; i++) if (c[i] === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i; return c.slice(0, best) + "\n" + c.slice(best + 1); })() : c;
    srt += `${++n}\n${srtT(t)} --> ${srtT(t + d - 0.05)}\n${wrap}\n\n`;
    t += d;
  }
}
fs.writeFileSync(path.join(OUT, "UPA_Showcase_captions.srt"), srt);

/* ---------- the guide ---------- */
const who = k => k ? P[k] : null;
const chip = k => k === "all" ? `<span class="who all">All three</span>` : k ? `<span class="who ${k}">${esc(P[k].short)}</span>` : `<span class="who none">Music</span>`;
const assignRows = Object.entries(per).map(([k, p]) => `<tr><td><b>${esc(P[k].name)}</b><br><span class="muted">${esc(P[k].role)}</span></td>
  <td>${p.parts.map(t => `<div class="part"><span class="tc">${mmss(t.a)}–${mmss(t.b)}</span> ${esc(partName(t))}</div>`).join("")}</td>
  <td class="num">${mmss(p.secs)}<br><span class="muted">${p.words} words</span></td></tr>`).join("");

let scriptRows = "", lastWho = undefined;
const CHT = ["Introduction", "System demonstration", "Technical explanation"];
for (let ch = 0; ch < 3; ch++) {
  let rows = "";
  for (const b of beats.filter(x => x.ch === ch)) {
    const swap = b.who !== lastWho && b.who; lastWho = b.who;
    rows += `<tr${swap ? ' class="swap"' : ""}><td class="tc">${mmss(b.a)}<br><span class="muted">${mmss(b.b)}</span></td>
    <td>${chip(b.who)}${b.frame === "group" ? '<span class="frm">group frame</span>' : ""}<div class="show">${esc(b.show || "")}</div></td>
    <td class="say">${b.text ? esc(b.text).replace(/(Lheo|All three):/g, "<b>$1:</b>") : '<span class="muted">No narration. Music and logo only.</span>'}</td></tr>`;
  }
  scriptRows += `<div class="chh"><span class="chn">0${ch + 1}</span> ${esc(CHT[ch])}</div><table class="script"><tbody>${rows}</tbody></table>`;
}

const fmt1 = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, "0")}`;
const faceSwaps = turns.map(t => `<tr><td class="tc">${fmt1(t.a)}–${fmt1(t.b)}</td><td>${t.frame === "group" ? "<b>Group frame</b>" : "Circle"}</td><td>${t.who === "all" ? "All three" : esc(P[t.who].name)}</td><td>${t.frame === "group" ? "The group recording" : "This member's own recording"}</td></tr>`).join("");
const C = i => chapters[i], rng = i => `${mmss(C(i).a / 1000)}–${mmss(C(i).b / 1000)}`;
const ar = beat("ar");

const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>UPA video: script and recording guide</title>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&display=block" rel="stylesheet">
<style>
@page{size:A4;margin:16mm 15mm 16mm}
*{box-sizing:border-box}
body{font-family:"Plus Jakarta Sans",system-ui,sans-serif;color:#17212F;font-size:10.5pt;line-height:1.5;margin:0}
h1,h2,h3{letter-spacing:-.02em;margin:0}
.cover{height:262mm;display:flex;flex-direction:column;justify-content:space-between;background:linear-gradient(160deg,#0B1A30 0%,#123A6B 62%,#1E4F8A 100%);color:#fff;border-radius:6mm;padding:18mm 16mm;page-break-after:always;position:relative;overflow:hidden}
.cover:after{content:"";position:absolute;right:-40mm;bottom:-40mm;width:150mm;height:150mm;border-radius:50%;background:radial-gradient(circle,rgba(244,162,89,.35),rgba(244,162,89,0) 65%)}
.ey{font-size:9pt;font-weight:700;letter-spacing:.18em;text-transform:uppercase;color:#8CC4FF}
.cover h1{font-size:40pt;line-height:1.02;margin-top:8mm}
.cover h1 span{color:#FFC98B}
.cover p.lead{font-size:13pt;color:#C9DBF2;max-width:130mm;margin-top:6mm}
.meta{display:grid;grid-template-columns:repeat(3,1fr);gap:6mm;position:relative;z-index:1}
.meta div{border-top:1px solid rgba(255,255,255,.25);padding-top:3mm}
.meta b{display:block;font-size:12pt}.meta span{font-size:9pt;color:#A9C3E3}
h2{font-size:17pt;margin:0 0 3mm}
h2 .n{font-family:"JetBrains Mono",monospace;font-size:10pt;color:#185FA5;background:#E9F1FB;border-radius:4px;padding:1px 6px;margin-right:8px;vertical-align:3px}
section{margin-bottom:9mm}
p{margin:0 0 3mm}
.muted{color:#6A778A}
table{width:100%;border-collapse:collapse;font-size:9.6pt}
th{text-align:left;font-size:8pt;letter-spacing:.12em;text-transform:uppercase;color:#6A778A;font-weight:700;border-bottom:1.5px solid #17212F;padding:2mm 2.5mm}
td{border-bottom:1px solid #E3E8EF;padding:2.4mm 2.5mm;vertical-align:top}
td.num{text-align:right;white-space:nowrap;font-weight:700}
.tc{font-family:"JetBrains Mono",monospace;font-size:8.8pt;font-weight:700;color:#185FA5;white-space:nowrap}
.part{margin-bottom:1.2mm}
.who{display:inline-block;font-size:8pt;font-weight:800;letter-spacing:.06em;text-transform:uppercase;border-radius:20px;padding:1px 8px;color:#fff}
.who.lheo{background:#185FA5}.who.jaden{background:#1E9A5A}.who.mervin{background:#C2601A}.who.none{background:#8A94A3}.who.all{background:#6B4FD8}
.frm{display:inline-block;margin-left:5px;font-size:7.5pt;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#6B4FD8;border:1px solid #6B4FD8;border-radius:20px;padding:0 7px}
.show{font-size:8.8pt;color:#6A778A;margin-top:1.5mm;max-width:46mm}
.say{font-size:11pt;line-height:1.55}
.chh{background:#0F2747;color:#fff;font-weight:800;font-size:10.5pt;padding:2.6mm 3mm;border-radius:2mm;margin-top:5mm;break-after:avoid;page-break-after:avoid}
.chh .chn{font-family:"JetBrains Mono",monospace;color:#FFC98B;margin-right:6px}
tr{break-inside:avoid;page-break-inside:avoid}
h2,h3{break-after:avoid;page-break-after:avoid}
.keep{break-inside:avoid;page-break-inside:avoid}
tr.swap td{border-top:2px solid #17212F}
.script td:first-child{width:17mm}.script td:nth-child(2){width:50mm}
.box{border-radius:3mm;background:#F3F6FA;padding:4mm 5mm;margin:3mm 0}
.box b{color:#0F2747}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:5mm}
ul{margin:0 0 3mm;padding-left:5mm}li{margin-bottom:1.2mm}
.check li{list-style:none;position:relative;padding-left:2mm}
.check li:before{content:"✓";position:absolute;left:-4mm;color:#1E9A5A;font-weight:800}
.pb{page-break-before:always}
.diagram{position:relative;width:100%;aspect-ratio:16/9;background:#0B1A30;border-radius:2mm;overflow:hidden;margin:3mm 0}
.diagram .win{position:absolute;left:2.08%;top:8.5%;width:70.8%;height:83%;background:#F4F6FA;border-radius:1mm;opacity:.92}
.diagram .rail{position:absolute;left:74.6%;top:8%;width:23.4%;height:20%;border-top:1px solid rgba(255,255,255,.3)}
.diagram .circle{position:absolute;left:79.17%;top:62.6%;width:14.17%;aspect-ratio:1;border-radius:50%;border:2px dashed #FFC98B;background:rgba(255,201,139,.12)}
.diagram .lbl{position:absolute;font-size:7.5pt;color:#fff;font-weight:700}
.diagram .gframe{position:absolute;left:39.6%;top:15.6%;width:56.25%;height:56.3%;border-radius:1.5mm;border:2px dashed #FFC98B;background:rgba(255,201,139,.12)}
.diagram .tagd{position:absolute;left:80%;top:90%;width:12.5%;height:5%;border-radius:1mm;background:rgba(255,255,255,.18)}
</style></head><body>
<div class="cover">
  <div style="position:relative;z-index:1">
    <div class="ey">IT105 Final Project · Website Conversion</div>
    <h1>UPA video:<br><span>script</span> and<br>recording guide</h1>
    <p class="lead">Who says what, when, and how to record the group shot and your own face cam, and drop them into the showcase video of UPA, Rent a Property in Daet.</p>
  </div>
  <div class="meta">
    <div><b>${esc(P.lheo.name)}</b><span>${esc(P.lheo.role)}</span></div>
    <div><b>${esc(P.jaden.name)}</b><span>${esc(P.jaden.role)}</span></div>
    <div><b>${esc(P.mervin.name)}</b><span>${esc(P.mervin.role)}</span></div>
  </div>
  <div class="meta"><div><b>${mmss(TOTAL)}</b><span>Total length (limit: 10:00)</span></div><div><b>1080p · 60 fps</b><span>H.264 MP4</span></div><div><b>Dec 11, 2026 · 11:59 PM</b><span>Submission deadline</span></div></div>
</div>

<section>
  <h2><span class="n">1</span>Who reports what</h2>
  <p>The video opens and closes with the three of you <b>together in one big frame</b>: Lheo greets the panel, then each of you says your own name and role. After that, the frame becomes a <b>circle</b> in the lower right that shows only whoever is speaking, with their name and role under it. UPA AI, the main emerging technology, opens the demo.</p>
  <table><thead><tr><th>Member</th><th>Parts</th><th style="text-align:right">Time</th></tr></thead><tbody>${assignRows}</tbody></table>
</section>

<section>
  <h2><span class="n">2</span>How the video meets the requirements</h2>
  <table><thead><tr><th>Requirement</th><th>Where</th><th>What the panel sees</th></tr></thead><tbody>
  <tr><td><b>Pre-recorded, 10 minutes or less</b></td><td class="tc">0:00–${mmss(TOTAL)}</td><td>${mmss(TOTAL)} in total.</td></tr>
  <tr><td><b>Introduction</b>: title, members, overview</td><td class="tc">${rng(0)}</td><td>Project title with the three of you on screen, each member saying their name and role, the problem, the old Android app, and an overview of the website.</td></tr>
  <tr><td><b>System demonstration</b>: the website, its features and the emerging tech</td><td class="tc">${rng(1)}</td><td>Opens with <b>UPA AI</b> (AI search, the live assistant, the listing writer), then browsing, the map, listings, the <b>walk-inside 3D tour</b> and <b>AR</b>, accounts, booking, messages and the landlord tools, all on the real website.</td></tr>
  <tr><td><b>Technical explanation</b>: the Android-to-web conversion, the technologies, how the system works</td><td class="tc">${rng(2)}</td><td>How the 21 Android screens were mapped to web pages, what replaced the Android-only parts, the tech stack, the data flow, the server and deployment, how UPA AI answers and falls back, and testing.</td></tr>
  <tr><td><b>All members take part</b>, each with a name tag showing name and role</td><td class="tc">whole video</td><td>Every member reports a part and introduces themself on camera. The video shows name tags on screen, but <b>also wear a physical name tag</b> with your name and role while recording.</td></tr>
  </tbody></table>
</section>

<section style="margin-top:6mm">
  <h2><span class="n">3</span>The script</h2>
  <p>Times are from the start of the video. Speak at an easy pace (about 140 words a minute); every line was timed to fit its scene with room to breathe. A heavy line marks the moment a new speaker takes over.</p>
  ${scriptRows}
</section>

<section>
  <h2 style="margin-top:6mm"><span class="n">4</span>Recording the group shot and your face cam</h2>
  <div class="grid2 keep"><div>
  <h3 style="font-size:11pt;margin:0 0 2mm">A. The group shot (all three together)</h3>
  <ul>
    <li>Record in <b>landscape (16:9)</b>, all three of you side by side, chest up, everyone's <b>name tag</b> visible.</li>
    <li>Record two takes in the same spot: the <b>opening</b> (${fmt1(beat("hello").a)}–${fmt1(beat("selfM").b)}: Lheo greets, then each of you says your name) and the <b>closing</b> (${fmt1(beat("outro").a)}–${fmt1(beat("outro").b)}: Lheo's line, then all three say "Thank you, and God bless!").</li>
    <li>When you say your name, look at the camera; the video shows your name tag in the frame at that moment.</li>
  </ul>
  <h3 style="font-size:11pt;margin:3mm 0 2mm">B. Your own face cam (the circle)</h3>
  <ul>
    <li>Landscape, chest up, camera at eye level. Keep your face in the centre: the circle cuts off the corners.</li>
    <li>Face a window or a lamp. Avoid a bright window behind you.</li>
    <li>Wear your <b>name tag</b> (name and role) where the camera can see it.</li>
    <li>Quiet room. A phone 20–30 cm from your mouth (or wired earphones with a mic) sounds much better than a laptop mic.</li>
    <li>Read from section 3, or load <b>UPA_Showcase_captions.srt</b> into a teleprompter app. Watch the video while you read, so you follow what's on screen.</li>
  </ul></div><div>
  <div class="diagram"><div class="gframe"></div><span class="lbl" style="left:8%;top:30%;">title and names</span><span class="lbl" style="left:55%;top:40%">group video</span></div>
  <div class="box"><b>Group frame (intro and closing)</b><br>Inside area: <b>x 764, y 172, 1072 × 600 px</b> (16:9), corner radius 24 px. The gradient border around it is already in the video.</div>
  <div class="diagram"><div class="win"></div><div class="rail"></div><div class="circle"></div><div class="tagd"></div>
    <span class="lbl" style="left:28%;top:46%;color:#17212F">website demo</span><span class="lbl" style="left:80.5%;top:74%">your face</span></div>
  <div class="box"><b>Circle (everything in between)</b><br>Centre: <b>x 1656, y 812</b> · Diameter: <b>272 px</b><br>The ring around it is already in the video. The name tag sits under it.</div>
  </div></div>
  <div class="keep"><h3 style="font-size:12pt;margin:3mm 0 2mm">Putting it together (CapCut, DaVinci Resolve, Premiere or any editor)</h3>
  <ol>
    <li>Put <b>UPA_Showcase_1080p60.mp4</b> on the bottom track. Project settings: 1920 × 1080, 60 fps.</li>
    <li>Put the recordings on the track above, at the times below. For the group frame, scale the group clip to <b>1072 × 600</b> at x 764, y 172 and round the corners (24 px). For the circle, add a <b>circle mask</b> 272 px wide at x 1656, y 812.</li>
    <li>At ${fmt1(beat("problem").a)} the group frame shrinks into the circle, and at ${fmt1(beat("outro").a)} it grows back. Just cut from one clip to the next at those times.</li>
    <li>Lower the music if it competes with your voice (the music is also included on its own as <b>UPA_Showcase_music.wav</b>).</li>
    <li>Export at 1080p, 60 fps, H.264.</li>
  </ol>
  <table><thead><tr><th>Time</th><th>Frame</th><th>Who</th><th>Clip</th></tr></thead><tbody>${faceSwaps}</tbody></table></div>
</section>

<section class="keep">
  <h2><span class="n">5</span>Optional: swap in a real AR recording</h2>
  <p>The AR scene (<b>${mmss(ar.a)}–${mmss(ar.b)}</b>) is a simulated phone, moved like a hand-held one, and says so on screen. If you record the real thing, you can lay it over the phone:</p>
  <ul>
    <li>On an Android phone with Chrome (or an iPhone with Safari), open the listing, tap <b>View in 3D</b>, then <b>View in your space</b>, and screen-record about 19 seconds: find the floor, place the room, walk around it.</li>
    <li>Place the recording over the phone screen: <b>x 842, y 92, 386 × 850 px</b>, with rounded corners, from ${mmss(ar.a)} to ${mmss(ar.b)}.</li>
    <li>Then the "simulated" label under the phone no longer applies. Cover it, or tell us and we can re-render without it.</li>
  </ul>
</section>

<section class="keep">
  <h2><span class="n">6</span>Good to know</h2>
  <ul>
    <li><b>Website address.</b> The video shows <b>upa-daet.onrender.com</b> as a placeholder, because the site isn't deployed yet. If your final address is different, the video should be re-rendered with it.</li>
    <li><b>Live AI.</b> The AI answers in the video are real answers from GPT-OSS 120B on Groq, recorded once and replayed at reading speed.</li>
    <li><b>360° photo.</b> The 360° photo attached in the landlord demo is a stand-in file made for the video, to show the upload. Use a real Photo Sphere if you demo it live.</li>
    <li><b>Music.</b> The music bed was generated for this video and has no samples, so there are no copyright issues.</li>
    <li><b>Demo accounts.</b> The video signs in with the built-in demo accounts (renter and landlord). No personal data is shown.</li>
  </ul>
</section>
</body></html>`;
fs.writeFileSync(path.join(OUT, "UPA_Video_Script_and_Recording_Guide.html"), html);

(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage();
  await pg.setContent(html, { waitUntil: "networkidle" });
  await pg.evaluate(() => document.fonts.ready);
  await pg.pdf({ path: path.join(OUT, "UPA_Video_Script_and_Recording_Guide.pdf"), format: "A4", printBackground: true, margin: { top: "16mm", bottom: "16mm", left: "15mm", right: "15mm" },
    displayHeaderFooter: true, headerTemplate: "<span></span>",
    footerTemplate: `<div style="font:8px 'Plus Jakarta Sans',sans-serif;color:#8A94A3;width:100%;padding:0 15mm;display:flex;justify-content:space-between"><span>UPA · IT105 Final Project video · Script and recording guide</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>` });
  await b.close();
  console.log("wrote", fs.readdirSync(OUT).join(", "));
  for (const [k, p] of Object.entries(per)) console.log(k, mmss(p.secs), p.words, "words");
})();
