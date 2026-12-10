/* UPA app: accounts, listings, saved places, messages, viewings, landlord dashboard.
   Shared by every page. Parts of the page that a page doesn't have are skipped. */
{
const {CAMPUS,SEED,TYPES,CATS,AMEN,ICON,FI,FAQ,DOCS,REPLIES,AREAS}=window.UPA_DATA;
const {G,makeMap}=window.UPA_MAP;
const PAGE=document.body.dataset.page||"";
window.UPA_QS=location.search; /* the address as the page opened, before filters rewrite it */
const PAL=[{wall:"#DCEBE8",floor:"#C9A27A",acc:"#2F7F79",bl:"#7FB7B0",sky:"#BFE3F7"},{wall:"#F6E3D3",floor:"#B98B63",acc:"#C0652E",bl:"#F0B489",sky:"#CFE8F7"},{wall:"#E7E2F4",floor:"#A88466",acc:"#5E4EA3",bl:"#B7ABE4",sky:"#D6E9FA"},{wall:"#E3EEDB",floor:"#B48C67",acc:"#3D7A35",bl:"#A9D39C",sky:"#C8E6F5"}];
const PH=window.UPA_PHOTOS||{};
for(const l of SEED){const p=(PH.listings||{})[l.id];if(p&&p.length){l.photos=p.map(x=>x.src);l.caps=p.map(x=>x.cap||"")}}

/* ---------- helpers ---------- */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const peso=n=>"₱"+Number(n).toLocaleString("en-PH");
const ic=d=>`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const store={get(k,d){try{return JSON.parse(localStorage.getItem("upa3_"+k))??d}catch(e){return d}},set(k,v){try{localStorage.setItem("upa3_"+k,JSON.stringify(v));return true}catch(e){return false}}};
let users=store.get("users",[]),mine=store.get("mine",[]),over=store.get("over",{}),gone=new Set(store.get("gone",[])),favsBy=store.get("favs",{}),threads=store.get("threads",{}),visits=store.get("visits",[]),readAt=store.get("read",{}),fails=store.get("fails",{}),codes=store.get("codes",{});
let me=null,favs=new Set();
const norm=l=>({beds:/Studio|Shared/.test(l.bed||"")?0:parseInt(l.bed)||1,baths:1,sqm:0,furnish:"",share:"Solo",...l});
const all=()=>[...mine,...SEED.filter(s=>!gone.has(s.id)).map(s=>over[s.id]?{...s,...over[s.id]}:s)].map(norm);
const byId=id=>all().find(l=>l.id===id);
const isAvail=l=>(l.status||"available")==="available";
const owner=l=>l&&l.ownerId?users.find(u=>u.id===l.ownerId)||null:null;
const mineL=l=>!!(me&&l&&l.ownerId===me.id);
const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove("on"),2800)};
const school=l=>l.uni.includes("Consolacion")?"La Consolacion":l.uni.includes("Mabini")?"Mabini Colleges":"UCN";
const poblacion=a=>/^Barangay [IVX]+$/.test(a);
const areaLabel=a=>poblacion(a)?a+", Daet":"Brgy. "+a+", Daet";
const catOf=l=>(CATS.find(c=>c.types.includes(l.type))||CATS[0]).k;
const isComm=l=>l.type==="Commercial space";
const isWhole=l=>l.share==="Whole unit";
const bedTxt=l=>isComm(l)?(l.sqm?l.sqm+" m² floor area":"Commercial"):l.beds>0?l.beds+(l.beds===1?" bedroom":" bedrooms"):l.bed==="Studio"?"Studio":"Bed space";
const reduced=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
const POB=["Barangay I","Barangay II","Barangay III","Barangay IV","Barangay V","Barangay VI","Barangay VII","Barangay VIII"];
const brgyNames=a=>a==="poblacion"?POB:a?[a]:[];
const has3D=l=>!!(l.model||l.m3d);
const hasPano=l=>!!l.pano;
const hasTour=l=>has3D(l)||hasPano(l);
/* ---------- 3D tours, 360° photos & AR ----------
   Demo listings link to a detailed interior (images/models/<name>.glb, built by tools/3d). Owners can upload their own
   scan (.glb from Polycam, Scaniverse, RealityScan...) and a 360° photo; both are kept in IndexedDB. The viewer
   (js/tour3d.js, three.js) loads only when a tour opens: walk inside with the joystick, look around by dragging or by
   moving the phone, or switch to the dollhouse view. On phones, Google's <model-viewer> adds AR at real size. */
const CUBE="M12 2.5l8.5 4.75v9.5L12 21.5l-8.5-4.75v-9.5zM3.5 7.25L12 12l8.5-4.75M12 12v9.5";
const PANO="M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3";
let mvP=null;const m3url={};
const addScript=src=>new Promise((ok,no)=>{const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=()=>{s.remove();no(new Error("Couldn't load "+src))};document.head.appendChild(s)});
let t3P=null;const load3D=()=>t3P||(t3P=(window.UPA3D?Promise.resolve():(window.THREE?Promise.resolve():addScript("js/vendor/three.bundle.min.js")).then(()=>addScript("js/tour3d.js"))).then(()=>window.UPA3D).catch(e=>{t3P=null;throw e}));
const FILE=location.protocol==="file:";
/* opened from the files: fetch() is blocked, so the demo models come as base64 in a script */
async function glbFromScript(name){const k="g:"+name;if(m3url[k])return m3url[k];if(!window.UPA_GLB?.[name])await addScript(`images/models/${encodeURIComponent(name)}.glb.js`);
 const b=atob(window.UPA_GLB[name]),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);delete window.UPA_GLB[name];
 return m3url[k]=URL.createObjectURL(new Blob([u],{type:"model/gltf-binary"}))}
const loadMV=()=>mvP||(mvP=(customElements.get("model-viewer")?Promise.resolve():addScript("js/vendor/model-viewer.min.js")).catch(e=>{mvP=null;throw e}));
const SCANS={db:null,
 open(){return this.db||(this.db=new Promise((ok,no)=>{if(!window.indexedDB)return no(new Error("IndexedDB unavailable"));const r=indexedDB.open("upa3d",1);r.onupgradeneeded=()=>r.result.createObjectStore("scans");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}).catch(e=>{this.db=null;throw e}))},
 async run(mode,fn){const d=await this.open();return new Promise((ok,no)=>{const t=d.transaction("scans",mode),q=fn(t.objectStore("scans"));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})},
 put(k,v){this.drop(k);return this.run("readwrite",s=>s.put(v,k))},get(k){return this.run("readonly",s=>s.get(k))},
 drop(k){for(const c of ["s:"+k,k])if(m3url[c]){URL.revokeObjectURL(m3url[c]);delete m3url[c]}},
 del(k){this.drop(k);return this.run("readwrite",s=>s.delete(k)).catch(()=>{})}};
async function modelURL(l){
 if(l.m3d){const k="s:"+l.id;if(m3url[k])return m3url[k];const b=await SCANS.get(l.id).catch(()=>null);if(b)return m3url[k]=URL.createObjectURL(b);if(!l.model)throw new Error("Scan not found")}
 if(!l.model)throw new Error("No model");return FILE?glbFromScript(l.model):`images/models/${encodeURIComponent(l.model)}.glb`}
async function panoURL(l){const k="p:"+l.id;if(m3url[k])return m3url[k];const b=await SCANS.get(k).catch(()=>null);if(!b)throw new Error("Photo not found");return m3url[k]=URL.createObjectURL(b)}
let v3back=null,v3ovf="",v3ctl=null,v3seq=0;
function v3dEl(){let d=$("#v3d");if(d)return d;
 document.body.insertAdjacentHTML("beforeend",`<div class="v3d" id="v3d" role="dialog" aria-modal="true" aria-labelledby="v3t" hidden>
 <div class="v3bar"><div class="v3h"><p class="eyebrow" id="v3e"></p><h2 id="v3t"></h2></div><span class="sp"></span><button class="btn line sm" id="v3Close" aria-label="Close tour">${ic("M6 6l12 12M18 6L6 18")}<span>Close</span></button></div>
 <div class="v3stage" id="v3stage"></div>
 <div class="v3foot"><p class="v3size" id="v3size"></p><div class="v3ar" id="v3ar"></div></div></div>`);
 d=$("#v3d");$("#v3Close").addEventListener("click",close3D);
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!d.hidden){e.stopImmediatePropagation();e.preventDefault();close3D()}
  if(e.key==="Tab"&&!d.hidden){const f=[...d.querySelectorAll("button:not([hidden]),canvas[tabindex]")].filter(x=>x.offsetParent);if(!f.length)return;const a=f[0],z=f.at(-1);if(e.shiftKey&&document.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&document.activeElement===z){e.preventDefault();a.focus()}}},true);
 return d}
function v3fail(msg){const st=$("#v3stage");if(st)st.innerHTML=`<div class="v3load"><span class="v3x">${ic("M12 8v5M12 16.5v.5M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z")}</span><b>The tour couldn't be opened.</b><span>${esc(msg||"Try again, or use another browser such as Chrome, Edge or Safari.")}</span></div>`}
async function open3D(src,title,o={}){const d=v3dEl(),kind=o.kind||"model",seq=++v3seq;
 if(d.hidden){v3back=document.activeElement;v3ovf=document.body.style.overflow}
 v3ctl?.dispose();v3ctl=null;
 d.hidden=false;document.body.style.overflow="hidden";$("#v3t").textContent=title;$("#v3e").innerHTML=kind==="pano"?`${ic(PANO)}360° photo`:`${ic(CUBE)}3D tour`;$("#v3size").textContent="";$("#v3ar").innerHTML="";
 const st=$("#v3stage");st.innerHTML=`<div class="v3load"><span class="spin"></span><span>Loading…</span></div>`;setTimeout(()=>$("#v3Close").focus(),30);
 let url,mod;try{[url,mod]=await Promise.all([typeof src==="string"?src:kind==="pano"?panoURL(src):modelURL(src),load3D()])}
 catch(e){return seq===v3seq&&v3fail(e.message==="Scan not found"?"This scan isn't stored in this browser. The owner can upload it again from the listing form.":e.message==="Photo not found"?"This 360° photo isn't stored in this browser. The owner can upload it again from the listing form.":"")}
 if(seq!==v3seq||d.hidden)return;
 st.innerHTML="";
 const ctl=await mod.mount(st,{src:url,kind,arSlot:kind==="pano"?null:$("#v3ar"),loadModelViewer:loadMV,
  onReady:i=>{if(seq===v3seq&&i.size)$("#v3size").textContent=`About ${i.size[0].toFixed(1)} m × ${i.size[1].toFixed(1)} m · true to scale`},
  onError:e=>{if(seq===v3seq)v3fail(e?.message&&/WebGL/.test(e.message)?e.message+" Try Chrome, Edge or Safari.":"")}});
 if(seq!==v3seq){ctl?.dispose();return}
 v3ctl=ctl}
function close3D(){const d=$("#v3d");if(!d||d.hidden)return;v3seq++;v3ctl?.dispose();v3ctl=null;d.hidden=true;$("#v3stage").innerHTML="";document.body.style.overflow=v3ovf;v3back?.focus?.()}
const tour=l=>open3D(l,l.title);
const tour360=l=>open3D(l,l.title,{kind:"pano"});
/* fills a <select> with "All barangays", the town centre and every barangay of Daet, with how many places each has */
function fillBrgy(sel,ls){if(!sel)return;const v=sel.value,cnt=n=>ls.filter(l=>l.area===n).length,pc=ls.filter(l=>poblacion(l.area)).length;
 const names=(G?G.brgy.map(b=>b.n):[]).sort((a,b)=>poblacion(a)-poblacion(b)||a.localeCompare(b,"en",{numeric:true}));
 sel.innerHTML=`<option value="">All barangays</option><option value="poblacion">Town centre (I–VIII) · ${pc}</option><optgroup label="Barangays">${names.map(n=>`<option value="${esc(n)}">${esc(poblacion(n)?n:"Brgy. "+n)} · ${cnt(n)}</option>`).join("")}</optgroup>`;sel.value=v}

/* ---------- page chrome (shared overlays, dialogs, menus) ---------- */
const NAV=[["rent.html","rent","Rent a property"],["map.html","map","Map"],["how-it-works.html","how","How it works"],["owners.html","owners","For owners"],["help.html","help","Help"],["assistant.html","ai","UPA AI"]];
document.body.insertAdjacentHTML("beforeend",`
<div class="ov" id="ov" role="dialog" aria-modal="true" aria-label="Listing">
 <div class="ovbar"><div class="wrap"><button class="btn line sm" id="ovBack">${ic("M15 6l-6 6 6 6")}<span>Back</span></button><span class="sp"></span><button class="btn line sm" id="ovShare" aria-label="Share">${ic("M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13")}<span>Share</span></button><button class="btn line sm" id="ovFav" aria-label="Save"><svg class="ico" viewBox="0 0 24 24"><use href="#hrt"/></svg><span>Save</span></button></div></div>
 <div class="wrap" id="ovBody"></div>
</div>
<div class="ov pv" id="pv" role="dialog" aria-modal="true" aria-label="Dashboard">
 <div class="ovbar"><div class="wrap"><button class="btn line sm" id="pvBack">${ic("M15 6l-6 6 6 6")}<span>Back</span></button><span class="sp"></span><button class="btn line sm" data-go="acct">Account</button></div></div>
 <div class="wrap" id="pvBody"></div>
 <div class="wrap" id="llAdd" hidden>
  <form class="lform" id="addForm" novalidate>
   <div class="form">
    <label class="field full">Listing title<input id="aTitle" maxlength="70" placeholder="e.g. Vinzons Avenue 2-bedroom apartment"></label>
    <label class="field">Property type<select id="aType">${TYPES.map(t=>`<option>${t}</option>`).join("")}</select></label>
    <label class="field">Monthly rent (₱)<input id="aPrice" type="number" min="500" max="500000" inputmode="numeric" placeholder="e.g. 8500"></label>
    <div class="field full">Pin the location<span class="note" id="aPinNote">Click the map where the property is. The barangay is filled in for you.</span><div class="map pickmap pick" id="pmap" tabindex="0" aria-label="Map: click to pin the property"></div></div>
    <label class="field">Barangay<input id="aArea" readonly placeholder="Click the map" tabindex="-1"></label>
    <label class="field">Street / landmark<input id="aStreet" placeholder="e.g. F. Pimentel Avenue"></label>
    <label class="field">Bedrooms<select id="aBeds"><option value="bs">Bed space (shared)</option><option value="0">Studio</option><option value="1" selected>1 bedroom</option><option value="2">2 bedrooms</option><option value="3">3 bedrooms</option><option value="4">4+ bedrooms</option><option value="c">Commercial (no bedrooms)</option></select></label>
    <label class="field">Bathrooms<input id="aBaths" type="number" min="0" max="10" value="1" inputmode="numeric"></label>
    <label class="field">Floor area (m²) <span class="note">Optional</span><input id="aSqm" type="number" min="5" max="5000" inputmode="numeric" placeholder="e.g. 45"></label>
    <label class="field">Furnishing<select id="aFurn"><option>Furnished</option><option>Semi-furnished</option><option>Unfurnished</option></select></label>
    <label class="field">Who it's for<select id="aShare"><option value="Solo">Private room (one renter)</option><option value="Shared">Shared with other renters</option><option value="Whole unit">Whole unit</option></select></label>
    <label class="field">Nearest school<select id="aUni"><option>University of Camarines Norte</option><option>La Consolacion College Daet</option><option>Mabini Colleges</option></select></label>
    <label class="field">Minutes to that school<input id="aMin" type="number" min="1" max="90" inputmode="numeric" placeholder="e.g. 5"></label>
    <div class="field full">Amenities<div class="checks" id="aAmen"></div></div>
    <div class="field full"><span class="lrow">Description<button type="button" class="btn ai sm" id="aiWrite">${ic(FI.sparkle)}<span>Write with UPA AI</span></button></span><textarea id="aDesc" rows="5" placeholder="What makes the place good to live in? Or fill in the fields above and tap Write with UPA AI."></textarea><span class="note" id="aiWriteNote"></span></div>
    <label class="field full">House rules (one per line)<textarea id="aRules" placeholder="e.g. Curfew 10 PM&#10;No smoking inside"></textarea></label>
    <label class="field">Contact name<input id="aHost" placeholder="e.g. Maricel"></label>
    <label class="field">Mobile number<input id="aPhone" inputmode="tel" placeholder="e.g. 0917 123 4567"></label>
    <label class="field">Status<select id="aStatus"><option value="available">Available</option><option value="rented">Rented</option></select></label>
    <label class="field">Available from<input id="aFrom" maxlength="30" placeholder="e.g. Available now"></label>
    <label class="field full">Photos (up to 3)<input id="aPhotos" type="file" accept="image/jpeg,image/png,image/webp" multiple><span class="note" id="aPhNote"></span><span class="thumbs" id="aThumbs"></span></label>
    <label class="field full">3D scan (optional)<input id="aScan" type="file" accept=".glb,model/gltf-binary"><span class="note">Scan the space with a free phone app such as Polycam, Scaniverse or RealityScan, export it as a <b>.glb</b> file and add it here. Renters can then walk inside it in 3D, or place it at real size with AR.</span></label>
    <div class="full scanrow" id="aScanRow" hidden></div>
    <label class="field full">360° photo (optional)<input id="aPano" type="file" accept="image/jpeg,image/png,image/webp"><span class="note">Take a full 360° photo of the main room with a 360 camera, or with the Photo Sphere / 360 mode of Google Camera or the Google Street View app. It must cover the whole sphere, so the photo is twice as wide as it is tall. Renters can look around it on their phone.</span></label>
    <div class="full scanrow" id="aPanoRow" hidden></div>
   </div>
   <p class="formerr" role="alert" hidden></p>
   <div class="frow"><button class="btn" type="submit" id="aSubmit">Publish listing</button><button class="btn line" type="button" data-pt="list">Cancel</button></div>
   <p class="note">Listings are saved in this browser only.</p>
  </form>
 </div>
</div>
<div class="amenu" id="amenu" role="menu" hidden></div>
<div class="dback" id="dback" hidden></div>
<nav class="drawer" id="drawer" aria-label="Menu" hidden>
 <div class="dtop"><a class="logo" href="index.html"><svg width="26" height="32" aria-hidden="true"><use href="#logo"/></svg>UPA</a><button class="xbtn" id="dClose" aria-label="Close menu">${ic("M6 6l12 12M18 6L6 18")}</button></div>
 <div id="dUser"></div>
 <div class="dlinks"><a href="index.html"${PAGE==="home"?' aria-current="page"':""}>Home</a>${NAV.map(([h,k,n])=>`<a href="${h}"${PAGE===k?' aria-current="page"':""}>${k==="ai"?ic(FI.sparkle):""}${n}</a>`).join("")}</div>
 <div class="dlinks" id="dAcct"></div>
</nav>
<dialog id="authDlg" class="sm" aria-labelledby="authT"><div class="dh"><h3 id="authT">Sign in</h3><button class="xbtn" data-close aria-label="Close">${ic("M6 6l12 12M18 6L6 18")}</button></div><div class="db" id="authB"></div></dialog>
<dialog id="acctDlg" aria-label="Account settings"><div class="dh"><h3>Account settings</h3><button class="xbtn" data-close aria-label="Close">${ic("M6 6l12 12M18 6L6 18")}</button></div><div class="db" id="acB"></div></dialog>
<dialog id="cfmDlg" class="sm cfm"><form method="dialog" class="db"><h3 id="cfT"></h3><p id="cfB" class="muted"></p><div class="cfrow"><button class="btn line" value="no">Cancel</button><button class="btn" value="yes" id="cfOk">OK</button></div></form></dialog>
<dialog id="docDlg"><div class="dh"><h3 id="docT"></h3><button class="xbtn" data-close aria-label="Close">${ic("M6 6l12 12M18 6L6 18")}</button></div><div class="db legal" id="docB"></div></dialog>
<div class="toast" id="toast" role="status" aria-live="polite"></div>`);

/* ---------- theme ---------- */
const themeBtn=$("#themeBtn");
function curTheme(){return document.documentElement.dataset.theme||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")}
function syncTheme(){if(!themeBtn)return;const d=curTheme()==="dark";themeBtn.setAttribute("aria-label",d?"Switch to light mode":"Switch to dark mode");themeBtn.setAttribute("aria-pressed",d);themeBtn.title=d?"Light mode":"Dark mode"}
themeBtn?.addEventListener("click",()=>{const t=curTheme()==="dark"?"light":"dark";document.documentElement.dataset.theme=t;try{localStorage.setItem("upa_theme",t)}catch(e){}syncTheme();document.dispatchEvent(new CustomEvent("upa:theme"))});
syncTheme();

/* ---------- inline form errors ---------- */
const ERR_IC=ic("M12 8v5M12 16.5h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18");
const elOf=(form,x)=>typeof x==="string"?(form?form.querySelector(x):null)||$(x):x;
const fieldOf=el=>el.closest(".field,.fwrap")||el.parentElement;
const uiOf=el=>el&&el.type==="hidden"&&el.parentElement.querySelector(".dpbtn")||el;
function setErr(el,msg){if(!el)return;el=uiOf(el);const f=fieldOf(el);let s=f.querySelector(":scope > .ferr");
 if(!msg){el.removeAttribute("aria-invalid");f.classList.remove("bad");if(s){s.remove()}return}
 if(!s){s=document.createElement("span");s.className="ferr";s.id=(el.id||"f"+Math.random().toString(36).slice(2,8))+"-err";f.appendChild(s)}
 s.innerHTML=ERR_IC+"<span>"+esc(msg)+"</span>";el.setAttribute("aria-invalid","true");el.setAttribute("aria-describedby",s.id);f.classList.add("bad")}
function formErr(form,msg){let p=form.querySelector(".formerr");if(!p)return;p.innerHTML=msg?ERR_IC+"<span>"+esc(msg)+"</span>":"";p.hidden=!msg}
function clearErrs(form){form.querySelectorAll("[aria-invalid]").forEach(el=>setErr(el,""));form.querySelectorAll(".ferr").forEach(s=>s.remove());formErr(form,"")}
const VALID={};
/* show every error at once next to its field, focus the first one */
function check(form,errs,{summary=true}={}){form.dataset.tried="1";clearErrs(form);
 for(const [x,m] of errs)setErr(elOf(form,x),m);
 if(errs.length){if(summary&&errs.length>1)formErr(form,`Please fix the ${errs.length} highlighted fields.`);const f=uiOf(elOf(form,errs[0][0]));if(f){f.focus({preventScroll:true});f.scrollIntoView({block:"center",behavior:reduced()?"auto":"smooth"})}}
 return !errs.length}
function liveCheck(e){const form=e.target.closest("form");if(!form||!form.id||!VALID[form.id])return;const t=e.target;if(!t.matches("input,select,textarea"))return;
 if(!form.dataset.tried&&e.type!=="focusout")return;if(e.type==="focusout"&&!form.dataset.tried&&!t.value)return;
 const errs=VALID[form.id](),mine=errs.find(([x])=>elOf(form,x)===t);setErr(t,mine?mine[1]:"");
 const left=errs.filter(([x])=>{const el=uiOf(elOf(form,x));return el&&el.getAttribute("aria-invalid")}).length;if(form.dataset.tried)formErr(form,left>1?`Please fix the ${left} highlighted fields.`:"")}
document.addEventListener("input",liveCheck);document.addEventListener("change",liveCheck);document.addEventListener("focusout",liveCheck);

/* ---------- photos and drawn fallback ---------- */
const nPics=l=>(l.photos||[]).filter(Boolean).length;
function art(l,v=0,eager){const n=nPics(l);if(n)return `<img src="${esc(l.photos[v%n])}" alt="${esc(capOf(l,v%n))} at ${esc(l.title)}"${eager?"":' loading="lazy"'} decoding="async">`;return artSVG(l,v)}
document.addEventListener("error",e=>{const i=e.target;if(i instanceof HTMLImageElement&&i.classList.contains("pimg"))i.remove()},true);
function artSVG(l,v=0){
 const p=PAL[(l.tint||0)%4],deck=l.amen.includes("Roof deck"),ac=l.amen.includes("Aircon"),uid="g"+String(l.id).replace(/\W/g,"")+v+Math.random().toString(36).slice(2,6);
 if(v===1){const bld=l.icon==="building";
  return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8EC9F0"/><stop offset="1" stop-color="#E6F4FC"/></linearGradient></defs><rect width="400" height="300" fill="url(#${uid})"/><circle cx="330" cy="62" r="26" fill="#FFE08A"/><path d="M0 200q100-24 200-6t200-10V300H0z" fill="#9CCB8A"/><rect y="236" width="400" height="64" fill="#8A8F96"/><path d="M0 266h400" stroke="#fff" stroke-width="3" stroke-dasharray="22 16"/>
  ${bld?`<rect x="120" y="70" width="160" height="166" fill="#F7F4EE"/><rect x="120" y="70" width="160" height="14" fill="${p.acc}"/><rect x="270" y="84" width="10" height="152" fill="#E4DED3"/>${[0,1,2,3].map(r=>[0,1,2].map(k=>`<rect x="${138+k*44}" y="${98+r*32}" width="28" height="20" rx="2" fill="${p.sky}" stroke="${p.acc}" stroke-width="2"/>`).join("")).join("")}<rect x="186" y="200" width="28" height="36" fill="${p.acc}"/>${deck?`<path d="M114 70V52h172v18" stroke="${p.acc}" stroke-width="3" fill="none"/>`:""}`
  :`<path d="M100 132l100-70 100 70z" fill="${p.acc}"/><rect x="118" y="130" width="164" height="106" fill="#F7F4EE"/><rect x="272" y="130" width="10" height="106" fill="#E4DED3"/><rect x="136" y="152" width="36" height="28" rx="2" fill="${p.sky}" stroke="${p.acc}" stroke-width="2"/><rect x="228" y="152" width="36" height="28" rx="2" fill="${p.sky}" stroke="${p.acc}" stroke-width="2"/><rect x="186" y="186" width="30" height="50" fill="${p.acc}"/><rect x="110" y="226" width="180" height="10" fill="#D6CFC2"/>`}
  <use href="#palm" x="26" y="128" width="72" height="110"/><use href="#palm" x="302" y="140" width="60" height="96"/></svg>`}
 if(v===2)return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="400" height="300" fill="${p.wall}"/><rect y="226" width="400" height="74" fill="${p.floor}"/><rect x="40" y="40" width="120" height="100" rx="4" fill="#fff"/><rect x="48" y="48" width="104" height="84" fill="${p.sky}"/><path d="M100 48v84M48 90h104" stroke="#fff" stroke-width="5"/><rect x="200" y="70" width="150" height="10" rx="3" fill="${p.acc}"/><rect x="180" y="150" width="200" height="14" rx="3" fill="#8B6B4E"/><rect x="190" y="164" width="10" height="62" fill="#7a5c42"/><rect x="360" y="164" width="10" height="62" fill="#7a5c42"/><rect x="240" y="108" width="84" height="44" rx="4" fill="#2B2F36"/><rect x="246" y="114" width="72" height="32" fill="#7FB6E8"/><rect x="60" y="178" width="70" height="12" rx="4" fill="${p.acc}"/><rect x="60" y="150" width="12" height="40" rx="4" fill="${p.acc}"/></svg>`;
 return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.sky}"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><rect width="400" height="300" fill="${p.wall}"/><rect y="222" width="400" height="78" fill="${p.floor}"/><rect x="28" y="46" width="112" height="118" rx="3" fill="#fff"/><rect x="36" y="54" width="96" height="102" fill="url(#${uid})"/><path d="M84 54v102M36 104h96" stroke="#fff" stroke-width="5"/><path d="M22 40q14 60 0 132h-8V40z" fill="${p.acc}"/><path d="M146 40q-14 60 0 132h8V40z" fill="${p.acc}"/>
 ${ac?`<rect x="250" y="22" width="96" height="30" rx="6" fill="#fff" stroke="#d9d9d9"/><path d="M258 42h80" stroke="#cfcfcf" stroke-width="3"/>`:""}
 <rect x="196" y="122" width="200" height="78" rx="12" fill="${p.acc}"/><rect x="184" y="170" width="216" height="58" rx="8" fill="#fff"/><path d="M184 186h216v34a8 8 0 0 1-8 8H192a8 8 0 0 1-8-8z" fill="${p.bl}"/><rect x="200" y="150" width="70" height="28" rx="12" fill="#fff" stroke="#e8e2d8"/><rect x="282" y="150" width="70" height="28" rx="12" fill="#fff" stroke="#e8e2d8"/><rect x="150" y="190" width="30" height="40" rx="3" fill="#8B6B4E"/><path d="M152 162h26l-5-20h-16z" fill="#FFF3D6"/></svg>`;
}
const capOf=(l,v)=>nPics(l)?(l.caps&&l.caps[v]||"Photo "+(v+1)):v===2?"Interior":["Room","Outside"][v]||"Photo";

/* ---------- accounts ---------- */
const SK="upa3_sess",EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const normPhone=s=>{s=String(s).replace(/[\s-]/g,"");return s.startsWith("+63")?"0"+s.slice(3):s};
const PHONE=s=>/^(09|\+639)\d{9}$/.test(String(s).replace(/[\s-]/g,""));
const fmtPhone=s=>{const p=normPhone(s);return p.slice(0,4)+" "+p.slice(4,7)+" "+p.slice(7)};
const first=n=>String(n).trim().split(/\s+/)[0];
const initials=n=>String(n).trim().split(/\s+/).slice(0,2).map(w=>w[0]||"").join("").toUpperCase()||"?";
const listJoin=a=>a.length<2?a.join(""):a.slice(0,-1).join(", ")+" and "+a.at(-1);
const rid=()=>[...crypto.getRandomValues(new Uint8Array(8))].map(x=>x.toString(16).padStart(2,"0")).join("");
async function hashPw(pw,salt){const data=new TextEncoder().encode(salt+":"+pw);
 if(crypto.subtle){const b=await crypto.subtle.digest("SHA-256",data);return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}
 let a=0x811c9dc5,b=0x9747b28c;for(let r=0;r<500;r++)for(const c of data){a=Math.imul(a^c,16777619);b=Math.imul(b^c^(a>>>7),2246822507)}return"f"+(a>>>0).toString(16)+(b>>>0).toString(16)}
function pwIssues(p){const a=[];if(p.length<8)a.push("at least 8 characters");if(!/[A-Za-z]/.test(p))a.push("a letter");if(!/\d/.test(p))a.push("a number");return a}
function pwScore(p){if(!p)return 0;let s=0;if(p.length>=8)s++;if(p.length>=12)s++;if(/[a-z]/.test(p)&&/[A-Z]/.test(p))s++;if(/\d/.test(p)&&/[A-Za-z]/.test(p))s++;if(/[^A-Za-z0-9]/.test(p))s++;return Math.max(1,Math.min(4,s))}
const PWL=["","Weak","Fair","Good","Strong"];
const pad2=n=>String(n).padStart(2,"0"),isoD=d=>`${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`,today=()=>isoD(new Date());
const dOf=s=>{const [y,m,d]=s.split("-").map(Number);return new Date(y,m-1,d)};
const fmtD=s=>dOf(s).toLocaleDateString("en-PH",{weekday:"short",month:"short",day:"numeric"});
const fmtT=s=>{const [h,m]=s.split(":").map(Number);return new Date(2000,0,1,h,m).toLocaleTimeString("en-PH",{hour:"numeric",minute:"2-digit"})};
/* ---------- date picker ----------
   A calendar in UPA's own style, used instead of the browser's date box (which looks different in every
   browser and ignores dark mode). The value stays in a hidden input as YYYY-MM-DD. Keyboard: arrows move
   a day or a week, Page Up/Down a month, Enter picks, Esc closes. On phones it opens as a bottom sheet. */
const MONTHS=["January","February","March","April","May","June","July","August","September","October","November","December"];
const CAL_IC="M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z";
let dp=null;
function dpLabel(btn,v){btn.querySelector("span").textContent=v?dOf(v).toLocaleDateString("en-PH",{weekday:"short",month:"short",day:"numeric",...(v.slice(0,4)!==today().slice(0,4)?{year:"numeric"}:{})}):"Pick a date";btn.classList.toggle("empty",!v)}
function closeDP(focus){if(!dp)return;const d=dp;dp=null;d.btn.setAttribute("aria-expanded","false");removeEventListener("resize",d.pos);document.removeEventListener("scroll",d.pos,true);document.removeEventListener("pointerdown",d.out,true);
 d.el.classList.add("out");setTimeout(()=>{d.el.remove();d.bg?.remove()},160);if(focus)d.btn.focus()}
function openDP(btn){const inp=btn.parentElement.querySelector("input[type=hidden]");if(dp){const same=dp.btn===btn;closeDP();if(same)return}
 const min=btn.dataset.min||today(),max=btn.dataset.max||isoD(new Date(Date.now()+90*864e5)),sel=inp.value,start=sel||min;
 const el=document.createElement("div");el.className="dpop";el.setAttribute("role","dialog");el.setAttribute("aria-modal","false");el.setAttribute("aria-label","Choose a date");
 const sheet=innerWidth<560,bg=sheet?document.createElement("div"):null;if(bg){bg.className="dpbg";document.body.appendChild(bg)}
 dp={el,bg,btn,inp,min,max,focus:start,view:new Date(dOf(start).getFullYear(),dOf(start).getMonth(),1)};
 if(sheet)el.classList.add("sheet");document.body.appendChild(el);renderDP();btn.setAttribute("aria-expanded","true");
 dp.pos=()=>{if(!dp||sheet)return;const r=btn.getBoundingClientRect(),w=el.offsetWidth,h=el.offsetHeight;let top=r.bottom+8;if(top+h>innerHeight-8&&r.top-h-8>8){top=r.top-h-8;el.classList.add("up")}else el.classList.remove("up");
  el.style.top=top+"px";el.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+"px"};
 dp.out=e=>{if(dp&&!el.contains(e.target)&&!btn.contains(e.target))closeDP()};
 dp.pos();addEventListener("resize",dp.pos);document.addEventListener("scroll",dp.pos,true);setTimeout(()=>dp&&document.addEventListener("pointerdown",dp.out,true));
 el.querySelector(".dpd[tabindex='0']")?.focus({preventScroll:true});
 el.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||b.disabled||!dp)return;
  if(b.dataset.m){dp.view=new Date(dp.view.getFullYear(),dp.view.getMonth()+ +b.dataset.m,1);const f=isoD(dp.view);dp.focus=f<dp.min?dp.min:f;renderDP();return}
  if(b.dataset.d)pickDP(b.dataset.d);if(b.dataset.x!=null)closeDP(true)});
 el.addEventListener("keydown",e=>{if(!dp)return;if(e.key==="Escape"){e.preventDefault();e.stopPropagation();return closeDP(true)}
  if(e.key==="Tab"){const f=[...el.querySelectorAll("button:not([disabled])")].filter(b=>!b.classList.contains("dpd")||b.tabIndex===0);const i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f.at(-1).focus()}else if(!e.shiftKey&&i===f.length-1){e.preventDefault();f[0].focus()}return}
  if(!e.target.classList.contains("dpd"))return;const d=dOf(dp.focus),mv={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[e.key];let n=null;
  if(mv)n=new Date(d.getFullYear(),d.getMonth(),d.getDate()+mv);else if(e.key==="PageUp"||e.key==="PageDown")n=new Date(d.getFullYear(),d.getMonth()+(e.key==="PageUp"?-1:1),d.getDate());
  else if(e.key==="Home")n=new Date(d.getFullYear(),d.getMonth(),d.getDate()-d.getDay());else if(e.key==="End")n=new Date(d.getFullYear(),d.getMonth(),d.getDate()+6-d.getDay());
  if(!n)return;e.preventDefault();let s=isoD(n);s=s<dp.min?dp.min:s>dp.max?dp.max:s;dp.focus=s;dp.view=new Date(dOf(s).getFullYear(),dOf(s).getMonth(),1);renderDP();el.querySelector(".dpd[tabindex='0']")?.focus()})}
function renderDP(){const {el,view,min,max,inp}=dp,y=view.getFullYear(),m=view.getMonth(),first=new Date(y,m,1).getDay(),n=new Date(y,m+1,0).getDate(),t=today(),sel=inp.value;
 let f=dp.focus;if(f.slice(0,7)!==`${y}-${pad2(m+1)}`)f=dp.focus=(`${y}-${pad2(m+1)}-01`<min?min:`${y}-${pad2(m+1)}-01`);
 const cells=Array.from({length:first},()=>"<span></span>");
 for(let d=1;d<=n;d++){const s=`${y}-${pad2(m+1)}-${pad2(d)}`,off=s<min||s>max,we=[0,6].includes(new Date(y,m,d).getDay());
  cells.push(`<button type="button" class="dpd${s===t?" today":""}${s===sel?" sel":""}${we?" we":""}" data-d="${s}"${off?" disabled":""} tabindex="${s===f?0:-1}" aria-label="${dOf(s).toLocaleDateString("en-PH",{weekday:"long",month:"long",day:"numeric"})}${s===t?", today":""}" aria-pressed="${s===sel}">${d}</button>`)}
 const tm=isoD(new Date(Date.now()+864e5)),sat=(()=>{const d=new Date();d.setDate(d.getDate()+((6-d.getDay()+7)%7||7));return isoD(d)})();
 const q=[[t,"Today"],[tm,"Tomorrow"],[sat,"Next Sat"]].filter(([s])=>s>=min&&s<=max);
 el.innerHTML=`<div class="dpgrab" aria-hidden="true"></div><div class="dph"><button type="button" class="dpn" data-m="-1" aria-label="Previous month"${`${y}-${pad2(m+1)}-01`<=min?" disabled":""}>${ic("M15 6l-6 6 6 6")}</button><b aria-live="polite">${MONTHS[m]} ${y}</b><button type="button" class="dpn" data-m="1" aria-label="Next month"${isoD(new Date(y,m+1,1))>max?" disabled":""}>${ic("M9 6l6 6-6 6")}</button></div>
 <div class="dpw" aria-hidden="true">${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(x=>`<span>${x.slice(0,2)}</span>`).join("")}</div><div class="dpg">${cells.join("")}</div>
 <div class="dpf">${q.map(([s,l])=>`<button type="button" class="chip sm${s===sel?" on":""}" data-d="${s}">${l}</button>`).join("")}<button type="button" class="dpx" data-x="">Close</button></div>`}
function pickDP(s){const {inp,btn}=dp;inp.value=s;dpLabel(btn,s);inp.dispatchEvent(new Event("change",{bubbles:true}));closeDP(true)}
document.addEventListener("click",e=>{const b=e.target.closest(".dpbtn");if(b){e.preventDefault();openDP(b)}});
/* a date field: label, picker button and the hidden value */
const dateField=(id,label,{min,max,cls="field"}={})=>`<div class="${cls}"><span id="${id}-l">${label}</span><input type="hidden" id="${id}" value=""><button type="button" class="dpbtn empty" id="${id}Btn" aria-haspopup="dialog" aria-expanded="false" aria-labelledby="${id}-l ${id}Btn"${min?` data-min="${min}"`:""}${max?` data-max="${max}"`:""}>${ic(CAL_IC)}<span>Pick a date</span>${ic("M6 9l6 6 6-6")}</button></div>`;
/* half-hour viewing slots within the owner's hours; past slots are switched off for today */
function slotOpts(l,sel="10:00"){const [o,c]=viewHours(l),out=[];for(let t=Math.ceil(o/30)*30;t<=c-30||(t===o&&t<=c);t+=30)out.push(`${pad2(Math.floor(t/60))}:${pad2(t%60)}`);if(!out.includes(sel))sel=out[0];
 return out.map(v=>`<option value="${v}"${v===sel?" selected":""}>${fmtT(v)}</option>`).join("")}
function syncSlots(date){const s=$("#vTime");if(!s)return;const now=new Date().toTimeString().slice(0,5),past=date===today();
 for(const o of s.options)o.disabled=past&&o.value<=now;if(s.selectedOptions[0]?.disabled){const ok=[...s.options].find(o=>!o.disabled);if(ok)s.value=ok.value}}
const ago=t=>{const s=(Date.now()-t)/1000;return s<60?"now":s<3600?Math.floor(s/60)+"m":s<86400?Math.floor(s/3600)+"h":new Date(t).toLocaleDateString("en-PH",{month:"short",day:"numeric"})};
const isPast=v=>v.date<today()||(v.date===today()&&v.time<new Date().toTimeString().slice(0,5));

async function seedAccounts(){if(users.length)return;const now=Date.now();
 const mk=async(id,name,email,phone,role,pw)=>{const salt=rid();return{id,name,email,phone,role,salt,hash:await hashPw(pw,salt),created:now-864e5*40,verified:true}};
 users=[await mk("u-ella","Ella Santos","demo@upa.com","0919 345 6789","landlord","demo1234"),await mk("u-juan","Juan Dela Cruz","student1@gmail.com","0915 111 2222","tenant","password123")];
 store.set("users",users);
 threads["3|u-juan"]=[{by:"r",t:"Hi! Is the studio still free for January? I'm a 2nd year student at La Consolacion.",at:now-864e5*1.2},{by:"o",t:"Hello Juan! Yes, it's free from January. Rent covers water and wifi.",at:now-864e5},{by:"r",t:"Great, thank you. Is there a deposit?",at:now-36e5*3}];
 const d=new Date();d.setDate(d.getDate()+3);
 visits.push({id:"v-seed",lid:"3",uid:"u-juan",date:isoD(d),time:"15:00",why:"Property viewing",note:"I'll come with my mother.",status:"pending",at:now-36e5*2});
 readAt["u-juan"]={"3|u-juan":now-36e5*3};readAt["u-ella"]={"3|u-juan":now-864e5};
 store.set("threads",threads);store.set("visits",visits);store.set("read",readAt)}

const MAIL=window.UPA_EMAIL||{};
const mailReady=()=>!!(MAIL.serviceId&&MAIL.templateId&&MAIL.publicKey);
async function sendCode(u,purpose){const code=String(crypto.getRandomValues(new Uint32Array(1))[0]%1e6).padStart(6,"0");
 codes[u.email]={h:await hashPw(code,u.email),exp:Date.now()+10*60e3,tries:0,sent:Date.now()};store.set("codes",codes);
 if(!mailReady())return{demo:code};
 try{const r=await fetch("https://api.emailjs.com/api/v1.0/email/send",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({service_id:MAIL.serviceId,template_id:MAIL.templateId,user_id:MAIL.publicKey,template_params:{to_email:u.email,to_name:first(u.name),code,purpose:purpose==="reset"?"reset your UPA password":"confirm your UPA account",expires:"10 minutes"}})});
  if(!r.ok)throw new Error(r.status);return{sent:true}}catch(e){return{failed:true}}}
let pending=null;
function need(fn,why){if(me)return fn();pending=fn;openAuth("in",{why})}
function signIn(u,rem){(rem?localStorage:sessionStorage).setItem(SK,u.id);(rem?sessionStorage:localStorage).removeItem(SK);me=u;favs=new Set(favsBy[u.id]||[]);
 $("#authDlg").close();refreshViews();const p=pending;pending=null;if(p)p()}
function signOut(){localStorage.removeItem(SK);sessionStorage.removeItem(SK);me=null;favs=new Set();pending=null;closePortal();closeMenu();if(filters.has("saved"))setFilter("saved",false);refreshViews();toast("You're signed out")}
function saveFavs(){favsBy[me.id]=[...favs];store.set("favs",favsBy)}

let authMode="in",authOpt={};
function openAuth(mode,opt={}){authMode=mode;authOpt=opt;renderAuth();const d=$("#authDlg");if(!d.open)d.showModal();setTimeout(()=>$("#authB input:not([type=radio]):not([type=checkbox])")?.focus(),30)}
const pwField=(id,ac,label)=>`<label class="field">${label}<span class="pw"><input id="${id}" type="password" autocomplete="${ac}"><button type="button" class="eye" data-eye aria-label="Show password">Show</button></span></label>`;
const meter=id=>`<span class="meter" id="${id}" data-s="0" aria-live="polite"><i></i><i></i><i></i><i></i><em></em></span>`;
const FE=`<p class="formerr" role="alert" hidden></p>`;
function renderAuth(){const m=authMode,o=authOpt;
 $("#authT").textContent={in:"Sign in",up:"Create your account",reset:"Reset your password",verify:o.purpose==="reset"?"Check your email":"Confirm your email"}[m];
 const top=(o.why?`<p class="why">${esc(o.why)}</p>`:"")+(o.ok?`<p class="okmsg">${esc(o.ok)}</p>`:"");let h="";
 if(m==="in")h=`<form id="fIn" class="aform" novalidate>${top}
  <label class="field">Email<input id="inE" type="email" autocomplete="username" value="${esc(o.email||"")}" placeholder="you@email.com"></label>
  ${pwField("inP","current-password","Password")}
  <div class="arow"><label class="cb"><input type="checkbox" id="inR" checked>Keep me signed in</label><button type="button" class="lnk2" data-auth="reset">Forgot password?</button></div>
  ${FE}<button class="btn wide">Sign in</button>
  <div class="demo"><b>Demo accounts</b><button type="button" data-demo="demo@upa.com|demo1234"><span>Landlord</span>demo@upa.com · demo1234</button><button type="button" data-demo="student1@gmail.com|password123"><span>Renter</span>student1@gmail.com · password123</button></div>
  <p class="alt">New to UPA? <button type="button" class="lnk2" data-auth="up">Create an account</button></p></form>`;
 else if(m==="verify")h=`<form id="fVf" class="aform" novalidate>${top}<div class="mailic">${ic("M3 6h18v12H3zM3 7l9 6 9-6")}</div>
  <p style="text-align:center">We sent a 6-digit code to<br><b>${esc(o.email)}</b></p>
  ${o.demo?`<p class="why">Email sending isn't switched on for this site yet (see config/email-config.js), so here is your code: <b class="nowrap">${o.demo}</b></p>`:""}
  ${o.failed?`<p class="formerr">${ERR_IC}<span>We couldn't send the email just now. Check your connection, then tap resend code.</span></p>`:""}
  <label class="field">Confirmation code<input id="vfC" class="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••"></label>
  ${FE}<button class="btn wide">${o.purpose==="reset"?"Continue":"Confirm email"}</button>
  <p class="alt">Didn't get it? Check your Spam or Promotions folder, or <button type="button" class="lnk2" data-resend>resend code</button>.</p>
  <p class="alt"><button type="button" class="lnk2" data-auth="in">Back to sign in</button></p></form>`;
 else if(m==="up")h=`<form id="fUp" class="aform" novalidate>${top}
  <fieldset class="roles"><legend>I want to</legend>
   <label><input type="radio" name="role" value="tenant"${o.role!=="landlord"?" checked":""}><span>${ic(FI.user)}<b>Rent a property</b><small>Save places, message owners and book viewings</small></span></label>
   <label><input type="radio" name="role" value="landlord"${o.role==="landlord"?" checked":""}><span>${ic(FI.home)}<b>List my property</b><small>Post listings, answer renters, confirm viewings</small></span></label></fieldset>
  <label class="field">Full name<input id="upN" autocomplete="name" maxlength="60" placeholder="e.g. Juan Dela Cruz"></label>
  <div class="fgrid"><label class="field">Mobile number<input id="upM" inputmode="tel" autocomplete="tel" placeholder="0917 123 4567"></label>
  <label class="field">Email<input id="upE" type="email" autocomplete="email" placeholder="you@email.com"></label></div>
  <div class="field">${pwField("upP","new-password","Password").replace('<label class="field">','<label class="sub">')}${meter("upMeter")}<span class="note">At least 8 characters, with a letter and a number.</span></div>
  ${pwField("upC","new-password","Confirm password")}
  <div class="fwrap"><label class="cb"><input type="checkbox" id="upT"><span>I agree to the <button type="button" class="lnk2" data-doc="terms">Terms</button> and the <button type="button" class="lnk2" data-doc="privacy">Privacy policy</button>.</span></label></div>
  ${FE}<button class="btn wide">Create account</button>
  <p class="alt">Already have an account? <button type="button" class="lnk2" data-auth="in">Sign in</button></p></form>`;
 else if(o.uid&&o.verified)h=`<form id="fRs2" class="aform" novalidate><p class="okmsg">Email confirmed for ${esc(o.email)}. Choose a new password.</p>
  <div class="field">${pwField("rsP","new-password","New password").replace('<label class="field">','<label class="sub">')}${meter("rsMeter")}<span class="note">At least 8 characters, with a letter and a number.</span></div>
  ${pwField("rsC","new-password","Confirm new password")}
  ${FE}<button class="btn wide">Save new password</button>
  <p class="alt"><button type="button" class="lnk2" data-auth="in">Back to sign in</button></p></form>`;
 else h=`<form id="fRs" class="aform" novalidate><p class="muted" style="font-size:15px">Enter the email on your account. We'll send you a 6-digit code to confirm it's you.</p>
  <label class="field">Email<input id="rsE" type="email" autocomplete="username" value="${esc(o.email||"")}"></label>
  ${FE}<button class="btn wide">Send code</button>
  <p class="alt"><button type="button" class="lnk2" data-auth="in">Back to sign in</button></p></form>`;
 $("#authB").innerHTML=h}
function setMeter(id,p){const m=$("#"+id);if(!m)return;const s=p?pwScore(p):0;m.dataset.s=s;m.querySelector("em").textContent=p?PWL[s]+(pwIssues(p).length?" · needs "+listJoin(pwIssues(p)):""):""}
const val=s=>($(s)?.value||"").trim();
VALID.fIn=()=>{const e=[];if(!val("#inE"))e.push(["#inE","Enter your email address."]);else if(!EMAIL.test(val("#inE")))e.push(["#inE","Enter a valid email address, like name@gmail.com."]);if(!$("#inP").value)e.push(["#inP","Enter your password."]);return e};
VALID.fUp=()=>{const e=[],name=val("#upN"),em=val("#upE").toLowerCase(),pw=$("#upP").value;
 if(name.length<2||!/[A-Za-zÀ-ÿñÑ]/.test(name))e.push(["#upN","Enter your full name."]);
 if(!val("#upM"))e.push(["#upM","Enter your mobile number."]);else if(!PHONE(val("#upM")))e.push(["#upM","Use a PH mobile number like 0917 123 4567."]);
 if(!em)e.push(["#upE","Enter your email address."]);else if(!EMAIL.test(em))e.push(["#upE","Enter a valid email address, like name@gmail.com."]);else if(users.some(u=>u.email===em&&u.verified!==false))e.push(["#upE","There's already an account with this email. Sign in instead."]);
 const iss=pwIssues(pw);if(iss.length)e.push(["#upP","Your password needs "+listJoin(iss)+"."]);
 if(!$("#upC").value)e.push(["#upC","Type your password again."]);else if(pw!==$("#upC").value)e.push(["#upC","The passwords don't match."]);
 if(!$("#upT").checked)e.push(["#upT","Please agree to the Terms and the Privacy policy."]);return e};
VALID.fVf=()=>/^\d{6}$/.test(val("#vfC").replace(/\s/g,""))?[]:[["#vfC","Enter the 6-digit code from the email."]];
VALID.fRs=()=>{const em=val("#rsE").toLowerCase();return !em?[["#rsE","Enter your email address."]]:!EMAIL.test(em)?[["#rsE","Enter a valid email address."]]:!users.some(u=>u.email===em)?[["#rsE","We couldn't find an account with that email."]]:[]};
VALID.fRs2=()=>{const e=[],pw=$("#rsP").value,iss=pwIssues(pw);if(iss.length)e.push(["#rsP","Your password needs "+listJoin(iss)+"."]);if(pw!==$("#rsC").value)e.push(["#rsC",$("#rsC").value?"The passwords don't match.":"Type your new password again."]);return e};
$("#authB").addEventListener("input",e=>{if(e.target.id==="upP")setMeter("upMeter",e.target.value);if(e.target.id==="rsP")setMeter("rsMeter",e.target.value)});
$("#authDlg").addEventListener("close",()=>{if(!me)pending=null});
$("#authB").addEventListener("submit",async e=>{e.preventDefault();const f=e.target;if(VALID[f.id]&&!check(f,VALID[f.id]()))return;
 const busy=f.querySelector(".btn.wide");
 if(f.id==="fIn"){const em=val("#inE").toLowerCase(),pw=$("#inP").value,now=Date.now();
  const fl=fails[em];if(fl&&fl.until>now)return formErr(f,`Too many tries. Wait ${Math.ceil((fl.until-now)/1000)} seconds and try again.`);
  const u=users.find(x=>x.email===em);
  if(!u){return check(f,[["#inE","We couldn't find an account with this email. Check it, or create an account."]])}
  if(await hashPw(pw,u.salt)!==u.hash){const n=(fl?.n||0)+1;fails[em]=n>=5?{n:0,until:now+30000}:{n,until:0};store.set("fails",fails);
   $("#inP").value="";return check(f,[["#inP",n>=5?"Too many tries. Wait 30 seconds and try again.":"That password isn't right."+(n>=3?` ${5-n} ${5-n===1?"try":"tries"} left.`:"")]])}
  delete fails[em];store.set("fails",fails);
  if(u.verified===false){const r=await sendCode(u,"signup");return openAuth("verify",{uid:u.id,email:u.email,purpose:"signup",rem:$("#inR").checked,why:"Please confirm your email first. We've sent you a new code.",...r})}
  signIn(u,$("#inR").checked);toast("Welcome back, "+first(u.name));return}
 if(f.id==="fUp"){const name=val("#upN").replace(/\s+/g," "),em=val("#upE").toLowerCase(),role=f.elements.role.value;
  const salt=rid(),u={id:"u-"+rid(),name,email:em,phone:fmtPhone(val("#upM")),role,salt,hash:await hashPw($("#upP").value,salt),created:Date.now(),verified:false};
  users=users.filter(x=>x.email!==em);users.push(u);if(!store.set("users",users)){users.pop();return formErr(f,"Your browser's storage is full, so the account couldn't be saved.")}
  busy.disabled=true;busy.classList.add("loading");const r=await sendCode(u,"signup");
  openAuth("verify",{uid:u.id,email:em,purpose:"signup",rem:true,...r});if(r.sent)toast("Code sent to "+em);return}
 if(f.id==="fVf"){const u=users.find(x=>x.id===authOpt.uid),v=val("#vfC").replace(/\s/g,"");if(!u)return openAuth("in");const c=codes[u.email];
  if(!c||c.exp<Date.now())return check(f,[["#vfC","This code has expired. Tap resend code to get a new one."]]);
  if(c.tries>=5)return check(f,[["#vfC","Too many wrong codes. Tap resend code to get a new one."]]);
  if(await hashPw(v,u.email)!==c.h){c.tries++;store.set("codes",codes);$("#vfC").select();return check(f,[["#vfC",c.tries>=5?"Too many wrong codes. Tap resend code to get a new one.":`That code isn't right. ${5-c.tries} ${5-c.tries===1?"try":"tries"} left.`]])}
  delete codes[u.email];store.set("codes",codes);
  if(authOpt.purpose==="reset")return openAuth("reset",{uid:u.id,email:u.email,verified:true});
  u.verified=true;store.set("users",users);signIn(u,authOpt.rem!==false);toast(u.role==="landlord"?"Email confirmed. You can list your property now.":"Email confirmed. Welcome to UPA, "+first(u.name)+"!");return}
 if(f.id==="fRs"){const u=users.find(x=>x.email===val("#rsE").toLowerCase());busy.disabled=true;const r=await sendCode(u,"reset");openAuth("verify",{uid:u.id,email:u.email,purpose:"reset",...r});return}
 if(f.id==="fRs2"){const u=users.find(x=>x.id===authOpt.uid),pw=$("#rsP").value;if(!u||!authOpt.verified)return openAuth("reset");
  if(await hashPw(pw,u.salt)===u.hash)return check(f,[["#rsP","That's your current password. Choose a new one."]]);
  u.salt=rid();u.hash=await hashPw(pw,u.salt);u.verified=true;store.set("users",users);delete fails[u.email];store.set("fails",fails);
  openAuth("in",{email:u.email,ok:"Password updated. Sign in with your new password."})}
});

/* confirm dialog */
function ask(title,body,ok="OK",danger=false){const d=$("#cfmDlg");$("#cfT").textContent=title;$("#cfB").textContent=body;const b=$("#cfOk");b.textContent=ok;b.classList.toggle("danger",danger);d.returnValue="";d.showModal();b.focus();
 return new Promise(r=>d.addEventListener("close",()=>r(d.returnValue==="yes"),{once:true}))}

/* account menu */
function unreadTotal(){return me?myThreads().reduce((s,t)=>s+unreadOf(t),0):0}
function ownerPending(){return me?visits.filter(v=>v.status==="pending"&&!isPast(v)&&byId(v.lid)?.ownerId===me.id):[]}
function renderDrawer(){const u=unreadTotal(),p=ownerPending().length,ll=me?.role==="landlord",b=(attr,label,n)=>`<button ${attr} data-dnav>${label}${n?`<b>${n}</b>`:""}</button>`;
 $("#dUser").innerHTML=me?`<div class="duser"><span class="av sm">${esc(initials(me.name))}</span><div><b>${esc(me.name)}</b><span class="muted">${esc(me.email)}</span></div></div>`:`<div class="dauth"><button class="btn" data-auth="in" data-dnav>Sign in</button><button class="btn line" data-auth="up" data-dnav>Create account</button></div>`;
 $("#dAcct").innerHTML=b('data-ll',ll?"Landlord dashboard":"I'm a Landlord",p)+b('data-go="saved"',"Saved places",favs.size)+(me?b('data-go="visits"',"My viewings")+b('data-go="inbox"',"Messages",u)+b('data-go="acct"',"Account settings")+b('data-go="out"',"Sign out"):"")}
function openDrawer(){renderDrawer();$("#drawer").hidden=false;$("#dback").hidden=false;requestAnimationFrame(()=>{$("#drawer").classList.add("on");$("#dback").classList.add("on")});$("#hamb").setAttribute("aria-expanded","true");document.body.style.overflow="hidden";$("#dClose").focus()}
function closeDrawer(){const d=$("#drawer");if(d.hidden)return;d.classList.remove("on");$("#dback").classList.remove("on");$("#hamb")?.setAttribute("aria-expanded","false");if(!openId&&!pvKind)document.body.style.overflow="";setTimeout(()=>{d.hidden=true;$("#dback").hidden=true},220)}
function updateNav(){const n=unreadTotal()+ownerPending().length;if(!$("#drawer").hidden)renderDrawer();
 const a=$("#acct");if(a)a.innerHTML=me?`<button class="avbtn" id="avBtn" aria-haspopup="menu" aria-expanded="false" aria-label="Account menu for ${esc(me.name)}"><span class="av sm">${esc(initials(me.name))}</span>${n?`<b class="dotn">${n}</b>`:""}</button>`:`<button class="btn line sm" data-auth="in">Sign in</button>`;
 const lt=$("#llBtn .lt");if(lt)lt.innerHTML=me?.role==="landlord"?'<span class="hidesm">Landlord </span>Dashboard':"I'm a Landlord";
 const sn=$("#savedN");if(sn){sn.textContent=favs.size;sn.dataset.n=favs.size}}
function openMenu(){const m=$("#amenu"),u=unreadTotal(),p=ownerPending().length,ll=me.role==="landlord",it=(go,label,n)=>`<button role="menuitem" data-go="${go}">${label}${n?`<b>${n}</b>`:""}</button>`;
 m.innerHTML=`<div class="ah"><b>${esc(me.name)}</b><span class="muted">${esc(me.email)}</span><span><span class="pill ${ll?"brand":""}">${ll?"Landlord":"Renter"}</span></span></div>
 ${ll?it("dash","Landlord dashboard",p):it("dash","Become a landlord")}${it("visits","My viewings")}${it("inbox","Messages",u)}${it("saved","Saved places")}${it("acct","Account settings")}<hr>${it("out","Sign out")}`;
 m.hidden=false;$("#avBtn")?.setAttribute("aria-expanded","true");m.querySelector("button")?.focus()}
function closeMenu(){$("#amenu").hidden=true;$("#avBtn")?.setAttribute("aria-expanded","false")}

/* account settings */
function openAcct(){renderAcct();$("#acctDlg").showModal()}
function renderAcct(){const ll=me.role==="landlord";
 $("#acB").innerHTML=`<div class="ahead2"><span class="av">${esc(initials(me.name))}</span><div><b style="font-size:18px">${esc(me.name)}</b><br><span class="muted">${esc(me.email)} · ${ll?"Landlord":"Renter"} · member since ${new Date(me.created).toLocaleDateString("en-PH",{month:"long",year:"numeric"})}</span></div></div>
 <form id="fPro" class="aform box" novalidate><h4>Profile</h4><div class="fgrid">
  <label class="field">Full name<input id="pfN" maxlength="60" value="${esc(me.name)}"></label>
  <label class="field">Mobile number<input id="pfM" inputmode="tel" value="${esc(me.phone)}"></label>
  <label class="field full">Email<input id="pfE" type="email" value="${esc(me.email)}"></label>
  <label class="field full">Current password <span class="note">Only needed if you change your email</span><input id="pfP" type="password" autocomplete="current-password"></label></div>
  ${FE}<button class="btn">Save profile</button></form>
 <form id="fPw" class="aform box" novalidate><h4>Change password</h4>
  ${pwField("cpO","current-password","Current password")}
  <div class="field">${pwField("cpN","new-password","New password").replace('<label class="field">','<label class="sub">')}${meter("cpMeter")}</div>
  ${pwField("cpC","new-password","Confirm new password")}
  ${FE}<button class="btn">Update password</button></form>
 ${ll?"":`<div class="aform box"><h4>Have a property to rent out?</h4><p class="muted">Turn on landlord tools to list properties, answer inquiries and confirm viewings. You can still rent as usual.</p><button class="btn line" data-ll style="justify-self:start">Become a landlord</button></div>`}
 <form id="fDel" class="aform box" novalidate><h4>Delete account</h4><p class="muted">This removes your account, saved places, messages and viewing requests${ll?", and all your listings,":""} from this browser. It can't be undone.</p>
  <label class="field">Password<input id="dlP" type="password" autocomplete="current-password"></label>
  ${FE}<button class="btn danger" style="justify-self:start">Delete my account</button></form>`}
VALID.fPro=()=>{const e=[],em=val("#pfE").toLowerCase();if(val("#pfN").length<2)e.push(["#pfN","Enter your full name."]);if(!PHONE(val("#pfM")))e.push(["#pfM","Use a PH mobile number like 0917 123 4567."]);
 if(!EMAIL.test(em))e.push(["#pfE","Enter a valid email address."]);else if(em!==me.email&&users.some(u=>u.email===em&&u.id!==me.id))e.push(["#pfE","Another account already uses this email."]);
 if(em!==me.email&&!$("#pfP").value)e.push(["#pfP","Enter your current password to change your email."]);return e};
VALID.fPw=()=>{const e=[],n=$("#cpN").value;if(!$("#cpO").value)e.push(["#cpO","Enter your current password."]);const iss=pwIssues(n);if(iss.length)e.push(["#cpN","Your new password needs "+listJoin(iss)+"."]);else if(n===$("#cpO").value)e.push(["#cpN","Choose a password that's different from your current one."]);if(n!==$("#cpC").value)e.push(["#cpC","The new passwords don't match."]);return e};
VALID.fDel=()=>$("#dlP").value?[]:[["#dlP","Enter your password to delete your account."]];
$("#acB").addEventListener("input",e=>{if(e.target.id==="cpN")setMeter("cpMeter",e.target.value)});
$("#acB").addEventListener("submit",async e=>{e.preventDefault();const f=e.target;if(VALID[f.id]&&!check(f,VALID[f.id]()))return;
 if(f.id==="fPro"){const name=val("#pfN").replace(/\s+/g," "),em=val("#pfE").toLowerCase();
  if(em!==me.email&&await hashPw($("#pfP").value,me.salt)!==me.hash)return check(f,[["#pfP","That password isn't right."]]);
  Object.assign(me,{name,phone:fmtPhone(val("#pfM")),email:em});store.set("users",users);renderAcct();refreshViews();toast("Profile saved");return}
 if(f.id==="fPw"){if(await hashPw($("#cpO").value,me.salt)!==me.hash)return check(f,[["#cpO","Your current password is incorrect."]]);
  me.salt=rid();me.hash=await hashPw($("#cpN").value,me.salt);store.set("users",users);renderAcct();toast("Password updated");return}
 if(f.id==="fDel"){if(await hashPw($("#dlP").value,me.salt)!==me.hash)return check(f,[["#dlP","Your password is incorrect."]]);
  $("#acctDlg").close();if(!await ask("Delete your account?","Your account and everything linked to it will be removed from this browser.","Delete account",true))return;
  const id=me.id;for(const l of all().filter(l=>l.ownerId===id))removeListing(l.id,true);
  users=users.filter(u=>u.id!==id);delete favsBy[id];delete readAt[id];for(const k of Object.keys(threads))if(k.endsWith("|"+id))delete threads[k];visits=visits.filter(x=>x.uid!==id);
  store.set("users",users);store.set("favs",favsBy);store.set("read",readAt);store.set("threads",threads);store.set("visits",visits);signOut();toast("Your account was deleted")}
});

/* ---------- messages & viewings ---------- */
const tkey=(lid,uid)=>lid+"|"+uid;
let typingKey=null;
function myThreads(){if(!me)return[];const out=[];
 for(const k in threads){const th=threads[k];if(!th.length)continue;const i=k.lastIndexOf("|"),lid=k.slice(0,i),uid=k.slice(i+1),l=byId(lid);if(!l)continue;
  if(uid===me.id)out.push({k,l,side:"r",th,other:l.host,phone:l.phone});
  else if(l.ownerId===me.id){const u=users.find(x=>x.id===uid);out.push({k,l,side:"o",th,other:u?u.name:"Former renter",phone:u?.phone})}}
 return out.sort((a,b)=>b.th.at(-1).at-a.th.at(-1).at)}
const unreadOf=t=>{const r=(readAt[me.id]||{})[t.k]||0;return t.th.filter(m=>m.by!==t.side&&m.at>r).length};
function markRead(k){if(!me)return;(readAt[me.id]=readAt[me.id]||{})[k]=Date.now();store.set("read",readAt)}
const watching=k=>(openId&&me&&k===tkey(openId,me.id)&&ltab==="chat")||(pvTab==="inbox"&&selK===k&&$("#pv").classList.contains("on"));
function post(k,text,side){text=text.trim();if(!text)return;(threads[k]=threads[k]||[]).push({by:side,t:text,at:Date.now()});store.set("threads",threads);markRead(k);
 const l=byId(k.slice(0,k.lastIndexOf("|")));
 if(side==="r"&&l&&!owner(l)){typingKey=k;refreshViews();setTimeout(()=>{const th=threads[k];if(!th)return;th.push({by:"o",t:REPLIES[(l.id.length+th.length)%REPLIES.length],at:Date.now()});store.set("threads",threads);typingKey=null;if(watching(k))markRead(k);else toast(l.host+" replied about "+l.title);refreshViews()},2000)}
 else refreshViews()}
function send(text){const l=byId(openId);if(!l||!text.trim())return;
 need(()=>{if(mineL(l))return toast("This is your own listing.");post(tkey(l.id,me.id),text,"r")},"Sign in or create a free account to message "+l.host+".")}
function visitError(l,r){if(mineL(l))return["","This is your own listing."];if(!isAvail(l))return["","This place has already been rented."];
 if(visits.some(v=>v.lid===l.id&&v.uid===me.id&&v.date===r.date&&(v.status==="pending"||v.status==="confirmed")))return["#vDate","You already have a viewing here on "+fmtD(r.date)+". Pick another day."];
 if(visits.some(v=>v.lid===l.id&&v.date===r.date&&v.time===r.time&&(v.status==="pending"||v.status==="confirmed")))return["#vTime","Someone has already booked "+fmtT(r.time)+" on that day. Choose another time."];return null}
function bookVisit(l,r){const e=visitError(l,r);if(e){const f=$("#vForm");if(openId===l.id&&f){if(e[0])check(f,[[e[0],e[1]]]);else formErr(f,e[1])}else toast(e[1]);return}
 const v={id:"v"+rid(),lid:l.id,uid:me.id,...r,status:"pending",at:Date.now()};visits.push(v);store.set("visits",visits);toast("Viewing requested for "+fmtD(r.date));refreshViews();
 if(!owner(l))setTimeout(()=>{if(v.status!=="pending")return;v.status="confirmed";store.set("visits",visits);toast(l.host+" confirmed your viewing on "+fmtD(v.date));refreshViews()},2500)}
async function setVisit(id,st){const v=visits.find(x=>x.id===id);if(!v)return;const l=byId(v.lid);
 if(st==="cancelled"&&!await ask("Cancel this viewing?",`${l?l.title+", ":""}${fmtD(v.date)} at ${fmtT(v.time)}.`,"Cancel viewing",true))return;
 if(st==="declined"&&!await ask("Decline this request?","The renter will see that you declined. They can request another time.","Decline",true))return;
 v.status=st;store.set("visits",visits);toast({confirmed:"Viewing confirmed",declined:"Request declined",cancelled:"Viewing cancelled"}[st]);refreshViews()}
const VST={pending:["Waiting for reply","warn"],confirmed:["Confirmed","ok"],declined:["Declined","bad"],cancelled:["Cancelled","off"]};
const TEL="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2";
function visitRow(v,side){const l=byId(v.lid),u=users.find(x=>x.id===v.uid),d=dOf(v.date),past=isPast(v),[lab,cls]=past&&v.status!=="declined"&&v.status!=="cancelled"?[v.status==="confirmed"?"Done":"Expired","off"]:side==="o"&&v.status==="pending"?["New request","warn"]:VST[v.status];
 const who=side==="o"?`<b>${esc(u?u.name:"Former renter")}</b> <span class="muted">for</span> <button class="lnk2" data-view="${esc(v.lid)}">${esc(l?.title||"Removed listing")}</button>`:`<button class="lnk2" data-view="${esc(v.lid)}"><b>${esc(l?.title||"Removed listing")}</b></button> <span class="muted">with ${esc(l?.host||"the owner")}</span>`;
 const tel=side==="o"?u?.phone:l?.phone;
 let btns="";if(!past){if(side==="o"&&v.status==="pending")btns=`<button class="btn sm" data-vs="${v.id}|confirmed">Confirm</button><button class="btn line sm" data-vs="${v.id}|declined">Decline</button>`;
  else if(v.status==="pending"||v.status==="confirmed")btns=`<button class="btn line sm" data-vs="${v.id}|cancelled">Cancel</button>`}
 return `<div class="vrow${past?" past":""}"><div class="vd"><span>${d.toLocaleDateString("en-PH",{month:"short"})}</span><b>${d.getDate()}</b></div><div class="vi"><div>${who}</div><div class="muted">${fmtD(v.date)} at ${fmtT(v.time)} · ${esc(v.why)}${v.note?` · “${esc(v.note)}”`:""}</div>${tel?`<a class="cphone" href="tel:${esc(tel.replace(/\s/g,""))}">${ic(TEL)}${esc(tel)}</a>`:""}</div><div class="vb"><span class="pill ${cls}">${lab}</span>${btns}</div></div>`}
function visitsHTML(vs,side){if(!vs.length)return empty(side==="o"?"No viewing requests yet":"No viewings booked",side==="o"?"When renters ask to see one of your places, the request shows up here for you to confirm.":"Open a listing and choose Book a viewing to see a place in person.");
 const by=(a,b)=>(a.date+a.time).localeCompare(b.date+b.time),act=v=>!isPast(v)&&(v.status==="pending"||v.status==="confirmed");
 const g=[[side==="o"?"Waiting for you":"Waiting for the owner",vs.filter(v=>act(v)&&v.status==="pending").sort(by)],["Upcoming",vs.filter(v=>act(v)&&v.status==="confirmed").sort(by)],["Past and closed",vs.filter(v=>!act(v)).sort((a,b)=>by(b,a))]];
 return g.filter(x=>x[1].length).map(([h,xs])=>`<div class="vgroup"><h3>${h} <span class="muted">(${xs.length})</span></h3>${xs.map(v=>visitRow(v,side)).join("")}</div>`).join("")}
const chatHTML=(th,side)=>th.map(m=>`<div class="bub ${m.by===side?"me":"them"}">${esc(m.t)}<time>${new Date(m.at).toLocaleString("en-PH",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})}</time></div>`).join("");
const empty=(h,p,btn)=>`<div class="empty"><div class="eic">${ic("M3 11l9-7 9 7M5 9.5V20h14V9.5M10 20v-5h4v5")}</div><h3>${h}</h3><p class="muted">${p}</p>${btn||""}</div>`;
let selK=null;
function inboxHTML(side){const ts=myThreads().filter(t=>t.side===side);
 if(!ts.length)return empty(side==="o"?"No inquiries yet":"No messages yet",side==="o"?"When renters message you about one of your listings, the conversation shows up here.":"Open a listing and choose Message owner to ask about a place.",side==="o"?"":`<a class="btn" href="rent.html">Browse properties</a>`);
 const t=ts.find(x=>x.k===selK)||ts[0];selK=t.k;markRead(t.k);
 return `<div class="inbox"><div class="tlist" role="list">${ts.map(x=>{const u=unreadOf(x);return `<button class="ti${x.k===selK?" on":""}" data-th="${esc(x.k)}"><span class="av sm">${esc(initials(x.other))}</span><span class="tt"><b>${esc(x.other)}</b><small>${esc(x.l.title)}</small><span class="lm">${x.th.at(-1).by===side?"You: ":""}${esc(x.th.at(-1).t)}</span></span><span class="tm">${ago(x.th.at(-1).at)}${u?`<i class="ud">${u}</i>`:""}</span></button>`}).join("")}</div>
 <div class="tview"><div class="tvh"><div><b>${esc(t.other)}</b> <span class="muted">about</span> <button class="lnk2" data-view="${esc(t.l.id)}">${esc(t.l.title)}</button></div>${t.phone?`<a class="cphone" href="tel:${esc(t.phone.replace(/\s/g,""))}">${esc(t.phone)}</a>`:""}</div>
 <div class="chat" id="pchat">${chatHTML(t.th,side)}</div><div class="typing">${typingKey===t.k?`<span class="dots3"><i></i><i></i><i></i></span>${esc(t.other)} is typing`:""}</div>
 <form class="row" data-reply="${esc(t.k)}" data-side="${side}"><input id="rIn" placeholder="Write a reply…" aria-label="Reply" autocomplete="off"><button class="btn">Send</button></form></div></div>`}

/* ---------- portal (landlord dashboard & my rentals) ---------- */
let pvKind=null,pvTab="list",editId=null;
function landlord(tab,id){
 if(!me){pending=()=>landlord(tab,id);return openAuth("up",{role:"landlord",why:"Create a free landlord account to list and manage your property. Already have an account? Sign in at the bottom."})}
 if(me.role!=="landlord")return ask("Become a landlord?","You'll get a landlord dashboard to list properties, answer inquiries and confirm viewings. You can still rent as usual.","Yes, become a landlord").then(ok=>{if(!ok)return;me.role="landlord";store.set("users",users);toast("Landlord tools are on");updateNav();landlord(tab,id)});
 if(tab==="add")openForm(id);openPortal("ll",tab||"list")}
function openPortal(kind,tab){closeMenu();closeDrawer();if(openId)closeListing();pvKind=kind;pvTab=tab;$("#pv").classList.add("on");$("#pv").setAttribute("aria-label",kind==="ll"?"Landlord dashboard":"My rentals");document.body.style.overflow="hidden";renderPortal();$("#pv").scrollTop=0}
function closePortal(){if(!pvKind)return;pvKind=null;$("#pv").classList.remove("on");if(!openId)document.body.style.overflow=""}
function renderPortal(){if(!pvKind)return;if(!me)return closePortal();
 const ll=pvKind==="ll",tabs=[];let head,panel;
 if(pvTab==="inbox"){const ts=myThreads().filter(t=>t.side===(ll?"o":"r"));if(ts.length){if(!ts.some(t=>t.k===selK))selK=ts[0].k;markRead(selK)}}
 if(ll){const ls=all().filter(l=>l.ownerId===me.id),ids=new Set(ls.map(l=>l.id)),ths=myThreads().filter(t=>t.side==="o"),vs=visits.filter(v=>ids.has(v.lid)),unr=ths.reduce((s,t)=>s+unreadOf(t),0),pend=vs.filter(v=>v.status==="pending"&&!isPast(v)).length,saves=Object.values(favsBy).reduce((s,a)=>s+a.filter(x=>ids.has(x)).length,0);
  head=`<div class="phead"><div><p class="eyebrow">Landlord dashboard</p><h1>Hi, ${esc(first(me.name))}</h1><p class="muted">List your properties, answer renters and confirm viewings.</p></div><button class="btn" data-pt="add" data-new>${ic("M12 5v14M5 12h14")}Add a listing</button></div>
  <div class="kpis"><div><b>${ls.filter(isAvail).length}<small> / ${ls.length}</small></b><span>listings available</span></div><div><b>${unr}</b><span>unread ${unr===1?"message":"messages"}</span></div><div><b>${pend}</b><span>${pend===1?"viewing":"viewings"} to confirm</span></div><div><b>${saves}</b><span>saves by renters</span></div></div>`;
  tabs.push(["list","My listings",ls.length],["add",editId?"Edit listing":"Add a listing"],["inbox","Inquiries",unr,1],["visits","Viewing requests",pend,1]);
  if(pvTab==="list")panel=ls.length?`<div class="mylist">${ls.map(l=>{const a=isAvail(l),ni=ths.filter(t=>t.l.id===l.id).length,nv=vs.filter(v=>v.lid===l.id&&v.status!=="cancelled").length,ns=Object.values(favsBy).reduce((s,x)=>s+x.filter(y=>y===l.id).length,0);
   return `<div class="myl"><button class="ph" data-view="${esc(l.id)}" aria-label="View ${esc(l.title)}">${art(l,0)}</button><div class="mi"><span><span class="pill ${a?"ok":"off"}">${a?"Available":"Rented"}</span></span><h3>${esc(l.title)}</h3><p class="muted">${esc(l.street)}, ${esc(areaLabel(l.area))}</p><p><b>${peso(l.price)}</b> / month · ${esc(l.type)} · ${esc(bedTxt(l))}</p><p class="muted" style="font-size:14px">${ni} ${ni===1?"inquiry":"inquiries"} · ${nv} ${nv===1?"viewing":"viewings"} · ${ns} ${ns===1?"save":"saves"}</p></div>
   <div class="mb"><button class="btn line sm" data-view="${esc(l.id)}">View</button><button class="btn line sm" data-edit="${esc(l.id)}">Edit</button><button class="btn line sm" data-stat="${esc(l.id)}">${a?"Mark as rented":"Mark as available"}</button><button class="btn line sm danger" data-del="${esc(l.id)}">Delete</button></div></div>`}).join("")}</div>`
   :empty("You haven't listed a property yet","Add your first room, apartment, house or commercial space. It shows up on the map for renters straight away.",`<button class="btn" data-pt="add" data-new>Add a listing</button>`);
  else if(pvTab==="inbox")panel=inboxHTML("o");
  else if(pvTab==="visits")panel=visitsHTML(vs,"o");
  else panel=`<div class="fhead"><h2>${editId?"Edit listing":"Add a listing"}</h2>${editId?`<button class="btn line sm" data-pt="add" data-new>Start a new listing instead</button>`:""}</div>`;
 }else{const ths=myThreads().filter(t=>t.side==="r"),unr=ths.reduce((s,t)=>s+unreadOf(t),0),vs=visits.filter(v=>v.uid===me.id),up=vs.filter(v=>!isPast(v)&&(v.status==="pending"||v.status==="confirmed")).length;
  head=`<div class="phead"><div><p class="eyebrow">My rentals</p><h1>Hi, ${esc(first(me.name))}</h1><p class="muted">Your viewings, conversations with owners and saved places.</p></div><a class="btn line" href="rent.html">Browse properties</a></div>`;
  tabs.push(["visits","Viewings",up],["inbox","Messages",unr,1],["saved","Saved",favs.size]);
  if(pvTab==="visits")panel=visitsHTML(vs,"r");
  else if(pvTab==="inbox")panel=inboxHTML("r");
  else{const ls=all().filter(l=>favs.has(l.id));panel=ls.length?`<div class="grid sgrid">${ls.map(cardHTML).join("")}</div>`:empty("No saved places yet","Tap the heart on a listing to keep it here.",`<a class="btn" href="rent.html">Browse properties</a>`)}}
 $("#pvBody").innerHTML=head+`<div class="ptabs" role="tablist">${tabs.map(([k,n,c,hot])=>`<button role="tab" data-pt="${k}" aria-selected="${pvTab===k}">${n}${c?`<i${hot?' class="hot"':""}>${c}</i>`:""}</button>`).join("")}</div><div class="ppanel">${panel}</div>`;
 $("#llAdd").hidden=!(ll&&pvTab==="add");if(ll&&pvTab==="add")pmap?.redraw();
 const c=$("#pchat");if(c)c.scrollTop=c.scrollHeight}
async function removeListing(id,quiet){const l=byId(id);if(!l)return;
 const dropScan=()=>{if(l.m3d)SCANS.del(id);if(l.pano)SCANS.del("p:"+id)};
 if(!quiet&&!await ask(`Delete “${l.title}”?`,"Renters won't see it any more. Its messages and viewing requests are removed too.","Delete listing",true))return;
 if(mine.some(x=>x.id===id)){mine=mine.filter(x=>x.id!==id);store.set("mine",mine)}else{gone.add(id);store.set("gone",[...gone])}
 for(const k of Object.keys(threads))if(k.startsWith(id+"|"))delete threads[k];visits=visits.filter(v=>v.lid!==id);
 for(const u in favsBy)favsBy[u]=favsBy[u].filter(x=>x!==id);favs.delete(id);
 store.set("threads",threads);store.set("visits",visits);store.set("favs",favsBy);dropScan();if(!quiet){toast("Listing deleted");refreshViews()}}
function saveListing(l){const i=mine.findIndex(x=>x.id===l.id);
 if(i<0&&SEED.some(s=>s.id===l.id)){const s=SEED.find(x=>x.id===l.id),p={};for(const k in l)if(JSON.stringify(l[k])!==JSON.stringify(s[k]))p[k]=l[k];over[l.id]=p;return store.set("over",over)}
 const prev=i<0?null:mine[i];if(i<0)mine.unshift(l);else mine[i]=l;
 if(store.set("mine",mine))return true;l.photos=[];if(store.set("mine",mine)){toast("Photos were too large to keep, so the listing was saved without them");return true}
 if(i<0)mine.shift();else mine[i]=prev;return false}
async function toggleStatus(id){const l=byId(id);if(!l)return;const to=isAvail(l)?"rented":"available";
 const pend=visits.filter(v=>v.lid===id&&v.status==="pending"&&!isPast(v));
 if(to==="rented"&&!await ask("Mark as rented?",`Renters won't be able to book viewings for “${l.title}”.${pend.length?` ${pend.length} pending viewing ${pend.length===1?"request":"requests"} will be declined.`:""} You can switch it back any time.`,"Mark as rented"))return;
 if(to==="rented")pend.forEach(v=>v.status="declined");store.set("visits",visits);
 saveListing({...l,status:to,from:to==="available"?(l.from&&l.from!=="Rented"?l.from:"Available now"):l.from});toast(to==="rented"?"Marked as rented":"Marked as available");refreshViews()}

/* ---------- add / edit listing ---------- */
let pmap=null,pick=null,photos=[],scan=null,scanDrop=false,pano=null,panoDrop=false;
$("#aAmen").innerHTML=AMEN.map(a=>`<label><input type="checkbox" value="${a}">${a}</label>`).join("");
const PIN_NOTE="Click the map where the property is. The barangay is filled in for you.";
const bedsVal=l=>isComm(l)?"c":l.bed==="Shared bed"||(l.beds===0&&l.bed!=="Studio")?"bs":l.bed==="Studio"?"0":String(Math.min(4,l.beds||1));
function openForm(id){const f=$("#addForm");f.reset();clearErrs(f);delete f.dataset.tried;editId=id||null;photos=[];pick=null;scan=null;scanDrop=false;pano=null;panoDrop=false;$("#aPinNote").textContent=PIN_NOTE;$("#aThumbs").innerHTML="";$("#aiWriteNote").textContent="";
 const l=id?byId(id):null;
 if(l){const set=(s,v)=>$(s).value=v??"";set("#aTitle",l.title);set("#aType",l.type);set("#aPrice",l.price);set("#aStreet",l.street);set("#aUni",l.uni);set("#aMin",l.min);set("#aBeds",bedsVal(l));set("#aBaths",l.baths??1);set("#aSqm",l.sqm||"");set("#aFurn",l.furnish||"Furnished");set("#aShare",l.share==="Whole unit"?"Whole unit":l.share==="Shared"?"Shared":"Solo");set("#aDesc",l.desc);set("#aRules",(l.rules||[]).join("\n"));set("#aHost",l.host);set("#aPhone",l.phone);set("#aStatus",l.status||"available");set("#aFrom",l.from&&l.from!=="Rented"?l.from:"Available now");
  $$("#aAmen input").forEach(i=>i.checked=l.amen.includes(i.value));pick={lat:l.lat,lng:l.lng,area:l.area};$("#aArea").value=l.area;$("#aPinNote").textContent="Pinned in "+areaLabel(l.area)+". Click the map to move it.";
  $("#aPhNote").textContent=(l.photos||[]).length?"Choosing new photos replaces the current ones.":"No photos yet. Drawings are shown until you add some."}
 else{$("#aHost").value=first(me.name);$("#aPhone").value=me.phone;$("#aFrom").value="Available now";$("#aPhNote").textContent="JPEG, PNG or WebP, up to 8 MB each."}
 $("#aSubmit").textContent=l?"Save changes":"Publish listing";scanRow();panoRow();
 if(!pmap)pmap=makeMap($("#pmap"),{onFirst:()=>pick?pmap.center(pick.lat,pick.lng,16):pmap.center(14.1115,122.9565,14.6),onPick:(la,ln)=>{const b=G.brgyAt(la,ln);if(!b){setErr($("#pmap"),"That spot is outside Daet. Pick a place inside the barangay borders.");return}pick={lat:la,lng:ln,area:b};setErr($("#pmap"),"");$("#aArea").value=b;$("#aPinNote").textContent="Pinned in "+areaLabel(b)+". Click again to move it.";pmap.setPins([{id:"new",lat:la,lng:ln,dot:true,label:"Your listing"}])}});
 pmap.setPins(pick?[{id:"new",lat:pick.lat,lng:pick.lng,dot:true,label:"Your listing"}]:[]);
 requestAnimationFrame(()=>{pmap.redraw();pick?pmap.center(pick.lat,pick.lng,16):pmap.center(14.1115,122.9565,14.6)})}
$("#aPhotos").addEventListener("change",e=>{photos=[];$("#aThumbs").innerHTML="";const all3=[...e.target.files],fs=all3.slice(0,3);setErr(e.target,"");
 if(fs.some(f=>!/^image\/(jpeg|png|webp)$/.test(f.type))){setErr(e.target,"Photos must be JPEG, PNG or WebP images.");e.target.value="";return}
 if(fs.some(f=>f.size>8e6)){setErr(e.target,"Each photo must be under 8 MB. "+fs.filter(f=>f.size>8e6).map(f=>f.name).join(", ")+" is too big.");e.target.value="";return}
 if(all3.length>3)$("#aPhNote").textContent="Only the first 3 photos are used.";
 fs.forEach((f,i)=>{const r=new FileReader();r.onload=()=>{const img=new Image();img.onload=()=>{const c=document.createElement("canvas"),s=Math.min(1,1000/img.width);c.width=img.width*s;c.height=img.height*s;c.getContext("2d").drawImage(img,0,0,c.width,c.height);photos[i]=c.toDataURL("image/jpeg",.78);$("#aThumbs").innerHTML=photos.filter(Boolean).map(p=>`<img src="${p}" alt="">`).join("")};img.onerror=()=>setErr($("#aPhotos"),f.name+" couldn't be opened. Try another photo.");img.src=r.result};r.readAsDataURL(f)})});
function scanRow(){const r=$("#aScanRow"),l=editId?byId(editId):null,b=(k,t)=>`<button type="button" class="btn line sm" data-scan="${k}">${t}</button>`;
 if(scan){r.hidden=false;r.innerHTML=`<span class="pill brand">${ic(CUBE)}${esc(scan.name)} · ${(scan.size/1e6).toFixed(1)} MB</span>${b("prev","Preview in 3D")}${b("del","Remove")}`;return}
 if(l&&has3D(l)&&!scanDrop){r.hidden=false;r.innerHTML=`<span class="pill brand">${ic(CUBE)}3D tour attached</span>${b("prev","Preview in 3D")}${b("del","Remove")}<span class="note">Choosing a new file replaces it.</span>`;return}
 r.hidden=!scanDrop;r.innerHTML=scanDrop?`<span class="note">The 3D tour will be removed when you save.</span>${b("undo","Undo")}`:""}
$("#aScan").addEventListener("change",async e=>{const i=e.target,f=i.files[0];setErr(i,"");scan=null;if(!f)return scanRow();
 const bad=m=>{setErr(i,m);i.value="";scanRow()};
 if(!/\.glb$/i.test(f.name))return bad(f.name+" isn't a .glb file. In your scanning app, export the scan as GLB.");
 if(f.size>40e6)return bad(`${f.name} is ${Math.round(f.size/1e6)} MB. Export a lighter scan (under 40 MB), for example with lower texture quality.`);
 const h=new Uint8Array(await f.slice(0,4).arrayBuffer());if(String.fromCharCode(...h)!=="glTF")return bad(f.name+" couldn't be read as a 3D model. Export it again as GLB (binary glTF).");
 scan=f;scanDrop=false;scanRow()});
$("#aScanRow").addEventListener("click",e=>{const k=e.target.closest("[data-scan]")?.dataset.scan;if(!k)return;const l=editId?byId(editId):null;
 if(k==="prev")return scan?open3D(URL.createObjectURL(scan),val("#aTitle")||"Your 3D scan"):l&&tour(l);
 if(k==="del"){if(scan){scan=null;$("#aScan").value=""}else scanDrop=true}
 if(k==="undo")scanDrop=false;scanRow()});
function panoRow(){const r=$("#aPanoRow"),l=editId?byId(editId):null,b=(k,t)=>`<button type="button" class="btn line sm" data-pano-a="${k}">${t}</button>`;
 if(pano){r.hidden=false;r.innerHTML=`<span class="pill brand">${ic(PANO)}${esc(pano.name||"360° photo")} · ${pano.w}×${pano.h}</span>${b("prev","Preview in 360°")}${b("del","Remove")}`;return}
 if(l&&hasPano(l)&&!panoDrop){r.hidden=false;r.innerHTML=`<span class="pill brand">${ic(PANO)}360° photo attached</span>${b("prev","Preview in 360°")}${b("del","Remove")}<span class="note">Choosing a new photo replaces it.</span>`;return}
 r.hidden=!panoDrop;r.innerHTML=panoDrop?`<span class="note">The 360° photo will be removed when you save.</span>${b("undo","Undo")}`:""}
/* 360° photos are checked for the 2:1 shape and scaled to at most 4096 px wide, which every phone GPU can show */
$("#aPano").addEventListener("change",async e=>{const i=e.target,f=i.files[0];setErr(i,"");pano=null;if(!f)return panoRow();
 const bad=m=>{setErr(i,m);i.value="";panoRow()};
 if(!/^image\/(jpeg|png|webp)$/.test(f.type))return bad(f.name+" isn't a JPEG, PNG or WebP photo.");
 if(f.size>40e6)return bad(`${f.name} is ${Math.round(f.size/1e6)} MB. Use a photo under 40 MB.`);
 let img;try{img=await createImageBitmap(f)}catch{return bad(f.name+" couldn't be opened as a photo.")}
 const iw=img.width,ih=img.height,ratio=iw/ih;
 if(ratio<1.85||ratio>2.15){img.close?.();return bad(`This photo is ${iw}×${ih}, so it isn't a full 360° photo. A 360° photo is exactly twice as wide as it is tall (for example 5760×2880). Use Photo Sphere / 360 mode, or a 360 camera.`)}
 const w=Math.min(4096,img.width),h=Math.round(w/2),c=document.createElement("canvas");c.width=w;c.height=h;c.getContext("2d").drawImage(img,0,0,w,h);img.close?.();
 const blob=await new Promise(ok=>c.toBlob(ok,"image/jpeg",.88));if(!blob)return bad(f.name+" couldn't be processed. Try another photo.");
 blob.name=f.name;blob.w=w;blob.h=h;pano=blob;panoDrop=false;panoRow()});
$("#aPanoRow").addEventListener("click",e=>{const k=e.target.closest("[data-pano-a]")?.dataset.panoA;if(!k)return;const l=editId?byId(editId):null;
 if(k==="prev")return pano?open3D(URL.createObjectURL(pano),val("#aTitle")||"Your 360° photo",{kind:"pano"}):l&&tour360(l);
 if(k==="del"){if(pano){pano=null;$("#aPano").value=""}else panoDrop=true}
 if(k==="undo")panoDrop=false;panoRow()});
VALID.addForm=()=>{const e=[],price=+val("#aPrice"),min=+val("#aMin"),baths=+val("#aBaths"),sqm=val("#aSqm");
 if(val("#aTitle").length<4)e.push(["#aTitle",val("#aTitle")?"Make the title at least 4 characters.":"Give the listing a title, like “Vinzons Avenue 2-bedroom apartment”."]);
 if(!val("#aPrice"))e.push(["#aPrice","Enter the monthly rent."]);else if(!(price>=500&&price<=500000))e.push(["#aPrice","Enter a monthly rent between ₱500 and ₱500,000."]);
 if(!pick)e.push(["#pmap","Click the map to pin where the property is."]);
 if(val("#aStreet").length<3)e.push(["#aStreet","Add a street or landmark so renters can find the place."]);
 if(val("#aBaths")===""||!(baths>=0&&baths<=10))e.push(["#aBaths","Enter 0 to 10 bathrooms."]);
 if(sqm&&!(+sqm>=5&&+sqm<=5000))e.push(["#aSqm","Floor area should be between 5 and 5,000 m²."]);
 if(!val("#aMin"))e.push(["#aMin","Enter how many minutes it takes to get there."]);else if(!(min>=1&&min<=90))e.push(["#aMin","Enter minutes between 1 and 90."]);
 if(val("#aDesc").length<20)e.push(["#aDesc",val("#aDesc")?`Add a bit more detail (at least 20 characters, you have ${val("#aDesc").length}).`:"Describe the place, or tap Write with UPA AI."]);
 if(!val("#aHost"))e.push(["#aHost","Add a contact name so renters know who they're messaging."]);
 if(!val("#aPhone"))e.push(["#aPhone","Enter a mobile number renters can call or text."]);else if(!PHONE(val("#aPhone")))e.push(["#aPhone","Use a PH mobile number like 0917 123 4567."]);
 return e};
function formListing(){const ty=$("#aType").value,b=$("#aBeds").value,base=editId?byId(editId):null;
 const beds=b==="bs"||b==="c"||b==="0"?0:+b,bed=b==="bs"?"Shared bed":b==="0"?"Studio":b==="c"?"Commercial":beds===1?"1 bedroom":(b==="4"?"4+":beds)+" bedrooms";
 return {...(base||{id:"u"+Date.now(),rating:0,reviews:0,tint:mine.length%4,photos:[],hours:"9:00 AM to 6:00 PM",created:Date.now()}),title:val("#aTitle"),price:+val("#aPrice"),area:pick?.area||"",street:val("#aStreet"),uni:$("#aUni").value,min:+val("#aMin")||0,desc:val("#aDesc"),host:val("#aHost"),bed,beds,baths:+val("#aBaths")||0,sqm:+val("#aSqm")||0,furnish:$("#aFurn").value,share:$("#aShare").value,amen:$$("#aAmen input:checked").map(i=>i.value),icon:/Apartment|Dormitory|Condo|Commercial/.test(ty)?"building":"home",phone:PHONE(val("#aPhone"))?fmtPhone(val("#aPhone")):val("#aPhone"),type:ty,lat:pick?.lat,lng:pick?.lng,rules:val("#aRules").split("\n").map(s=>s.trim()).filter(Boolean),status:$("#aStatus").value,from:val("#aFrom")||"Available now",ownerId:me?.id}}
$("#addForm").addEventListener("submit",e=>{e.preventDefault();const f=e.currentTarget;if(!me||me.role!=="landlord")return;if(!check(f,VALID.addForm()))return;
 const l=formListing(),st=l.status,sc=scan,pn=pano;if(photos.filter(Boolean).length)l.photos=photos.filter(Boolean);
 if(sc)l.m3d=true;else if(scanDrop){l.m3d=false;l.model=""}
 if(pn)l.pano=true;else if(panoDrop)l.pano=false;
 if(!saveListing(l))return formErr(f,"Your browser's storage is full, so the listing couldn't be saved. Try fewer or smaller photos.");
 if(sc)SCANS.put(l.id,sc).catch(()=>{const x=byId(l.id);if(x){saveListing({...x,m3d:false});refreshViews()}toast("The 3D scan couldn't be stored in this browser, so the listing was saved without it")});else if(scanDrop)SCANS.del(l.id);
 if(pn)SCANS.put("p:"+l.id,pn).catch(()=>{const x=byId(l.id);if(x){saveListing({...x,pano:false});refreshViews()}toast("The 360° photo couldn't be stored in this browser, so the listing was saved without it")});else if(panoDrop)SCANS.del("p:"+l.id);
 scan=null;scanDrop=false;pano=null;panoDrop=false;
 if(st==="rented")visits.filter(x=>x.lid===l.id&&x.status==="pending").forEach(x=>x.status="declined"),store.set("visits",visits);
 const was=editId;editId=null;f.reset();clearErrs(f);delete f.dataset.tried;pick=null;photos=[];pvTab="list";if($("#sort"))$("#sort").value="new";refreshViews();$("#pv").scrollTop=0;toast(was?"Changes saved":"Your listing is live on the map")});

/* ---------- listing cards & filters ---------- */
const filters=new Set();let areaF="";
const popHTML=id=>{const l=byId(id);return `<div class="ph">${art(l)}</div><div class="t"><b>${esc(l.title)}</b><span class="muted">${esc(areaLabel(l.area))} · ${esc(bedTxt(l))}</span><span>${isAvail(l)?`<b>${peso(l.price)}</b> / month`:`<b class="muted">Rented</b>`}</span></div>`};
const pinOf=l=>({id:l.id,lat:l.lat,lng:l.lng,label:isAvail(l)?(l.price>=10000?"₱"+(Math.round(l.price/100)/10)+"k":peso(l.price)):"Rented",price:l.price,rent:!isAvail(l),fav:favs.has(l.id),aria:l.title+(isAvail(l)?", "+peso(l.price)+" a month":", rented")});
function badgeOf(l){if(!isAvail(l))return["Rented","off"];if(mineL(l))return["Your listing","hot"];if(String(l.id).startsWith("u"))return["New listing","hot"];const same=all().filter(x=>isAvail(x)&&catOf(x)===catOf(l));if(same.length>1&&l.price===Math.min(...same.map(x=>x.price)))return["Lowest in category",""];if(l.rating>=4.8)return["Top rated",""];if(l.min<=5&&!isComm(l))return["Walk to campus",""];if(Date.now()-(l.created||0)<864e5*14)return["New",""];return null}
const nPh=l=>nPics(l)||3;
function specs(l){const s=[];if(isComm(l)){s.push([FI.store,"Commercial"])}else if(l.beds>0)s.push([FI.bed,l.beds+" bed"+(l.beds>1?"s":"")]);else s.push([FI.bed,l.bed==="Studio"?"Studio":"Bed space"]);
 if(l.baths)s.push([FI.bath,l.baths+" bath"+(l.baths>1?"s":"")]);if(l.sqm)s.push([FI.area,l.sqm+" m²"]);return s.map(([d,t])=>`<span>${ic(d)}${t}</span>`).join("")}
function cardHTML(l,i=0){const b=badgeOf(l),tel=l.phone.replace(/\s/g,""),a=isAvail(l);return `<article class="card${a?"":" rented"}" data-id="${esc(l.id)}" tabindex="0" aria-label="${esc(l.title)}, ${peso(l.price)} a month" style="--i:${i}">
 <div class="car" data-i="0">${art(l,0)}${b?`<span class="badge ${b[1]}">${b[0]}</span>`:""}<button class="heart" data-fav="${esc(l.id)}" aria-pressed="${favs.has(l.id)}" aria-label="Save ${esc(l.title)}"><svg viewBox="0 0 24 24"><use href="#hrt"/></svg></button>${nPh(l)>1?`<button class="nav prev" data-car="-1" aria-label="Previous photo"><svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg></button><button class="nav next" data-car="1" aria-label="Next photo"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button><div class="dots">${Array.from({length:nPh(l)},(_,i)=>`<i class="${i?"":"on"}"></i>`).join("")}</div>`:""}<span class="cprice">${peso(l.price)}<small>/mo</small></span>${has3D(l)?`<span class="b3d" title="Has a 3D tour">${ic(CUBE)}3D</span>`:hasPano(l)?`<span class="b3d" title="Has a 360° photo">${ic(PANO)}360°</span>`:""}</div>
 <div class="cinfo"><div class="ctop"><span class="ctype">${esc(l.type)}</span><span class="rate"><svg viewBox="0 0 24 24"><use href="#star"/></svg>${l.rating?l.rating.toFixed(1)+" <small>("+l.reviews+")</small>":"New"}</span></div>
 <h3>${esc(l.title)}</h3><p class="caddr">${ic("M12 22s-7-6.4-7-12a7 7 0 0 1 14 0c0 5.6-7 12-7 12zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5")}${esc(l.street)}, ${esc(areaLabel(l.area))}</p>
 <div class="cspecs">${specs(l)}</div>
 <div class="cmeta">${isComm(l)?`<span>${esc(l.furnish||"")}</span>`:`<span>${ic(FI.walk)}${l.min} min to ${school(l)}</span>`}${a?`<span class="avail">${esc(l.from||"Available now")}</span>`:`<span class="muted">Not available</span>`}</div>
 <div class="cbtns">${mineL(l)?`<button class="btn line" data-edit="${esc(l.id)}">Edit</button><button class="btn" data-dash>Dashboard</button>`:a?`<a class="btn line icon" href="tel:${esc(tel)}" data-stop aria-label="Call ${esc(l.host)}">${ic(TEL)}</a><button class="btn line" data-act="chat" data-id="${esc(l.id)}">Message</button><button class="btn" data-act="visit" data-id="${esc(l.id)}">Book viewing</button>`:`<button class="btn line" data-act="chat" data-id="${esc(l.id)}">View details</button>`}</div></div></article>`}

/* ---------- rent page ---------- */
const bmapEl=$("#bmap"),grid=$("#grid");
let bmap=null;
if(bmapEl)bmap=makeMap(bmapEl,{legend:true,
 onPin:id=>{bmap.sel(id);$$(".card.hl").forEach(x=>x.classList.remove("hl"));const c=$(`#grid .card[data-id="${CSS.escape(id)}"]`);if(c){c.classList.add("hl");c.scrollIntoView({block:"nearest",behavior:reduced()?"auto":"smooth"})}},
 onHover:id=>{$$(".card.hl").forEach(x=>x.classList.remove("hl"));if(id)$(`#grid .card[data-id="${CSS.escape(id)}"]`)?.classList.add("hl")},
 popup:popHTML,onPop:id=>openListing(id),onFirst:()=>bmap.fit(results().map(l=>[l.lat,l.lng]),70)});
const fv=s=>$(s)?.value||"";
function results(){
 const q=fv("#q").trim().toLowerCase(),ty=fv("#fType"),bu=+fv("#fBudget")||0,bd=fv("#fBeds");
 let ls=all().filter(l=>{
  if(!filters.has("rented")&&!isAvail(l))return false;
  if(q&&!q.split(/\s+/).every(w=>[l.title,l.area,areaLabel(l.area),l.street,l.uni,school(l),l.type,l.desc,...l.amen].join(" ").toLowerCase().includes(w)))return false;
  if(ty){const c=CATS.find(c=>c.k===ty);if(c?!c.types.includes(l.type):l.type!==ty)return false}
  if(bu&&l.price>bu)return false;
  if(bd){if(bd==="studio"?!(l.bed==="Studio"):isComm(l)||l.beds<+bd)return false}
  if(areaF==="poblacion"&&!poblacion(l.area))return false;if(areaF&&areaF!=="poblacion"&&l.area!==areaF)return false;
  for(const f of filters){if(f==="rented")continue;if(f==="has3d"){if(!hasTour(l))return false;continue}if(f==="near"?l.min>10||isComm(l):f==="solo"?!(l.share==="Solo"||l.share==="Whole unit"):f==="saved"?!favs.has(l.id):!l.amen.includes(f))return false}
  return true});
 const s=fv("#sort")||"new",by={new:(a,b)=>(b.created||0)-(a.created||0),low:(a,b)=>a.price-b.price,high:(a,b)=>b.price-a.price,near:(a,b)=>a.min-b.min,top:(a,b)=>(b.rating||0)-(a.rating||0),big:(a,b)=>(b.sqm||0)-(a.sqm||0)};
 return ls.sort((a,b)=>(isAvail(b)-isAvail(a))||(by[s]||by.new)(a,b));
}
function activeChips(){const out=[],lab=[];const ty=fv("#fType");if(ty)lab.push(["fType",(CATS.find(c=>c.k===ty)||{n:ty}).n]);if(fv("#fBudget"))lab.push(["fBudget","Up to "+peso(fv("#fBudget"))]);if(fv("#fBeds"))lab.push(["fBeds",fv("#fBeds")==="studio"?"Studio":fv("#fBeds")+"+ bedrooms"]);if(areaF)lab.push(["area",areaF==="poblacion"?"Town centre":"Brgy. "+areaF]);if(fv("#q"))lab.push(["q","“"+fv("#q")+"”"]);
 const fl={near:"Near campus",solo:"Private / whole unit",rented:"Including rented",saved:"Saved",has3d:"Has 3D or 360° tour"};for(const f of filters)lab.push(["f:"+f,fl[f]||f]);
 return lab.map(([k,t])=>`<button class="achip" data-unset="${esc(k)}">${esc(t)}${ic("M6 6l12 12M18 6L6 18")}</button>`).join("")+(lab.length>1?`<button class="lnk2" id="clearAll2">Clear all</button>`:"")}
function render(){if(!grid)return [];
 const ls=results(),n=all().filter(isAvail).length;
 const af=areaF==="poblacion"?"the town centre":areaF?"Brgy. "+areaF:"Daet",ty=fv("#fType"),tn=ty?(CATS.find(c=>c.k===ty)||{n:ty}).n:"Properties";
 $("#rTitle").textContent=filters.has("saved")?"Your saved places":`${tn} for rent in ${af}`;
 $("#rCount").textContent=`${ls.length} ${ls.length===1?"result":"results"} · ${n} available in Daet`;
 const ac=$("#achips");if(ac)ac.innerHTML=activeChips();
 const fa=$("#fArea");if(fa){if(areaF&&![...fa.options].some(o=>o.value===areaF))fa.add(new Option(areaF,areaF));fa.value=areaF}
 const mn=$("#fMoreN");if(mn){mn.textContent=filters.size;mn.hidden=!filters.size}
 const savedEmpty=filters.has("saved")&&!favs.size;
 grid.innerHTML=ls.length?ls.map(cardHTML).join(""):`<div class="empty"><div class="eic">${ic("M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M20 20l-4-4M8 11h6")}</div><h3>${savedEmpty?"No saved places yet":"No places match these filters"}</h3><p class="muted">${savedEmpty?"Tap the heart on a listing to keep it here.":"Try a higher budget, fewer bedrooms or clear a filter. You can also ask UPA AI to suggest something close."}</p><button class="btn" id="clearAll">Clear all filters</button></div>`;
 bmap?.setPins(ls.map(pinOf));
 return ls}
function syncURL(){if(PAGE!=="rent")return;const p=new URLSearchParams();if(fv("#q"))p.set("q",fv("#q"));if(fv("#fType"))p.set("type",fv("#fType"));if(fv("#fBudget"))p.set("budget",fv("#fBudget"));if(fv("#fBeds"))p.set("beds",fv("#fBeds"));if(areaF)p.set("area",areaF);const f=[...filters].filter(x=>x!=="saved");if(f.length)p.set("f",f.join(","));if(filters.has("saved"))p.set("saved","1");if(fv("#sort")&&fv("#sort")!=="new")p.set("sort",fv("#sort"));
 const u=location.pathname+(p.toString()?"?"+p:"")+location.hash;history.replaceState(null,"",u)}
function refresh(fit){const ls=render();if(bmap){const nb=brgyNames(areaF);bmap.brgy(nb,{fit:fit&&nb.length>0});if(fit&&!nb.length)bmap.fit(ls.map(l=>[l.lat,l.lng]),70,16.3,true)}stats();wrender();updateNav();syncURL()}
function stats(){const ls=all().filter(isAvail);if(!ls.length)return;const set=(s,v,n)=>{const e=$(s);if(!e)return;e.textContent=v;if(n!=null)e.dataset.count=n};
 set("#sN",ls.length,ls.length);set("#sFrom",peso(Math.min(...ls.map(l=>l.price))),Math.min(...ls.map(l=>l.price)));set("#sNear",Math.min(...ls.filter(l=>!isComm(l)).map(l=>l.min))+" min");const r=ls.filter(l=>l.rating);set("#sRate",r.length?(r.reduce((a,l)=>a+l.rating,0)/r.length).toFixed(1):"New");set("#sAreas",new Set(ls.map(l=>l.area)).size,new Set(ls.map(l=>l.area)).size)}
function refreshViews(){const a=document.activeElement,id=a&&a.id,v=a&&a.value,ss=a&&a.selectionStart;
 render();stats();wrender();homeRender();if(openId)renderListing(false);if(pvKind)renderPortal();updateNav();document.dispatchEvent(new CustomEvent("upa:change"));
 if(id&&a!==document.activeElement){const el=document.getElementById(id);if(el&&el.tagName==="INPUT"){el.value=v;el.focus();try{el.setSelectionRange(ss,ss)}catch(e){}}}}
function setFilter(f,on){on?filters.add(f):filters.delete(f);$$(`[data-f="${CSS.escape(f)}"]`).forEach(b=>b.setAttribute("aria-pressed",filters.has(f)))}
function resetFilters(){filters.clear();areaF="";["#q","#fType","#fBudget","#fBeds","#fArea"].forEach(s=>{if($(s))$(s).value=""});$$("[data-f]").forEach(b=>b.setAttribute("aria-pressed","false"))}
/* apply a set of filters: on the rent page right away, elsewhere by opening the rent page */
function goRent(p={}){if(PAGE!=="rent"){const u=new URLSearchParams();for(const k in p)if(p[k]!=null&&p[k]!==""&&!(Array.isArray(p[k])&&!p[k].length))u.set(k,Array.isArray(p[k])?p[k].join(","):p[k]);location.href="rent.html"+(u.toString()?"?"+u:"");return}
 resetFilters();if(p.q&&$("#q"))$("#q").value=p.q;if(p.type&&$("#fType"))$("#fType").value=p.type;if(p.budget&&$("#fBudget"))setBudget(p.budget);if(p.beds&&$("#fBeds"))$("#fBeds").value=p.beds;if(p.area)areaF=p.area;
 for(const f of (Array.isArray(p.f)?p.f:String(p.f||"").split(",")).filter(Boolean))setFilter(f,true);if(p.saved)setFilter("saved",true);if(p.sort&&$("#sort"))$("#sort").value=p.sort;
 refresh(true);$("#browse")?.scrollIntoView({behavior:reduced()?"auto":"smooth"})}
function setBudget(b){const s=$("#fBudget");if(!s)return;b=String(b);if(![...s.options].some(o=>o.value===b)){const o=new Option("Up to "+peso(b),b);s.add(o)}s.value=b}
if(grid){
 const P=new URLSearchParams(location.search);
 if(P.get("q"))$("#q").value=P.get("q");if(P.get("type"))$("#fType").value=P.get("type");if(P.get("budget"))setBudget(P.get("budget"));if(P.get("beds"))$("#fBeds").value=P.get("beds");if(P.get("area"))areaF=P.get("area");if(P.get("sort"))$("#sort").value=P.get("sort");
 for(const f of (P.get("f")||"").split(",").filter(Boolean))setFilter(f,true);
 fillBrgy($("#fArea"),all().filter(isAvail));
 const fb=$(".fbar");if(fb)new ResizeObserver(()=>document.documentElement.style.setProperty("--fbh",fb.offsetHeight+"px")).observe(fb);
 $("#q").addEventListener("input",()=>refresh(true));["#fType","#fBudget","#fBeds"].forEach(s=>$(s).addEventListener("change",()=>refresh(true)));
 $("#fArea")?.addEventListener("change",e=>{areaF=e.target.value;refresh(true)});
 /* "Filters" pop-over with the extra switches */
 const mb=$("#fMoreBtn"),mp=$("#fMore");
 if(mb&&mp){const show=on=>{mp.hidden=!on;mb.setAttribute("aria-expanded",on)};
  mb.addEventListener("click",e=>{e.stopPropagation();show(mp.hidden)});
  document.addEventListener("click",e=>{if(!mp.hidden&&!e.target.closest("#fMore,#fMoreBtn"))show(false)});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!mp.hidden){show(false);mb.focus()}});
  $("#fMoreDone").addEventListener("click",()=>{show(false);$("#browse").scrollIntoView({behavior:reduced()?"auto":"smooth"})});
  $("#fMoreClear").addEventListener("click",()=>{for(const f of [...filters])setFilter(f,false);refresh(true)})}$("#sort").addEventListener("change",()=>refresh(false));
 grid.addEventListener("mouseover",e=>{const c=e.target.closest(".card");bmap?.hi(c?c.dataset.id:null)});grid.addEventListener("mouseleave",()=>bmap?.hi(null));
 const vt=$("#vt"),bw=$("#bwrap");
 vt.onclick=()=>{const toMap=bw.dataset.v==="list";bw.dataset.v=toMap?"map":"list";vt.querySelector("span").textContent=toMap?"Show list":"Show map";if(toMap)requestAnimationFrame(()=>{bmap.redraw();bmap.fit(results().map(l=>[l.lat,l.lng]),60)});$("#browse").scrollIntoView()};
 new IntersectionObserver(es=>vt.classList.toggle("hide",!es[0].isIntersecting)).observe($("#browse"));
}

