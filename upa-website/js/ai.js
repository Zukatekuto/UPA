/* UPA AI: rental assistant, AI search and listing writer.
   Uses free AI models through Groq, Google Gemini or OpenRouter: through the UPA server
   (server.js keeps the keys) or with a key in config/ai-config.js.
   Otherwise a built-in offline engine that reads the same listings. */
(() => {
const U=window.UPA;if(!U)return;
const {esc,peso,ic,FI}=U,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const {CATS,AMEN,AREAS}=window.UPA_DATA;
const CFG=window.UPA_AI_CONFIG||{};
const EP={groq:"https://api.groq.com/openai/v1/chat/completions",gemini:"https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",openrouter:"https://openrouter.ai/api/v1/chat/completions"};
const PNAME={groq:"Groq",gemini:"Google Gemini",openrouter:"OpenRouter"},KEYVAR={groq:"GROQ_API_KEY",gemini:"GEMINI_API_KEY",openrouter:"OPENROUTER_API_KEY"};
/* every model UPA AI may use, in order: the main provider's models, then an optional backup provider */
const BK=CFG.backup||{};
let MODELS=[...(CFG.apiKey&&EP[CFG.provider||"groq"]?[CFG.model||"openai/gpt-oss-120b",...(CFG.fallbackModels||[])].map(m=>(CFG.provider||"groq")+"|"+m):[]),
 ...(BK.apiKey&&EP[BK.provider]?(BK.models||[]).map(m=>BK.provider+"|"+m):[])].filter((m,i,a)=>m&&!m.endsWith("|")&&a.indexOf(m)===i);
const online=()=>MODELS.length>0;
const pickModel=()=>{try{const m=sessionStorage.getItem("upa_ai_model");return MODELS.includes(m)?m:MODELS[0]}catch(e){return MODELS[0]}};
let model=pickModel();
/* When the site runs on the UPA server (server.js, for example on Render) the key stays on the server:
   with no key in this file, the page asks the server which models are ready and sends questions through it. */
const PROXY=CFG.proxy===false?"":(CFG.proxy||"/api/ai");
const proxyReady=!MODELS.length&&PROXY&&/^https?:$/.test(location.protocol)
 ?fetch(PROXY+"/status",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.ok&&Array.isArray(j.models)&&j.models.length){MODELS=j.models.map(m=>"proxy:"+m);model=pickModel();document.dispatchEvent(new Event("upa:aimodel"))}}).catch(()=>{})
 :Promise.resolve();
const modelName=()=>{const m=(model||"").split("|").pop().toLowerCase(),g=(m.match(/gemini-(\d[\d.]*)/)||[])[1];
 return /gpt-oss-120b/.test(m)?"GPT-OSS 120B":/gpt-oss-20b/.test(m)?"GPT-OSS 20B":/qwen/.test(m)?"Qwen":/llama-3\.3|70b/.test(m)?"Llama 3.3 70B":/llama/.test(m)?"Llama":
  /gemini/.test(m)?"Gemini"+(g?" "+g:"")+(/flash-lite/.test(m)?" Flash-Lite":/flash/.test(m)?" Flash":/pro/.test(m)?" Pro":""):
  m==="openrouter/free"?"OpenRouter (free)":m.split("/").pop().replace(/:free$/,"")};
const SPARK=ic(FI.sparkle);
const BRGY=(window.UPA_MAP.G?.brgy||[]).map(b=>b.n);

/* ---------- AI client (OpenAI-compatible, streaming) ---------- */
/* Free models have a per-minute limit each, so a busy model is skipped for a while and the
   next one answers (each model has its own limit). A service whose key is refused, or a model that
   no longer exists, is skipped too, so another service can answer. Only if every model fails or is
   busy for more than a few seconds does UPA AI fall back to offline answers. */
/* remembered for this browser tab, so the next page doesn't try a refused key again */
const cool=(()=>{try{return JSON.parse(sessionStorage.getItem("upa_ai_cool"))||{}}catch(e){return {}}})();
const rest=(m,ms)=>{cool[m]=Date.now()+ms;try{sessionStorage.setItem("upa_ai_cool",JSON.stringify(cool))}catch(e){}};
const resetMs=h=>{const v=h.get("retry-after");if(v&&isFinite(+v))return +v*1000;const t=h.get("x-ratelimit-reset-tokens")||h.get("x-ratelimit-reset-requests")||"";
 let ms=0;for(const [,n,u] of t.matchAll(/([\d.]+)(ms|h|m|s)/g))ms+=+n*({ms:1,s:1e3,m:6e4,h:36e5}[u]);return ms||20000};
const busy=m=>(cool[m]||0)>Date.now();
async function llm(messages,opt={}){let last;await proxyReady;
 for(let round=0;round<2;round++){
  const free=MODELS.filter(m=>!busy(m));   // the main model first whenever it has room again
  for(const m of free){if(busy(m))continue;try{const out=await llm1(m,messages,opt);if(m!==model){model=m;try{sessionStorage.setItem("upa_ai_model",m)}catch(e){}document.dispatchEvent(new Event("upa:aimodel"))}return out}
   catch(e){last=e;if(e.name==="AbortError")throw e;
    if(e.status===429||e.status>=500||!e.status){rest(m,Math.min(e.wait||20000,10*6e4));continue}
    if(e.status===401||e.status===403){const pre=m.split("|")[0]+"|";MODELS.forEach(x=>{if(x.startsWith(pre))rest(x,10*6e4)});continue}
    if(e.status===404||e.status===410||(e.status===400&&/model|decommission|not found/i.test(e.message))){rest(m,30*6e4);continue}
    if(e.status>=400&&e.status<500)continue;throw e}}
  const soon=Math.min(...MODELS.map(m=>cool[m]||0))-Date.now();
  if(round||soon>9000)break;opt.onWait?.();await new Promise(r=>setTimeout(r,Math.max(400,soon+250)))}
 throw last||Object.assign(new Error("The free AI limit was reached for now (429). Try again in a minute."),{status:429})}
