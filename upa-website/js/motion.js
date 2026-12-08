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

/* rotating word in the hero: the old word rolls up and out, the new one rolls up into place */
const rot=document.querySelector(".rot");
if(rot){const words=rot.dataset.words.split("|");let i=0;
 const widthOf=t=>{const m=rot.cloneNode();m.textContent=t;m.style.cssText="position:absolute;visibility:hidden;width:auto";rot.parentNode.appendChild(m);const w=m.getBoundingClientRect().width;m.remove();return w};
 if(!RM)setInterval(()=>{if(document.hidden)return;i=(i+1)%words.length;const nw=widthOf(words[i]);rot.style.width=rot.getBoundingClientRect().width+"px";void rot.offsetWidth;rot.classList.add("out");rot.style.width=nw+"px";
  setTimeout(()=>{rot.textContent=words[i];rot.classList.remove("out");rot.classList.add("enter");
   requestAnimationFrame(()=>requestAnimationFrame(()=>rot.classList.remove("enter")))},420)},2800)}

/* header gets a shadow once you scroll */
const nav=document.querySelector(".nav");
if(nav){const on=()=>nav.classList.toggle("scrolled",scrollY>8);on();addEventListener("scroll",on,{passive:true})}

/* soft parallax on the hero photo */
const hero=document.querySelector(".hero .himg");
if(hero&&!RM){addEventListener("scroll",()=>{const y=Math.min(scrollY,700);hero.style.transform=`translate3d(0,${y*.25}px,0) scale(1.06)`},{passive:true})}

/* buttons: ripple from the press point */
if(!RM)document.addEventListener("pointerdown",e=>{const b=e.target.closest(".btn:not(.line),.chip");if(!b)return;const r=b.getBoundingClientRect(),s=document.createElement("span");s.className="ripple";s.style.left=e.clientX-r.left+"px";s.style.top=e.clientY-r.top+"px";b.appendChild(s);setTimeout(()=>s.remove(),600)});
})();