/* ---------- map page ---------- */
let wRented=false,wmap=null;
const wls=()=>all().filter(l=>wRented||isAvail(l));
if($("#wmap")){wmap=makeMap($("#wmap"),{legend:true,popup:popHTML,onPop:id=>openListing(id),
 onPin:id=>{wmap.sel(id);$$("#wlist .wi").forEach(b=>b.classList.toggle("on",b.dataset.wi===id));$(`#wlist [data-wi="${CSS.escape(id)}"]`)?.scrollIntoView({block:"nearest"})},
 onHover:id=>$$("#wlist .wi").forEach(b=>b.classList.toggle("hv",b.dataset.wi===id)),
 onFirst:()=>wmap.fit(wls().map(l=>[l.lat,l.lng]),80)});
 $("#wlist").addEventListener("change",e=>{if(e.target.id==="wR"){wRented=e.target.checked;wrender();wmap.fit(wls().map(l=>[l.lat,l.lng]),80)}});
 $("#wlist").addEventListener("mouseover",e=>{const b=e.target.closest("[data-wi]");wmap.hi(b?b.dataset.wi:null)});
 $("#wlist").addEventListener("click",e=>{const b=e.target.closest("[data-wi]");if(b){const l=byId(b.dataset.wi);wmap.center(l.lat,l.lng,16.2);wmap.sel(l.id);$$("#wlist .wi").forEach(x=>x.classList.toggle("on",x===b));return}
  const g=e.target.closest("[data-wg]");if(g){const ls=wls().filter(l=>(poblacion(l.area)?"Town centre":"Brgy. "+l.area)===g.dataset.wg);wmap.fit(ls.map(l=>[l.lat,l.lng]),90,16.4,true)}});
 const mbS=$("#mapBrgy");if(mbS){fillBrgy(mbS,all().filter(isAvail));mbS.addEventListener("change",()=>{mapB=mbS.value;wrender();const nb=brgyNames(mapB);wmap.brgy(nb);if(!nb.length)wmap.fit(wls().filter(mcOk).map(l=>[l.lat,l.lng]),80,16.3,true)})}
 $("#mapCats")?.addEventListener("click",e=>{const b=e.target.closest("[data-mc]");if(!b)return;$$("#mapCats [data-mc]").forEach(x=>x.setAttribute("aria-pressed",x===b));mapCat=b.dataset.mc;wrender();const nb=brgyNames(mapB);if(nb.length)wmap.brgy(nb);else wmap.fit(wls().filter(mcOk).map(l=>[l.lat,l.lng]),80,16.3,true)});
}
let mapCat="",mapB="";const mcOk=l=>(!mapCat||catOf(l)===mapCat)&&(!mapB||(mapB==="poblacion"?poblacion(l.area):l.area===mapB));
function wrender(){if(!wmap)return;const ls=wls().filter(mcOk),av=all().filter(isAvail).filter(mcOk),groups=new Map();
 for(const l of [...ls].sort((a,b)=>(isAvail(b)-isAvail(a))||a.price-b.price)){const g=poblacion(l.area)?"Town centre":"Brgy. "+l.area;if(!groups.has(g))groups.set(g,[]);groups.get(g).push(l)}
 $("#wlist").innerHTML=`<div class="wl-h"><div><b>${av.length} ${av.length===1?"place":"places"} available</b><small class="muted">${groups.size} ${groups.size===1?"area":"areas"} · from ${av.length?peso(Math.min(...av.map(l=>l.price))):"–"}</small></div><label class="sw"><input type="checkbox" id="wR"${wRented?" checked":""}>Show rented</label></div>`+
  ([...groups].map(([g,xs])=>`<div class="wg"><button class="wgh" data-wg="${esc(g)}"><span>${esc(g)}</span><small>${xs.filter(isAvail).length} available</small></button>${xs.map(l=>`<button class="wi${isAvail(l)?"":" off"}" data-wi="${esc(l.id)}"><span class="dotc"></span><span class="wt"><b>${esc(l.title)}</b><small>${isAvail(l)?`${peso(l.price)}/mo · ${esc(l.type)} · ${esc(bedTxt(l))}`:"Rented"}</small></span><span class="go" aria-hidden="true">›</span></button>`).join("")}</div>`).join("")||`<p class="muted" style="padding:16px">Nothing in this category right now.</p>`);
 wmap.setPins(ls.map(pinOf))}