async function llm1(id,messages,{json=false,onToken,max=550,signal}={}){
 const [p0,mdl]=id.split("|"),viaProxy=p0.startsWith("proxy:"),prov=viaProxy?p0.slice(6):p0,key=prov===(CFG.provider||"groq")&&CFG.apiKey?CFG.apiKey:BK.apiKey;
 const body={model:mdl,messages,temperature:json?0:CFG.temperature??.4,max_tokens:max,stream:!!onToken};
 if(/gpt-oss/i.test(mdl)&&prov==="groq")body.reasoning_effort="low";
 if(/qwen3/i.test(mdl)&&prov==="groq")body.reasoning_effort="none";
 if(json&&(viaProxy||prov==="groq"))body.response_format={type:"json_object"};   // the server drops it again if a model refuses it
 if(viaProxy)body.provider=prov;
 else if(prov==="gemini"||prov==="openrouter")body.max_tokens+=1500;   // room for models that think before answering
 const headers=viaProxy?{"Content-Type":"application/json"}:{"Content-Type":"application/json","Authorization":"Bearer "+key};
 if(prov==="openrouter"&&!viaProxy){headers["HTTP-Referer"]=location.origin&&location.origin!=="null"?location.origin:"https://upa.local";headers["X-Title"]="UPA Daet Rentals"}
 const r=await fetch(viaProxy?PROXY+"/chat":EP[prov],{method:"POST",headers,body:JSON.stringify(body),signal});
 if(!r.ok){let m="";try{const j=await r.json();m=(Array.isArray(j)?j[0]:j)?.error?.message||""}catch(e){}const err=new Error(r.status===401||r.status===403?(viaProxy?"The "+(PNAME[prov]||prov)+" key on the server was refused ("+r.status+"). Check "+(KEYVAR[prov]||"the key")+" on the server.":"The "+(PNAME[prov]||prov)+" key was refused ("+r.status+"). Check the apiKey in config/ai-config.js."):r.status===429?"The free AI limit was reached for now (429). Try again in a minute.":"AI service error "+r.status+(m?": "+m:""));err.status=r.status;if(r.status===429)err.wait=resetMs(r.headers);throw err}
 if(!onToken){const d=await r.json(),t=d.choices?.[0]?.message?.content||"";if(!t.trim())throw empty();return t}
 const rd=r.body.getReader(),dec=new TextDecoder();let buf="",out="";
 for(;;){const {done,value}=await rd.read();if(done)break;buf+=dec.decode(value,{stream:true});let i;
  while((i=buf.indexOf("\n"))>=0){const line=buf.slice(0,i).trim();buf=buf.slice(i+1);if(!line.startsWith("data:"))continue;const p=line.slice(5).trim();if(p==="[DONE]")continue;
   try{const t=JSON.parse(p).choices?.[0]?.delta?.content;if(t){out+=t;onToken(out)}}catch(e){}}}
 if(!out.trim())throw empty();
 return out}
/* a thinking model can spend its whole token allowance thinking and return nothing: try the next model */
const empty=()=>Object.assign(new Error("The AI model returned an empty answer"),{status:0});

