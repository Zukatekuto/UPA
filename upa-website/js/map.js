/* UPA map engine: draws the Daet street map from geo/daet-map.js (no map tiles, works offline). */
window.UPA_MAP=(()=>{
const CAMPUS=window.UPA_DATA.CAMPUS;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[c]));
const peso=n=>"₱"+Number(n).toLocaleString("en-PH");
const G=(()=>{const D=window.DAET_MAP;if(!D)return null;
 const T=256*2**16,X0=(122.875+180)/360*T,yOf=la=>{const r=la*Math.PI/180;return(1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*T},Y0=yOf(14.175);
 const X=ln=>(ln+180)/360*T-X0,Y=la=>yOf(la)-Y0;
 const unX=x=>(x+X0)/T*360-180,unY=y=>{const n=Math.PI-2*Math.PI*(y+Y0)/T;return 180/Math.PI*Math.atan(.5*(Math.exp(n)-Math.exp(-n)))};
 const f=n=>Math.round(n*10)/10;
 const line=fl=>{let d="";for(let i=0;i<fl.length;i+=2)d+=(i?"L":"M")+f(X(fl[i]))+" "+f(Y(fl[i+1]));return d};
 const ring=r=>r.map((c,i)=>(i?"L":"M")+f(X(c[0]))+" "+f(Y(c[1]))).join("")+"Z";
 const brgy=D.brgy.map(b=>{let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const p of b.p)for(const c of p[0]){const x=X(c[0]),y=Y(c[1]);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}return {n:b.n,c:[X(b.c[1]),Y(b.c[0])],d:b.p.map(p=>p.map(ring).join("")).join(""),p:b.p,bb:[x0,y0,x1,y1]}});
 let minx=1e9,miny=1e9,maxx=-1e9,maxy=-1e9;for(const b of D.brgy)for(const p of b.p)for(const c of p[0]){const x=X(c[0]),y=Y(c[1]);minx=Math.min(minx,x);maxx=Math.max(maxx,x);miny=Math.min(miny,y);maxy=Math.max(maxy,y)}
 const roads={1:"",2:"",3:"",4:""},best=new Map();
 for(const [c,n,fl] of D.roads){roads[c]+=line(fl);if(n&&c<=3&&fl.length>=4){let len=0;for(let i=2;i<fl.length;i+=2)len+=Math.hypot(X(fl[i])-X(fl[i-2]),Y(fl[i+1])-Y(fl[i-1]));const m=Math.floor(fl.length/4)*2;if(!best.has(n)||best.get(n).len<len)best.set(n,{n,len,c,x:X(fl[m]),y:Y(fl[m+1])})}}
 let wa="",wl="",ws="";for(const [k,fl] of D.water){if(k==="area")wa+=line(fl)+"Z";else if(k==="river")wl+=line(fl);else ws+=line(fl)}
 const places=D.places.filter(p=>p[1]&&p[0]!=="health").map(p=>({n:p[1],x:X(p[3]),y:Y(p[2])}));
 const inR=(x,y,r)=>{let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const [xi,yi]=r[i],[xj,yj]=r[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c};
 const brgyAt=(la,ln)=>{for(const b of D.brgy)for(const p of b.p)if(inR(ln,la,p[0])&&!p.slice(1).some(h=>inR(ln,la,h)))return b.n;return null};
 const body=`<path class="sea" d="${line(D.sea)}Z"/>${brgy.map(b=>`<path class="bf" data-b="${esc(b.n)}" d="${b.d}"/>`).join("")}<path class="wa" d="${wa}"/><path class="wl" d="${wl}" style="stroke-width:var(--wr)"/><path class="wl" d="${ws}" style="stroke-width:var(--ws)"/>${[4,3,2,1].map(c=>`<path class="rc r${c}" d="${roads[c]}" style="stroke-width:var(--c${c})"/>`).join("")}${[4,3,2,1].map(c=>`<path class="rf r${c}" d="${roads[c]}" style="stroke-width:var(--r${c})"/>`).join("")}<path class="bb" d="${brgy.map(b=>b.d).join("")}"/><path class="bsel" d=""/>`;
 return {poi:D.places.filter(p=>p[1]).map(p=>({t:p[0],n:p[1],la:p[2],ln:p[3]})),X,Y,unX,unY,brgy,body,box:[minx,miny,maxx,maxy],names:[...best.values()].sort((a,b)=>a.c-b.c||b.len-a.len),places,brgyAt};
})();

function makeMap(host,o={}){
 const nop={setPins(){},fit(){},sel(){},redraw(){},hi(){},center(){}};
 if(!G){host.innerHTML=`<p class="muted" style="padding:20px">The map could not load.</p>`;return nop}
 host.innerHTML=`<svg aria-hidden="true"><g class="w">${G.body}</g><g class="lb"></g></svg><div class="pins"></div><div class="pins cls"></div><div class="mctl"><button type="button" data-z="1" aria-label="Zoom in">+</button><button type="button" data-z="-1" aria-label="Zoom out">−</button><button type="button" data-z="0" aria-label="Show all" title="Show all"><svg class="ico" viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div><div class="mattr">© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors</div>${o.legend?`<div class="mleg" aria-hidden="true"><span><i></i>Available</span><span><i class="rt"></i>Rented</span><span><i class="cp"></i>Campus</span></div>`:""}`;
 const svg=host.querySelector("svg"),w=svg.querySelector(".w"),lb=svg.querySelector(".lb"),pl=host.querySelector(".pins"),cl=host.querySelector(".cls");
 cl.addEventListener("click",e=>{const b=e.target.closest("[data-cl]");if(!b)return;const c=cl._m[+b.dataset.cl];if(c)fitPts(c.m.map(p=>[p.lat,p.lng]),90,17.6,true)});
 let k=.3,tx=0,ty=0,W=0,H=0,pins=[],sel=null,pop=null,raf=0,inited=false,cls=[],anim=0,selB=[];const RM=matchMedia("(prefers-reduced-motion: reduce)").matches;const [bx0,by0,bx1,by1]=G.box;
 const kmin=()=>Math.min(W/(bx1-bx0),H/(by1-by0))*.95,KMAX=6;
 const clampK=v=>Math.max(kmin(),Math.min(KMAX,v));
 const clampP=()=>{const cx=(W/2-tx)/k,cy=(H/2-ty)/k,nx=Math.max(bx0,Math.min(bx1,cx)),ny=Math.max(by0,Math.min(by1,cy));tx=W/2-nx*k;ty=H/2-ny*k};
 const S=(la,ln)=>[G.X(ln)*k+tx,G.Y(la)*k+ty];
 function draw(){raf=0;if(!W)return;
  w.setAttribute("transform",`matrix(${k} 0 0 ${k} ${tx} ${ty})`);
  const z=16+Math.log2(k),s=x=>Math.max(.5,Math.min(2.6,2**((z-15)*.7)))*x;
  host.dataset.zl=z<13.4?1:z<14.6?2:3;
  const st=svg.style;[[1,5],[2,3.6],[3,2.4],[4,1.6]].forEach(([c,b])=>{st.setProperty("--r"+c,s(b).toFixed(2)+"px");st.setProperty("--c"+c,(s(b)+1.4).toFixed(2)+"px")});st.setProperty("--wr",s(5).toFixed(2)+"px");st.setProperty("--ws",s(1.6).toFixed(2)+"px");
  const boxes=[],free=(x,y,bw,bh)=>{if(x<0||y<0||x+bw>W||y+bh>H)return false;for(const b of boxes)if(x<b[0]+b[2]&&x+bw>b[0]&&y<b[1]+b[3]&&y+bh>b[1])return false;boxes.push([x,y,bw,bh]);return true};
  cls=[];for(const p of pins){const [x,y]=S(p.lat,p.lng);p.x=x;p.y=y;if(p.dot){p.c=null;continue}let c=cls.find(c=>Math.abs(c.x-x)<74&&Math.abs(c.y-y)<34);if(c){c.m.push(p);c.x=c.m.reduce((a,q)=>a+q.x,0)/c.m.length;c.y=c.m.reduce((a,q)=>a+q.y,0)/c.m.length}else cls.push(c={x,y,m:[p]});p.c=c}
  for(const p of pins)boxes.push([p.x-36,p.y-58,72,64]);
  let t="";
  for(const c of CAMPUS){const [x,y]=S(c.lat,c.lng);if(x<-40||y<-40||x>W+40||y>H+40)continue;const X1=x.toFixed(1),Y1=y.toFixed(1);
   if(c.main){t+=`<circle class="uncp" cx="${X1}" cy="${Y1}" r="13"/><circle class="uncm" cx="${X1}" cy="${Y1}" r="13"/><path class="uncc" transform="translate(${(x-8).toFixed(1)} ${(y-8).toFixed(1)}) scale(.667)" d="M12 4L1 9l11 5 9-4.1V16h2V9zM5 13.2v3.6C6.6 18.8 9.1 20 12 20s5.4-1.2 7-3.2v-3.6L12 16.4z"/>`;
    const lab=z>=14.2?c.full:c.name,bw=lab.length*7.3+20;let lx=x+18;if(!free(lx,y-12,bw,24)){lx=x-18-bw;if(!free(lx,y-12,bw,24))lx=null}
    if(lx!=null)t+=`<rect class="uncl" x="${lx.toFixed(1)}" y="${(y-12).toFixed(1)}" width="${bw.toFixed(1)}" height="24" rx="12"/><text class="unct" x="${(lx+10).toFixed(1)}" y="${(y+4.5).toFixed(1)}">${esc(lab)}</text>`;boxes.push([x-14,y-14,28,28]);continue}
   if(z>=13.5){t+=`<circle cx="${X1}" cy="${Y1}" r="6" fill="var(--brandT)" stroke="#fff" stroke-width="2.5"/>`;const bw=c.name.length*7.8;if(free(x+9,y-8,bw,16))t+=`<text class="tc" x="${(x+10).toFixed(1)}" y="${(y+4).toFixed(1)}">${c.name}</text>`;else if(free(x-9-bw,y-8,bw,16))t+=`<text class="tc" x="${(x-10).toFixed(1)}" y="${(y+4).toFixed(1)}" text-anchor="end">${c.name}</text>`}}
  if(z>=15.6)for(const p of G.places){const x=p.x*k+tx,y=p.y*k+ty,bw=p.n.length*6.2;if(free(x-bw/2,y-7,bw,14))t+=`<text class="tp" x="${x.toFixed(1)}" y="${(y+4).toFixed(1)}" text-anchor="middle">${esc(p.n)}</text>`}
  if(z>=14.8)for(const r of G.names){if(r.c>2&&z<16)continue;const x=r.x*k+tx,y=r.y*k+ty,bw=r.n.length*6.4;if(free(x-bw/2,y-8,bw,15))t+=`<text class="tr" x="${x.toFixed(1)}" y="${(y+4).toFixed(1)}" text-anchor="middle">${esc(r.n)}</text>`}
  if(z>=12.6)for(const b of G.brgy){const x=b.c[0]*k+tx,y=b.c[1]*k+ty,n=b.n.toUpperCase(),bw=n.length*8.4;if(free(x-bw/2,y-8,bw,16))t+=`<text class="tb" x="${x.toFixed(1)}" y="${(y+4).toFixed(1)}" text-anchor="middle">${esc(n)}</text>`}
  lb.innerHTML=t;
  const multi=cls.filter(c=>c.m.length>1);cl.innerHTML=multi.map((c,i)=>`<button type="button" class="mpin cl" data-cl="${i}" style="transform:translate(${c.x.toFixed(1)}px,${(c.y-17).toFixed(1)}px) translate(-50%,-100%)" aria-label="${c.m.length} places here, zoom in">${c.m.length} places${c.m.some(q=>!q.rent)?" · from "+peso(Math.min(...c.m.filter(q=>!q.rent).map(q=>q.price||0))):" · rented"}</button>`).join("");cl._m=multi;
  for(const p of pins){p.el.style.display=p.c&&p.c.m.length>1?"none":"";const [x,y]=[p.x,p.y];p.el.style.transform=p.dot?`translate(${x.toFixed(1)}px,${(y-24).toFixed(1)}px) translateX(-50%) rotate(-45deg)`:`translate(${x.toFixed(1)}px,${(y-17).toFixed(1)}px) translate(-50%,-100%)`}
  if(pop){const p=pins.find(q=>q.id===sel);if(p&&p.c&&p.c.m.length>1){pop.style.display="none"}else if(p){pop.style.display="";const [x,y]=S(p.lat,p.lng),ph=pop.offsetHeight;const px=Math.max(8,Math.min(W-258,x-125)),py=y-60-ph>8?y-60-ph:Math.min(H-ph-8,y+14);pop.style.transform=`translate(${px}px,${py}px)`}}
 }
 const req=()=>{if(!raf)raf=requestAnimationFrame(draw)};
 const size=()=>{const r=host.getBoundingClientRect();W=r.width;H=r.height};
 function zoomAt(sx,sy,f){const nk=clampK(k*f);tx=sx-(sx-tx)*nk/k;ty=sy-(sy-ty)*nk/k;k=nk;clampP();req()}
 /* smooth camera moves: zoom and pan together, eased */
 function target(nk,ntx,nty){const s0=[k,tx,ty];k=nk;tx=ntx;ty=nty;clampP();const r=[k,tx,ty];[k,tx,ty]=s0;return r}
 function fly([nk,ntx,nty],done){cancelAnimationFrame(anim);if(RM||!W||!inited){k=nk;tx=ntx;ty=nty;draw();done&&done();return}
  const k0=k,cx0=(W/2-tx)/k,cy0=(H/2-ty)/k,cx1=(W/2-ntx)/nk,cy1=(H/2-nty)/nk,t0=performance.now(),D=Math.min(900,420+Math.abs(Math.log2(nk/k0))*120);
  const step=t=>{const u=Math.min(1,(t-t0)/D),e=u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2;k=k0*Math.pow(nk/k0,e);tx=W/2-(cx0+(cx1-cx0)*e)*k;ty=H/2-(cy0+(cy1-cy0)*e)*k;draw();if(u<1)anim=requestAnimationFrame(step);else{anim=0;done&&done()}};anim=requestAnimationFrame(step)}
 function fitBox(x0,y0,x1,y1,pad=60,maxZ=16.3,animate=false,done){size();if(!W)return;pad=Math.min(pad,W/5,H/5);
  const nk=clampK(Math.min((W-pad*2)/Math.max(x1-x0,1),(H-pad*2)/Math.max(y1-y0,1),2**(maxZ-16))),t=target(nk,W/2-(x0+x1)/2*nk,H/2-(y0+y1)/2*nk+14);
  if(animate)fly(t,done);else{cancelAnimationFrame(anim);[k,tx,ty]=t;draw();done&&done()}}
 function fitPts(pts,pad=60,maxZ=16.3,animate=false,done){const xs=pts.length?pts.map(p=>G.X(p[1])):[bx0,bx1],ys=pts.length?pts.map(p=>G.Y(p[0])):[by0,by1];fitBox(Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys),pad,maxZ,animate,done)}
 function zoomTo(sx,sy,f){const nk=clampK(k*f);fly(target(nk,sx-(sx-tx)*nk/k,sy-(sy-ty)*nk/k))}
 function pulse(){for(const el of [...pl.querySelectorAll(".mpin"),...cl.querySelectorAll(".mpin")]){el.classList.remove("pulse");void el.offsetWidth;el.classList.add("pulse")}setTimeout(()=>host.querySelectorAll(".pulse").forEach(e=>e.classList.remove("pulse")),1000)}
 function selBox(){let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const b of G.brgy)if(selB.includes(b.n)){x0=Math.min(x0,b.bb[0]);y0=Math.min(y0,b.bb[1]);x1=Math.max(x1,b.bb[2]);y1=Math.max(y1,b.bb[3])}return x0<1e9?[x0,y0,x1,y1]:null}
 const ptr=new Map();let moved=0;
 host.addEventListener("pointerdown",e=>{if(e.target.closest(".mpin,.mctl,.mpop,a"))return;cancelAnimationFrame(anim);host.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size===1)moved=0;host.classList.add("grab")});
 host.addEventListener("pointermove",e=>{if(!ptr.has(e.pointerId))return;const prev=ptr.get(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);
  if(ptr.size===1){const dx=e.clientX-prev[0],dy=e.clientY-prev[1];moved+=Math.abs(dx)+Math.abs(dy);tx+=dx;ty+=dy;clampP();req()}
  else if(ptr.size===2){const other=[...ptr.entries()].find(([id])=>id!==e.pointerId)[1];const d0=Math.hypot(prev[0]-other[0],prev[1]-other[1]),d1=Math.hypot(e.clientX-other[0],e.clientY-other[1]);const r=host.getBoundingClientRect();moved+=10;if(d0>0)zoomAt((e.clientX+other[0])/2-r.left,(e.clientY+other[1])/2-r.top,d1/d0)}});
 const up=e=>{if(!ptr.has(e.pointerId))return;ptr.delete(e.pointerId);if(!ptr.size)host.classList.remove("grab");
  if(!ptr.size&&moved<6&&e.type==="pointerup"){const r=host.getBoundingClientRect(),x=(e.clientX-r.left-tx)/k,y=(e.clientY-r.top-ty)/k;if(o.onPick)o.onPick(G.unY(y),G.unX(x));else if(pop)api.sel(null)}};
 host.addEventListener("pointerup",up);host.addEventListener("pointercancel",up);
 host.addEventListener("wheel",e=>{e.preventDefault();cancelAnimationFrame(anim);const r=host.getBoundingClientRect();zoomAt(e.clientX-r.left,e.clientY-r.top,Math.exp(-Math.max(-60,Math.min(60,e.deltaY))*.006))},{passive:false});
 host.addEventListener("dblclick",e=>{if(e.target.closest(".mpin,.mctl,.mpop"))return;const r=host.getBoundingClientRect();zoomTo(e.clientX-r.left,e.clientY-r.top,2)});
 host.addEventListener("keydown",e=>{if(e.target!==host)return;const m={ArrowLeft:[60,0],ArrowRight:[-60,0],ArrowUp:[0,60],ArrowDown:[0,-60]}[e.key];if(m){e.preventDefault();tx+=m[0];ty+=m[1];clampP();req()}else if(e.key==="+"||e.key==="=")zoomAt(W/2,H/2,1.6);else if(e.key==="-")zoomAt(W/2,H/2,1/1.6)});
 host.querySelector(".mctl").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const z=+b.dataset.z;if(z)zoomTo(W/2,H/2,z>0?1.8:1/1.8);else{const bx=selBox(),vis=pins.filter(p=>!p.dot);if(bx)fitBox(...bx,40,17,true,pulse);else fitPts(vis.length?vis.map(p=>[p.lat,p.lng]):[],70,16.3,true,pulse)}});
 pl.addEventListener("click",e=>{const b=e.target.closest(".mpin");if(b&&o.onPin)o.onPin(b.dataset.id)});
 pl.addEventListener("mouseover",e=>{const b=e.target.closest(".mpin");if(b&&o.onHover)o.onHover(b.dataset.id)});
 pl.addEventListener("mouseout",e=>{if(e.target.closest(".mpin")&&o.onHover)o.onHover(null)});
 const ro=new ResizeObserver(()=>{const cx=W?(W/2-tx)/k:0,cy=H?(H/2-ty)/k:0;size();if(!W)return;if(inited){tx=W/2-cx*k;ty=H/2-cy*k;k=clampK(k);clampP();draw()}else{inited=true;if(o.onFirst)o.onFirst();else fitPts(pins.map(p=>[p.lat,p.lng]),70)}});ro.observe(host);
 const api={
  setPins(list){pins=list;pl.innerHTML=list.map(p=>`<button type="button" class="mpin${p.dot?" dot":""}${p.fav?" fav":""}${p.rent?" rent":""}" data-id="${esc(p.id)}" aria-label="${esc(p.aria||p.label)}">${p.dot?"":esc(p.label)}</button>`).join("");pins.forEach((p,i)=>p.el=pl.children[i]);pop=null;if(sel&&pins.some(p=>p.id===sel))api.sel(sel);else sel=null;req()},
  fit(pts,pad,maxZ,animate){fitPts(pts||pins.map(p=>[p.lat,p.lng]),pad,maxZ,animate)},
  brgy(names,{fit=true,animate=true}={}){selB=(names||[]).filter(Boolean);const set=new Set(selB);w.querySelectorAll(".bf").forEach(p=>p.classList.toggle("sel",set.has(p.dataset.b)));
   w.querySelector(".bsel").setAttribute("d",G.brgy.filter(b=>set.has(b.n)).map(b=>b.d).join(""));host.classList.toggle("hasSel",set.size>0);
   const bx=selBox();if(fit&&bx)fitBox(...bx,40,17,animate)},
  pulse,
  sel(id){sel=id;pins.forEach(p=>p.el.classList.toggle("on",p.id===id));pop?.remove();pop=null;if(id&&o.popup){pop=document.createElement("div");pop.className="mpop";pop.innerHTML=o.popup(id);pop.onclick=()=>o.onPop&&o.onPop(id);pl.appendChild(pop)}req()},
  hi(id){pins.forEach(p=>p.el.classList.toggle("on",p.id===id||p.id===sel))},
  redraw(){size();req()},
  center(la,ln,z,animate=true){size();if(!W)return;const nk=clampK(2**(z-16)),t=target(nk,W/2-G.X(ln)*nk,H/2-G.Y(la)*nk);if(animate&&inited)fly(t);else{[k,tx,ty]=t;draw()}}};
 size();return api;
}
return {G,makeMap};
})();