/* ---------- home page ---------- */
function homeRender(){
 const cg=$("#catGrid");if(cg){const av=all().filter(isAvail);cg.innerHTML=CATS.map((c,i)=>{const ls=av.filter(l=>c.types.includes(l.type)),p=[...ls].filter(l=>nPics(l)).sort((a,b)=>(b.created||0)-(a.created||0))[0]||ls[0];return `<a class="cat reveal" style="--d:${i*80}ms" href="rent.html?type=${c.k}"><span class="cimg">${p?art(p,0):""}</span><span class="ctxt"><b>${c.n}</b><small>${ls.length} available${ls.length?" · from "+peso(Math.min(...ls.map(l=>l.price))):""}</small><small class="muted">${c.sub}</small></span><span class="carr">${ic("M5 12h14M13 6l6 6-6 6")}</span></a>`}).join("")}
 const fg=$("#featGrid");if(fg){const pickL=[...all().filter(l=>isAvail(l)&&nPics(l))].sort((a,b)=>(b.created||0)-(a.created||0)).slice(0,6);fg.innerHTML=pickL.map(cardHTML).join("")}
 const ag=$("#areaGrid");if(ag){const av=all().filter(isAvail);ag.innerHTML=AREAS.map((a,i)=>{const ls=av.filter(l=>a.k==="poblacion"?poblacion(l.area):l.area===a.k);if(!ls.length)return"";const p=ls.find(l=>nPics(l));return `<a class="area reveal" style="--d:${i*60}ms" href="rent.html?area=${encodeURIComponent(a.k)}">${p?art(p,0):""}<span><b>${a.n}</b><small>${ls.length} ${ls.length===1?"place":"places"} · from ${peso(Math.min(...ls.map(l=>l.price)))}</small></span></a>`}).join("")}
}