document.addEventListener("upa:aimodel",()=>document.querySelectorAll(".aimn").forEach(e=>{e.textContent=modelName()+" · online";e.parentElement.querySelector(".dot")?.classList.add("on")}));
/* ---------- understanding a request (offline parser) ---------- */
const num=(s,k)=>{let n=parseFloat(String(s).replace(/,/g,""));if(k||(/k$/i.test(s)))n*=1000;return Math.round(n)};
function parse(text){const t=" "+String(text).toLowerCase().replace(/[“”"]/g," ")+" ",p={f:[]};
 // budget
 let m=t.match(/(?:under|below|less than|lower than|max(?:imum)?|budget(?:\s+(?:of|is|ko|ay))?|up to|hanggang|di lalampas sa|not more than|within|<=?|₱|php|p)\s*(?:₱|php|p\.?)?\s*([\d][\d,.]*)\s*(k|thousand|libo)?\b/);
 if(!m)m=t.match(/\b([\d][\d,.]*)\s*(k|thousand|libo)\b/);
 if(!m)m=t.match(/\b(\d{4,6}|\d{1,3},\d{3})\b(?!\s*(?:m2|m²|sqm|min|minutes|bed|br))/);
 if(m){const n=num(m[1],m[2]);if(n>=500&&n<=500000)p.budget=/around|about|mga|nasa/.test(t.slice(Math.max(0,m.index-12),m.index))?Math.round(n*1.15):n}
 // bedrooms
 if(/\bstudio\b/.test(t))p.beds="studio";
 const bm=t.match(/\b(\d|one|two|three|four|isang|dalawang|tatlong)\s*-?\s*(?:br|bed\s?rooms?|bedrooms?|beds?|kwarto|rooms? house|kuwarto)\b/);
 if(bm){const w={one:1,isang:1,two:2,dalawang:2,three:3,tatlong:3,four:4}[bm[1]]||+bm[1];if(w>=1)p.beds=String(Math.min(4,w))}
 // type
 if(/commercial|office|store|shop\b|stall|puwesto|pwesto|business|negosyo|cafe|café|restaurant|warehouse|bodega/.test(t))p.type="commercial";
 else if(/\bhouse\b|bahay|townhouse|town house|bungalow|whole home|villa|family home|pamilya|family of/.test(t)&&!/boarding house/.test(t))p.type="houses";
 else if(/apartment|\bapt\b|condo|\bunit\b|studio|1br|2br|flat/.test(t))p.type="apartments";
 else if(/\broom\b|rooms\b|kwarto|kuwarto|bed ?space|boarding|dorm|bedspacer|solo room|for students?|estudyante/.test(t))p.type="rooms";
 // amenities
 const A=[[/wi-?fi|internet|fiber|fibre/,"Wifi"],[/aircon|air-?con|\bac\b|air ?conditioned|naka-?aircon/,"Aircon"],[/parking|garage|carport|my car|may kotse|sasakyan/,"Parking"],[/\bfurnished|may gamit|fully furnished/,"Furnished"],[/\bpets?\b|dog|cat\b|aso|pusa|pet-friendly/,"Pet-friendly"],[/kitchen|cook|lutuan|magluto/,"Shared kitchen"],[/\bpool\b|swimming/,"Swimming pool"],[/own cr|private (?:cr|bath|toilet)|cr inside|sariling cr/,"CR inside"],[/laundry|labahan/,"Laundry area"],[/generator|brownout|power interruption/,"Generator"],[/cctv|security|guard|safe\b|ligtas/,"CCTV"],[/balcony|balkonahe/,"Balcony"],[/garden|yard|bakuran|hardin/,"Garden"]];
 for(const [re,a] of A)if(re.test(t))p.f.push(a);
 // places
 if(/beach|surf|dagat|bagasbas|tabing-?dagat/.test(t))p.area="Bagasbas";
 if(/town ?cent(?:re|er)|downtown|poblacion|bayan|plaza|centro/.test(t))p.area="poblacion";
 for(const b of BRGY){const k=b.toLowerCase();if(k.startsWith("barangay "))continue;if(new RegExp("\\b"+k.replace(/[-]/g,"[- ]?")+"\\b").test(t))p.area=b}
 const pb=t.match(/\b(?:barangay|brgy\.?|bgy\.?)\s*(viii|vii|vi|iv|v|iii|ii|i|[1-8])\b/);if(pb){const r={1:"I",2:"II",3:"III",4:"IV",5:"V",6:"VI",7:"VII",8:"VIII"}[pb[1]]||pb[1].toUpperCase();p.area="Barangay "+r}
 if(/\bunc\b|camarines norte university|university of camarines|campus|school|eskwela|paaralan|la consolacion|\blcc\b|mabini|college|near (?:the )?university|malapit sa school|student/.test(t))p.f.push("near");
 if(/private|solo|alone|mag-?isa|sarili|whole (?:unit|house|place)|buong/.test(t))p.f.push("solo");
 if(/cheapest|pinakamura|lowest|mura|affordable|budget-friendly|tipid/.test(t))p.sort="low";
 else if(/biggest|spacious|maluwag|largest|malaki/.test(t))p.sort="big";
 else if(/best|top rated|highest rated|recommended|pinakamaganda/.test(t))p.sort="top";
 else if(p.f.includes("near"))p.sort="near";
 if(p.f.includes("Near the beach")&&!p.area)p.area="Bagasbas";
 p.f=[...new Set(p.f)];return p}
const hasAny=p=>!!(p.type||p.budget||p.beds||p.area||p.f.length||p.sort);
function describe(p){const out=[];if(p.type)out.push((CATS.find(c=>c.k===p.type)||{n:p.type}).n);if(p.budget)out.push("up to "+peso(p.budget));if(p.beds)out.push(p.beds==="studio"?"studio":p.beds+"+ bedrooms");if(p.area)out.push(p.area==="poblacion"?"town centre":p.area);
 for(const f of p.f)out.push({near:"near campus",solo:"private / whole unit"}[f]||f);if(p.sort)out.push({low:"cheapest first",big:"biggest first",top:"top rated first",near:"closest to campus first",high:"priciest first",new:"newest first"}[p.sort]);return out}
const toParams=p=>({type:p.type||"",budget:p.budget||"",beds:p.beds||"",area:p.area||"",f:p.f||[],sort:p.sort||"",q:p.q||""});

/* match listings for the offline assistant, relaxing if needed */
function match(p){const ok=l=>{if(!U.isAvail(l))return false;if(p.type&&U.catOf(l)!==p.type)return false;if(p.budget&&l.price>p.budget)return false;
  if(p.beds){if(p.beds==="studio"?l.bed!=="Studio":U.isComm(l)||l.beds<+p.beds)return false}
  if(p.area){if(p.area==="poblacion"?!U.poblacion(l.area):l.area!==p.area)return false}
  for(const f of p.f){if(f==="near"?l.min>10||U.isComm(l):f==="solo"?!(l.share==="Solo"||l.share==="Whole unit"):!l.amen.includes(f))return false}return true};
 const sort={low:(a,b)=>a.price-b.price,big:(a,b)=>(b.sqm||0)-(a.sqm||0),top:(a,b)=>(b.rating||0)-(a.rating||0),near:(a,b)=>a.min-b.min}[p.sort]||((a,b)=>(b.rating||0)-(a.rating||0));
 let ls=U.all().filter(ok).sort(sort),relaxed=[];
 if(!ls.length&&p.f.some(f=>f!=="near"&&f!=="solo")){const keep=p.f.filter(f=>f==="near"||f==="solo"),dropped=p.f.filter(f=>!keep.includes(f)),o=p.f;p.f=keep;ls=U.all().filter(ok).sort(sort);p.f=o;if(ls.length)relaxed.push("without "+dropped.join(", ").toLowerCase())}
 if(!ls.length&&p.budget){const b=p.budget;p.budget=Math.round(b*1.3);ls=U.all().filter(ok).sort((a,c)=>a.price-c.price);p.budget=b;if(ls.length)relaxed.push("a little over your budget")}
 if(!ls.length&&p.area){const a=p.area;delete p.area;ls=U.all().filter(ok).sort(sort);p.area=a;if(ls.length)relaxed.push("outside "+(a==="poblacion"?"the town centre":a))}
 return {ls,relaxed}}

/* ---------- offline assistant ---------- */
const TL=t=>/\b(po|ako|ng|naman|magkano|hanap|meron|pwede|puwede|ba|yung|kasi|sana|salamat|kumusta|musta|kwarto|mura|bahay|ano|saan|paano)\b/i.test(t);
function why(l,p){const r=[];if(p.budget)r.push(peso(l.price)+"/mo");else r.push(peso(l.price)+"/mo");r.push(U.bedTxt(l));r.push(U.areaLabel(l.area).replace(", Daet",""));if(p.f.includes("near"))r.push(l.min+" min to "+U.school(l));const am=p.f.filter(f=>l.amen.includes(f));if(am.length)r.push("has "+am.join(", ").toLowerCase());return r.join(" · ")}
function offline(text,ctx){const t=text.toLowerCase().trim(),tl=TL(text);
 const say=(en,fil)=>tl&&fil?fil:en;
 const about=ctx&&U.byId(ctx);
 if(about&&/fair|price|presyo|worth|sulit|deposit|ask|tanong|about|tell me|this place/.test(t)){const s=U.insight(about);
  return {text:`**${about.title}** is ${peso(about.price)} a month for ${U.bedTxt(about).toLowerCase()} in ${U.areaLabel(about.area)}.`+(s?` Compared with ${s.n} similar ${s.cat.toLowerCase()} on UPA (typical ${peso(s.med)}), that's ${s.lv[0].toLowerCase()}.`:"")+`\n\nGood questions to ask ${about.host}:\n- How much is the deposit and advance?\n- Are water, electricity and wifi included?\n- What's the minimum lease and the house rules?\n- Can I view it before paying anything?`,ids:[about.id]}}
 if(/^(hi|hello|hey|good (morning|afternoon|evening)|kumusta|musta|magandang)\b/.test(t)&&t.length<40)return {text:say("Hi! I'm UPA AI. Tell me what you're looking for in Daet, like “2-bedroom near UCN under ₱12,000” or “cheap room with wifi near the beach”, and I'll find matching listings.","Hello po! Ako si UPA AI. Sabihin mo lang kung ano ang hanap mo sa Daet, halimbawa “kwarto malapit sa UCN, ₱3,000 pababa, may wifi”, at hahanapan kita.")};
 if(/thank|salamat|ty\b/.test(t)&&t.length<40)return {text:say("You're welcome! Message me anytime if you want more options.","Walang anuman! Sabihan mo lang ako kung gusto mo pa ng ibang options.")};
 if(/what can you do|how (do|can) you help|ano kaya mo|sino ka|who are you/.test(t))return {text:"I can:\n- **Find listings** that match your budget, type, size and amenities\n- **Explain areas** of Daet (town centre, Bagasbas, Lag-on, Camambugan…)\n- **Check prices** against similar places\n- **Answer renting questions**: deposits, leases, viewings, scams\n- **Help owners** write a listing description"};
 if(/deposit|advance|downpayment|paunang bayad/.test(t))return {text:say("In Daet most owners ask for **1 month advance + 1–2 months deposit**; houses and commercial spaces often want 2 months deposit and a 1-year lease. Ask if the deposit is refundable and get a written receipt. Never pay before you've viewed the place and met the owner.","Sa Daet, kadalasan **1 buwang advance + 1–2 buwang deposit**. Sa bahay at commercial, madalas 2 buwang deposit at 1-taong kontrata. Humingi ng resibo at huwag magbayad bago makita ang lugar.")};
 if(/scam|fake|legit|safe to pay|modus|manloloko/.test(t))return {text:"Stay safe:\n- **View the place in person** before paying anything\n- Meet the owner and check an ID or barangay clearance\n- Be careful with prices far below similar listings\n- Pay with a receipt, never to a different person's account\n- Report a suspicious listing at upa@support.com"};
 if(/how.*(list|post|advertise)|landlord|ipa-?rent|paupahan|i have a (room|house|property)/.test(t))return {text:"To list a property, click **I'm a Landlord** at the top, create a free landlord account, then **Add a listing**. Pin it on the map, add photos, and tap **Write with UPA AI** to draft the description for you. Listing is free with no commission."};
 if(/viewing|visit|tingnan|bisita|schedule/.test(t)&&!/find|looking|hanap/.test(t))return {text:"Open a listing and choose **Book a viewing**, then pick a date and time within the owner's viewing hours. You'll see the owner's reply in **My viewings**. Requesting a viewing is free."};
 if(/(lease|contract|kontrata)/.test(t))return {text:"Rooms and bed spaces are usually month-to-month. Apartments often ask for 6 months, houses and commercial spaces for 1–2 years. Read the contract, check who pays for repairs and utilities, and keep a copy."};
 if(/\b(bagasbas|beach)\b/.test(t)&&/area|like|how|okay|ok ba|maganda|good|live|safe|worth|best|place to/.test(t)&&!/find|looking|hanap|need|show|under|below|which|compare/.test(t))return {text:"**Bagasbas** is Daet's surf beach, about 4 km from the town proper. It's breezy and relaxed, with cafés and surf schools, but farther from UCN and La Consolacion (about 15–20 minutes by tricycle). Good if you love the beach or work nearby.",follow:{area:"Bagasbas"}};
 if(/town (centre|center)|poblacion|downtown/.test(t)&&/area|like|how|ok|good|live|safe|best/.test(t)&&!/find|looking|need|show|under|below|which|compare/.test(t))return {text:"The **town centre** (Barangays I–VIII) has the public market, Provincial Capitol, banks, hospitals and La Consolacion and UCN within walking distance. It's the busiest and most convenient area, so rents are a bit higher."};
 if(/which (area|barangay|part)|best (area|barangay|place to live)|saan (maganda|magandang)|compare .*(area|barangay)/.test(t))return {text:"It depends on what matters most:\n- **Town centre** (Barangays I–VIII): walk to the market, banks, La Consolacion and UCN. Most convenient, rents a bit higher.\n- **Lag-on & Camambugan**: quieter homes and townhouses near Maharlika Highway, good for families with a car.\n- **Cobangbang & San Isidro**: newer apartments and condos close to UCN.\n- **Bagasbas**: surf beach about 4 km out, relaxed but 15–20 minutes by tricycle to schools.\n- **Mancruz & Borabod**: budget dorms and bed spaces.\nTell me your budget and school or workplace and I'll pick a few."};
 const p=parse(text);
 if(!hasAny(p)&&!/find|looking|need|rent|hanap|room|place|apartment|house|bahay|kwarto|unit|recommend|suggest|cheap|mura/.test(t))
  return {text:say("I'm best at finding rentals in Daet. Try something like “studio near UCN with aircon” or “house for a family of 5 under ₱20,000”.","Mas magaling ako sa paghahanap ng paupahan sa Daet. Subukan mo: “kwarto malapit sa UCN na may aircon” o “bahay para sa pamilya, ₱20,000 pababa”.")};
 const {ls,relaxed}=match(p),top=ls.slice(0,3),d=describe(p);
 if(!top.length)return {text:say(`I couldn't find an available place for ${d.join(", ")||"that"}. Try a higher budget or fewer must-haves, or browse everything on the Rent page.`,`Wala akong nakita para sa ${d.join(", ")||"iyan"}. Subukang taasan ng kaunti ang budget o bawasan ang requirements.`),follow:p};
 const head=relaxed.length?say(`Nothing matched exactly, so here ${top.length===1?"is one place":"are places"} ${relaxed.join(" and ")}:`,`Walang eksaktong tugma, kaya heto ang pinakamalapit (${relaxed.join(", ")}):`)
  :say(`I found ${ls.length} ${ls.length===1?"place":"places"}${d.length?" for "+d.join(", "):""}. ${top.length>1?"Top picks":"Here it is"}:`,`May ${ls.length} akong nakita${d.length?" para sa "+d.join(", "):""}. Heto ang pinakamaganda:`);
 return {text:head+"\n"+top.map(l=>`- **${l.title}**: ${why(l,p)}`).join("\n")+(ls.length>3?"\n\n"+say(`Tap “See all ${ls.length}” to open them on the map.`,`I-tap ang “See all ${ls.length}” para makita sa mapa.`):""),ids:top.map(l=>l.id),follow:p,count:ls.length}}

/* ---------- AI prompts ---------- */
function listingTable(){return U.all().map(l=>[l.id,l.title,l.type,l.price,U.areaLabel(l.area).replace(", Daet",""),U.isComm(l)?"commercial":l.beds>0?l.beds+"BR":l.bed,(l.baths||1)+"bath",l.sqm?l.sqm+"m2":"",l.furnish||"",l.share,l.amen.join("/"),U.isComm(l)?"":l.min+"min to "+U.school(l),U.isAvail(l)?"available "+(l.from||""):"RENTED",U.has3D(l)?"has 3D tour/AR":""].filter(Boolean).join(" | ")).join("\n")}
function sysPrompt(ctx){const about=ctx&&U.byId(ctx);
 return `You are UPA AI, the friendly rental assistant of UPA, a property rental website for Daet, Camarines Norte, Philippines (rooms, bed spaces, apartments, condos, houses and commercial spaces).
Rules:
- Recommend ONLY listings from LISTINGS below. Never invent listings, prices, phone numbers or amenities.
- Prefer available listings; mention if one is RENTED.
- Reply in the same language the user writes in (English, Filipino/Tagalog, Taglish or Bikol).
- Be concise: 2-5 short sentences or a short bullet list. Use **bold** for listing titles. Prices are monthly in Philippine pesos (₱).
- When you recommend listings, end with one line exactly like: [[ids: 3, 8]] (max 3 ids, most relevant first).
- When relevant, remind renters to view the place and meet the owner before paying any deposit.
- If asked about something unrelated to renting or living in Daet, answer briefly and steer back.
Local notes: Town centre = Barangays I-VIII (market, Capitol, banks, La Consolacion, UCN nearby). Bagasbas = surf beach about 4 km from town. Typical terms: 1 month advance + 1-2 months deposit. Listings marked "has 3D tour/AR" have a 3D model: renters open the listing and tap View in 3D, and on a phone tap View in your space to place it at real size with AR. Owners can add a 3D scan (.glb from apps like Polycam or Scaniverse) in the listing form.
Today is ${new Date().toDateString()}.${about?`\nThe user is looking at listing id ${about.id} (“${about.title}”).`:""}
LISTINGS (id | title | type | ₱/month | area | size | baths | floor area | furnishing | for | amenities | distance | status | 3D):
${listingTable()}`}
async function aiFilters(text){const types=CATS.map(c=>c.k).join(", ");
 const out=await llm([{role:"system",content:`Convert a renter's request for a rental website in Daet, Philippines into JSON filters. Reply with JSON only, keys:
"type": one of [${types}] or null (rooms = room/bed space/boarding house/dorm; apartments = apartment/condo/studio unit; houses = house/townhouse; commercial = store/office),
"budget": maximum monthly rent in pesos as a number or null ("5k" = 5000),
"beds": one of "studio","1","2","3","4" (minimum bedrooms) or null,
"amenities": array from [${AMEN.join(", ")}],
"area": one of [${BRGY.join(", ")}, poblacion] or null (poblacion = town centre),
"near_campus": true if they want to be near a school/university,
"private": true if they want a private room or whole unit,
"sort": one of new, low, high, near, top, big or null,
"keywords": other important words not covered above, or null.`},{role:"user",content:text}],{json:true,max:250});
 const j=JSON.parse(out.slice(out.indexOf("{"),out.lastIndexOf("}")+1)),p={f:[]};
 if(CATS.some(c=>c.k===j.type))p.type=j.type;if(+j.budget>=500)p.budget=Math.round(+j.budget);if(["studio","1","2","3","4"].includes(String(j.beds)))p.beds=String(j.beds);
 for(const a of j.amenities||[])if(AMEN.includes(a))p.f.push(a);if(j.area&&(BRGY.includes(j.area)||j.area==="poblacion"))p.area=j.area;if(j.near_campus)p.f.push("near");if(j.private)p.f.push("solo");
 if(["new","low","high","near","top","big"].includes(j.sort))p.sort=j.sort;p.f=[...new Set(p.f)];return p}

/* ---------- message rendering ---------- */
const md=s=>esc(s).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/^\s*[-•]\s+(.*)$/gm,"<li>$1</li>").replace(/(<li>.*<\/li>\n?)+/g,m=>"<ul>"+m.replace(/\n/g,"")+"</ul>").replace(/\n{2,}/g,"<br><br>").replace(/\n/g,"<br>");
const splitIds=s=>{const m=s.match(/\[\[\s*ids?\s*:\s*([\w\s,-]*)\]\]/i);return {text:s.replace(/\[\[[^\]]*\]?\]?\s*$/,"").replace(/\[\[\s*ids?[^\]]*\]\]/ig,"").trim(),ids:m?m[1].split(/[,\s]+/).filter(Boolean):[]}};
function mini(l){return `<button class="aicard" data-view="${esc(l.id)}"><span class="ph">${U.art(l,0)}</span><span class="t"><b>${esc(l.title)}</b><small>${esc(l.type)} · ${esc(U.bedTxt(l))} · ${esc(U.areaLabel(l.area).replace(", Daet",""))}</small><span><b>${peso(l.price)}</b>/mo${U.isAvail(l)?"":" · Rented"}</span></span></button>`}
const qs=p=>{const u=new URLSearchParams();const x=toParams(p);for(const k in x)if(x[k]&&!(Array.isArray(x[k])&&!x[k].length))u.set(k,Array.isArray(x[k])?x[k].join(","):x[k]);return "rent.html?"+u};

