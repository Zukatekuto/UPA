/* UPA motion: text reveals, scroll reveals, counters, rotating hero word.
   Everything is skipped for people who ask their device for reduced motion. */
(() => {
const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;
const $$=s=>[...document.querySelectorAll(s)];
document.documentElement.classList.add("js");

/* split headings marked data-split into words that rise in one after another */
function split(el){if(el.dataset.splitDone)return;el.dataset.splitDone=1;let i=0;
 const walk=n=>{for(const c of [...n.childNodes]){if(c.nodeType===3){const parts=c.textContent.split(/(\s+)/);const f=document.createDocumentFragment();
    for(const p of parts){if(!p)continue;if(/^\s+$/.test(p)){f.appendChild(document.createTextNode(p));continue}const w=document.createElement("span");w.className="w";const s=document.createElement("span");s.textContent=p;s.style.setProperty("--wi",i++);w.appendChild(s);f.appendChild(w)}
    c.replaceWith(f)}else if(c.nodeType===1&&!c.classList.contains("rot"))walk(c);else if(c.nodeType===1){const w=document.createElement("span");w.className="w";c.style.setProperty("--wi",i++);c.replaceWith(w);w.appendChild(c)}}};
 el.setAttribute("aria-label",el.textContent.replace(/\s+/g," ").trim());walk(el);[...el.querySelectorAll(".w")].forEach(w=>w.setAttribute("aria-hidden","true"))}
$$("[data-split]").forEach(split);

/* reveal on scroll */
const io=RM?null:new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){e.target.classList.add("in");io.unobserve(e.target);if(e.target.dataset.count!=null)count(e.target)}},{rootMargin:"0px 0px -8% 0px",threshold:.12});
function watch(root=document){const els=[...root.querySelectorAll("[data-split],.reveal,.stagger,[data-count]")].filter(e=>!e.classList.contains("in"));if(RM){els.forEach(e=>e.classList.add("in"));return}els.forEach(e=>io.observe(e))}
watch();
document.addEventListener("upa:change",()=>watch());document.addEventListener("upa:ready",()=>watch());

/* number counters */
function count(el){const end=parseFloat(el.dataset.count);if(!isFinite(end)||RM)return;const txt=el.textContent,pre=txt.match(/^[^\d]*/)[0],t0=performance.now(),D=1100;
 const fmt=v=>pre+Math.round(v).toLocaleString("en-PH")+txt.replace(/^[^\d]*[\d,.]+/,"");
 const step=t=>{const k=Math.min(1,(t-t0)/D),e=1-Math.pow(1-k,3);el.textContent=fmt(end*e);if(k<1)requestAnimationFrame(step);else el.textContent=txt};requestAnimationFrame(step)}

/* rotating word in the hero: typed out letter by letter, then deleted and replaced by the next word */
const rot=document.querySelector(".rot");
if(rot&&!RM){const words=rot.dataset.words.split("|");let i=0,txt=words[0];
 const wait=ms=>new Promise(r=>setTimeout(r,ms)),show=t=>{rot.textContent=t||"\u200b"};
 (async()=>{await wait(2400);for(;;){
   if(document.hidden){await wait(500);continue}
   rot.classList.add("is-typing");
   while(txt.length){txt=txt.slice(0,-1);show(txt);await wait(55)}
   await wait(260);i=(i+1)%words.length;const w=words[i];
   for(let k=1;k<=w.length;k++){txt=w.slice(0,k);show(txt);await wait(95)}
   rot.classList.remove("is-typing");await wait(2200)}})()}

/* header gets a shadow once you scroll */
const nav=document.querySelector(".nav");
if(nav){const on=()=>nav.classList.toggle("scrolled",scrollY>8);on();addEventListener("scroll",on,{passive:true})}

/* soft parallax on the hero photo */
const hero=document.querySelector(".hero .himg");
if(hero&&!RM){addEventListener("scroll",()=>{const y=Math.min(scrollY,700);hero.style.transform=`translate3d(0,${y*.25}px,0) scale(1.06)`},{passive:true})}

/* buttons: ripple from the press point */
if(!RM)document.addEventListener("pointerdown",e=>{const b=e.target.closest(".btn:not(.line),.chip");if(!b)return;const r=b.getBoundingClientRect(),s=document.createElement("span");s.className="ripple";s.style.left=e.clientX-r.left+"px";s.style.top=e.clientY-r.top+"px";b.appendChild(s);setTimeout(()=>s.remove(),600)});
})();