/* ---------- listing page (overlay on every page) ---------- */
let openId=null,ltab="visit",lmap=null;
function openListing(id,noHash){const l=byId(id);if(!l)return;closeMenu();closeDrawer();openId=id;ltab="visit";$("#ov").classList.add("on");document.body.style.overflow="hidden";$("#ov").scrollTop=0;renderListing(true);if(!noHash&&location.hash!=="#room-"+id)history.pushState(null,"",location.pathname+location.search+"#room-"+id);setTimeout(()=>$("#ovBack").focus(),50)}
function closeListing(){if(!openId)return;const id=openId;openId=null;$("#ov").classList.remove("on");if(!pvKind)document.body.style.overflow="";if(location.hash.startsWith("#room-"))history.pushState(null,"",location.pathname+location.search);$(`.card[data-id="${CSS.escape(id)}"]`)?.focus({preventScroll:true})}
function favBtn(){const on=favs.has(openId),b=$("#ovFav");b.querySelector("span").textContent=on?"Saved":"Save";b.setAttribute("aria-pressed",on);const s=b.querySelector("svg");s.style.fill=on?"var(--coral)":"none";s.style.stroke=on?"var(--coral)":"currentColor"}
/* compare the rent with similar available places */
function insight(l){const same=all().filter(x=>x.id!==l.id&&catOf(x)===catOf(l)&&(isComm(l)||Math.abs((x.beds||0)-(l.beds||0))<=1));if(same.length<2)return null;
 const ps=same.map(x=>x.price).sort((a,b)=>a-b),med=ps[Math.floor(ps.length/2)],d=(l.price-med)/med;
 const lv=d<=-.12?["Good deal","ok"]:d>=.15?["Above typical","warn"]:["Fair price","brand"];
 const per=l.sqm?Math.round(l.price/l.sqm):0;
 return {lv,med,d,n:same.length,per,cat:(CATS.find(c=>c.k===catOf(l))||{}).n,min:ps[0],max:ps.at(-1)}}