/* ---------- chat UI (floating panel and full page share this) ---------- */
const SUGG=["Room near UCN under ₱3,000 with wifi","2-bedroom apartment in town under ₱12k","House for a family near the beach","Magkano ang deposit dito sa Daet?","Office space in the town centre","Is it safe to pay a deposit online?"];
function Chat(host,{full=false,onClose}={}){
 const KEY="upa_ai_chat";let hist=[];try{hist=JSON.parse(sessionStorage.getItem(KEY))||[]}catch(e){}
 let ctx=null,busy=false,ctrl=null;
 host.innerHTML=`<div class="aichat${full?" full":""}">
  <div class="aihead"><span class="aiav">${SPARK}</span><div class="aiw"><b>UPA AI</b><small><i class="dot ${online()?"on":""}"></i><span class="aimn">${online()?modelName()+" · online":"Offline mode · built-in answers"}</span></small></div>
   <button class="iconbtn sm" data-ai="new" aria-label="New chat" title="New chat">${ic("M12 5v14M5 12h14")}</button>${onClose?`<button class="iconbtn sm" data-ai="close" aria-label="Close UPA AI">${ic("M6 6l12 12M18 6L6 18")}</button>`:""}</div>
  <div class="ailog" role="log" aria-live="polite" aria-label="Conversation with UPA AI"></div>
  <div class="aisugg"></div>
  <form class="aiform" novalidate><label class="sr" for="${host.id}-in">Message UPA AI</label><textarea id="${host.id}-in" rows="1" maxlength="800" placeholder="Ask about rentals in Daet…"></textarea><button class="btn ai" aria-label="Send">${ic("M5 12h14M13 6l6 6-6 6")}</button></form>
  <p class="aidisc">UPA AI can make mistakes. Always confirm details with the owner.</p></div>`;
 const log=host.querySelector(".ailog"),ta=host.querySelector("textarea"),form=host.querySelector("form"),sug=host.querySelector(".aisugg");
 const save=()=>{try{sessionStorage.setItem(KEY,JSON.stringify(hist.slice(-30)))}catch(e){}};
 const scroll=()=>{log.scrollTop=log.scrollHeight};
 function bubble(m){const d=document.createElement("div");d.className="aim "+(m.role==="user"?"me":"bot")+(m.err?" err":"");
  if(m.role==="user")d.innerHTML=`<div class="aib">${esc(m.content)}</div>`;
  else{const ls=(m.ids||[]).map(U.byId).filter(Boolean);d.innerHTML=`<span class="aiav sm">${SPARK}</span><div class="aib">${md(m.content)}${ls.length?`<div class="aicards">${ls.map(mini).join("")}</div>`:""}${m.follow&&m.count>3?`<a class="lnk2 aimore" href="${qs(m.follow)}">See all ${m.count} on the map →</a>`:""}${m.note?`<small class="ainote">${esc(m.note)}</small>`:""}</div>`}
  log.appendChild(d);scroll();return d}
 function paint(){log.innerHTML="";if(!hist.length)bubble({role:"assistant",content:"Hi! I'm **UPA AI**. Tell me what you need, like your budget, the type of place and the area or school, and I'll find matching rentals in Daet. You can also ask me about deposits, leases or neighbourhoods."});hist.forEach(bubble);
  sug.innerHTML=hist.length?"":SUGG.slice(0,full?6:4).map(s=>`<button type="button" class="chip sm" data-q="${esc(s)}">${esc(s)}</button>`).join("");sug.hidden=!!hist.length}
 async function ask(text){text=text.trim();if(!text||busy)return;busy=true;sug.hidden=true;
  hist.push({role:"user",content:text});bubble(hist.at(-1));save();
  const typing=document.createElement("div");typing.className="aim bot";typing.innerHTML=`<span class="aiav sm">${SPARK}</span><div class="aib"><span class="dots3"><i></i><i></i><i></i></span></div>`;log.appendChild(typing);scroll();
  let msg;
  if(online()){try{ctrl=new AbortController();const b=typing.querySelector(".aib");
    const raw=await llm([{role:"system",content:sysPrompt(ctx)},...hist.slice(-6).map(m=>({role:m.role,content:m.content+(m.ids&&m.ids.length?` [[ids: ${m.ids.join(", ")}]]`:"")}))],{onToken:s=>{b.innerHTML=md(splitIds(s).text)+'<span class="caret"></span>';scroll()},signal:ctrl.signal});
    const s=splitIds(raw);msg={role:"assistant",content:s.text||"Sorry, I couldn't come up with an answer. Try asking another way.",ids:s.ids.filter(id=>U.byId(id)).slice(0,3)}}
   catch(e){const o=offline(text,ctx);msg={role:"assistant",...o,content:o.text,note:e.status===429?"The free AI models are all busy for a moment (per-minute limit), so this answer came from offline mode. Online answers come back within a minute.":"The AI model couldn't be reached ("+(e.message||"network error")+"), so this answer came from offline mode."}}}
  else{await new Promise(r=>setTimeout(r,450+Math.random()*450));const o=offline(text,ctx);msg={role:"assistant",...o,content:o.text}}
  typing.remove();delete msg.text;hist.push(msg);save();const el=bubble(msg);
  if(!online()&&!matchMedia("(prefers-reduced-motion: reduce)").matches){el.querySelector(".aib").classList.add("typein")}
  busy=false;ctx=null}
 form.addEventListener("submit",e=>{e.preventDefault();const v=ta.value;if(!v.trim()){ta.focus();return}ta.value="";ta.style.height="";ask(v)});
 ta.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();form.requestSubmit()}});
 ta.addEventListener("input",()=>{ta.style.height="";ta.style.height=Math.min(140,ta.scrollHeight)+"px"});
 host.addEventListener("click",e=>{const q=e.target.closest("[data-q]");if(q)return ask(q.dataset.q);const a=e.target.closest("[data-ai]");if(!a)return;if(a.dataset.ai==="new"){ctrl?.abort();hist=[];save();paint();ta.focus()}else onClose&&onClose()});
 document.addEventListener("upa:aichat",e=>{if(e.detail.host!==host)return});
 paint();
 return {ask,focus:()=>ta.focus(),setCtx:id=>{ctx=id},repaint:paint}}