function insightHTML(l){const s=insight(l);if(!s)return"";const pct=Math.round(Math.abs(s.d)*100),pos=Math.max(2,Math.min(98,(l.price-s.min)/Math.max(1,s.max-s.min)*100));
 return `<div class="lsec"><div class="arow"><h2>Price check</h2><span class="pill ${s.lv[1]}">${ic(FI.sparkle)}${s.lv[0]}</span></div>
 <p class="muted">${peso(l.price)} is ${pct<3?"about the same as":pct+"% "+(s.d<0?"below":"above")} the typical rent of <b>${peso(s.med)}</b> for ${s.n} similar ${esc(s.cat.toLowerCase())} on UPA${s.per?`, or about ${peso(s.per)} per m²`:""}.</p>
 <div class="pbar" aria-hidden="true"><span style="left:${pos}%"></span></div><div class="pbl"><span>${peso(s.min)}</span><span>${peso(s.max)}</span></div>
 <button class="btn line sm" data-askai="${esc(l.id)}" style="justify-self:start">${ic(FI.sparkle)}Ask UPA AI about this place</button></div>`}
function renderListing(full){
 const l=byId(openId);if(!l)return closeListing();favBtn();
 if(!full){$("#book").innerHTML=bookHTML(l);bindBook(l);return}
 const a=isAvail(l),n=Math.min(3,nPh(l));
 const facts=[[FI.home,"Type",l.type],isComm(l)?null:[FI.bed,"Bedrooms",l.beds>0?String(l.beds):l.bed==="Studio"?"Studio":"Bed space"],[FI.bath,"Bathrooms",String(l.baths??1)],l.sqm?[FI.area,"Floor area",l.sqm+" m²"]:null,[FI.sofa,"Furnishing",l.furnish||"Ask owner"],[FI.user,"For",l.share==="Whole unit"?"Whole unit":l.share==="Shared"?"Shared":"Private room"],isComm(l)?null:[FI.walk,"To "+school(l),l.min+" min"]].filter(Boolean);
 $("#ovBody").innerHTML=`<div class="galw"><div class="gal n${n}${a?"":" rented"}">${[0,1,2].slice(0,n).map(v=>`<button type="button" data-gi="${v}" aria-label="Show ${esc(capOf(l,v))}">${art(l,v,true)}<span class="cap">${esc(capOf(l,v))}</span></button>`).join("")}</div>${has3D(l)?`<button type="button" class="g3d" data-tour="${esc(l.id)}">${ic(CUBE)}<span>Walk inside in 3D</span></button>`:hasPano(l)?`<button type="button" class="g3d" data-pano="${esc(l.id)}">${ic(PANO)}<span>View in 360°</span></button>`:""}</div>
 <div class="lay"><div>
  <div class="lsec"><div>${a?"":`<span class="pill off" style="margin-bottom:10px">Rented · not taking viewings</span>`}<p class="eyebrow">${esc(l.type)} · ${esc(areaLabel(l.area))}</p><h1 class="ltitle">${esc(l.title)}</h1><p class="muted lsub"><span class="rate" style="color:var(--ink)"><svg viewBox="0 0 24 24"><use href="#star"/></svg>${l.rating?l.rating.toFixed(1)+" · "+l.reviews+" reviews":"New listing"}</span><span>${esc(l.street)}, ${esc(areaLabel(l.area))}</span></p></div>
   <div class="facts">${facts.map(([d,k,v])=>`<div class="fact">${ic(d)}<div><span>${k}</span><b>${esc(v)}</b></div></div>`).join("")}</div></div>
  <div class="lsec"><h2>About this place</h2><p style="max-width:65ch">${esc(l.desc)}</p></div>
  ${hasTour(l)?`<div class="lsec"><div class="arow"><h2>Virtual tour</h2>${has3D(l)?`<span class="pill brand">${ic(CUBE)}${l.m3d?"Scanned by the owner":"3D walkthrough"}</span>`:""}${hasPano(l)?`<span class="pill brand">${ic(PANO)}360° photo</span>`:""}</div><div class="t3card"><div class="t3art" aria-hidden="true">${ic(has3D(l)?CUBE:PANO)}</div><div><p>${has3D(l)?`Step inside and look around before you visit. Walk with the joystick and drag to look, or turn on <b>Motion</b> and move your phone. You can also switch to a dollhouse view, or place the unit at real size with AR on your phone.`:`Look around the place in 360°. Drag to look, or turn on <b>Motion</b> and move your phone.`}</p><div class="t3btns">${has3D(l)?`<button type="button" class="btn primary sm" data-tour="${esc(l.id)}">${ic(CUBE)}Walk inside in 3D</button>`:""}${hasPano(l)?`<button type="button" class="btn ${has3D(l)?"line":"primary"} sm" data-pano="${esc(l.id)}">${ic(PANO)}Open 360° photo</button>`:""}</div></div></div></div>`:""}
  <div class="lsec"><h2>Pricing</h2><div class="scroll"><table class="ptab"><thead><tr><th>Unit</th><th>Size</th><th>For</th><th class="num">Rent</th><th>Available</th></tr></thead><tbody><tr><td>${esc(l.type)}</td><td>${esc(bedTxt(l))}${l.sqm&&!isComm(l)?" · "+l.sqm+" m²":""}</td><td>${esc(l.share==="Whole unit"?"Whole unit":l.share==="Shared"?"Shared":"Private")}</td><td class="num"><b>${peso(l.price)}</b> / mo</td><td class="${a?"avail":"muted"}">${a?esc(l.from||"Available now"):"Rented"}</td></tr></tbody></table></div><p class="note">Ask ${esc(l.host)} about the deposit and what bills the rent covers before you commit.</p></div>
  ${insightHTML(l)}
  <div class="lsec"><h2>What this place offers</h2><div class="amen">${l.amen.length?l.amen.map(x=>`<div>${ic(ICON[x]||"M5 12l5 5 9-10")}<span>${esc(x)}</span></div>`).join(""):'<span class="muted">No amenities listed yet.</span>'}</div></div>
  ${l.rules&&l.rules.length?`<div class="lsec"><h2>House rules</h2><ul class="rules">${l.rules.map(r=>`<li>${esc(r)}</li>`).join("")}</ul></div>`:""}
  <div class="lsec"><h2>Where you'll be</h2><p class="muted">${esc(l.street)}, ${esc(areaLabel(l.area))}. About ${l.min} minutes to ${esc(l.uni)}.</p><div class="map lmap" id="lmap" tabindex="0" aria-label="Map showing where this place is"></div><p class="note">Campus markers are approximate.</p></div>
  <div class="lsec"><h2>What's nearby</h2><div class="near">${nearby(l)}</div><p class="note">Straight-line distances from OpenStreetMap places; walking times assume about 80 m a minute.</p></div>
  <div class="lsec" style="border-bottom:0"><div class="hostc"><div class="av">${esc(initials(l.host))}</div><div><h3>Listed by ${esc(l.host)}</h3><p class="muted">${owner(l)?"Verified UPA landlord account · ":""}Call or text <b class="nowrap">${esc(l.phone)}</b></p></div></div><p class="note">Never send a deposit before you've viewed the property and met the owner.</p></div>
 </div><aside class="book" id="book">${bookHTML(l)}</aside></div>`;
 bindBook(l);
 lmap=makeMap($("#lmap"),{onFirst:()=>lmap.center(l.lat,l.lng,16.4)});lmap.setPins([pinOf(l)]);
}
function km(a,b,c,d){const R=6371,t=x=>x*Math.PI/180,dl=t(c-a),dn=t(d-b),h=Math.sin(dl/2)**2+Math.cos(t(a))*Math.cos(t(c))*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(h))}
function nearby(l){const rows=[];const fmt=k=>k<1?Math.round(k*1000)+" m":k.toFixed(1)+" km",walk=k=>Math.max(1,Math.round(k*1000/80));
 for(const c of [["University of Camarines Norte",CAMPUS[0]],["La Consolacion College Daet",CAMPUS[1]]]){const k=km(l.lat,l.lng,c[1].lat,c[1].lng);rows.push(["Campus (approx.)",c[0],k])}
 const kinds=[["school","School"],["marketplace","Market"],["health","Health"],["townhall","Government"]];
 if(G)for(const [t,label] of kinds){let best=null;for(const p of G.poi){if(p.t!==t)continue;if(t==="school"&&/Consolacion|Camarines Norte$/.test(p.n))continue;const k=km(l.lat,l.lng,p.la,p.ln);if(!best||k<best[2])best=[label,p.n,k]}if(best)rows.push(best)}
 return `<div class="scroll"><table class="ptab"><thead><tr><th>Type</th><th>Place</th><th class="num">Distance</th><th class="num">Walk</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r[0]}</td><td>${esc(r[1])}</td><td class="num">${fmt(r[2])}</td><td class="num">${r[2]>3?"ride":walk(r[2])+" min"}</td></tr>`).join("")}</tbody></table></div>`}
function bookHTML(l){
 const a=isAvail(l),k=me?tkey(l.id,me.id):"",th=me?threads[k]||[]:[],my=me?visits.filter(v=>v.lid===l.id&&v.uid===me.id&&!isPast(v)&&v.status!=="cancelled"):[];
 const head=`<div class="pr"><span><b>${peso(l.price)}</b> <span class="muted">/ month</span></span>${a?`<span class="ok">${esc(l.from||"Available now")}</span>`:`<span class="pill off">Rented</span>`}</div><a class="cphone big" href="tel:${esc(l.phone.replace(/\s/g,''))}">${ic(TEL)}${esc(l.phone)}</a>`;
 if(mineL(l)){const ni=myThreads().filter(t=>t.l.id===l.id).length,nv=visits.filter(v=>v.lid===l.id&&v.status==="pending"&&!isPast(v)).length;
  return head+`<div class="mine"><b>This is your listing</b><p class="muted" style="font-size:14px">${ni} ${ni===1?"inquiry":"inquiries"} · ${nv} viewing ${nv===1?"request":"requests"} to confirm</p><div class="row"><button class="btn" data-edit="${esc(l.id)}">Edit listing</button><button class="btn line" data-dash>Dashboard</button></div><button class="btn line" data-stat="${esc(l.id)}">${a?"Mark as rented":"Mark as available"}</button></div>`}
 if(!a)return head+`<div class="rented"><b>This place has been rented</b><p class="muted" style="font-size:14px">${esc(l.host)} isn't taking viewings for it right now. Save it to check back later, or see what's still available.</p><button class="btn wide" data-similar="${esc(catOf(l))}">See similar available places</button></div>`;
 const iso=today(),u=me?"":`<p class="note">${ic(FI.user)} You'll be asked to sign in or create a free account to send this.</p>`;
 return head+`<div class="tabs" role="tablist"><button role="tab" data-lt="visit" aria-selected="${ltab==="visit"}">Book a viewing</button><button role="tab" data-lt="chat" aria-selected="${ltab==="chat"}">Message owner${th.length?" ("+th.length+")":""}</button></div>
 ${ltab==="visit"?`<form id="vForm" class="fgrid" novalidate>${dateField("vDate","Date",{min:iso})}<label class="field">Time<select id="vTime">${slotOpts(l)}</select></label>
 <label class="field full">Purpose<select id="vWhy"><option>Property viewing</option><option>Ask about the lease</option><option>Meet the owner</option></select></label>
 <label class="field full">Note to ${esc(l.host)} <span class="note">Optional</span><input id="vNote" maxlength="140" placeholder="e.g. I'll come with my parent"></label>
 <p class="formerr full" role="alert" hidden></p><button class="btn wide full">Request viewing</button></form>${u}
 <p class="note">Viewing hours: ${esc(l.hours||"9:00 AM to 6:00 PM")}. Requesting a viewing is free.</p>
 ${my.map(v=>`<div class="req"><div class="arow"><b>${fmtD(v.date)}, ${fmtT(v.time)}</b><span class="pill ${VST[v.status][1]}">${v.status==="pending"?"Waiting for "+esc(l.host):VST[v.status][0]}</span></div><span class="muted">${esc(v.why)}${v.note?" · "+esc(v.note):""}</span>${v.status==="pending"||v.status==="confirmed"?`<button class="lnk2" data-vs="${v.id}|cancelled" style="font-size:13px;justify-self:start">Cancel</button>`:""}</div>`).join("")}`
 :`<div class="chat" id="chat">${th.length?chatHTML(th,"r"):`<p class="muted" style="font-size:14px">Ask ${esc(l.host)} if the place is free, what the rent covers, or when you can visit.</p>`}</div>
 <div class="typing" id="typing">${typingKey&&typingKey===k?`<span class="dots3"><i></i><i></i><i></i></span>${esc(l.host)} is typing`:""}</div><div class="qs">${["Is this still available?","What does the rent cover?","Is there a deposit?"].map(q=>`<button type="button" data-say="${esc(q)}">${esc(q)}</button>`).join("")}</div>
 <form class="row" id="cForm" novalidate><input id="cIn" placeholder="Write a message…" aria-label="Message" autocomplete="off" maxlength="600"><button class="btn">Send</button></form>${u}${owner(l)?`<p class="note">${esc(l.host)} replies from their UPA dashboard. Replies also show in Messages.</p>`:""}`}`;
}
function viewHours(l){const m=(l.hours||"").match(/(\d+):(\d+) (AM|PM) to (\d+):(\d+) (AM|PM)/);if(!m)return[7*60,20*60];const t=(h,mi,ap)=>(+h%12+(ap==="PM"?12:0))*60+ +mi;return[t(m[1],m[2],m[3]),t(m[4],m[5],m[6])]}
VALID.vForm=()=>{const l=byId(openId),e=[],d=val("#vDate"),tm=val("#vTime");
 if(!d)e.push(["#vDate","Choose a date for the viewing."]);else if(d<today())e.push(["#vDate","That date has already passed. Pick today or later."]);
 if(!tm)e.push(["#vTime","Choose a time."]);else if(l){const [hh,mm]=tm.split(":").map(Number),[o,c]=viewHours(l);if(hh*60+mm<o||hh*60+mm>c)e.push(["#vTime",`${l.host} shows the place from ${l.hours}.`]);else if(d===today()&&tm<=new Date().toTimeString().slice(0,5))e.push(["#vTime","That time has already passed today."])}
 return e};