/* floating panel on every page except the assistant page */
let fab=null,panel=null,chat=null;
if(U.page!=="ai"){
 document.body.insertAdjacentHTML("beforeend",`<button class="aifab" id="aiFab" aria-expanded="false" aria-controls="aiPanel">${SPARK}<span>Ask UPA AI</span></button><section class="aipanel" id="aiPanel" aria-label="UPA AI assistant" hidden></section>`);
 fab=$("#aiFab");panel=$("#aiPanel");
 const open=()=>{if(!chat)chat=Chat(panel,{onClose:close});panel.hidden=false;requestAnimationFrame(()=>panel.classList.add("on"));fab.setAttribute("aria-expanded","true");fab.classList.add("hide");setTimeout(()=>chat.focus(),80)};
 const close=()=>{panel.classList.remove("on");fab.setAttribute("aria-expanded","false");fab.classList.remove("hide");setTimeout(()=>{panel.hidden=true},220);fab.focus()};
 fab.addEventListener("click",open);
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&panel&&!panel.hidden&&panel.contains(document.activeElement)){e.stopPropagation();close()}},true);
 window.UPA_AI_OPEN=(q,ctx)=>{open();if(ctx)chat.setCtx(ctx);if(q)chat.ask(q)};
}
/* full-page assistant */
if($("#aiPage")){const c=Chat($("#aiPage"),{full:true});window.UPA_AI_OPEN=(q,ctx)=>{if(ctx)c.setCtx(ctx);if(q)c.ask(q)};const q=new URLSearchParams(location.search).get("q");if(q)c.ask(q);
 $$("[data-aiq]").forEach(b=>b.addEventListener("click",()=>{c.ask(b.dataset.aiq);$("#aiPage").scrollIntoView({behavior:"smooth",block:"center"})}))}