function bindBook(l){const c=$("#chat");if(c)c.scrollTop=c.scrollHeight;if(me&&ltab==="chat"&&threads[tkey(l.id,me.id)]){markRead(tkey(l.id,me.id));updateNav()}
 $("#vDate")?.addEventListener("change",e=>syncSlots(e.target.value));
 $("#vForm")?.addEventListener("submit",e=>{e.preventDefault();const f=e.currentTarget;if(!check(f,VALID.vForm(),{summary:false}))return;
  const r={date:val("#vDate"),time:val("#vTime"),why:$("#vWhy").value,note:val("#vNote")};
  need(()=>bookVisit(l,r),"Sign in or create a free account to book a viewing with "+l.host+".")});
 $("#cForm")?.addEventListener("submit",e=>{e.preventDefault();const t=$("#cIn").value;if(!t.trim()){$("#cIn").focus();return}$("#cIn").value="";send(t)});
}

/* ---------- help page ---------- */
const faqEl=$("#faqList");
function renderFaq(q=""){if(!faqEl)return;q=q.trim().toLowerCase();const items=FAQ.filter(([a,b])=>!q||(a+" "+b).toLowerCase().includes(q));
 faqEl.innerHTML=items.length?items.map(([a,b],i)=>`<details class="reveal in"${i||q?"":" open"}><summary>${esc(a)}</summary><p>${esc(b)}</p></details>`).join(""):`<p class="muted" style="padding:18px 0">No questions match “${esc(q)}”. Try other words, ask UPA AI, or send us a message below.</p>`}