document.addEventListener("click",e=>{const b=e.target.closest("[data-askai]");if(!b)return;const l=U.byId(b.dataset.askai);if(!l)return;
 const q=`Tell me about “${l.title}”. Is ${peso(l.price)} a fair price, and what should I ask the owner?`;
 if(U.page==="ai")return window.UPA_AI_OPEN(q,l.id);window.UPA_AI_OPEN?.(q,l.id)});

/* ---------- AI search on the rent page ---------- */
const sf=$("#aiSearch");
async function runSearch(text,{fromURL}={}){const note=$("#aiNote"),btn=sf?.querySelector("button");if(!text.trim())return;
 if(btn){btn.disabled=true;btn.classList.add("loading")}
 let p,mode="offline";
 if(online()){try{p=await aiFilters(text);mode="llama";if(!hasAny(p))p=parse(text),mode="offline"}catch(e){p=parse(text);mode="fallback"}}else p=parse(text);
 if(btn){btn.disabled=false;btn.classList.remove("loading")}
 if(!hasAny(p)){p.q=text}
 U.goRent(toParams(p));
 /* nothing matched: loosen the search one step at a time and say what changed */
 let relaxed="";
 if(!U.results().length){const steps=[["f",x=>({...x,f:[]}),"dropped the extras"],["beds",x=>({...x,beds:""}),"allowed other bedroom counts"],["type",x=>({...x,type:""}),"included other property types"],["budget",x=>({...x,budget:x.budget?Math.round(x.budget*1.3/500)*500:""}),"raised the budget by about 30%"],["area",x=>({...x,area:""}),"looked in other areas"]];
  let cur={...p},done=[];for(const [k,fn,say] of steps){if(!cur[k]||(Array.isArray(cur[k])&&!cur[k].length))continue;cur=fn(cur);done.push(say);U.goRent(toParams(cur));if(U.results().length){relaxed=done.join(", ");p=cur;break}}
  if(!relaxed){U.goRent(toParams(p))}}
 if(note){const d=describe(p);note.hidden=false;note.innerHTML=`<span class="aiav sm">${SPARK}</span><span><b>${relaxed?"No exact match, so UPA AI "+esc(relaxed)+":":"UPA AI understood:"}</b> ${d.length?d.map(x=>`<span class="pill brand">${esc(x)}</span>`).join(" "):`keyword “${esc(text)}”`}<small class="muted"> · ${mode==="llama"?modelName():mode==="fallback"?"offline (AI model unreachable)":"offline mode"}</small></span><button class="lnk2" data-asknow="${esc(text)}">Ask UPA AI instead</button>`}
 if(!fromURL)$("#browse")?.scrollIntoView({behavior:"smooth"})}