renderFaq();$("#faqQ")?.addEventListener("input",e=>renderFaq(e.target.value));
VALID.contactForm=()=>{const e=[];if(val("#ctN").length<2)e.push(["#ctN","Enter your name."]);if(!val("#ctE"))e.push(["#ctE","Enter your email so we can reply."]);else if(!EMAIL.test(val("#ctE")))e.push(["#ctE","Enter a valid email address, like name@gmail.com."]);if(!$("#ctT").value)e.push(["#ctT","Choose what your message is about."]);if(val("#ctM").length<15)e.push(["#ctM",val("#ctM")?`Tell us a little more (at least 15 characters, you have ${val("#ctM").length}).`:"Write your message."]);return e};
$("#contactForm")?.addEventListener("submit",e=>{e.preventDefault();const f=e.currentTarget;if(!check(f,VALID.contactForm()))return;const box=store.get("contact",[]);box.push({n:val("#ctN"),e:val("#ctE"),t:$("#ctT").value,m:val("#ctM"),at:Date.now()});store.set("contact",box);f.reset();delete f.dataset.tried;clearErrs(f);f.querySelector(".okmsg").hidden=false;toast("Message sent. We'll reply by email.")});
if(PAGE==="help"&&me===null)setTimeout(()=>{if(me&&$("#ctN")&&!val("#ctN")){$("#ctN").value=me.name;$("#ctE").value=me.email}},400);