if(sf){U.VALID.aiSearch=()=>U.val("#aiQ")?[]:[["#aiQ","Describe what you're looking for, like “2-bedroom near UCN under ₱12,000”."]];
 sf.addEventListener("submit",e=>{e.preventDefault();if(!U.check(sf,U.VALID.aiSearch(),{summary:false}))return;runSearch(U.val("#aiQ"))});
 $$("[data-aiex]").forEach(b=>b.addEventListener("click",()=>{$("#aiQ").value=b.dataset.aiex;U.clearErrs(sf);runSearch(b.dataset.aiex)}));
 document.addEventListener("click",e=>{const b=e.target.closest("[data-asknow]");if(b)window.UPA_AI_OPEN?.(b.dataset.asknow)});
 const q=new URLSearchParams(window.UPA_QS||location.search).get("ai");if(q){$("#aiQ").value=q;const go=()=>runSearch(q,{fromURL:true});window.UPA_READY?go():document.addEventListener("upa:ready",go,{once:true})}
}

/* ---------- AI listing writer (landlord form) ---------- */
function draftOffline(l){const sz=U.isComm(l)?(l.sqm?`${l.sqm}-square-metre `:"")+"commercial space":(l.beds>0?`${l.beds}-bedroom `:l.bed==="Studio"?"studio ":"")+(l.type==="Room for rent"?"room":l.type==="Bed space"?"bed space":l.type.toLowerCase());
 const where=`along ${l.street||"a quiet street"} in ${U.areaLabel(l.area||"Daet")}`;
 const am=l.amen.filter(a=>!/Curfew/.test(a)).map(a=>a.toLowerCase().replace("cr inside","its own CR").replace("wifi","wifi").replace("near the beach","a short walk to the beach").replace("near the highway","easy access to the highway"));
 const s=[];
 s.push(`${/^[aeiou]/i.test(sz)?"An":"A"} ${(l.furnish||"").toLowerCase()&&l.furnish!=="Unfurnished"?l.furnish.toLowerCase()+" ":""}${sz} ${where}${l.sqm&&!U.isComm(l)?`, about ${l.sqm} m²`:""}.`.replace(/\s+/g," "));
 if(am.length)s.push(`It comes with ${am.length>1?am.slice(0,-1).join(", ")+" and "+am.at(-1):am[0]}.`);
 if(l.baths&&!U.isComm(l))s.push(l.baths>1?`There are ${l.baths} bathrooms.`:l.share==="Shared"?"The bathroom is shared with other renters.":"");
 if(!U.isComm(l)&&l.min)s.push(`It's about ${l.min} minutes to ${l.uni}, close to shops and tricycle routes.`);
 else if(U.isComm(l))s.push("A good spot for a shop, café or office, with steady foot traffic from nearby offices and schools.");
 s.push(l.share==="Whole unit"?"You get the whole unit to yourself.":l.share==="Shared"?"Best for students or workers who don't mind sharing.":"A private room for one renter.");
 if(l.rules.length)s.push(`House rules: ${l.rules.slice(0,2).join("; ").toLowerCase()}.`);
 s.push(`Message ${l.host||"the owner"} to book a viewing.`);
 return s.filter(Boolean).join(" ").replace(/\s+/g," ")}
const wb=$("#aiWrite");
if(wb)wb.addEventListener("click",async()=>{const l=U.formListing(),note=$("#aiWriteNote"),ta=$("#aDesc");
 const miss=[];if(!l.title||l.title.length<4)miss.push(["#aTitle","Add a title first so UPA AI knows what to write about."]);if(!U.pickSet())miss.push(["#pmap","Pin the location first so UPA AI can mention the area."]);
 if(miss.length){U.check($("#addForm"),miss,{summary:false});return}
 wb.disabled=true;wb.classList.add("loading");note.textContent="Writing…";let txt="",mode="offline";
 if(online()){try{ta.value="";txt=await llm([{role:"system",content:"You write rental listing descriptions for UPA, a rental website in Daet, Camarines Norte, Philippines. Write 70-110 words in clear, friendly English. Use only the facts given; don't invent prices, distances or features. No emojis, no headings, no hashtags, no quotes."},{role:"user",content:`Title: ${l.title}\nType: ${l.type}\nRent: ${peso(l.price||0)}/month\nLocation: ${l.street}, ${U.areaLabel(l.area)}\nSize: ${U.bedTxt(l)}, ${l.baths} bathroom(s)${l.sqm?", "+l.sqm+" m2":""}\nFurnishing: ${l.furnish}\nFor: ${l.share}\nAmenities: ${l.amen.join(", ")||"none listed"}\nNearest school: ${l.uni}, about ${l.min||"?"} minutes\nHouse rules: ${l.rules.join("; ")||"none"}\nExisting notes from the owner: ${U.val("#aDesc")||"none"}`}],{onToken:s=>{ta.value=s},max:300});mode="llama"}catch(e){txt=draftOffline(l);mode="fallback"}}
 else{txt=draftOffline(l);ta.value="";for(let i=0;i<=txt.length;i+=4){ta.value=txt.slice(0,i);await new Promise(r=>setTimeout(r,8))}}
 ta.value=txt.trim();ta.dispatchEvent(new Event("input",{bubbles:true}));wb.disabled=false;wb.classList.remove("loading");
 note.textContent=mode==="llama"?"Drafted by "+modelName()+". Read it over and edit anything that isn't right.":mode==="fallback"?"The AI model couldn't be reached, so a built-in draft was used. Edit it as you like.":"Drafted by UPA AI (offline mode). Edit it as you like."});

window.UPA_AI={parse,describe,match,offline,online,llm}
})();