/* ---------- hero search (home) ---------- */
function suggestions(q){q=q.trim().toLowerCase();if(!q)return[];const out=[];
 for(const c of CATS)if(c.n.toLowerCase().includes(q)||c.types.some(t=>t.toLowerCase().includes(q)))out.push({t:c.n,k:"Type",p:{type:c.k}});
 for(const a of AREAS)if(a.n.toLowerCase().includes(q)||a.k.toLowerCase().includes(q))out.push({t:a.n,k:"Area",p:{area:a.k}});
 for(const b of (G?G.brgy:[]))if(b.n.toLowerCase().includes(q)&&!AREAS.some(a=>a.k===b.n))out.push({t:b.n,k:"Barangay",p:{area:b.n}});
 for(const c of [["University of Camarines Norte","UCN"],["La Consolacion College Daet","La Consolacion"],["Mabini Colleges","Mabini"]])if((c[0]+" "+c[1]).toLowerCase().includes(q))out.push({t:"Near "+c[0],k:"School",p:{q:c[1]}});
 for(const l of all().filter(isAvail))if((l.title+" "+l.street).toLowerCase().includes(q))out.push({t:l.title,k:"Listing",go:()=>openListing(l.id)});
 return out.slice(0,7)}
let sg=[],si=-1;const hsQ=$("#hsQ");
function showSugg(){const u=$("#sugg");sg=suggestions(hsQ.value);si=-1;u.hidden=!sg.length;hsQ.setAttribute("aria-expanded",sg.length>0);u.innerHTML=sg.map((x,i)=>`<li role="option" id="sg${i}" data-sg="${i}">${esc(x.t)}<small>${x.k}</small></li>`).join("")}
function pickSugg(x){$("#sugg").hidden=true;hsQ.value=x.t;if(x.go)return x.go();goRent({...x.p,type:x.p.type||$("#hsType")?.value||""})}
if(hsQ){hsQ.addEventListener("input",showSugg);
 hsQ.addEventListener("keydown",e=>{const u=$("#sugg");if(u.hidden)return;if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();si=(si+(e.key==="ArrowDown"?1:-1)+sg.length)%sg.length;u.querySelectorAll("li").forEach((li,i)=>li.setAttribute("aria-selected",i===si));hsQ.setAttribute("aria-activedescendant","sg"+si)}else if(e.key==="Escape")u.hidden=true});
 $("#sugg").addEventListener("mousedown",e=>{const li=e.target.closest("[data-sg]");if(li){e.preventDefault();pickSugg(sg[+li.dataset.sg])}});
 hsQ.addEventListener("blur",()=>setTimeout(()=>$("#sugg").hidden=true,100));
 $("#hs").addEventListener("submit",e=>{e.preventDefault();if(si>=0&&sg[si])return pickSugg(sg[si]);const v=hsQ.value.trim(),ty=$("#hsType")?.value||"";
  if(v&&window.UPA_AI&&v.split(/\s+/).length>=3)return goRent({ai:v});goRent({q:v,type:ty})});
 $$("[data-hstab]").forEach(b=>b.addEventListener("click",()=>{$$("[data-hstab]").forEach(x=>x.setAttribute("aria-pressed",x===b));$("#hsType").value=b.dataset.hstab}));
}
if(PH.hero&&$("#heroImg"))$("#heroImg").src=PH.hero;
const oa=$("#ownerArt");if(oa)oa.innerHTML=PH.owners?`<img class="pimg" src="${esc(PH.owners)}" alt="A house at dusk" loading="lazy">`:art(SEED[2],1);

/* ---------- events ---------- */
function toggleFav(id){favs.has(id)?favs.delete(id):favs.add(id);saveFavs();toast(favs.has(id)?"Saved to your list":"Removed from saved");refreshViews();if(openId)favBtn();$$(`[data-fav="${CSS.escape(id)}"]`).forEach(b=>{b.classList.remove("pop");void b.offsetWidth;b.classList.add("pop")})}
const showSaved=()=>need(()=>{closePortal();if(PAGE==="rent"){setFilter("saved",true);refresh(true);$("#browse").scrollIntoView()}else openPortal("me","saved")},"Sign in to see the places you've saved.");
$("#hamb")&&($("#hamb").onclick=openDrawer);$("#dClose").onclick=closeDrawer;$("#dback").onclick=closeDrawer;
document.addEventListener("click",async e=>{const t=e.target;let el;
 if(t.closest("[data-dnav]"))closeDrawer();
 if(!t.closest("#amenu,#avBtn")&&!$("#amenu").hidden)closeMenu();
 if(t.closest("#avBtn"))return $("#amenu").hidden?openMenu():closeMenu();
 if(el=t.closest("[data-go]")){const g=el.dataset.go;closeMenu();
  if(g==="out")return ask("Sign out?","You'll need your email and password to sign back in. Your saved places and messages stay in your account.","Sign out").then(y=>{if(y)signOut()});if(g==="acct")return need(openAcct,"Sign in to change your account settings.");if(g==="dash")return landlord();if(g==="saved")return showSaved();
  return need(()=>openPortal("me",g),"Sign in to see your viewings and messages.")}
 if(el=t.closest("[data-fav]")){e.stopPropagation();e.preventDefault();const id=el.dataset.fav;return need(()=>toggleFav(id),"Sign in or create a free account to save places you like.")}
 if(t.closest("[data-stop]"))return;
 if(el=t.closest("[data-demo]")){const [em,pw]=el.dataset.demo.split("|");$("#inE").value=em;$("#inP").value=pw;$("#fIn").requestSubmit();return}
 if(el=t.closest("[data-auth]"))return openAuth(el.dataset.auth,{role:authOpt.role,email:$("#inE")?.value||$("#rsE")?.value||""});
 if(el=t.closest("[data-eye]")){const i=el.previousElementSibling,s=i.type==="password";i.type=s?"text":"password";el.textContent=s?"Hide":"Show";el.setAttribute("aria-label",s?"Hide password":"Show password");return}
 if(t.closest("[data-resend]")){const u=users.find(x=>x.id===authOpt.uid);if(!u)return;const c=codes[u.email],w=c?60000-(Date.now()-c.sent):0;
  if(w>0)return check($("#fVf"),[["#vfC",`Please wait ${Math.ceil(w/1000)} seconds before asking for a new code.`]]);
  const r=await sendCode(u,authOpt.purpose);openAuth("verify",{uid:u.id,email:u.email,purpose:authOpt.purpose,rem:authOpt.rem,...r});if(r.sent)toast("New code sent to "+u.email);return}
 if(t.closest("[data-ll]")){if($("#acctDlg").open)$("#acctDlg").close();return landlord()}
 if(t.closest("[data-dash]"))return landlord("list");
 if(el=t.closest("[data-edit]"))return landlord("add",el.dataset.edit);
 if(el=t.closest("[data-stat]"))return toggleStatus(el.dataset.stat);
 if(el=t.closest("[data-del]"))return removeListing(el.dataset.del);
 if(el=t.closest("[data-vs]")){const [id,st]=el.dataset.vs.split("|");return setVisit(id,st)}
 if(el=t.closest("[data-pt]")){if(el.hasAttribute("data-new")||(el.dataset.pt==="add"&&!editId&&!pick))openForm(null);pvTab=el.dataset.pt;renderPortal();if(pvTab==="add")$("#pv").scrollTo({top:$("#pvBody .ptabs").offsetTop-80});return}
 if(el=t.closest("[data-th]")){selK=el.dataset.th;renderPortal();$("#rIn")?.focus();return}
 if(el=t.closest("[data-tour]")){const l=byId(el.dataset.tour);if(l)tour(l);return}
 if(el=t.closest("[data-pano]")){const l=byId(el.dataset.pano);if(l)tour360(l);return}
 if(el=t.closest("[data-view]"))return openListing(el.dataset.view);
 if(el=t.closest("[data-similar]")){const c=el.dataset.similar;closeListing();return goRent({type:c})}
 if(el=t.closest("[data-car]")){e.stopPropagation();const c=el.closest(".car"),l=byId(c.closest(".card").dataset.id),n=nPh(l),i=((+c.dataset.i+ +el.dataset.car)%n+n)%n;c.dataset.i=i;const old=c.querySelector(":scope > img,:scope > svg");const tmp=document.createElement("div");tmp.innerHTML=art(l,i);const nw=tmp.firstElementChild;nw.classList.add("fadein");old.replaceWith(nw);c.querySelectorAll(".dots i").forEach((d,k)=>d.classList.toggle("on",k===i));return}
 if(el=t.closest("[data-act]")){openListing(el.dataset.id);ltab=el.dataset.act;renderListing(false);if(ltab==="chat")setTimeout(()=>$("#cIn")?.focus(),60);return}
 if(el=t.closest(".card"))return openListing(el.dataset.id);
 if(el=t.closest("[data-f]")){const f=el.dataset.f;if(f==="saved"&&!filters.has(f)&&!me)return showSaved();setFilter(f,!filters.has(f));return refresh(true)}
 if(el=t.closest("[data-unset]")){const k=el.dataset.unset;if(k.startsWith("f:"))setFilter(k.slice(2),false);else if(k==="area")areaF="";else $("#"+k).value="";return refresh(true)}
 if(el=t.closest("[data-lt]")){ltab=el.dataset.lt;renderListing(false);if(ltab==="chat")$("#cIn").focus();return}
 if(el=t.closest("[data-say]"))return send(el.dataset.say);
 if(el=t.closest("[data-gi]")){const v=+el.dataset.gi;if(!v)return;const g=$(".gal"),a=g.children[0],ah=a.innerHTML;a.innerHTML=el.innerHTML;el.innerHTML=ah;return}
 if(el=t.closest("[data-quick]")){const q=el.dataset.quick,m={cheap:{budget:"3000"},near:{f:"near"},Aircon:{f:"Aircon"},Bagasbas:{area:"Bagasbas"},houses:{type:"houses"},commercial:{type:"commercial"},apartments:{type:"apartments"}};return goRent(m[q]||{q})}
 if(el=t.closest("[data-doc]")){const [h,b]=DOCS[el.dataset.doc];$("#docT").textContent=h;$("#docB").textContent=b;return $("#docDlg").showModal()}
 if(t.closest("[data-close]"))return t.closest("dialog").close();
 if(t.id==="clearAll"||t.id==="clearAll2"){resetFilters();if($("#aiQ"))$("#aiQ").value="";$("#aiNote")&&($("#aiNote").hidden=true);return refresh(true)}
});
/* close a dialog by clicking its backdrop */
document.addEventListener("mousedown",e=>{const d=e.target;if(d instanceof HTMLDialogElement&&d.open){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close()}});
document.addEventListener("submit",e=>{const f=e.target.closest("form[data-reply]");if(!f)return;e.preventDefault();const i=f.querySelector("input"),t=i.value;if(!t.trim())return;i.value="";post(f.dataset.reply,t,f.dataset.side)});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$("#drawer").hidden){closeDrawer();return $("#hamb")?.focus()}if(e.key!=="Escape"){if(e.key==="Enter"&&e.target.classList?.contains("card"))openListing(e.target.dataset.id);return}
 if(!$("#amenu").hidden){closeMenu();return $("#avBtn")?.focus()}
 if(document.querySelector("dialog[open]"))return;if(openId)return closeListing();if(pvKind)closePortal()});
$("#savedBtn")&&($("#savedBtn").onclick=showSaved);
$("#ovBack").onclick=closeListing;$("#ovFav").onclick=()=>{const id=openId;if(id)need(()=>toggleFav(id),"Sign in or create a free account to save places you like.")};
$("#pvBack").onclick=closePortal;
$("#ovShare").onclick=async()=>{const url=location.href.split("#")[0].replace(/[^/]*$/,"rent.html")+"#room-"+openId;try{if(navigator.share)await navigator.share({title:byId(openId)?.title,url});else{await navigator.clipboard.writeText(url);toast("Link copied")}}catch(e){if(e.name!=="AbortError")toast("Copy the address bar to share this place")}};
function route(){const m=location.hash.match(/^#room-([\w-]+)$/);if(m&&byId(m[1])){if(openId!==m[1])openListing(m[1],true)}else if(openId){openId=null;$("#ov").classList.remove("on");if(!pvKind)document.body.style.overflow=""}
 if(location.hash==="#dashboard"&&me&&!pvKind){history.replaceState(null,"",location.pathname+location.search);landlord()}}
window.addEventListener("hashchange",route);window.addEventListener("popstate",route);
window.addEventListener("storage",e=>{if(!e.key||!e.key.startsWith("upa3_"))return;users=store.get("users",[]);mine=store.get("mine",[]);over=store.get("over",{});gone=new Set(store.get("gone",[]));favsBy=store.get("favs",{});threads=store.get("threads",{});visits=store.get("visits",[]);readAt=store.get("read",{});
 if(me){me=users.find(u=>u.id===me.id)||null;favs=new Set(me?favsBy[me.id]||[]:[])}refreshViews()});

/* public API for ai.js and motion.js */
window.UPA={open3D,tour,tour360,has3D,hasPano,hasTour,all,byId,isAvail,peso,esc,ic,FI,catOf,isComm,bedTxt,areaLabel,school,poblacion,cardHTML,openListing,goRent,setFilter,resetFilters,refresh,results,toast,check,setErr,clearErrs,formErr,VALID,val,need,art,nPics,insight,get me(){return me},get page(){return PAGE},formListing,pickSet:()=>!!pick,setBudget};

refresh(false);homeRender();
seedAccounts().then(()=>{const id=localStorage.getItem(SK)||sessionStorage.getItem(SK);me=users.find(u=>u.id===id)||null;favs=new Set(me?favsBy[me.id]||[]:[]);
 let ch=false;for(const v of visits)if(v.status==="pending"&&!owner(byId(v.lid))&&Date.now()-v.at>3000){v.status="confirmed";ch=true}if(ch)store.set("visits",visits);
 refreshViews();route();
 if(PAGE==="rent"&&new URLSearchParams(location.search).get("saved")){if(me){setFilter("saved",true);refresh(true)}else showSaved()}
 if(PAGE==="help"&&me&&$("#ctN")&&!val("#ctN")){$("#ctN").value=me.name;$("#ctE").value=me.email}
 window.UPA_READY=true;document.dispatchEvent(new CustomEvent("upa:ready"))});
}
