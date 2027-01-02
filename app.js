"use strict";
/* ---------- fixed content ---------- */
const ALLERGENS=[["celery","Celery"],["gluten","Cereals with gluten"],["crustaceans","Crustaceans"],["eggs","Eggs"],["fish","Fish"],["lupin","Lupin"],["milk","Milk"],["molluscs","Molluscs"],["mustard","Mustard"],["peanuts","Peanuts"],["sesame","Sesame"],["soya","Soya"],["sulphites","Sulphites"],["nuts","Tree nuts"]];
const aName=k=>(ALLERGENS.find(a=>a[0]===k)||[k,k])[1];
const STARTER=[
 ["open","o1","Fridges and freezers running and cold"],["open","o2","Everyone fit for work, clean uniform, hands washed"],
 ["open","o3","Handwash basin has hot water, soap and paper towels"],["open","o4","Surfaces and equipment clean and sanitised"],
 ["open","o5","Probe thermometer working, probe wipes to hand"],["open","o6","Food in date, labelled and covered"],
 ["open","o7","Allergen list matches today’s menu and specials"],["open","o8","No signs of pests"],
 ["clean","c1","Prep surfaces cleaned, then sanitised"],["clean","c2","Coffee machine and steam wand cleaned"],
 ["clean","c3","Fridge handles, taps and touch points wiped"],["clean","c4","Floors swept and mopped"],["clean","c5","Bins emptied and wiped"],
 ["close","x1","All food covered, labelled, dated and put away"],["close","x2","Out-of-date food thrown away"],
 ["close","x3","Dirty cloths removed for washing"],["close","x4","Rubbish taken out"],["close","x5","Fridges and freezers shut and running"],
 ["close","x6","Equipment switched off"],["close","x7","Today’s records complete"]];
const UNIT_TYPES={fridge:"Fridge",freezer:"Freezer",hot:"Hot holding"};
const PROBE_TYPES={cook:"Cooked",reheat:"Reheated",hot:"Hot held",delivery:"Chilled delivery"};
const TARGET={fridge:"8°C or colder",freezer:"−18°C or colder",hot:"63°C or hotter",cook:"75°C or hotter for 30 seconds",reheat:"75°C or hotter for 30 seconds",delivery:"8°C or colder"};
const STATUS_WORD={ok:"OK",warn:"Watch",fail:"Problem"};
const BASE={g:{big:"kg",f:1000},ml:{big:"l",f:1000},each:{big:"each",f:1}};
const PACK_UNITS={g:["g",1],kg:["g",1000],ml:["ml",1],l:["ml",1000],each:["each",1]};
const WASTE_REASONS=["Out of date","Spoiled","Dropped or spilt","Made too much","Sent back by customer","Other"];
const DAYS=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const ROLES={Team:0,"Kitchen assistant":0,Chef:1,Manager:1,Director:2};
/* Who gets each page, by the first letter of their role. "-" is nobody signed in, "$" needs costs, "c" needs the cash-up, "o" is the one person the server names, "f" is the two who share the home rota. */
const ALL="-TKCMD";
/* The café books time off in RotaCloud, so Time off is hidden for everyone. Nothing is deleted. Set this to true to bring it back. */
/* Clocking in and out isn’t used for now. Old records are kept, and setting this back to true brings the buttons and Timesheets back. */
const CLOCK=window.TBN_CLOCK===true;
const TIMEOFF=window.TBN_TIMEOFF===true;
const NAV=[
 ["home","Dashboard",[["home","Dashboard","TKCMD"],["family","Home rota","f"],["todos","To-do list","TKCMD"],["requests","Requests","CMD"],["ideas","Suggest","TKCMD"],["glitches","Glitches","TKCMD"],["social","Social media","D"],["reviews","Reviews","D"],["treats","Treat codes","TKCMD"],["board","Noticeboard","TKCMD"],["area","All pages","TKCMD"]]],
 ["kitchen","Kitchen",[["today","Daily checks",ALL],["prep","Prep","KCMD"],["tuesday","Tuesday report","CMD"],["allergens","Allergens",ALL],["log","Problems",ALL],["accidents","Accident book","TKCMD"],["calendar","Checks calendar","CMD"],["weekdone","Finish the week","MD"],["gear","Equipment log","CMD"],["lists","Edit the checklists","o"],["plan","Food safety plan","p"],["papers","Safety documents","p"],["kit","Kitchen","TKCMD"]]],
 ["stock","Stock",[["night","Tonight’s order","CMD"],["count","Count",ALL],["waste","Waste","KCMD"],["sunday","Weekly order","CMD"],["weekcount","End of week stock count","MD"],["orders","Low stock","CMD"],["suppliers","Suppliers","CMD"]]],
 ["menu","Menu",[["onmenu","On the menu","CD"],["menugp","Menu profit","D"],["calc","Cost calculator","$"],["recipes","Recipes","CMD"],["subs","Sub-recipes","CMD"],["ingredients","Ingredients","CMD"],["prices","Prices","$"],["bills","Invoices","D"],["tocheck","To check","CMD"]]],
 ["team","Team",[["rota","Rota","MD"],["hours","Weekly hours and pay","D"],["roles","Roles and tasks","D"],["holiday","Holiday","o"],["leave","Time off",TIMEOFF?ALL:"x"],["times","Timesheets",CLOCK?"MD":"x"]]],
 ["hr","HR",[["people","Staff profiles","D"],["hrhome","HR","h"],["training","Training","h"],["learn","Menu tests and lessons","m"],["starters","New starters","h"],["absence","Lateness and absence","h"],["sheets","Check sheets","h"],["hrdocs","HR documents","h"]]],
 ["biz","Business",[["overview","Overview","D"],["sales","Sales","D"],["costs","Costs and profit","D"],["pots","Money pots","D"],["cash","Cash up","c"],["weekrep","Week report","D"],["tips","Tips","D"],["records","EHO inspection","CMD"],["files","Documents","D"],["insure","Insurance","D"],["setup","Set-up","D"]]]];

/* ---------- state ---------- */
const S={db:null,user:null,canEdit:false,confirmed:false,slow:false,dead:false,
  team:[],units:[],checks:[],dishes:[],ingredients:[],recipes:[],archived:[],days:{},stock:{},staff:{},sales:{},rota:{},settings:{},
  whoId:null,group:"kitchen",tab:"today",avoid:new Set(),open:new Set(),week:0,q:"",cat:"",sup:"",sort:"gap",inv:null,invTried:false,orders:{},sun:null,todos:{},requests:{},ideas:{},glitches:{},reviews:{},says:{},counts:{},leave:{},cashups:{},signoffs:{},deliveries:{},files:{},ncass:{},algchanges:{},tweaks:{},people:{},hr:{},hrlog:{},menutests:{},menudone:{},training:{},posts:{},gear:{},tips:{},hols:{},mails:{},family:{},plan:{},papers:{},waits:{},payweeks:{},pots:{},backup:null,rev:null,ck:{page:"week"},ckView:"0",ckAdd:{},ckOpen:new Set(),draft:null,sig:null,suppliers:{},banking:null,costs:{},costImport:null,imap:new Map(),rmap:new Map()};
const $=id=>document.getElementById(id);
function el(tag,props,...kids){
  const n=document.createElement(tag);
  if(props) for(const k in props){const v=props[k]; if(v==null||v===false) continue;
    if(k==="class") n.className=v; else if(k==="text") n.textContent=v;
    else if(k.slice(0,2)==="on") n.addEventListener(k.slice(2),v);
    else if(k==="value") n.value=v; else if(k==="checked") n.checked=true; else n.setAttribute(k,v===true?"":v);}
  for(const c of kids.flat(3)){ if(c==null||c===false) continue; n.append(c.nodeType?c:document.createTextNode(String(c))); }
  return n;
}
const pad=n=>String(n).padStart(2,"0");
function dayKey(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate());}
function today(){return dayKey(new Date());}
function daysAgo(n){const d=new Date(); d.setDate(d.getDate()-n); return d;}
function keyDate(key){const [y,m,d]=key.split("-").map(Number); return new Date(y,m-1,d);}
function time(ms){return new Date(ms).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"});}
function longDate(key){return keyDate(key).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"});}
function shortDate(key){return keyDate(key).toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"});}
/* The line under a temperature box. Outside the target it goes red and says which way it's wrong, so it never relies on colour alone. A chilled delivery's target is the 8°C limit itself, so 5 to 8 isn't red. */
function targetLine(node,type,v,st,text){ const off=v!==null&&(st==="fail"||(st==="warn"&&type!=="delivery"));
  node.classList.toggle("offtarget",off); node.textContent=(off?(needsHold(type)||type==="hot"?"Not hot enough. ":type==="cooling"&&judge("cooling",v)==="ok"?"Took too long. ":"Too warm. "):"")+text; }
function deg(v){return (v<0?"−":"")+Math.abs(v)+"°C";}
const money=n=>{ const v=Math.round((n||0)*100)/100; return (v<0?"−":"")+"£"+Math.abs(v).toLocaleString("en-GB",{minimumFractionDigits:2,maximumFractionDigits:2}); };
/* "£1.20 each", "£3.40 per kg" */
const perWord=u=>u==="each"?" each":" per "+(u||"portion"), codeOf=s=>String(s||"").replace(/\.0$/,"");
const pct=n=>n==null||!isFinite(n)?"–":Math.round(n*100)+"%";
const r2=n=>Math.round(n*100)/100;
/* A director can hide sales, wages and takings with one tap. They start hidden every time HQ is opened or unlocked. */
const figs=()=>lvl()<2||!!S.figs, cash=v=>figs()?money(v):"£•••"; /* the buttons go through FigPin, which asks for the PIN first */
function showFigs(on){ S.figs=!!on; FigPin.shown(S.figs); document.body.dataset.figs=on||lvl()<2?"":"off"; render(true); }
const hiddenNote=t=>el("div",{class:"hush"},el("p",{class:"muted",text:t||"Figures are hidden."}),btnTo("Show figures",()=>FigPin.show()));
document.addEventListener("visibilitychange",()=>{ if(document.hidden&&S.figs) showFigs(false); });
function num(s){ if(typeof s==="number") return s; s=String(s==null?"":s).trim().replace(/[£$€\s]/g,"").replace("−","-").replace(/,(?=\d{3}(\D|$))/g,"").replace(",","."); return s===""||isNaN(Number(s))?null:Number(s); }
/* A temperature as people type it: 4, 4.5, −18, or 4 °C */
const degIn=s=>num(String(s==null?"":s).replace(/\s*[°º]?\s*c?\s*$/i,""));
function mondayOf(d){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate()); x.setDate(x.getDate()-((x.getDay()+6)%7)); return x;}
/* An open pop-up covers everything else on the page, so the message has to go inside it or nobody sees why something didn't save. */
let toastT; const toastBox=$("toast");
function toast(msg){const d=[...document.querySelectorAll("dialog[open]")].pop(); (d||document.body).append(toastBox); toastBox.textContent=msg; toastBox.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>{toastBox.hidden=true;},d?7000:2800);}
document.addEventListener("close",e=>{ if(!e.target.contains(toastBox)) return; document.body.append(toastBox); clearTimeout(toastT); toastT=setTimeout(()=>{toastBox.hidden=true;},2800); },true); /* and it stays on show when the pop-up closes */
/* ---------- derived ---------- */
function who(){return S.me;}
function lvl(){return S.me?S.me.lvl:0;}
const role=()=>S.me?S.me.role.charAt(0):"-";
const boss=()=>role()==="M"||role()==="D"; /* runs the team: rota, time off, hours */
const costs=()=>!!(S.me&&S.me.costs); /* the server decides. Without it the figures are never sent, so these screens leave them out */
/* Parts of HQ the owner can turn off (partSet in owner.js). With the noticeboard off, only the page for sending an urgent notice is left, for the people who may send one. Directors always keep the to-do list. The Tuesday report is off for everyone until it is turned on. */
const partOn=k=>{ const p=S.settings.parts; return p&&typeof p[k]==="boolean"?p[k]:!["board","tuesday"].includes(k); }, partHid=id=>id==="tuesday"?!partOn("tuesday"):id==="board"?!partOn("board")&&!boss():id==="todos"&&!partOn("todos")&&lvl()<2;
/* What the owner has switched on for this person: 0 off, 1 only look, 2 on (SEES in shared.js, decided by src/sees.js). SEEPAGE: which switch each page goes by. */
const sees=(id,n)=>!!S.me&&(S.me.lvl>1||((S.me.sees||{})[id]||0)>=(n||1)), SEEPAGE={prep:"prep",waste:"waste",weekdone:"weekdone",onmenu:"onmenu",recipes:"recipes",subs:"recipes",ingredients:"ingredients",prices:"costs",calc:"costs",night:"order",sunday:"order",orders:"order",suppliers:"order",weekcount:"counts",rota:"rota",records:"eho"};
const mayOpen=t=>t[0]==="treats"?!!(S.me&&!S.me.look&&S.settings.treat&&S.settings.treat.on&&t[2].includes(role())):partHid(t[0])?false:Object.hasOwn(SEEPAGE,t[0])?sees(SEEPAGE[t[0]]):t[0]==="tuesday"?lvl()>=1&&sees("prep"):t[0]==="tocheck"?lvl()>=1&&sees("recipes")&&sees("ingredients"):t[2]==="$"?costs():t[2]==="c"?!!(S.me&&S.me.cash):t[2]==="h"?typeof Hr!=="undefined"&&!!S.me&&Hr.may(t[0]):t[2]==="o"?!!(S.me&&S.me.hols):t[2]==="f"?!!(S.me&&S.me.fam):t[2]==="m"?typeof Learn!=="undefined"&&Learn.may():t[2]==="p"?Object.keys(S[t[0]]||{}).length>0:t[2].includes(role());
const targetGP=()=>(S.settings.targetGP||70)/100;
const vatOn=()=>S.settings.vat!==false;
function checkList(){
  const over={}; S.checks.forEach(c=>{over[c.id]=c;});
  const out=[];
  STARTER.concat(STARTER2).forEach(([list,id,text])=>{const o=over[id]; if(o&&o.hidden) return; out.push({id,list,text:(o&&o.text)||text,starter:true});});
  S.checks.forEach(c=>{ if(!STARTER.concat(STARTER2).some(s=>s[1]===c.id)&&!c.hidden&&c.text) out.push({id:c.id,list:c.list||"clean",text:c.text}); });
  const pos=c=>(over[c.id]&&over[c.id].pos)||1e6; return out.sort((a,b)=>pos(a)-pos(b)); /* the order set on “Edit the checklists”. The rest stay as they were */
}
function entriesOf(key){const d=S.days[key]; const e=(d&&d.entries)||{}; const out=[]; for(const k in e){ if(e[k]) out.push(Object.assign({key:k},e[k])); } return out.sort((a,b)=>(a.at||0)-(b.at||0));}
const ingById=id=>S.imap.get(id);
const recById=id=>S.rmap.get(id);
let calcCache=new Map();
function bigQty(i,q){const b=BASE[i.base||"each"]; return r2(q/b.f)+" "+(b.big==="each"?"":b.big);}
function recipeCalc(r){ let hit=calcCache.get(r); if(!hit){ hit=calcRecipe(r,ingById,recById); if(r) calcCache.set(r,hit); } return hit; }
const gapIn=c=>c.missing||c.typed||c.subGap;
const portionCost=r=>recipeCalc(r).cost/(r.portions||1);
const exVat=r=>(r.price||0)/((vatOn()&&!r.zeroVat)?1.2:1);
const wasteOf=r=>(r&&r.wastage!=null?r.wastage:(S.settings.wastage!=null?S.settings.wastage:5))/100;
const tgtOf=r=>(r&&r.targetGP!=null?r.targetGP/100:targetGP());
const costW=r=>portionCost(r)*(1+wasteOf(r));
const recPrice=r=>costW(r)/(1-tgtOf(r))*((vatOn()&&!r.zeroVat)?1.2:1);
function gpOf(r){const ex=exVat(r); return ex>0?(ex-costW(r))/ex:null;}
function gpTag(g,r){ if(g==null) return el("span",{class:"tag plain",text:"No price"}); const t=tgtOf(r); return el("span",{class:"tag "+(g>=t?"ok":g>=t-0.05?"warn":"fail"),text:pct(g)+" profit"}); }
function matchRec(n){n=String(n||"").trim().toLowerCase(); if(!n) return undefined; return S.recipes.find(r=>(r.tillName||"").trim().toLowerCase()===n)||S.recipes.find(r=>r.name.trim().toLowerCase()===n)||S.recipes.find(r=>onMenu(r)&&(r.menuName||"").trim().toLowerCase()===n)||S.archived.find(r=>(r.tillName||"").trim().toLowerCase()===n||r.name.trim().toLowerCase()===n);} /* an archived dish still explains the days it was sold on */
function hoursFor(key){ /* clocked hours per member for a day */
  const by={}, out={};
  entriesOf(key).forEach(e=>{ if(e.kind==="clock") (by[e.byId]=by[e.byId]||[]).push(e); });
  for(const id in by){ let start=null,h=0; by[id].forEach(e=>{ if(e.dir==="in") start=e.at; else if(start){h+=(e.at-start)/36e5; start=null;} });
    if(start&&key===today()) h+=(Date.now()-start)/36e5; out[id]=h; }
  return out;
}
function clockedIn(id){let on=false; entriesOf(today()).forEach(e=>{ if(e.kind==="clock"&&e.byId===id) on=e.dir==="in"; }); return on;}
function shiftHours(s){ return planHours(s); } /* after the unpaid break, in shared.js */
/* where someone is working: "Admin, then Kitchen" */
const shiftAreas=s=>s&&s.parts?s.parts.map(p=>p.a).filter((a,i,L)=>a&&a!==L[i-1]).join(", then "):"";
function rotaFor(date){const wk=dayKey(mondayOf(date)); const idx=(date.getDay()+6)%7; const sh=(S.rota[wk]||{}).shifts||{}; const out=[]; S.team.forEach(m=>{const s=(sh[m.id]||{})[idx]; if(s&&s.s&&!onLeave(m.id,dayKey(date))) out.push({m,s});}); return out;}
function certState(d){ if(!d) return null; const days=(keyDate(d)-new Date())/864e5; return days<0?"fail":days<60?"warn":"ok"; }
function avgSold(r){let q=0,n=0; for(const k in S.sales){const s=S.sales[k]; if(!(s.items||[]).length) continue; n++; s.items.forEach(it=>{ if(matchRec(it.n)===r) q+=it.q||0; });} return n?q/n:null;}

/* ---------- saving ---------- */
function needWho(then){ if(who()) return true; pickWho(then); return false; }
async function save(ops,quiet){
  const res=await Hub.save(ops), bad=res.find(r=>!r.ok);
  if(bad){ toast(bad.message||"Couldn’t save. Try again."); return null; }
  return res;
}
/* Ticks and readings show straight away, then save in the background. */
async function logEntry(key,entry,o){
  o=o||{}; const day=o.day||today(), at=o.at||Date.now(), w=who(), d=S.days[day]=S.days[day]||{day:day,entries:{}}, before=d.entries[key];
  if(entry===null) takeOff(d,key,w.name,Date.now()); else d.entries[key]=Object.assign({},entry,{by:w.name,byId:w.id,at:at});
  render(true);
  if(await save([{op:"entry",key:key,day:day!==today()||o.day?day:undefined,typed:o.typed,data:entry,at:at}])) return true;
  const now=(S.days[day]=S.days[day]||{day:day,entries:{}}).entries; if(before){ now[key]=before; delete (S.days[day].gone||{})[key]; } else delete now[key]; render(true); return false;
}
/* A reading that is taken off moves to the day’s "gone" list, so it still shows, crossed out. The server does the same. Nothing in there ever counts. */
function takeOff(d,key,by,at){ const e=d.entries[key]; delete d.entries[key]; if(e&&["temp","probe","cool"].includes(e.kind)) (d.gone=d.gone||{})[key]=Object.assign({},e,{offBy:by,offAt:at}); }
const goneOf=day=>Object.entries((S.days[day]||{}).gone||{}).map(([k,e])=>Object.assign({key:k},e)).sort((a,b)=>a.at-b.at);
const goneSay=e=>"Recorded by "+(e.by||"someone")+" at "+time(e.at)+". Removed"+(e.offBy?" by "+e.offBy+", "+(dayKey(new Date(e.offAt))!==dayKey(new Date(e.at))?shortDate(dayKey(new Date(e.offAt)))+" ":"")+time(e.offAt):"")+"."+(e.status==="fail"?" It was outside the safe limit.":"");
const goneRow=(e,name)=>el("div",{class:"rd gone"},el("div",{class:"grow"},el("div",null,name?name+" ":"",el("s",{class:"deg",text:deg(e.value)}),e.kind==="cool"?e.type==="finish"?" finish temperature":" start temperature":""),e.action&&el("div",{class:"small",text:"Action: "+e.action}),el("div",{class:"small muted",text:goneSay(e)})));
async function saveDoc(col,id,data,merge){ const r=await save([{op:merge&&merge.exists?"merge":"set",col:col,id:id||undefined,v:merge&&merge.exists?merge.v||0:undefined,data:data}]); return r?(r[0].id||true):false; }
async function delDoc(col,id){ return !!await save([{op:"del",col:col,id:id}]); }

/* ---------- dialogs ---------- */
function openDlg(title,body,actions,wide){
  const d=$("dlg"); d.classList.toggle("wide",!!wide); delete d.dataset.home; delete d.dataset.kept; d.replaceChildren(el("div",{class:"dlg"},el("h2",{text:title}),Try.strip(),body,el("div",{class:"bar"},actions))); if(!toastBox.isConnected){ toastBox.hidden=true; document.body.append(toastBox); } /* a message about the step before goes with it */
  Typed.start(title); if(!d.open) d.showModal();
  d.querySelectorAll(".dlg>.bar .btn").forEach(b=>b.addEventListener("click",()=>{ Hub.busyBtn=b; },true));
}
function closeDlg(){const d=$("dlg"); Typed.reset(); Paper.shut(); if(d.open) d.close();}
/* A tap beside a box, Escape or a phone's Back closes it. If something has been typed or picked in it, HQ asks first. PINs and searches don't count. */
const Typed=(()=>{
  let on=false, was=""; const start=t=>{ if(!$("dlg").open||t!==was) reset(); was=t; }, /* a box that redraws itself is still the same box */ ask=()=>$("sureDlg"), reset=()=>{ on=false; if(ask().open) ask().close(); }, dirty=()=>on&&$("dlg").open&&!$("dlg").dataset.kept/* it keeps what was typed for next time */&&!!$("dlg").querySelector(".dlg>.bar .btn:not(.quiet):not(.ghost):not([hidden])");
  const mark=e=>{ const t=e.target; if(t.matches&&!t.matches("[type=password],[type=search],[readonly],[role=searchbox]")&&!(t.parentNode&&t.parentNode.querySelector(".pinshow"))) on=true; };
  ["input","change"].forEach(ev=>$("dlg").addEventListener(ev,mark)); $("dlg").addEventListener("click",e=>{ if(e.target.closest("[aria-pressed]:not(.pinshow)")) on=true; });
  function leave(){
    if(!dirty()) return closeDlg(); if(ask().open) return;
    ask().replaceChildren(el("div",{class:"dlg"},el("h2",{text:"Close without saving?"}),el("p",{text:"What you’ve put in here will be lost."}),el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Keep going",onclick:()=>ask().close()}),el("button",{class:"btn quiet",type:"button",text:"Close it",onclick:()=>{ ask().close(); closeDlg(); }})))); ask().showModal();
  }
  $("dlg").addEventListener("keydown",e=>{ if(e.key==="Escape"&&!e.defaultPrevented&&dirty()){ e.preventDefault(); leave(); } });
  $("dlg").addEventListener("cancel",e=>{ if(e.target===$("dlg")&&dirty()){ e.preventDefault(); leave(); } });
  return {start,reset,dirty,leave,keep:()=>{ on=true; }}; /* keep: something typed on an earlier step still counts */
})();
/* A figure box somebody has typed words in. Blank is fine. Says so, and puts them back in the box, so it never saves as nothing. */
function badFig(...L){ for(const [n,what] of L){ const v=n.value.trim(), x=num(v); if(!v||n.disabled||(x!==null&&x>=0)) continue; toast("Type the "+what+" as a number, such as 4.50."); n.focus(); return true; } return false; }
const cancelBtn=()=>el("button",{class:"btn quiet",type:"button",onclick:closeDlg,text:"Cancel"});
const field=(label,node)=>el("label",{class:"f"},el("span",{text:label}),node);
/* A file box you can also drop files onto. While one is open, a file dropped anywhere on the page goes into it, so a near miss never opens the file instead. */
const dropField=(label,file)=>el("label",{class:"f drop"},el("span",{text:label}),el("span",{class:"drophint small muted",text:file.multiple?"Drag the files here, or pick them below.":"Drag the file here, or pick it below."}),file);
["dragover","dragleave","drop"].forEach(ev=>document.addEventListener(ev,e=>{
  const box=document.querySelector("#dlg[open] .drop"); if(!box||!e.dataTransfer||![...e.dataTransfer.types].includes("Files")) return; e.preventDefault(); box.classList.toggle("over",ev==="dragover"); if(ev!=="drop") return;
  const file=box.querySelector("input"), all=[...e.dataTransfer.files], takes=file.accept.toLowerCase().split(","), pdf=all.filter(f=>f.type==="application/pdf"||/\.pdf$/i.test(f.name)||takes.includes("."+f.name.toLowerCase().split(".").pop())), csv=takes.some(t=>/csv|json|xlsx/.test(t)); if(file.disabled) return;
  if(!pdf.length){ toast(all.length?csv?"That isn’t a file HQ can use here.":"That isn’t a PDF.":"Nothing was dropped. Try again."); return; } if(!file.multiple&&pdf.length>1){ toast("One file at a time here."); return; }
  const t=new DataTransfer(); pdf.forEach(f=>t.items.add(f)); file.files=t.files; file.dispatchEvent(new Event("change",{bubbles:true})); if(pdf.length<all.length) toast(csv?"Only the files HQ can use here were taken.":"Only the PDFs were used.");
}));
async function setWho(m,pin,then){ if(S.practice){ closeDlg(); if(await Hub.swap(true,m.id)) go("home","home"); return true; } if(await Hub.login(m,pin)){ closeDlg(); if(then){ render(); then(); } else if(!Learn.arrive()) go("home","home"); return true; } return false; }
/* In practice everyone is made up, so each button says whose view it shows */
function likeWho(m){ const R=(S.likes||[]).filter(x=>x.role===m.role).map(x=>x.name); return m.role==="Director"?"Everything, as a director":R.length?"What "+R.join(" and ")+(R.length>1?" see":" sees"):"What a "+(m.role==="Team"?"team member":m.role.toLowerCase())+" sees"; }
function pickWho(then){
  if(S.view) return ViewAs.open();
  if(S.practice&&(S.gate||!S.team.length)){ toast("Practice is still opening. Give it a moment."); return; }
  if(!S.team.length){
    openDlg("No team added yet",el("p",{text:lvl()>=2?"Add the people who work here under HR, then Staff profiles.":"Ask a director to add the team."}),
      [lvl()>=2&&el("button",{class:"btn",type:"button",text:"Add people",onclick:()=>{closeDlg();go("hr","people");}}),cancelBtn()]);
    return;
  }
  openDlg(S.practice?"See it as":"Who’s logging?",[!then&&ViewAs.row(),!then&&Who.row(),!then&&FigPin.row(),!then&&TwoStep.row(),!then&&Colours.row(),...Who.names(StaffOn.inHQ().filter(TwoStep.shown),"names",m=>el("button",{class:"btn ghost",type:"button",onclick:()=>Who.tap(m,then)},el("span",{text:m.name}),S.practice&&el("span",{class:"small like",text:likeWho(m)}))),TwoStep.link(then)],
    [who()&&el("button",{class:"btn quiet",type:"button",text:"Lock HQ",onclick:()=>{closeDlg(); Hub.lock(); go("kitchen","today");}}),cancelBtn()]);
}
function pinDlg(m,then){
  const pin=el("input",{type:"password",inputmode:"numeric",autocomplete:"off",maxlength:"12"}), btn=el("button",{class:"btn",type:"button",text:"Unlock"});
  const ok=async()=>{ if(btn.disabled) return; if(!pin.value.trim()){ toast("Type your PIN."); pin.focus(); return; } btn.disabled=true; btn.textContent="Checking…"; if(!await setWho(m,pin.value.trim(),then)){ pin.value=""; btn.disabled=false; btn.textContent="Unlock"; pin.focus(); } };
  btn.addEventListener("click",ok);
  pin.addEventListener("keydown",e=>{ if(e.key==="Enter") ok(); });
  openDlg("PIN for "+m.name,Who.box("Enter your PIN",pin),[btn,cancelBtn()]); pin.focus();
}
function confirmDlg(title,text,word,fn){openDlg(title,el("p",{text:text}),[el("button",{class:"btn danger",type:"button",text:word,onclick:async()=>{closeDlg(); await fn();}}),cancelBtn()]);}
function allergenSeg(st,onChange){
  const box=el("div"), draw=()=>{ box.replaceChildren(...ALLERGENS.map(([k,label])=>{
    const btns=[["","Not checked"],["no","No"],["may","May contain"],["yes","Contains"]].map(([v,t])=>el("button",{type:"button","aria-pressed":String(st[k]===v),class:v===""?"unk":"",text:t,onclick:()=>{st[k]=v; draw(); if(onChange) onChange();}}));
    return el("div",{class:"seg"},el("span",{text:label}),el("div",null,btns)); }),
    el("div",{class:"bar"},el("button",{class:"btn ghost",type:"button",text:"The label shows nothing else: set the rest to No",onclick:()=>{ ALLERGENS.forEach(([k])=>{ if(!st[k]) st[k]="no"; }); draw(); if(onChange) onChange(); }}))); };
  draw(); return box;
}
function segState(d){const st={}; ALLERGENS.forEach(([k])=>{st[k]=(d.contains||[]).includes(k)?"yes":(d.may||[]).includes(k)?"may":(d.no||[]).includes(k)?"no":"";}); return st;}
const segOut=(st,v)=>ALLERGENS.map(a=>a[0]).filter(k=>st[k]===v);
const segFull=st=>ALLERGENS.every(a=>st[a[0]]);

/* Never ticked to start with, so a fault nobody has fixed can’t drop off the list by accident */
const dealtBox=box=>el("div",null,el("label",{class:"c"},box,"This is dealt with"),el("p",{class:"small muted",text:"Leave it unticked if it still needs fixing. It stays on the Problems list until someone marks it as sorted."}));
/* Nobody’s injury goes on the open list */
const notAccident=()=>el("p",{class:"small muted"},"Was someone hurt, or nearly? ",el("button",{class:"linkb",type:"button",text:"Use the accident book",onclick:()=>Accident.add()}));
function problemDlg(){
  if(!needWho(problemDlg)) return;
  const what=el("input",{type:"text",maxlength:"120"}), did=el("textarea",{maxlength:"400"}), done=el("input",{type:"checkbox"});
  openDlg("Report a café problem",[notAccident(),Recall.link(),field("What’s wrong?",what),field("What did you do, or what needs doing?",did),dealtBox(done)],
   [el("button",{class:"btn",type:"button",text:"Save problem",onclick:async()=>{
      if(!what.value.trim()||!did.value.trim()){toast("Fill in both boxes."); return;}
      if(await logEntry("x_"+Date.now(),{kind:"problem",label:what.value.trim(),action:did.value.trim(),status:"fail",resolved:done.checked})){closeDlg(); toast(done.checked?"Problem saved":"Saved. It stays on the Problems list until it’s fixed");}
   }}),cancelBtn()]);
  what.focus();
}
/* The tick that says cooked or reheated food stayed hot for long enough. Only shown once the reading is hot enough. */
function holdBox(){
  const box=el("input",{type:"checkbox"}), node=el("label",{class:"c",hidden:true},box,"It stayed at 75°C or hotter for 30 seconds");
  return {node,show:(type,v)=>{ node.hidden=!(needsHold(type)&&v!==null&&judge(type,v)==="ok"); if(node.hidden) box.checked=false; },
    ok:()=>{ if(node.hidden||box.checked) return true; toast("Keep the probe in for 30 seconds, then tick the box."); return false; },put:e=>{ if(!node.hidden){ e.held=true; e.qty="held for 30 seconds"; } }};
}
function tempDlg(opts){
  if(!needWho(()=>tempDlg(opts))) return;
  const food=el("input",{type:"text",maxlength:"80"});
  const type=el("select",null,Object.keys(PROBE_TYPES).map(k=>el("option",{value:k,text:PROBE_TYPES[k]})));
  const val=el("input",{type:"text",inputmode:"decimal",autocomplete:"off"});
  const verdict=el("p",{class:"muted","aria-live":"polite"}), did=el("textarea",{maxlength:"400"});
  const didWrap=el("label",{class:"f",hidden:true},el("span",{text:"What did you do about it?"}),did);
  const curType=()=>opts.unit?opts.unit.type:type.value, H=holdBox();
  const rd=()=>{const v=degIn(val.value); return v===null?null:Math.round(v*10)/10;};
  function refresh(){const v=rd(); if(v===null){targetLine(verdict,curType(),v,"","Target: "+TARGET[curType()]); didWrap.hidden=true; H.show(curType(),v); return;}
    const st=judge(curType(),v); H.show(curType(),v); targetLine(verdict,curType(),v,st,deg(v)+" is "+(st==="ok"?(needsHold(curType())?"hot enough.":"fine."):st==="warn"?"warmer than we want. Check again within the hour.":"outside the safe limit.")+" Target: "+TARGET[curType()]); didWrap.hidden=st!=="fail";}
  val.addEventListener("input",refresh); type.addEventListener("change",refresh); refresh();
  const body=opts.unit?[el("p",{class:"muted",text:UNIT_TYPES[opts.unit.type]}),field("Reading in °C",val),verdict,didWrap]
    :[field("Food",food),field("What was done",type),field("Probe reading in °C",val),verdict,H.node,didWrap];
  openDlg(opts.unit?opts.unit.name:"Log a probe reading",body,[el("button",{class:"btn",type:"button",text:"Save reading",onclick:async()=>{
    const v=rd(); if(v===null){toast("Type the temperature as a number."); return;}
    if(v<-40||v>250){toast("That reading doesn’t look right."); return;}
    if(!opts.unit&&!food.value.trim()){toast("Say which food it was."); return;}
    const st=judge(curType(),v); if(st==="fail"&&!DayGaps.says(did.value)){toast("Say what you did about it, in words."); return;} if(!H.ok()) return;
    const e=opts.unit?{kind:"temp",unit:opts.unit.id,label:opts.unit.name,type:opts.unit.type,value:v,status:st}:{kind:"probe",label:food.value.trim(),type:type.value,value:v,status:st};
    if(st==="fail") e.action=did.value.trim(); H.put(e);
    if(await logEntry((opts.unit?"t_"+opts.unit.id:"p")+"_"+Date.now(),e)){closeDlg(); toast("Reading saved");}
  }}),cancelBtn()]);
  (opts.unit?val:food).focus();
}
function dishDlg(dish,sec){
  const d=dish||{name:"",section:sec||"",contains:[],may:[],notes:""}, A=Alg.start("dishes",dish), st=A.st, okBox=el("input",{type:"checkbox",checked:A.ok});
  const name=el("input",{type:"text",maxlength:"80",value:d.name}), section=Sections.picker(d.section);
  const notes=el("textarea",{maxlength:"400"}); notes.value=d.notes||"";
  openDlg(dish?dish.name:"Add a bought-in item",[Alg.waitNote(A.w),dish&&Alg.refusal("dishes",dish.id),el("p",{class:"small muted",text:"Use this for things you sell but don’t make, like bought-in cakes or bottled drinks. Dishes you make get their allergens from their recipe."}),
    field("Name",name),field("Menu section",section),el("p",{text:"Answer from the packet in front of you, not from memory."}),allergenSeg(st),el("label",{class:"c"},okBox,"I’ve read the label and all 14 answers are right"),field("Notes for staff",notes),dish&&Alg.past("dishes",dish.id)],
   [el("button",{class:"btn",type:"button",text:!dish||Alg.maySign(d)?"Save item":"Send to be signed off",onclick:async()=>{
      if(!name.value.trim()){toast("Give it a name."); return;}
      if(okBox.checked&&!segFull(st)){toast("Answer all 14 allergens before you tick the label box."); return;}
      const did=await saveDoc("dishes",dish&&dish.id,{algOk:okBox.checked,algV:A.v,name:name.value.trim(),section:section.value.trim(),contains:segOut(st,"yes"),may:segOut(st,"may"),no:segOut(st,"no"),notes:notes.value.trim()},dish&&{exists:true,v:dish.v}); if(did) Alg.sent("dishes",did,closeDlg,"",A.v);
   }}),dish&&(Alg.maySign(dish)||!/^cakes?$/i.test((dish.section||"").trim()))&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove "+dish.name+"?","It will disappear from the allergen list for everyone.","Remove",()=>delDoc("dishes",dish.id))}),cancelBtn()]);
}
function addDlg(title,label,extra,onSave){
  const name=el("input",{type:"text",maxlength:"400"});
  openDlg(title,[field(label,name),extra&&field(extra.label,extra.node)],
   [el("button",{class:"btn",type:"button",text:"Save",onclick:async()=>{ if(!name.value.trim()){toast("Type a name first."); return;} if(await onSave(name.value.trim())){closeDlg(); toast("Saved");} }}),cancelBtn()]);
  name.focus();
}
function dayDlg(key){
  const list=entriesOf(key).filter(e=>e.kind!=="clock"&&e.kind!=="prep"), so=dayClosed(key);
  const body=list.length?el("div",{class:"sheet"},list.map(e=>el("div",{class:"row"},
      el("div",{class:"grow"},el("div",{text:(e.kind==="check"?(e.status==="fail"?"No: ":e.status==="na"?"Not applicable: ":"✓ "):e.kind==="waste"?"Waste: ":e.kind==="cool"?(e.type==="finish"?"Cooled: ":"Started cooling: "):"")+e.label+(e.value!=null?" · "+deg(e.value):"")+(e.kind==="waste"?" · "+money(e.cost):"")}),
        e.action&&el("div",{class:"small",text:"Action: "+e.action}),dayKey(new Date(e.at))!==key?el("div",{class:"small",text:"Added later, on "+shortDate(dayKey(new Date(e.at)))}):e.received&&el("div",{class:"small",text:"Saved later, at "+e.received}),e.reason&&el("div",{class:"small",text:e.reason}),
        el("div",{class:"small muted",text:(e.by||"Someone")+", "+time(e.at)})),
      (e.kind==="temp"||e.kind==="probe"||e.kind==="problem"||e.kind==="log"||(e.kind==="cool"&&e.type==="finish")||e.status==="fail")&&el("span",{class:"tag "+(e.status||"ok"),text:STATUS_WORD[e.status||"ok"]}))))
    :el("p",{class:"muted",text:"Nothing was recorded on this day."});
  openDlg(longDate(key),[so?el("p",{text:"Closed by "+so.by+", "+stamp("",so.at).replace("Someone, ","")+". Any food safety, health or fire risk that day? "+ANS[so.answer]+"."+(so.details?" "+so.details:"")}):el("p",{class:"muted",text:"This day hasn’t been closed."}),body],[el("button",{class:"btn",type:"button",text:"Close",onclick:closeDlg})]);
}

/* ----- menu dialogs ----- */
const isoDay=k=>String(k).replace(/^(\d\d)\/(\d\d)\/(\d{4})$/,"$3-$2-$1"); /* some older invoice dates are written 13/05/2026 */
const niceDate=k=>k?keyDate(isoDay(k)).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}):"";
function usageMap(){ const m=new Map(); S.recipes.forEach(r=>{ if(r.type!=="dish") return; const c=recipeCalc(r); for(const id of c.ids){ /* every ingredient, even on lines that can’t be costed */ if(!m.has(id)) m.set(id,[]); m.get(id).push(r); } }); return m; }
async function loadInv(){
  if(S.inv) return S.inv; const r=await Hub.ask({do:"invoices"}); if(!r) return null; S.inv=r.lines; return S.inv;
}
const sameWords=(a,b)=>{ const f=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim(); return !!f(a)&&f(a)===f(b); };
async function histDlg(ing){
  const title="Price history: "+ing.name, back=()=>el("button",{class:"btn",type:"button",text:"Back to the ingredient",onclick:()=>ingDlg(ing)});
  openDlg(title,el("p",{class:"muted",text:"Loading invoices…"}),[back()]);
  const inv=await loadInv();
  const L=(inv||[]).filter(l=>l.supplier===ing.supplier&&(ing.sku&&codeOf(l.sku)===codeOf(ing.sku)||sameWords(l.desc,ing.desc)||sameWords(l.desc,String(ing.name||"").replace(/^[A-Z][a-z]{2}\d\d /,"")))).sort((a,b)=>String(b.d).localeCompare(String(a.d)));
  openDlg(title,inv===null?el("p",{class:"muted",text:"Couldn’t load the invoices. Check the connection and try again."})
    :L.length?el("div",{class:"sheet"},L.map(l=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:niceDate(l.d)}),el("div",{class:"small muted",text:(l.pack?l.pack+" · ":"")+l.q+" bought · invoice "+l.inv})),el("span",{class:"num",text:money(l.p)}))))
    :el("p",{class:"muted",text:"No invoice lines are stored for this item."}),[back()]);
}
/* For somebody who may look at an ingredient and not change it */
function ingLook(i){ const line=(t,v)=>v?el("p",null,el("b",{text:t+": "}),v):null; openDlg(i.name,[line("Supplier",i.supplier),line("Pack",i.pack),costs()&&line("Pack price",i.packCost>0?money(i.packCost)+" before VAT":"not known yet"),el("h3",{text:"Allergens"}),...Alg.plain(i)],[el("button",{class:"btn",type:"button",text:"Close",onclick:closeDlg})]); }
function ingDlg(ing,queue,fresh){
  if(!sees("ingredients",2)) return ing?ingLook(ing):toast("You can look at ingredients, but not change them.");
  const d=ing||{name:fresh?fresh.name:"",supplier:"",base:"g",packQty:0,packCost:0,par:0,contains:[],may:[],use:true}, A=Alg.start("ingredients",ing), st=A.st;
  const uniq=f=>[...new Set(S.ingredients.map(f).filter(Boolean))].sort();
  const name=el("input",{type:"text",maxlength:"80",value:d.name});
  const sup=el("input",{type:"text",maxlength:"60",value:d.supplier||"",list:"sups"}), dl=el("datalist",{id:"sups"},uniq(i=>i.supplier).map(s=>el("option",{value:s})));
  const cat=el("input",{type:"text",maxlength:"40",value:d.category||"",list:"cats"}), dlc=el("datalist",{id:"cats"},uniq(i=>i.category).map(s=>el("option",{value:s})));
  const pack=el("input",{type:"text",maxlength:"60",value:d.pack||""});
  const pu=d.base==="each"?"each":(d.packQty>=1000?(d.base==="g"?"kg":"l"):d.base);
  const size=el("input",{type:"text",inputmode:"decimal",value:d.packQty?String(r2(d.packQty/PACK_UNITS[pu][1])):""});
  const unit=el("select",null,Object.keys(PACK_UNITS).map(k=>el("option",{value:k,text:k,selected:k===pu})));
  const cost=el("input",{type:"text",inputmode:"decimal",value:d.packCost?String(d.packCost):""});
  const par=el("input",{type:"text",inputmode:"decimal",value:d.par?String(r2(d.par/BASE[d.base].f)):""});
  const size0=size.value, par0=par.value, pricer=!!S.me.prices, crew=!!ing&&lvl()<2, algs=role()!=="M", boxed=!!ing&&!pricer; /* the server checks all of this again */
  const use=el("input",{type:"checkbox",checked:d.use!==false}), review=el("input",{type:"checkbox",checked:!!d.review}), algOk=el("input",{type:"checkbox",checked:A.ok});
  [name,sup,pack].forEach(n=>n.addEventListener("input",()=>{ if(algOk.checked){ algOk.checked=false; toast("Different product? Check its label again, then tick the box."); } }));
  const notes=el("textarea",{maxlength:"600"}); notes.value=d.notes||"";
  if(boxed) [pack,size,unit,cost].forEach(n=>{n.disabled=true;}); if(crew) [name,sup,cat,use,review,notes].forEach(n=>{n.disabled=true;});
  const meta=[d.sku&&"Supplier code "+codeOf(d.sku),d.lastInvoice&&"last invoice "+niceDate(d.lastInvoice)].filter(Boolean).join(", ");
  openDlg(ing?(crew?ing.name:"Edit ingredient"):"Add an ingredient",[crew?el("p",{class:"muted",text:(algs?"You can answer the allergens and set the top-up level here. ":"You can set the top-up level here. ")+(S.me.priceNames||"A director")+" looks after the price and pack size, and only a director can change the rest."}):!pricer&&el("p",{class:"muted",text:ing?"Only "+S.me.priceNames+" can change the price or pack size.":"Add it by name and "+S.me.priceNames+" will put the price in."}),field("Name",name),el("div",{class:"two"},field("Supplier",sup),field("Category",cat)),dl,dlc,meta&&el("p",{class:"small muted",text:meta}),
    field("Pack, as the supplier describes it",pack),el("div",{class:"two"},field("Pack size",size),field("Unit",unit)),costs()&&(ing||pricer)&&field("Pack price in £, before VAT",cost),
    field("Top up to (in kg, litres or each). Leave blank if you don’t count it.",par),
    el("label",{class:"c"},use,"Use in recipes"),el("label",{class:"c"},review,"Needs reviewing"),
    el("h3",{text:"Allergens, from the label"}),Alg.waitNote(A.w),...(algs?[allergenSeg(st),el("label",{class:"c"},algOk,"I’ve read the label and all 14 answers are right"),el("p",{class:"small muted",text:"Any change to the allergens has to be signed off."})]:ing?Alg.plain(ing):[el("p",{class:"muted",text:"A chef or a director answers these from the packet. Until then it shows as “Not checked”."})]),d.algOk&&d.algBy&&el("p",{class:"small muted",text:"Label checked by "+d.algBy+" on "+new Date(d.algAt).toLocaleDateString("en-GB")+"."}),costs()&&field("Notes",notes)],
   [el("button",{class:"btn",type:"button",text:queue&&queue.length?"Save and do the next one":"Save ingredient",onclick:async()=>{
      if(!name.value.trim()){toast("Give it a name."); return;}
      if(algOk.checked&&!segFull(st)){toast("Answer all 14 allergens before you tick the label box."); return;}
      if(badFig([size,"pack size"],[cost,"pack price"],[par,"top-up level"])) return;
      const [base,f]=PACK_UNITS[unit.value]; const q=num(size.value)||0, c=num(cost.value)||0, p=num(par.value)||0;
      const data={name:name.value.trim(),supplier:sup.value.trim(),category:cat.value.trim(),pack:pack.value.trim(),base:base,packCost:c,
        contains:segOut(st,"yes"),may:segOut(st,"may"),no:segOut(st,"no"),use:use.checked,review:review.checked,algOk:algOk.checked,labelAgain:algOk.checked,algV:A.v,notes:notes.value.trim()};
      if(!ing||size.value!==size0||unit.value!==pu){ data.packQty=q*f; } else data.base=ing.base; if(!ing||par.value!==par0) data.par=p*BASE[data.base].f;
      if(costs()&&ing&&ing.packCost>0&&Math.abs(c-ing.packCost)>0.004){data.prevCost=ing.packCost; data.histCost=c; data.prevDate=today();}
      if(!costs()){ delete data.packCost; delete data.notes; }
      if(!pricer) ["packCost","prevCost","histCost","prevDate"].concat(ing?["pack","packQty","base"]:[]).forEach(k=>{ delete data[k]; }); if(crew) ["name","supplier","category","use","review","notes"].forEach(k=>{ delete data[k]; });
      if(!algs) ["contains","may","no","algOk","labelAgain","algV"].forEach(k=>{ delete data[k]; });
      const sid=await saveDoc("ingredients",ing&&ing.id,data,ing&&{exists:true,v:ing.v}); if(sid){closeDlg(); if(fresh) fresh.done(sid); if(!algs) toast("Ingredient saved"); else Alg.sent("ingredients",sid,()=>{ const nx=(queue||[]).map(ingById).filter(Boolean); if(nx.length) ingDlg(nx[0],queue.slice(queue.indexOf(nx[0].id)+1)); else closeDlg(); },"Ingredient saved",A.v); }
   }}),costs()&&ing&&el("button",{class:"btn ghost",type:"button",text:"Price history",onclick:()=>histDlg(ing)}),
   ing&&!crew&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove "+ing.name+"?","Recipes that use it will show a gap, and their allergens will show as not checked, until you replace it.","Remove",()=>delDoc("ingredients",ing.id))}),cancelBtn()]);
}
/* A dish is only on the menu when someone has switched it on in HQ. Everything else is the recipe builder: old, in progress or practice. */
const onMenu=r=>r.type==="dish"&&r.onMenu===true, menuState=r=>onMenu(r)?"on":r.status==="Developing"?"dev":"off", MENU_WORD={on:"On the menu",dev:"Draft",off:"Not on the menu"};
const uncheckedNames=c=>[...[...c.unchecked].map(id=>(ingById(id)||{}).name||"an ingredient"),...c.unknown];
/* ----- stock dialogs ----- */
function countDlg(i,delivery){
  if(!needWho(()=>countDlg(i,delivery))) return;
  const b=BASE[i.base], have=(S.stock[i.id]||{}).qty||0, v=el("input",{type:"text",inputmode:"decimal",autocomplete:"off"});
  const packTxt=bigQty(i,i.packQty||0).trim()||(i.packQty+" each");
  openDlg(i.name,[el("p",{class:"muted",text:"We have "+bigQty(i,have)+(b.big==="each"?"":"")+" on record."}),
    field(delivery?"How many packs arrived? (One pack is "+packTxt+")":"How much is there now? ("+(b.big==="each"?"count":b.big)+")",v)],
   [el("button",{class:"btn",type:"button",text:delivery?"Add delivery":"Save count",onclick:async()=>{
      const n=num(v.value); if(n===null||n<0){toast("Type a number."); return;}
      if(await save([delivery?{op:"stock",id:i.id,add:n*(i.packQty||0)}:{op:"stock",id:i.id,set:n*b.f}])){closeDlg(); toast(delivery?"Delivery added":"Count saved");}
   }}),cancelBtn()]); v.focus();
}
/* A search box for a pop-up, using the same finder as the recipe page, with its matches underneath */
const findField=(label,pick)=>{ pick.box.setAttribute("aria-label",label); return el("div",{class:"findf"},field(label,pick.box),pick.list); };
function wasteDlg(){
  if(!needWho(wasteDlg)) return;
  const q=el("input",{type:"text",inputmode:"decimal"}), why=el("select",null,WASTE_REASONS.map(r=>el("option",{value:r,text:r})));
  const hint=el("span",{text:"How much?"}); const ql=el("label",{class:"f"},hint,q);
  const pick=itemPicker({value:"",dishes:()=>true,loose:true,onpick:cleared=>{const [k,id]=pick.value.split(":"); const i=k==="i"&&ingById(id); hint.textContent=k==="r"?"How many portions?":i?"How much? ("+(BASE[i.base].big==="each"?"count":BASE[i.base].big)+")":"How much?"; if(!cleared) q.focus();}});
  pick.box.maxLength=80;
  openDlg("Log waste",[findField("What was wasted?",pick),ql,field("Why?",why)],
   [el("button",{class:"btn",type:"button",text:"Save waste",onclick:async()=>{
      if(!pick.value){ const typed=!!pick.typed(); toast(typed?"Tap the one you mean in the list.":"Say what was wasted."); pick.box.focus(); if(typed) pick.box.dispatchEvent(new Event("input")); return; }
      const n=num(q.value); if(!(n>0)){toast("Say how much."); return;}
      let label=pick.typed(), qty=n+"", ref="", amount=n; const [k,id]=pick.value.split(":");
      if(k==="r"){const r=recById(id); ref=pick.value; label=r.name; qty=n+" "+(r.type==="prep"?(r.yieldUnit||"portion"):"portions");}
      else if(k==="i"){const ing=ingById(id); ref=pick.value; amount=n*BASE[ing.base].f; label=ing.name; qty=n+" "+(BASE[ing.base].big==="each"?"":BASE[ing.base].big);}
      if(await logEntry("w_"+Date.now(),{kind:"waste",label:label,qty:qty.trim(),ref:ref,n:amount,reason:why.value})){
        closeDlg(); toast("Waste saved");}
   }}),cancelBtn()]);
}
function prepDlg(r){
  if(!needWho(()=>prepDlg(r))) return;
  const v=el("input",{type:"text",inputmode:"decimal",autocomplete:"off"});
  openDlg(r.name,[el("p",{class:"muted",text:"We keep "+r.prepPar+" ready each day."}),field("How many are ready now?",v)],
   [el("button",{class:"btn",type:"button",text:"Save",onclick:async()=>{ const n=num(v.value); if(n===null||n<0){toast("Type a number."); return;}
      if(await logEntry("pr_"+r.id,{kind:"prep",label:r.name,have:n,make:Math.max(0,r2(r.prepPar-n)),done:n>=r.prepPar})){closeDlg();} }}),
    el("button",{class:"btn ghost",type:"button",text:"See the recipe",onclick:()=>recipeCard(r)}),cancelBtn()]); v.focus();
}

/* ----- team dialogs ----- */
function personDlg(m,back){
  const d=m||{name:"",role:"Team"}, st=(m&&S.staff[m.id])||{}, saw=m?{name:m.name,role:m.role,title:m.title,look:m.look,asks:m.asks,under:m.under,staff:{rate:st.rate,foodHygiene:st.foodHygiene,allergen:st.allergen}}:undefined;
  const name=el("input",{type:"text",maxlength:"60",value:d.name});
  const role=el("select",null,Object.keys(ROLES).map(r=>el("option",{value:r,text:r,selected:d.role===r})));
  const pin=el("input",{type:"password",inputmode:"numeric",maxlength:"12",autocomplete:"new-password",placeholder:m&&m.pinHash?"Leave blank to keep the current PIN":""}), pinSay=el("p",{class:"small"}), pinRule=()=>{ pinSay.textContent=(!ROLES[role.value]?"Leave this blank and introduce them to HQ, and they pick their own. Or type 4 numbers or more.":"Leave this blank and introduce them to HQ, and they pick their own. A "+role.value.toLowerCase()+"’s PIN is 6 numbers or more, and they can’t sign in without one.")+" Nothing easy to guess, like 123456."; };
  role.addEventListener("change",pinRule); pinRule();
  const under=Who.under(d.under);
  const rate=el("input",{type:"text",inputmode:"decimal",value:st.rate?String(st.rate):""});
  const rateSay=()=>{ const v=rate.value.trim(), x=num(v), was=st.rate||0; if(v&&!(x!==null&&x>=0)) return "The hourly pay you typed is hidden, and it isn’t a number. Show figures to put it right.";
    return (x||0)===was?"Their hourly pay is hidden. Saving leaves it as it is.":x?"The new hourly pay you typed is hidden. Saving will save it.":"Their hourly pay is hidden, and you cleared it. Saving will remove it."; }, rateBox=m?FigPin.cover(rateSay,()=>field("Hourly pay in £",rate)):field("Hourly pay in £",rate);
  const fh=el("input",{type:"date",value:st.foodHygiene||""}), al=el("input",{type:"date",value:st.allergen||""});
  const title=el("input",{type:"text",maxlength:"60",value:d.title||"",placeholder:"Such as Head chef"});
  /* Only for a director, and never for your own sign-in */
  const LOOKS={"":"They can change anything a director can.",asks:"They see everything a director sees and can fill things in, but nothing changes until another director approves it. Pay, PINs, money and daily records stay with you. The home rota and ticking off jobs save straight away.",look:"They see everything a director sees but can’t change any of it. They can still use the home rota if it’s shared with them."};
  const look=el("select",null,[["","Everything"],["asks","Changes wait for approval"],["look","Nothing, view-only"]].map(([v,t])=>el("option",{value:v,text:t,selected:v===(d.look?d.asks?"asks":"look":"")}))), lookSay=el("p",{class:"small muted"}), lookBox=el("div",null,field("What they can change",look),lookSay), lookTell=()=>{ lookSay.textContent=LOOKS[look.value]; }; look.addEventListener("change",lookTell); lookTell(); const lookShow=()=>{ lookBox.hidden=role.value!=="Director"||!!(m&&S.me&&m.id===S.me.id); }; role.addEventListener("change",lookShow); lookShow();
  openDlg(m?"Edit "+m.name:"Add a person",[field("Name",name),field("Role",role),lookBox,field("Where they show on the login page",under),field("Job title (optional)",title),Who.box("PIN",pin),pinSay,el("p",{class:"small muted",text:"Without a PIN, anyone on a café device can open that person’s page and to-do list."}),
    el("p",{class:"small muted",text:"Team see the checks, allergens and stock count. Kitchen assistants have all that plus Prep and Waste. Chefs read the recipes, add orders and records, and choose what’s on the menu. Managers see the same, but can’t change the menu or allergens. They also see everyone’s shifts and run the staff side of HQ. Only directors see sales, costs, wages and profit, unless you allow more under Business, then Set-up."}),
    rateBox,el("div",{class:"two"},field("Food hygiene certificate runs out",fh),field("Allergen training runs out",al))],
   [el("button",{class:"btn",type:"button",text:"Save person",onclick:async()=>{
      if(!name.value.trim()){toast("Type a name."); return;} if(badFig([rate,"hourly pay"])){ if(rateBox.need) rateBox.need(rate); return; }
      if(!await save([{op:"person",id:m&&m.id||undefined,saw:saw,data:{name:name.value.trim(),role:role.value,look:!lookBox.hidden&&look.value!=="",asks:!lookBox.hidden&&look.value==="asks",title:title.value.trim(),under:under.value,newPin:pin.value.trim(),staff:{rate:num(rate.value)||0,foodHygiene:fh.value||"",allergen:al.value||"",notes:st.notes||""}}}])) return;
      closeDlg(); toast("Saved"); if(back) back();
   }}),m&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove "+m.name+"?","They can’t sign in any more, and past records keep the name. Their staff file moves to “People who’ve left” until you delete it.","Remove",()=>delDoc("team",m.id))}),cancelBtn()]);
}
function shiftDlg(wk,m,idx){
  const cur=((((S.rota[wk]||{}).shifts||{})[m.id])||{})[idx]||{};
  const s=el("input",{type:"time",value:cur.s||"08:00"}), e=el("input",{type:"time",value:cur.e||"16:00"});
  const saveShift=async val=>{ if(await save([{op:"set",col:"rota",id:wk,data:{week:wk,shiftSet:{who:m.id,idx:idx,val:val}}}])) closeDlg(); };
  openDlg(m.name+", "+DAYS[idx],[cur.parts&&el("div",{class:"sheet"},cur.parts.map(p=>el("div",{class:"row"},el("div",{class:"grow",text:p.a||"Shift"}),el("span",{class:"num",text:p.s+" to "+p.e})))),cur.parts&&el("p",{class:"small muted",text:"From RotaCloud. Saving a change here puts in one plain shift instead."}),el("div",{class:"two"},field("Starts",s),field("Finishes",e))],
   [el("button",{class:"btn",type:"button",text:"Save shift",onclick:()=>{ if(!s.value||!e.value||e.value<=s.value){toast("The finish time must be after the start."); return;} saveShift({s:s.value,e:e.value}); }}),el("button",{class:"btn ghost",type:"button",text:"Day off",onclick:()=>saveShift(null)}),cancelBtn()]);
}

/* ----- sales dialogs ----- */
function salesDayDlg(){
  const date=el("input",{type:"date",value:today()}), net=el("input",{type:"text",inputmode:"decimal"}), covers=el("input",{type:"text",inputmode:"numeric"});
  openDlg("Add a day’s sales",[field("Day",date),field("Sales in £, before VAT",net),field("Customers served (optional)",covers)],
   [el("button",{class:"btn",type:"button",text:"Save sales",onclick:async()=>{ const n=num(net.value); if(!date.value||n===null){toast("Fill in the day and the sales."); return;} if(badFig([covers,"number of customers"])) return;
      if(await save([{op:"sales",day:date.value,net:n,covers:num(covers.value)||0}])){closeDlg(); toast("Sales saved");} }}),cancelBtn()]);
}
function parseCSV(t){
  const first=t.split(/\r?\n/)[0]||""; const delim=[",",";","\t"].sort((a,b)=>first.split(b).length-first.split(a).length)[0];
  const rows=[]; let r=[],c="",q=false;
  for(let i=0;i<t.length;i++){const ch=t[i];
    if(q){ if(ch==='"'){ if(t[i+1]==='"'){c+='"'; i++;} else q=false; } else c+=ch; }
    else if(ch==='"') q=true; else if(ch===delim){r.push(c); c="";} else if(ch==="\n"){r.push(c); rows.push(r); r=[]; c="";} else if(ch!=="\r") c+=ch; }
  if(c||r.length){r.push(c); rows.push(r);}
  return rows.filter(x=>x.some(y=>y.trim()));
}
function importDlg(){
  const date=el("input",{type:"date",value:today()}), file=el("input",{type:"file",accept:".csv,text/csv,text/plain"});
  const step2=el("div"), sum=el("p",{class:"banner"}); const netOf=(items,vatIn)=>r2(items.reduce((s,a)=>{const r=matchRec(a.n); return s+(vatIn&&vatOn()&&!(r&&r.zeroVat)?a.t/1.2:a.t);},0));
  const total=()=>{ if(!rows||selT.value===""){sum.textContent="No money column chosen, so only the numbers sold will be saved."; return;} const L=rows.slice(1).filter(r=>(r[selN.value]||"").trim()&&!/^total/i.test(r[selN.value])&&num(r[selQ.value])!==null).map(r=>({n:r[selN.value].trim(),t:num(r[selT.value])||0})); sum.textContent="Sales before VAT will be saved as "+money(netOf(L,inc.checked))+". Check it against Lightspeed."; };
  let rows=null,selN,selQ,selT; const inc=el("input",{type:"checkbox",checked:true}), ded=el("input",{type:"checkbox",checked:true});
  file.addEventListener("change",async()=>{
    const f=file.files[0]; if(!f) return; try{rows=parseCSV(await f.text());}catch(e){rows=null;}
    if(!rows||rows.length<2){toast("Couldn’t read that file. Export it as CSV."); return;}
    const hdr=rows[0]; const guess=re=>{const i=hdr.findIndex(h=>re.test(h)); return i<0?"":String(i);};
    const mk=g=>{const s=el("select",null,el("option",{value:"",text:"Not in this file"}),hdr.map((h,i)=>el("option",{value:String(i),text:h||("Column "+(i+1))}))); s.value=g; return s;};
    selN=mk(guess(/product|item|name|description/i)); selQ=mk(guess(/quantity|qty|sold|count|units/i)); selT=mk(guess(/total|revenue|amount|gross|net|sales/i));
    const vatGuess=()=>{ const h=selT.value===""?"":hdr[selT.value]||""; inc.checked=!/\bnet\b|ex\.?( |-)?(vat|tax)|excl/i.test(h); total(); };
    [selN,selQ].forEach(s=>s.addEventListener("change",total)); selT.addEventListener("change",vatGuess); inc.addEventListener("change",total); vatGuess();
    step2.replaceChildren(el("p",{class:"muted",text:"Found "+(rows.length-1)+" lines. Check these three columns are right."}),field("Item name",selN),field("Number sold",selQ),field("Money taken",selT),
      el("label",{class:"c"},inc,"The money column includes VAT"),sum,el("label",{class:"c"},ded,"Take the ingredients used off stock"));
  });
  openDlg("Import sales from Lightspeed",[el("p",{class:"small muted",text:"In Lightspeed Back Office open Reports, then Product Mix Report, pick one day, and press Export. Choose that file here."}),field("Which day is this file for?",date),field("The exported file",file),step2],
   [el("button",{class:"btn",type:"button",text:"Import sales",onclick:async()=>{
      if(!rows||!selN||selN.value===""||selQ.value===""){toast("Choose the file and the name and number columns."); return;}
      if(!date.value){toast("Pick the day."); return;}
      const agg={}; rows.slice(1).forEach(r=>{const n=(r[selN.value]||"").trim(), q=num(r[selQ.value]); if(!n||q===null||/^total/i.test(n)) return; const a=agg[n]=agg[n]||{n:n,q:0,t:0}; a.q+=q; if(selT.value!=="") a.t+=num(r[selT.value])||0;});
      const items=Object.values(agg).map(a=>({n:a.n,q:r2(a.q),t:r2(a.t)})); if(!items.length){toast("No item lines found in that file."); return;}
      const matched=items.filter(it=>matchRec(it.n)).length, op={op:"sales",day:date.value,items:items,deduct:ded.checked}; if(selT.value!=="") op.net=netOf(items,inc.checked);
      if(!await save([op])) return;
      closeDlg(); toast("Imported "+items.length+" items. "+matched+" matched a recipe.");
   }}),cancelBtn()]);
}
/* Past sales from two Lightspeed exports. The files are read here on the device: staff and customer names in them never leave it. */
const salesFrom=()=>S.practice?"2000-01-01":SALES_FROM; /* practice has made-up December sales */
const SALES_NOTE="Sales on HQ start from "+niceDate(SALES_FROM)+".";
function pastSalesDlg(){
  const rec=el("input",{type:"file",accept:".csv"}), lin=el("input",{type:"file",accept:".csv"}), out=el("div"), btn=el("button",{class:"btn",type:"button",text:"Save these days",disabled:true}); let days=null;
  const read=async()=>{ days=null; btn.disabled=true; if(!rec.files[0]||!lin.files[0]) return; out.replaceChildren(el("p",{class:"muted",text:"Reading the files…"}));
    try{ const r=LightspeedSales.read(await rec.files[0].text(),await lin.files[0].text(),today()); if(!r.days.length) throw {message:"There are no finished trading days in those files."};
      const early=r.days.filter(d=>d.day<salesFrom()).length; days=r.days.filter(d=>d.day>=salesFrom()); if(!days.length){ days=null; throw {message:SALES_NOTE+" Those files only have days before that."}; } const sum=k=>days.reduce((t,d)=>t+Math.round(d[k]*100),0)/100, again=days.filter(d=>S.sales[d.day]).length;
      out.replaceChildren(el("p",{class:"banner",text:days.length+" days, "+shortDate(days[0].day)+" to "+shortDate(days[days.length-1].day)+". "+money(sum("gross"))+" with VAT, "+money(sum("net"))+" before VAT. Check this against Lightspeed before you save."}),
        early?el("p",{class:"banner",text:SALES_NOTE+" The "+early+" earlier day"+(early>1?"s":"")+" in these files will be left out."}):"",...r.warnings.map(t=>el("p",{class:"banner",text:t})),again?el("p",{class:"banner",text:again+" of these days are already in HQ and will be replaced."}):"",
        el("div",{class:"sheet"},days.map(d=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:shortDate(d.day)}),el("div",{class:"small muted",text:d.items.length+" items · "+d.bills+" bills · "+money(d.gross)+" with VAT"})),el("span",{class:"num",text:money(d.net)}))))); btn.disabled=false; }
    catch(e){ out.replaceChildren(el("p",{class:"banner",text:e&&e.message||"Those files can’t be read."})); } };
  [rec,lin].forEach(i=>i.addEventListener("change",read));
  btn.addEventListener("click",async()=>{ if(!days) return; const L=days; days=null; let n=0; for(let i=0;i<L.length;i+=15){ if(!await save([{op:"salesImport",days:L.slice(i,i+15)}])){ if(n) toast(n+" days saved, then it stopped. Try the same files again."); btn.disabled=false; days=L; return; } n+=L.slice(i,i+15).length; } closeDlg(); toast(n+" days of sales saved"); });
  openDlg("Bring in past sales",[el("p",{class:"muted",text:"Choose the two files from Lightspeed for the same dates. Stock isn’t changed."}),field("Receipts file",rec),field("Transactions file",lin),el("p",{class:"dropbox",text:"If a button doesn’t open anything, drag both files here from your Downloads folder and let go."}),out],[btn,cancelBtn()]);
  /* Dropping files works even where the browser won’t open its file window. */
  const box=$("dlg").querySelector(".dlg"), hot=on=>box.classList.toggle("dropping",on);
  box.addEventListener("dragover",e=>{ e.preventDefault(); hot(true); }); box.addEventListener("dragleave",e=>{ if(!box.contains(e.relatedTarget)) hot(false); });
  box.addEventListener("drop",async e=>{ e.preventDefault(); hot(false); const put=(i,f)=>{ const d=new DataTransfer(); d.items.add(f); i.files=d.files; };
    for(const f of [...e.dataTransfer.files]){ const head=(await f.slice(0,2000).text()).split("\n")[0]; if(/FinalPrice/.test(head)) put(lin,f); else if(/Covers/.test(head)) put(rec,f); else { toast("“"+f.name+"” isn’t one of the two sales files."); return; } } read(); });
}
async function salesDetailDlg(key,got){
  const s=S.sales[key]||{}, items=(got||s.items||[]).slice().sort((a,b)=>b.q-a.q);
  if(!got&&s.trimmed){ openDlg(niceDate(key),el("p",{class:"muted",text:"Getting what sold that day…"}),[cancelBtn()]); const r=await Hub.ask({do:"sold",day:key}); if(!$("dlg").open||$("dlg").querySelector("h2").textContent!==niceDate(key)) return; if(r) return salesDetailDlg(key,r.items); }
  openDlg(longDate(key)+" "+key.slice(0,4),[el("p",{text:"Sales before VAT: "+money(s.net)+(s.gross!=null?". With VAT: "+money(s.gross)+".":"")}),
    items.length?el("div",{class:"sheet"},items.map(it=>{const r=matchRec(it.n); return el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:it.n}),el("div",{class:"small muted",text:it.q+" sold"})),!r&&el("span",{class:"tag warn",text:"No recipe"}),el("span",{class:"num",text:money(it.t)}));}))
      :el("p",{class:"muted",text:s.trimmed?"The "+s.trimmed+" items sold that day couldn’t be loaded. Close this and try again.":"Only the day’s total was entered. Import the Lightspeed file to see each item."})],
   [el("button",{class:"btn",type:"button",text:"Close",onclick:closeDlg}),el("button",{class:"btn ghost",type:"button",text:"Hide figures",onclick:()=>{closeDlg(); FigPin.hide();}}),el("button",{class:"btn quiet",type:"button",text:"Delete this day",onclick:()=>confirmDlg("Delete sales for "+shortDate(key)+"?","Any stock these sales took off goes back on.","Delete",()=>delDoc("sales",key))})]);
}

/* ---------- views: kitchen ---------- */
function thumb(){return el("img",{class:"art",src:"thumb.png",alt:"Thumbs up",width:"360",height:"202"});}
function egg(p){
  const y=124-118*Math.max(0,Math.min(1,p));
  const w=el("div"); w.innerHTML='<svg viewBox="0 0 100 130" role="img" aria-label="'+Math.round(p*100)+' per cent of today’s checks done"><defs><clipPath id="eg"><path d="M50 6C76 6 92 52 92 80c0 28-19 44-42 44S8 108 8 80C8 52 24 6 50 6Z"/></clipPath></defs><g clip-path="url(#eg)"><rect width="100" height="130" fill="var(--surface)"/><rect y="'+y.toFixed(1)+'" width="100" height="130" fill="var(--shell)"/><g fill="var(--ink)" opacity=".55"><circle cx="34" cy="52" r="2.2"/><circle cx="61" cy="38" r="1.6"/><circle cx="70" cy="70" r="2.6"/><circle cx="40" cy="88" r="1.8"/><circle cx="56" cy="104" r="2.2"/><circle cx="24" cy="76" r="1.5"/><circle cx="76" cy="96" r="1.6"/></g></g><path d="M50 6C76 6 92 52 92 80c0 28-19 44-42 44S8 108 8 80C8 52 24 6 50 6Z" fill="none" stroke="var(--teal)" stroke-width="2"/></svg>';
  return w.firstChild;
}
async function clockToggle(){ if(!needWho(clockToggle)) return; const w=who(), on=clockedIn(w.id); if(await logEntry("k_"+w.id+"_"+Date.now(),{kind:"clock",dir:on?"out":"in",label:on?"Clocked out":"Clocked in"})) toast(w.name+(on?" clocked out":" clocked in")); }
function viewPrep(){
  const ents={}; entriesOf(today()).forEach(e=>{ if(e.kind==="prep") ents[e.key]=e; });
  const list=S.recipes.filter(r=>r.prepPar>0);
  if(!list.length) return [];
  const out=[el("h3",{text:"Keep ready each day"})];
  const left=list.filter(r=>{const e=ents["pr_"+r.id]; return !e||!e.done;}).length;
  out.push(el("p",{class:"muted",text:left?left+" still to sort.":"Everything is prepped."}),el("div",{class:"sheet"},list.map(r=>{
    const e=ents["pr_"+r.id], avg=avgSold(r);
    return el("div",{class:"row"+(e&&e.done?" done":"")},
      el("button",{class:"tick",type:"button","aria-label":e&&e.done?"Mark "+r.name+" not done":"Mark "+r.name+" done",text:e&&e.done?"✓":"",style:"background:none;cursor:pointer",onclick:()=>prepDone(r,e)}),
      el("button",{class:"grow",type:"button",style:"background:none;border:0;text-align:left;padding:0;min-height:2.6rem",onclick:()=>prepDlg(r)},
        el("div",{class:"label",text:r.name}),el("div",{class:"small muted",text:"Keep "+r.prepPar+" ready"+(avg!=null?" · sells about "+Math.round(avg)+" a day":"")+(e?" · "+e.have+" counted by "+(e.by||"someone"):"")})),
      el("span",{class:"num",text:e?(e.done?"Done":"Make "+e.make):"Count"}));
  })));
  return out;
}
function prepDone(r,e){ if(!needWho(()=>prepDone(r,e))) return; logEntry("pr_"+r.id,{kind:"prep",label:r.name,have:e?e.have:0,make:e?e.make:r.prepPar,done:!(e&&e.done)}); }
function allergenItems(){
  const out=S.dishes.map(d=>{ const full=allAnswered(d)&&!d.unsure; return {src:"dish",id:d.id,raw:d,name:d.name,section:d.section,contains:d.contains||[],may:d.may||[],notes:d.notes,ready:full,todo:full?[]:["its own label"],waits:[Alg.waitFor("dishes",d.id)].filter(Boolean),checked:full&&!!d.checkedAt,checkedBy:d.checkedBy,checkedAt:d.checkedAt}; });
  S.recipes.forEach(r=>{ if(!onMenu(r)) return; const c=recipeCalc(r), sig=algSig(c), ready=algReady(c);
    out.push({src:"recipe",id:r.id,raw:r,name:r.menuName||r.name,section:r.section,contains:[...c.contains],may:[...c.may],notes:r.allergenNote||"",sig:sig,ready:ready,todo:uncheckedNames(c),waits:Alg.waitsIn(r),checked:ready&&!!r.checkedAt&&r.checkedSig===sig,checkedBy:r.checkedBy,checkedAt:r.checkedAt}); });
  return out;
}
const viewAllergens=()=>Alg.view();
/* The list the café keeps in NCASS, copied as it stood. It has not been checked against labels, so nothing on it is ever shown as safe. */
const ncassList=()=>Object.keys(S.ncass).map(id=>Object.assign({id:id,contains:[],doubt:[]},S.ncass[id]));
function ncassPart(){
  const L=ncassList(); if(!L.length) return []; const av=[...S.avoid], rank=d=>av.some(k=>d.contains.includes(k))?2:av.some(k=>d.doubt.includes(k))?1:0;
  L.sort((a,b)=>rank(b)-rank(a)||a.name.localeCompare(b.name));
  return [el("h2",{text:"Your NCASS allergen list"}),el("p",{class:"banner",text:(L[0].signed||"Copied from NCASS")+". It hasn’t been checked against the labels here, so read the packaging before you answer a customer."}),
    el("div",{class:"sheet"},L.map(d=>{ const r=rank(d); return el("div",{class:"row",style:"flex-wrap:wrap"},el("div",{class:"grow"},el("div",{text:d.name}),
      el("div",{class:"small muted",text:d.contains.length?"NCASS lists "+d.contains.map(k=>aName(k)+(k==="gluten"&&d.detail?" ("+d.detail+")":"")).join(", "):"NCASS lists none of the 14"}),d.notes&&el("div",{class:"small",text:"Note: "+d.notes}),d.query&&el("div",{class:"small",text:"Check this: "+d.query})),
      d.query&&el("span",{class:"tag warn",text:"May be wrong"}),av.length?el("span",{class:"tag "+(r===2?"fail":"warn"),text:r===2?"Contains "+av.filter(k=>d.contains.includes(k)).map(aName).join(", "):"Not listed. Read the labels"}):null); }))];
}

/* ---------- views: stock ---------- */
function bySupplier(list){const g={}; list.forEach(i=>{(g[i.supplier||"No supplier set"]=g[i.supplier||"No supplier set"]||[]).push(i);}); return Object.keys(g).sort().map(k=>[k,g[k]]);}
function viewCount(){
  const out=[]; const counted=S.ingredients.filter(i=>i.par>0);
  let value=0; S.ingredients.forEach(i=>{value+=((S.stock[i.id]||{}).qty||0)*ingCost(i);});
  out.push(el("h2",{text:"Stock count"}));
  if(!counted.length){ out.push(el("div",{class:"sheet"},el("div",{class:"empty",text:"No stock items yet. A manager adds ingredients under Menu and gives each one a “top up to” level."}))); return out; }
  if(costs()) out.push(el("p",{class:"muted",text:"Stock on the shelves is worth about "+money(value)+" at cost."}));
  bySupplier(counted).forEach(([sup,items])=>{
    out.push(el("h3",{text:sup,style:"margin:1.2rem 0 .4rem"}),el("div",{class:"sheet"},items.map(i=>{ const s=S.stock[i.id], q=s?s.qty:null, low=q!=null&&q<i.par;
      return el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:i.name}),el("div",{class:"small muted",text:s?"Counted "+new Date(s.at).toLocaleDateString("en-GB",{day:"numeric",month:"short"})+(s.by?" by "+s.by:""):"Never counted"})),
        q==null?el("span",{class:"tag plain",text:"Not counted"}):low?el("span",{class:"tag warn",text:"Low"}):null,
        el("span",{class:"num",text:q==null?"–":bigQty(i,q)}),
        el("button",{class:"btn",type:"button",text:"Count",onclick:()=>countDlg(i,false)}),el("button",{class:"btn ghost",type:"button",text:"Delivery",onclick:()=>countDlg(i,true)})); })));
  });
  return out;
}
function orderLines(){
  const out=[]; S.ingredients.forEach(i=>{ if(!(i.par>0)||!(i.packQty>0)) return; const s=S.stock[i.id]; if(!s||s.qty>=i.par) return; const packs=Math.ceil((i.par-s.qty)/i.packQty); out.push({i,packs,cost:packs*(i.packCost||0)}); });
  return out;
}
function viewOrders(){
  const lines=orderLines(); const out=[el("h2",{text:"What to order"})];
  if(!lines.length){ out.push(el("div",{class:"sheet"},Art.row("art-mug","Nothing is below its top-up level. The list builds itself from the latest stock count."))); return out; }
  out.push(el("p",{class:"muted",text:"Built from the latest count."+(costs()?" About "+money(lines.reduce((s,l)=>s+l.cost,0))+" before VAT in total.":"")}));
  const g={}; lines.forEach(l=>{(g[l.i.supplier||"No supplier set"]=g[l.i.supplier||"No supplier set"]||[]).push(l);});
  Object.keys(g).sort().forEach(sup=>{
    const text="Order for The Bird’s Nest\n"+g[sup].map(l=>l.packs+" x "+l.i.name+" ("+(bigQty(l.i,l.i.packQty).trim()||l.i.packQty+" each")+" pack)").join("\n");
    const ta=el("textarea",{readonly:true,"aria-label":"Order for "+sup,rows:String(Math.min(12,g[sup].length*2+1))}); ta.value=text;
    out.push(el("h3",{text:sup+(costs()?" · "+money(g[sup].reduce((s,l)=>s+l.cost,0)):""),style:"margin:1.2rem 0 .4rem"}),ta,
      el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Copy order",onclick:()=>copyText(text,"Order copied")})));
  });
  return out;
}
function viewWaste(){
  const out=[el("h2",{text:"Waste"}),el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Log waste",onclick:wasteDlg})) ];
  let week=0; const rows=[];
  for(let i=0;i<7;i++){ const k=dayKey(daysAgo(i)); entriesOf(k).forEach(e=>{ if(e.kind==="waste"){week+=e.cost||0; rows.push([k,e]);} }); }
  out.push(costs()?el("p",{class:"muted",text:"Last 7 days: "+money(week)+" wasted at cost."}):null);
  out.push(el("div",{class:"sheet"},rows.length?rows.map(([k,e])=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:e.label+(e.qty?", "+e.qty:"")}),el("div",{class:"small muted",text:e.reason+" · "+shortDate(k)+" · "+(e.by||"someone")})),costs()&&el("span",{class:"num",text:money(e.cost)})))
    :el("div",{class:"empty",text:"No waste logged this week. Log anything binned so the numbers show where money goes."})));
  return out;
}

/* ---------- views: costing ---------- */
const matchQ=t=>!S.q.trim()||String(t||"").toLowerCase().includes(S.q.trim().toLowerCase());
const searchBox=(ph,fill)=>el("input",{type:"text",value:S.q,placeholder:ph,"aria-label":ph,autocomplete:"off",oninput:e=>{S.q=e.target.value; fill();}});
function pickChips(opts){ return el("div",{class:"chips"},opts.map(([v,t])=>el("button",{class:"chip pick",type:"button","aria-pressed":String(S.cat===v),text:t,onclick:()=>{S.cat=v; render();}}))); }
const catOpts=(list,key)=>[["","All"],...[...new Set(list.map(key).filter(Boolean))].sort(Sections.by).map(c=>[c,Sections.word(c)])];
const emptyRow=t=>el("div",{class:"empty",text:t});
const inState=r=>!S.ms||menuState(r)===S.ms;
const stateSel=fill=>{ const s=el("select",{"aria-label":"Which dishes"},[["","All dishes"],["on","On the menu"],["dev","Drafts"],["off","Not on the menu"]].filter(x=>x[0]!=="dev"||S.me.prices).map(([v,t])=>el("option",{value:v,text:t,selected:(S.ms||"")===v}))); s.addEventListener("change",()=>{ S.ms=s.value; fill(); }); return s; };
/* Every ingredient that ends up in something on the menu, through any sub-recipes */
function menuIngs(){ const out=new Set(); S.recipes.filter(onMenu).forEach(r=>recipeCalc(r).ids.forEach(id=>out.add(id))); return out; }
async function menuSwitch(r,on,sec){ if(!needWho(()=>menuSwitch(r,on,sec))) return; if(on&&!r.section&&!sec&&mayBuild()) return Sections.ask(r,s=>menuSwitch(r,on,s)); if(await save([{op:"merge",col:"recipes",id:r.id,v:r.v||0,data:Object.assign({onMenu:on},on&&menuState(r)==="dev"&&{status:""},sec&&{section:sec})}])) PrepMenu.switched(r.id,on)||toast(r.name+(on?" is on the menu":" is off the menu")); }
/* Straight to “Put a dish on”, showing that part of the menu if it has any dishes waiting */
function goPutOn(sec){ go("menu","onmenu",S.recipes.some(r=>r.type==="dish"&&!onMenu(r)&&Sections.top(r.section)===sec)?"put:"+sec:"put"); const h=$("putOn"); if(h) h.scrollIntoView(); }
/* What customers are being offered now. Nothing gets here by itself. */
function viewOnMenu(){
  const ed=sees("onmenu",2), pk=ed&&sees("ingredients",2), openR=r=>sees("recipes")?recipeDlg(r):null; /* ed: may change it. pk: may answer for a packet */
  const at=Sections.at(); if(at.sort&&mayBuild()) return Sections.sortPage(); if(at.put!=null&&ed) return viewPutOn(at.put);
  const items=allergenItems().sort((a,b)=>Sections.by(a.section,b.section)||a.name.localeCompare(b.name)), un=items.filter(d=>!d.checked), todo=[...new Set(un.filter(d=>d.src==="recipe").flatMap(d=>[...recipeCalc(d.raw).unchecked]))].filter(ingById);
  const rows=(title,L,t)=>section(title,L.length,L.map(row),t===Sections.REST?"Nothing here. Every dish is in a section.":"Nothing here yet.",ed&&t!=="Cakes"&&t!==Sections.REST&&btnTo("Put a "+t.toLowerCase()+" dish on",()=>goPutOn(t)));
  if(at.part) return Sections.partPage(at.part,items,rows,ed);
  const out=[el("h2",{text:"On the menu"})];
  if(items.length) out.push(un.length?el("p",{class:"banner"},un.length+" of "+items.length+" still "+(un.length===1?"needs its":"need their")+" allergens checking before customers can have the menu or the allergen sheet."+(todo.length?" That’s "+todo.length+" packet"+(todo.length===1?"":"s")+" to read. ":" "),todo.length&&pk?btnTo("Check the next packet",()=>ingDlg(ingById(todo[0]),todo.slice(1)),true):null):el("p",{class:"banner good",text:"Every dish on the menu has been checked against the packets."}));
  function row(d){ const r=d.src==="recipe"?d.raw:null, need=r?[...recipeCalc(r).unchecked].filter(ingById):[];
    return el("div",{class:"row wrap"},el(r?sees("recipes")?"button":"div":ed?"button":"div",{class:"grow plain",type:"button",onclick:()=>r?openR(r):ed&&dishDlg(d.raw)},el("span",{class:"label",text:d.name}),el("div",{class:"small muted",text:[r&&r.menuName&&r.menuName!==r.name&&"from “"+r.name+"”",costs()&&r&&(r.price>0?money(r.price):"no price yet"),!r&&"bought in",!Sections.find(d.section)&&d.section].filter(Boolean).join(" · ")})),
      el("span",{class:"tag "+(d.checked?"ok":"warn"),text:d.checked?"Allergens checked":"Not checked"}),
      !d.checked&&(d.waits.length?btnTo("Waiting for sign-off",()=>Alg.open(d)):d.ready?(Alg.maySign(d)?el("button",{class:"btn",type:"button",text:"Mark as checked",onclick:()=>checkedDlg(d)}):null):!ed?null:need.length?pk&&btnTo("Check "+need.length+" packet"+(need.length===1?"":"s"),()=>ingDlg(ingById(need[0]),need.slice(1))):r&&!sees("recipes")?null:btnTo("Open it",()=>r?recipeDlg(r):dishDlg(d.raw))),
      ed&&r&&el("button",{class:"btn quiet",type:"button","aria-label":"Take "+d.name+" off the menu",text:"Take off",onclick:()=>menuSwitch(r,false)})); }
  out.push(el("h3",{class:"menuh",text:items.length?"On the menu now: "+items.length:"Nothing is on the menu yet"}),Sections.squares(items,ed),el("p",{class:"muted",text:"Only what’s switched on here shows on the Allergens page, the allergen sheet and the printed menu. Everything else stays in Recipes for you to work on."}),items.length>0&&el("div",{class:"bar"},DishChecks.button("menu"),btnTo("Allergen sheet",matrixDlg),costs()&&btnTo("Print the menu",menuDlg))); if(!ed) return out.filter(Boolean);
  const N=ncassPart(); if(N.length) out.push(el("details",{class:"more","data-k":"ncass"},el("summary",{text:"The old allergen list from NCASS, to look back at"}),N.slice(1))); return out.filter(Boolean);
}
/* Every dish that isn't on the menu. sec: Breakfast, Lunch or Cakes, or "" for all of them. One with no section shows under each, so it can always be found. */
function viewPutOn(sec){
  const openR=r=>sees("recipes")?recipeDlg(r):null, rest=S.recipes.filter(r=>r.type==="dish"&&!onMenu(r));
  const list=el("div",{class:"sheet"}), fill=()=>{ if(Arch.on()){ const A=Arch.list("dish").filter(r=>matchQ(r.name)); list.replaceChildren(...(A.length?A.map(Arch.row):[emptyRow("Nothing here.")])); return; } const all=rest.filter(r=>(!sec||Sections.top(r.section)===sec||!r.section)&&matchQ(r.name)).sort((a,b)=>a.name.localeCompare(b.name)), L=all.slice(0,S.q?200:20);
    list.replaceChildren(...(L.length?L.map(r=>el("div",{class:"row"},el(sees("recipes")?"button":"div",{class:"grow plain",type:"button",onclick:()=>openR(r)},el("span",{text:r.name}),el("div",{class:"small muted",text:[r.section?Sections.word(r.section):"no section yet",menuState(r)==="dev"&&"draft",algReady(recipeCalc(r))?"packets checked":"packets to check"].filter(Boolean).join(" · ")})),el("button",{class:"btn ghost",type:"button","aria-label":"Put "+r.name+" on the menu",text:"Put on",onclick:()=>menuSwitch(r,true)}))):[emptyRow(rest.length?"Nothing matches.":"Every dish is on the menu.")]),...(all.length>L.length?[emptyRow((all.length-L.length)+" more. Type part of the name above to find one.")]:[])); };
  fill(); const tops=[...Sections.TOPS,Sections.REST].filter(t=>t===sec||rest.some(r=>Sections.top(r.section)===t)); if(S.cat==="put:") S.cat="put";
  return [Sections.back(),el("h2",{id:"putOn",text:"Put a dish on"}),el("div",{class:"bar"},searchBox("Search recipes",fill),(lvl()>=1)&&btnTo("Add a bought-in item",()=>dishDlg(null))),pickChips([["put","All"],...tops.map(t=>["put:"+t,t]),Arch.chip("dish")]),list];
}
function checkedDlg(d){ openDlg(d.name,[el("p",null,el("b",{text:"Contains: "}),d.contains.map(aName).join(", ")||"none of the 14"),el("p",null,el("b",{text:"May contain: "}),d.may.map(aName).join(", ")||"none of the 14"),el("p",{class:"muted",text:"Every packet in this dish has been read. If the recipe is right too, mark it as checked."})],[btnTo("Mark as checked",async()=>{ if(await save([{op:"checkDish",src:d.src,id:d.id,sig:d.sig}])){ closeDlg(); toast("Marked as checked"); } },true),cancelBtn()]); }
/* A menu to hand to customers, with the allergens under each dish. Until every dish is checked it says so in place of the allergens. */
function menuDlg(){
  const items=allergenItems(), un=items.filter(d=>!d.checked).length, secs=[...new Set(items.map(d=>d.section||""))].sort(Sections.by), np=items.filter(d=>d.src==="recipe"&&!(d.raw.price>0)).length;
  openDlg(un?"Menu, draft only":"Menu",[un?el("p",{class:"banner",text:"DRAFT, NOT FOR CUSTOMERS. "+un+" of "+items.length+" dishes have allergens that haven’t been checked."}):null,np?el("p",{class:"banner noprint",text:np+(np===1?" dish has":" dishes have")+" no price yet."}):null,
    el("div",{class:"menup"},el("img",{src:"logo-stack.png",alt:"The Bird’s Nest Café"}),secs.map(s=>el("section",null,s?el("h3",{text:s}):null,items.filter(d=>(d.section||"")===s).sort((a,b)=>a.name.localeCompare(b.name)).map(d=>el("div",{class:"mi"},el("div",{class:"mn"},el("b",{text:d.name}),d.src==="recipe"&&d.raw.price>0?el("b",{text:money(d.raw.price)}):null),el("div",{class:"small",text:d.checked?[d.contains.length?"Contains "+d.contains.map(aName).join(", ").toLowerCase():"None of the 14 allergens in the ingredients",d.may.length&&"may contain "+d.may.map(aName).join(", ").toLowerCase()].filter(Boolean).join(". "):"ALLERGENS NOT CHECKED"}))))),
      el("p",{class:"small",text:"Allergies or intolerances? Please tell us before you order, every time. Everything is made in one kitchen, so we can’t promise any dish is completely free of an allergen."}),el("p",{class:"small",text:"Made "+longDate(today())+"."}))],
   [el("button",{class:"btn",type:"button",text:un?"Print the draft":"Print for customers",onclick:()=>Paper.print()}),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})],true);
}
function viewMenuGP(){
  const all=S.recipes.filter(r=>r.type==="dish"), out=[el("h2",{text:"Menu profit"})], live=all.some(onMenu);
  if(!all.length){ out.push(el("div",{class:"sheet"},emptyRow("No recipes yet. Add ingredients, then build each dish under Recipes."))); return out; }
  if(S.ms==null&&live) S.ms="on"; const rows=all.map(r=>({r,cw:costW(r),gp:gpOf(r),tgt:tgtOf(r),rec:recPrice(r),miss:gapIn(recipeCalc(r))}));
  const priced=rows.filter(x=>x.gp!=null&&(!live||onMenu(x.r))), hit=priced.filter(x=>x.gp>=x.tgt).length, avg=priced.reduce((s,x)=>s+x.gp,0)/(priced.length||1);
  out.push(el("p",{class:"muted",text:hit+" of "+priced.length+(live?" dishes on the menu":" recipes")+" hit their profit target. Average gross profit is "+pct(avg)+". Costs include the wastage allowance."}));
  const list=el("div",{class:"sheet"});
  const sort=el("select",{"aria-label":"Sort by"},[["gap","Furthest below target first"],["gp","Lowest profit first"],["name","A to Z"]].map(([v,t])=>el("option",{value:v,text:t,selected:S.sort===v})));
  const fill=()=>{
    const L=rows.filter(x=>(!S.cat||x.r.section===S.cat)&&inState(x.r)&&matchQ(x.r.name));
    L.sort(S.sort==="name"?(a,b)=>a.r.name.localeCompare(b.r.name):S.sort==="gp"?(a,b)=>(a.gp==null?9:a.gp)-(b.gp==null?9:b.gp):(a,b)=>((a.gp==null?9:a.gp)-a.tgt)-((b.gp==null?9:b.gp)-b.tgt));
    list.replaceChildren(...(L.length?L.map(x=>{ const diff=(x.r.price||0)-x.rec;
      return el("button",{class:"row",type:"button",style:"flex-wrap:wrap",onclick:()=>recipeDlg(x.r)},
        el("span",{class:"grow"},el("span",{text:x.r.name}),el("div",{class:"small muted",text:(x.r.section?x.r.section+" · ":"")+"costs "+money(x.cw)+" · sells at "+money(x.r.price)})),
        onMenu(x.r)&&el("span",{class:"tag ok",text:"On the menu"}),x.miss?el("span",{class:"tag warn",text:"Check costing"}):null,gpTag(x.gp,x.r),
        el("span",{class:"right"},el("span",{class:"num",text:x.gp==null?"–":(diff>=0?"+":"−")+money(Math.abs(diff))}),el("div",{class:"small muted",text:money(x.rec)+" hits "+pct(x.tgt)}))); })
      :[emptyRow("Nothing matches.")]));
  };
  sort.addEventListener("change",()=>{S.sort=sort.value; fill();});
  out.push(el("div",{class:"bar"},searchBox("Search dishes",fill),stateSel(fill),sort),pickChips(catOpts(all,r=>r.section)),el("p",{class:"small muted",text:"The figure on the right is your menu price minus the price needed to hit the target."}),list);
  fill(); return out;
}
function recipeList(type,emptyText){
  const all=S.recipes.filter(r=>r.type===type), list=el("div",{class:"sheet"});
  const usedIn={}; if(type==="prep") S.recipes.forEach(r=>(r.lines||[]).forEach(l=>{ if(l.k==="r") usedIn[l.id]=(usedIn[l.id]||0)+1; }));
  const fill=()=>{ const L=all.filter(r=>(!S.cat||r.section===S.cat)&&(type!=="dish"||inState(r))&&matchQ(r.name));
    list.replaceChildren(...(L.length?L.map(r=>{ const c=recipeCalc(r), pc=c.cost/(r.portions||1);
      return el("button",{class:"row",type:"button",onclick:()=>recipeDlg(r)},el("span",{class:"grow"},el("span",{text:r.name}),
        el("div",{class:"small muted",text:(r.section?r.section+" · ":"")+(type==="dish"?(costs()?"costs "+money(costW(r))+" with wastage"+(r.price?" · sells at "+money(r.price):""):(r.lines||[]).length+" ingredient"+((r.lines||[]).length===1?"":"s")+(r.method?"":" · no method yet"))
          :"makes "+(r.portions||1)+(r.yieldUnit==="each"?"":" "+(r.yieldUnit||"portion")+((r.yieldUnit||"portion")==="portion"&&r.portions>1?"s":""))+" · used in "+(usedIn[r.id]||0)+" recipe"+(usedIn[r.id]===1?"":"s"))})),
        type==="dish"&&menuState(r)!=="off"&&el("span",{class:"tag "+(onMenu(r)?"ok":"plain"),text:MENU_WORD[menuState(r)]}),!costs()?null:gapIn(c)?el("span",{class:"tag warn",text:"Check costing"}):null,!costs()?null:type==="dish"?gpTag(gpOf(r),r):el("span",{class:"num",text:!(pc>0)?"No cost yet":(pc<0.1?"£"+pc.toFixed(4):money(pc))+perWord(r.yieldUnit)})); })
      :[emptyRow(all.length?"Nothing matches.":emptyText)])); };
  fill(); return {all,list,fill};
}
function viewRecipes(){
  const chips=()=>pickChips([...catOpts(S.recipes.filter(r=>r.type==="dish"),r=>r.section),Arch.chip("dish")]); if(Arch.on()) return Arch.page("dish",find=>[el("h2",{text:"Recipes"}),el("div",{class:"bar"},find),chips()]);
  const v=recipeList("dish","No recipes yet. Add your ingredients first, then build each dish.");
  return [el("h2",{text:"Recipes"}),Tweak.card(),el("div",{class:"bar"},searchBox("Search recipes",v.fill),stateSel(v.fill),mayBuild()&&el("button",{class:"btn",type:"button",text:"Add a recipe",onclick:()=>recipeDlg(null,"dish")}),mayBuild()&&Sheets.button(),Arch.can()&&btnTo("Archive several",Arch.several)),chips(),el("p",{class:"small muted",text:v.all.length+" recipes. This is where dishes get worked on. Ideas and practice versions can stay here, and old ones can go in “Archived”: customers only see what’s switched on under On the menu."}),v.list];
}
function viewSubs(){
  const chips=()=>pickChips([...catOpts(S.recipes.filter(r=>r.type==="prep"),r=>r.section),Arch.chip("prep")]); if(Arch.on()) return Arch.page("prep",find=>[el("h2",{text:"Sub-recipes"}),el("div",{class:"bar"},find),chips()]);
  const v=recipeList("prep","No sub-recipes yet. Use these for sauces, cooked meats, dressings and other batch prep.");
  return [el("h2",{text:"Sub-recipes"}),el("div",{class:"bar"},searchBox("Search sub-recipes",v.fill),mayBuild()&&el("button",{class:"btn",type:"button",text:"Add a sub-recipe",onclick:()=>recipeDlg(null,"prep")})),chips(),el("p",{class:"small muted",text:v.all.length+" sub-recipes. Change one here and every dish that uses it updates."}),v.list];
}
function viewIngredients(){
  const out=[el("h2",{text:costs()?"Ingredients and prices":"Ingredients"})], um=usageMap(), list=el("div",{class:"sheet"}), foot=el("p",{class:"small muted"});
  if(!S.ingredients.length){ out.push(el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Add an ingredient",onclick:()=>ingDlg(null)})),el("div",{class:"sheet"},emptyRow("No ingredients yet. Add each thing you buy with its pack size, price and allergens from the label."))); return out; }
  const noAlg=i=>!labelChecked(i);
  const sups=[...new Set(S.ingredients.map(i=>i.supplier).filter(Boolean))].sort();
  const supSel=el("select",{"aria-label":"Supplier"},el("option",{value:"",text:"All suppliers"}),sups.map(s=>el("option",{value:s,text:s,selected:S.sup===s})));
  const fill=()=>{
    const L=S.ingredients.filter(i=>(!S.sup||i.supplier===S.sup)&&(S.cat===""||(S.cat==="used"&&um.has(i.id))||(S.cat==="review"&&i.review)||(S.cat==="noprice"&&i.review&&!(i.packCost>0))||(S.cat==="noalg"&&um.has(i.id)&&noAlg(i)))&&matchQ(i.name+" "+(i.desc||"")+" "+(i.sku||"")));
    list.replaceChildren(...(L.length?L.slice(0,80).map(i=>{ const b=BASE[i.base]||BASE.each, n=(um.get(i.id)||[]).length;
      return el("button",{class:"row",type:"button",onclick:()=>ingDlg(i,S.cat==="noalg"?L.slice(L.indexOf(i)+1).map(x=>x.id):null)},el("span",{class:"grow"},el("span",{text:i.name}),
        el("div",{class:"small muted",text:[i.supplier,i.pack,costs()&&money(i.packCost)+" a pack",n?"in "+n+" dish"+(n>1?"es":""):"",(i.contains||[]).length?"contains "+i.contains.map(aName).join(", "):""].filter(Boolean).join(" · ")})),
        um.has(i.id)&&noAlg(i)&&el("span",{class:"tag plain",text:"Label not checked"}),i.review&&el("span",{class:"tag warn",text:"Review"}),i.use===false&&el("span",{class:"tag plain",text:"Not used"}),
        !costs()?null:i.packQty>0&&i.packCost>0?el("span",{class:"num",text:money(ingCost(i)*b.f)+(b.big==="each"?" each":" per "+b.big)}):el("span",{class:"tag warn",text:"No price"})); })
      :[emptyRow("Nothing matches.")]));
    foot.textContent=L.length>80?"Showing the first 80 of "+L.length+". Search to narrow it down.":L.length+" of "+S.ingredients.length+" ingredients.";
  };
  supSel.addEventListener("change",()=>{S.sup=supSel.value; fill();});
  if(S.cat==="") out.push(Moves.card());
  out.push(el("div",{class:"bar"},searchBox("Search by name or supplier code",fill),supSel,sees("ingredients",2)&&el("button",{class:"btn",type:"button",text:"Add an ingredient",onclick:()=>ingDlg(null)})),
    pickChips([["","All"],["used","Used in dishes"],["review","Needs reviewing"],...(S.me.prices?[["noprice","Needs a price"]]:[]),...(role()==="M"?[]:[["noalg","Labels to check"]])]),foot,list);
  fill(); return out;
}
function viewPrices(){
  const um=usageMap(), out=[el("h2",{text:"Price changes"}),Moves.card()];
  const ch=S.ingredients.filter(i=>i.prevCost>0&&i.histCost>0&&Math.abs(i.histCost-i.prevCost)>0.004).map(i=>({i,pc:(i.histCost-i.prevCost)/i.prevCost,n:(um.get(i.id)||[]).length}));
  if(!ch.length){ out.push(el("div",{class:"sheet"},emptyRow("No price changes recorded yet. When you change a pack price, the old and new price show here with the dishes it affects."))); return out; }
  const up=ch.filter(x=>x.pc>0).length;
  out.push(el("h3",{class:"movelast",text:"Since the last invoice"}),el("p",{class:"muted",text:ch.length+" items changed price between their last two invoices: "+up+" went up and "+(ch.length-up)+" came down. Recipes already use the newest price."}));
  const list=el("div",{class:"sheet"});
  const fill=()=>{ const L=ch.filter(x=>(S.cat!=="used"||x.n)&&matchQ(x.i.name)).sort((a,b)=>(b.n>0)-(a.n>0)||Math.abs(b.pc)-Math.abs(a.pc));
    list.replaceChildren(...(L.length?L.map(x=>el("button",{class:"row",type:"button",style:"flex-wrap:wrap",onclick:()=>ingDlg(x.i)},
      el("span",{class:"grow"},el("span",{text:x.i.name}),el("div",{class:"small muted",text:[x.i.supplier,x.i.pack,"was "+money(x.i.prevCost)+(x.i.prevDate?" on "+niceDate(x.i.prevDate):""),x.n?"in "+x.n+" dish"+(x.n>1?"es":""):"not in a dish"].filter(Boolean).join(" · ")})),
      el("span",{class:"tag "+(x.pc>0?"warn":"ok"),text:(x.pc>0?"Up ":"Down ")+Math.abs(Math.round(x.pc*100))+"%"}),el("span",{class:"num",text:money(x.i.histCost)}))):[emptyRow("Nothing matches.")])); };
  out.push(el("div",{class:"bar"},searchBox("Search items",fill)),pickChips([["","All"],["used","Used in dishes"]]),list); fill(); return out;
}
function viewToCheck(){
  const out=[el("h2",{text:"To check"})], um=usageMap();
  const used=S.ingredients.filter(i=>um.has(i.id)), noAlg=used.filter(i=>!labelChecked(i)), blank=noAlg.filter(i=>!(i.contains||[]).length&&!(i.may||[]).length), flagged=S.ingredients.filter(i=>i.review).length;
  if(used.length&&noAlg.length&&role()!=="M") out.push(el("p",{class:"banner"},noAlg.length+" of the "+used.length+" ingredients used in your dishes haven’t been checked against the label. "+blank.length+" of them have no allergens recorded at all. Dishes that use them show as not checked. ",
    el("button",{class:"btn ghost",type:"button",text:"Show them",onclick:()=>go("menu","ingredients","noalg")})));
  if(flagged) out.push(el("p",{class:"banner"},flagged+" ingredients are marked as needing a review of their price or pack size. ",el("button",{class:"btn ghost",type:"button",text:"Show them",onclick:()=>go("menu","ingredients","review")})));
  if(!costs()){ if(out.length===1) out.push(el("div",{class:"sheet"},emptyRow("Nothing to check right now."))); return out; }
  const bad=S.recipes.map(r=>({r,c:recipeCalc(r)})).filter(x=>gapIn(x.c)||!(x.r.lines||[]).length);
  out.push(el("h3",{text:"Recipes with costing gaps",style:"margin:1.2rem 0 .4rem"}),el("div",{class:"sheet"},bad.length?bad.map(x=>el("button",{class:"row",type:"button",onclick:()=>recipeDlg(x.r)},el("span",{class:"grow"},el("span",{text:x.r.name}),
    el("div",{class:"small muted",text:[!(x.r.lines||[]).length&&"no ingredients yet",x.c.missing&&x.c.missing+" line"+(x.c.missing>1?"s":"")+" not costed (wrong unit, missing item or no price)",x.c.typed&&x.c.typed+" typed cost"+(x.c.typed>1?"s":"")+" that won’t follow price changes",x.c.subGap&&"a sub-recipe inside it has a gap"].filter(Boolean).join(" · ")})),
    el("span",{class:"tag warn",text:x.r.type==="prep"?"Sub-recipe":"Recipe"}))):emptyRow("Every recipe is fully costed.")));
  const imp=S.costImport;
  if(imp&&(imp.problems||[]).length) out.push(el("h3",{text:"Found when the spreadsheet was brought in",style:"margin:1.2rem 0 .4rem"}),el("div",{class:"sheet"},imp.problems.map(t=>el("div",{class:"row"},el("div",{class:"grow",text:String(t)})))));
  if(imp&&(imp.review||[]).length) out.push(el("h3",{text:"Invoices that couldn’t be read",style:"margin:1.2rem 0 .4rem"}),el("div",{class:"sheet"},imp.review.map(x=>el("div",{class:"row"},el("div",{class:"grow"},
    el("div",{text:[x.supplier,x.invoice&&"invoice "+x.invoice,x.date].filter(Boolean).join(", ")}),el("div",{class:"small",text:String(x.issue||"")}),el("div",{class:"small muted",text:String(x.need||"")}))))));
  return out;
}

/* ---------- weekly order ---------- */
const groupFor=s=>(S.ingredients.find(i=>i.supplier===s&&i.orderGroup)||{}).orderGroup||"";
const slug=t=>String(t||"x").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"x";
function sunDraft(){ if(S.sun&&S.sun.day===today()) return S.sun; let d=null; try{d=JSON.parse(Dev.getItem("tbn-sun")||"null");}catch(e){} S.sun=(d&&d.day===today()&&d.have&&d.order)?d:{day:today(),have:{},order:{}}; return S.sun; }
function sunSave(){ try{Dev.setItem("tbn-sun",JSON.stringify(S.sun));}catch(e){} }
function weekAvg(i){ if(!S.inv||!i.sku) return null; const from=addDays(today(),-84), L=S.inv.filter(l=>l.supplier===i.supplier&&l.sku===i.sku&&isoDay(l.d)>=from); if(L.length<2) return null; /* the last 12 weeks, so an old code or last year’s habits don’t pull it down */
  const all=S.inv.filter(l=>l.supplier===i.supplier&&isoDay(l.d)>=from).map(l=>isoDay(l.d)).sort(); const weeks=Math.max(1,(keyDate(all[all.length-1])-keyDate(all[0]))/6048e5); return L.reduce((s,l)=>s+(l.q||0),0)/weeks; }
const sunSuggest=(i,d)=>Math.max(0,Math.ceil((i.usual||0)-(num(d.have[i.id])||0)-1e-9));
const sunQty=(i,d)=>d.order[i.id]!=null&&d.order[i.id]!==""?Math.max(0,num(d.order[i.id])||0):sunSuggest(i,d);
/* Something typed that isn’t a number is never quietly left off an order */
const notNum=(L,d)=>{ const i=L.find(i=>[d.have[i.id],d.order[i.id]].some(v=>v!=null&&String(v).trim()!==""&&!(num(v)>=0&&num(v)!==null))); if(i) toast("Check the number you typed for "+(i.name||i.n)+"."); return !!i; };
const sunText=lines=>"Order for The Bird’s Nest, "+longDate(today())+"\n"+lines.map(x=>x.q+" x "+x.i.name+(x.i.pack?" ("+x.i.pack+")":"")).join("\n");
async function copyText(text,said){ if(S.practice) text="PRACTICE ONLY, MADE-UP DATA\n"+text; try{await navigator.clipboard.writeText(text); toast(said||"Copied");}catch(e){ const ta=el("textarea",{readonly:true,rows:"10"}); ta.value=text; openDlg("Copy this",ta,[el("button",{class:"btn",type:"button",text:"Close",onclick:closeDlg})]); ta.focus(); ta.select(); } }
async function sunSend(sup,L,d){
  if(!needWho(()=>sunSend(sup,L,d))||notNum(L,d)) return;
  const lines=L.map(i=>({i,q:sunQty(i,d)})).filter(x=>x.q>0); if(!lines.length){toast("Nothing to order from "+sup+"."); return;}
  const w=who(), doc={date:today(),supplier:sup,lines:lines.map(x=>({id:x.i.id,name:x.i.name,pack:x.i.pack||"",q:x.q,cost:r2(x.q*(x.i.packCost||0))})),total:r2(lines.reduce((s,x)=>s+x.q*(x.i.packCost||0),0)),by:w.name,at:Date.now(),received:false};
  if(!await saveDoc("orders",today()+"-"+slug(sup),doc)) return;
  const ops=L.filter(i=>num(d.have[i.id])!=null&&i.packQty>0).map(i=>({op:"stock",id:i.id,set:num(d.have[i.id])*i.packQty})); if(ops.length) await save(ops);
  toast("Order for "+sup+" marked as sent"); render();
}
async function sunArrived(key,o){
  if(!needWho(()=>sunArrived(key,o))) return;
  if(await save([{op:"arrive",id:key}])) toast("Delivery checked in and added to stock");
}
function sunOrderDlg(key,o){
  const text="Order for The Bird’s Nest, "+longDate(o.date)+"\n"+(o.lines||[]).map(l=>l.q+" x "+l.name+(l.pack?" ("+l.pack+")":"")).join("\n");
  openDlg(o.supplier+", "+shortDate(o.date),[el("p",{class:"muted",text:"Sent by "+(o.by||"someone")+". "+(o.received?"Arrived and added to stock"+(o.receivedBy?" by "+o.receivedBy:"")+".":"Not arrived yet.")}),
    el("div",{class:"sheet"},(o.lines||[]).map(l=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:String(l.name)}),el("div",{class:"small muted",text:String(l.pack||"")})),el("span",{text:l.q+" ×"}),costs()&&el("span",{class:"num",text:money(l.cost)})))),
    costs()&&el("p",null,el("b",{text:"Total before VAT: "}),money(o.total))],
   [el("button",{class:"btn",type:"button",text:"Copy order",onclick:()=>copyText(text)}),!o.received&&el("button",{class:"btn ghost",type:"button",text:"Mark as arrived",onclick:()=>{closeDlg(); sunArrived(key,o);}}),
    !o.received&&el("button",{class:"btn quiet",type:"button",text:"Delete",onclick:()=>confirmDlg("Delete this order record?","Stock stays as it is.","Delete",()=>delDoc("orders",key))}),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})]);
}
function sunPickDlg(only){
  const sups=[...new Set(S.ingredients.map(i=>i.supplier).filter(Boolean))].sort();
  const first=sups.includes(only)?only:sups.find(s=>groupFor(s))||sups[0]||"";
  const sel=el("select",null,sups.map(s=>el("option",{value:s,text:s,selected:s===first})));
  const grp=el("input",{type:"text",maxlength:"30",value:groupFor(first)}), q=el("input",{type:"text",autocomplete:"off"}), box=el("div",{class:"sheet"});
  const fill=()=>{ const t=q.value.trim().toLowerCase(); const L=S.ingredients.filter(i=>i.supplier===sel.value&&i.use!==false&&(!t||i.name.toLowerCase().includes(t))).slice(0,80);
    box.replaceChildren(...(L.length?L.map(i=>{ const cb=el("input",{type:"checkbox",checked:!!i.weekly,style:"width:1.5rem;height:1.5rem;flex:none"});
      cb.addEventListener("change",async()=>{ const on=cb.checked; if(await saveDoc("ingredients",i.id,{weekly:on,orderGroup:grp.value.trim()||groupFor(i.supplier)||i.category||"Other"},{exists:true})) i.weekly=on; else cb.checked=!on; });
      return el("label",{class:"row"},cb,el("span",{class:"grow"},el("span",{text:i.name}),el("div",{class:"small muted",text:[i.pack,costs()&&money(i.packCost)+" a pack"].filter(Boolean).join(" · ")}))); }):[emptyRow("Nothing matches.")])); };
  sel.addEventListener("change",()=>{grp.value=groupFor(sel.value); fill();}); q.addEventListener("input",fill); fill();
  openDlg("What’s on the order",[el("p",{class:"small muted",text:"Tick what you order every week from this supplier. Untick anything you no longer buy. It stays in recipes and past orders."}),field("Supplier",sel),field("Show these under (for example Coffee, Cakes or Bread)",grp),field("Search",q),box],
    [el("button",{class:"btn",type:"button",text:"Done",onclick:()=>{closeDlg(); render();}})]);
}
/* Orders opens on big buttons, one for each group (Bread, Cakes, Coffee). S.cat says which is open: "in:" and the group's name, "sent" for the orders already sent, or nothing for the buttons. */
const sunGroup=i=>(i.orderGroup||"").trim()||"Other", sunItems=()=>S.ingredients.filter(i=>i.weekly), sunOpen=c=>go("stock","sunday",c);
/* A supplier is one order, so a group shows everything on that supplier's order, even the odd thing kept under another group */
function sunSups(items,g){ const by={}; items.forEach(i=>{ const k=i.supplier||"No supplier set"; (by[k]=by[k]||[]).push(i); }); Object.keys(by).forEach(k=>{ if(!by[k].some(i=>sunGroup(i)===g)) delete by[k]; }); return by; }
const sunIcon=g=>{ const m=[["bread",/bread|bak|bun|roll|past/i],["cake",/cake|dessert|sweet|treat/i],["coffee",/coffee|tea|hot drink/i],["milk",/milk|dairy|cheese|egg/i],["drink",/drink|juice|beer|wine/i]].find(x=>x[1].test(g)); return m?"o-"+m[0]:"sunday"; };
function sunSay(by,d){
  const k=Object.keys(by), n=k.reduce((t,s)=>t+by[s].length,0), sent=k.map(s=>S.orders[today()+"-"+slug(s)]).filter(Boolean), what=n+(n===1?" thing":" things")+" from "+(k.length===1?k[0]:k.length+" suppliers");
  return sent.length===k.length?(sent.every(o=>o.received)?"Arrived. ":"Sent today. ")+what:sent.length?sent.length+" of "+k.length+" sent today. "+what:k.some(s=>by[s].some(i=>d.have[i.id]!=null||d.order[i.id]!=null))?"Started, not sent. "+what:what;
}
function sunHome(){
  const d=sunDraft(), items=sunItems(), groups=[...new Set(items.map(sunGroup))].sort((a,b)=>(a==="Other")-(b==="Other")||a.localeCompare(b)), wait=Object.values(S.orders).filter(o=>!o.received).length, any=Object.keys(S.orders).length, edit=!(S.me&&S.me.look);
  const also=[Simple.find("night")&&{id:"o-night",n:"Tonight’s order",say:"Ready for you to check",g:"night",go:()=>go("stock","night")},
    {id:"o-sent",n:"Orders sent",say:wait?wait+" still to arrive":any?"All arrived":"None yet",g:"bills",badge:wait||0,go:()=>sunOpen("sent")},edit&&{id:"o-pick",n:"Change the lists",say:"Add or take off an item",g:"lists",go:()=>sunPickDlg()}].filter(Boolean);
  return [el("h2",{text:"Orders"}),groups.length?el("p",{class:"muted",text:"Tap one to make the order."}):el("div",{class:"sheet"},emptyRow("Nothing is on the order yet. Choose the items you order every week.")),
    Kit.squares(groups.map(g=>({id:"o-in-"+slug(g),n:g,say:sunSay(sunSups(items,g),d),g:sunIcon(g),go:()=>sunOpen("in:"+g)}))),el("h3",{style:"margin:1.5rem 0 .6rem",text:"Also in Orders"}),Kit.squares(also)];
}
function viewSunday(){
  const all=sunItems(), g=(S.cat||"").startsWith("in:")?S.cat.slice(3):"", back=()=>el("button",{class:"btn quiet backbtn",type:"button",text:"‹ Orders",onclick:()=>sunOpen("")});
  if(S.cat==="sent") return [back(),...sunSent()]; if(!g||!all.some(i=>sunGroup(i)===g)) return sunHome();
  const d=sunDraft(), out=[back(),el("h2",{text:g})], bySup=sunSups(all,g), sups=Object.keys(bySup).sort((a,b)=>a.localeCompare(b));
  if(!S.inv&&!S.invTried){ S.invTried=true; loadInv().then(()=>render("bg")); }
  out.push(el("p",{class:"muted",text:"Count what’s left, in packs. Check the order, copy it to the supplier, then mark it as sent."}));
  const mini=(t,inp)=>el("label",{class:"mini"},el("span",{text:t}),inp);
  sups.forEach(sup=>{
      const L=bySup[sup], totalEl=el("span",{class:"num"}), sent=S.orders[today()+"-"+slug(sup)];
      const lines=()=>L.map(i=>({i,q:sunQty(i,d)})).filter(x=>x.q>0);
      const total=()=>{ const ls=lines(); totalEl.textContent=ls.length+" line"+(ls.length===1?"":"s")+(costs()?", "+money(ls.reduce((s,x)=>s+x.q*(x.i.packCost||0),0)):""); };
      const rows=L.map(i=>{ const avg=weekAvg(i), a1=avg!=null?String(Math.round(avg*10)/10):null;
        const usual=el("input",{type:"text",inputmode:"decimal",value:i.usual?String(i.usual):"",placeholder:a1||"0","aria-label":"Usual weekly amount of "+i.name});
        const have=el("input",{type:"text",inputmode:"decimal",value:d.have[i.id]!=null?String(d.have[i.id]):"",placeholder:"0","aria-label":"How many "+i.name+" we have"});
        const order=el("input",{type:"text",inputmode:"decimal",value:d.order[i.id]!=null?String(d.order[i.id]):"",placeholder:String(sunSuggest(i,d)),"aria-label":"How many "+i.name+" to order"});
        usual.addEventListener("change",async()=>{ if(badFig([usual,"usual amount"])){ usual.value=i.usual?String(i.usual):""; return; } const v=num(usual.value)||0; i.usual=v; order.placeholder=String(sunSuggest(i,d)); total();
          await saveDoc("ingredients",i.id,{usual:v},{exists:true}); });
        have.addEventListener("input",()=>{ if(have.value==="") delete d.have[i.id]; else d.have[i.id]=have.value; sunSave(); order.placeholder=String(sunSuggest(i,d)); total(); });
        order.addEventListener("input",()=>{ if(order.value==="") delete d.order[i.id]; else d.order[i.id]=order.value; sunSave(); total(); });
        return el("div",{class:"row sun"},el("div",{class:"grow"},el("div",{text:i.name}),el("div",{class:"small muted",text:[i.pack,costs()&&money(i.packCost)+" a pack",a1&&"we buy about "+a1+" a week"].filter(Boolean).join(" · ")})),
          mini("Usual",usual),mini("Have",have),mini("Order",order)); });
      out.push(el("h3",{style:"margin:1.4rem 0 .4rem"},sup+" ",sent&&el("span",{class:"tag ok",text:sent&&sent.received?"Arrived":"Sent today"})),supInfo(sup)&&el("p",{class:"small muted",text:supInfo(sup)}),el("div",{class:"sheet"},rows),
        el("div",{class:"bar"},totalEl,el("button",{class:"btn ghost",type:"button",text:"Copy order",onclick:()=>{ if(notNum(L,d)) return; const ls=lines(); ls.length?copyText(sunText(ls)):toast("Nothing to order from "+sup+"."); }}),
          el("button",{class:"btn",type:"button",text:sent?"Send again":"Mark as sent",disabled:!!(sent&&sent.received),onclick:()=>sunSend(sup,L,d)}),el("button",{class:"btn quiet",type:"button",text:"Change what’s on this order",onclick:()=>sunPickDlg(bySup[sup][0].supplier)})));
      total();
  });
  return out;
}
function sunSent(){
  const keys=Object.keys(S.orders).sort().reverse();
  return [el("h2",{text:"Orders sent"}),el("div",{class:"sheet"},keys.length?keys.slice(0,30).map(k=>{ const o=S.orders[k];
    return el("div",{class:"row",style:"flex-wrap:wrap"},el("button",{class:"grow",type:"button",style:"background:none;border:0;text-align:left;padding:0;min-height:2.6rem",onclick:()=>sunOrderDlg(k,o)},
      el("div",{text:String(o.supplier)}),el("div",{class:"small muted",text:shortDate(o.date)+" · "+(o.lines||[]).length+" line"+((o.lines||[]).length===1?"":"s")+" · sent by "+(o.by||"someone")})),
      el("span",{class:"tag "+(o.received?"ok":"warn"),text:o.received?"Arrived":"Waiting"}),costs()&&el("span",{class:"num",text:money(o.total)}),
      !o.received&&el("button",{class:"btn",type:"button",text:"Arrived",onclick:()=>sunArrived(k,o)})); })
    :emptyRow("No orders sent yet. When you mark an order as sent it shows here until the delivery arrives."))];
}

/* ---------- daily checks: a week, then a day, then one checklist at a time ---------- */
const QLISTS=["open","close","clean","deep"], DAILY=["open","close","temps","clean","deep"], EXTRA=["cook","cool","hothold"];
const CK={open:"Opening checks",close:"Closing checks",temps:"Fridge and freezer checks",clean:"Cleaning checks",deep:"Kitchen deep clean",cook:"Cooking and reheating",cool:"Cooling record",hothold:"Hot holding"};
const DAYQ="Did anything go wrong today that could have made food unsafe, hurt someone or caused a fire?";
const stamp=(by,at)=>(by||"Someone")+", "+new Date(at).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})+" at "+time(at);
const isDaily=e=>e.kind==="check"&&!isPeriodic(e.list);
const dailyList=()=>checkList().filter(c=>QLISTS.includes(c.list));
const enOf=day=>((S.days[day]||{}).entries)||{};
const dayClosed=day=>S.signoffs["day-"+day]||null;
const addDays=(k,n)=>{const d=keyDate(k); d.setDate(d.getDate()+n); return dayKey(d);};
const canFill=day=>!dayClosed(day)&&day<=today()&&day>=dayKey(daysAgo(7));
const ckItems=(list,day)=>list==="temps"?S.units:EXTRA.includes(list)?DishChecks.items(list,day):checkList().filter(c=>c.list===list);
const ckNeed=list=>list==="temps"?2:1;
/* A reading keeps the time it was taken. If it only reached HQ on a later day, say so, so it never looks as if it was written down at the time. */
const addedLate=(e,day)=>e.received&&e.received.slice(0,10)>day?" · written down later, "+niceDate(e.received.slice(0,10))+" at "+e.received.slice(11,16):"";
/* The readings for one fridge or one food on one day */
function readings(list,id,day,from){ const out=[], en=from||enOf(day); for(const k in en){ const e=en[k]; if(!e||e.unit!==id) continue;
    if(list==="temps"?e.kind==="temp":list==="cook"?e.kind==="probe"&&(e.type==="cook"||e.type==="reheat"):list==="hothold"?e.kind==="probe"&&e.type==="hot":e.kind==="cool"&&e.type==="start") out.push(Object.assign({key:k,fin:list==="cool"?en["cf_"+k.slice(3)]:null},e)); }
  return out.sort((a,b)=>a.at-b.at); }
const ckDone=(list,x,day)=>{ const r=readings(list,x.id,day); return list==="cool"?r.filter(e=>e.fin).length:list==="temps"?DayGaps.rounds(r.map(e=>e.at)):r.length; };
/* Cooking, cooling and hot holding are only owed when food is made, so a day with none isn't a missed check. Only the foods written down count, and each cooling needs its finish. */
const FOODWHEN={cook:"you cook or reheat food",cool:"you cool food down",hothold:"you keep food hot"}, foods=n=>n+(n===1?" food":" foods");
const foodSay=(s,past)=>(!s.any?past?"None written down":"None yet today. Only needed when "+FOODWHEN[s.list]:s.list==="cool"?s.full?foods(s.total)+" cooled":(s.total-s.done)+" still cooling. Add the finish temperature":foods(s.total)+(s.list==="cook"?" probed":" checked"))+(s.off?" · "+s.off+(past?" not needed that day":" not today"):"");
const foodDot=s=>s.any?dotOf(s.full,true):el("span",{class:"cdot later",role:"img","aria-label":"Only when needed"});
/* The deep clean is due once a week. That is our own rule, not the law. */
const DEEP_DAYS=7; /* for HR’s reminder: a week with none at all. Which nights it is due is in gaps.js */
/* The last day up to this one that a deep clean was really done. "No" and "Not applicable" don't count. */
function deepOn(day,back){ for(let n=0;n<=(back||DEEP_DAYS-1);n++){ const k=addDays(day,-n); if(ckItems("deep").some(x=>{ const e=enOf(k)["c_"+x.id]; return e&&(e.status||"ok")==="ok"; })) return k; } return ""; }
const deepSay=k=>k==="no"?"Not planned for today":"Done, "+shortDate(k);
function ckState(list,day){
  const en=enOf(day), all=ckItems(list,day), its=QLISTS.includes(list)?all:list==="temps"?DayGaps.inUse(all,en):all.filter(x=>!en["n_"+x.id]); let done=0, last=null, any=all.length>its.length;
  const see=e=>{ if(e){ any=true; if(!last||e.at>last.at) last=e; } };
  if(EXTRA.includes(list)){ const fed=all.map(x=>readings(list,x.id,day)).filter(r=>r.length); fed.forEach(r=>r.forEach(e=>{see(e); see(e.fin);})); any=fed.length>0; done=fed.filter(r=>r.every(e=>list!=="cool"||e.fin)).length; return {list,done,total:fed.length,last,any,week:"",off:DishChecks.offs(list,day),full:any&&done===fed.length}; }
  its.forEach(x=>{ if(QLISTS.includes(list)){ if(en["c_"+x.id]){ done++; see(en["c_"+x.id]); } } else { readings(list,x.id,day).forEach(e=>{see(e); see(e.fin);}); if(ckDone(list,x,day)>=ckNeed(list)) done++; } });
  const week=list==="deep"&&!any&&!DayGaps.deepDue(day)?"no":""; /* only owed on Tuesday to Friday nights */
  return {list,done,total:its.length,last,any,week,full:!!week||(all.length>0&&done>=its.length&&(its.length>0||any))};
}
const listsFor=day=>DAILY.concat(EXTRA.filter(l=>ckState(l,day).any)).filter(l=>ckItems(l,day).length);
const dayLeft=day=>listsFor(day).filter(l=>!ckState(l,day).full);
/* "later" is for a job that isn’t due yet, so the page isn’t red all morning */
const dotOf=(full,any,later)=>el("span",{class:"cdot "+(full?"ok":any?"warn":later?"later":"fail"),role:"img","aria-label":full?"Finished":any?"Part done":later?"Later today":"Not started"});
const crumb=(title,sub,back,lock)=>el("div",{class:"crumb"},el("button",{class:"back",type:"button","aria-label":"Back",text:"‹",onclick:back}),el("div",{class:"grow"},el("h2",{text:(lock?"🔒 ":"")+title}),sub&&el("div",{class:"small muted",text:sub})));
const ckRow=(dot,title,sub,fn,struck)=>el("button",{class:"row"+(struck?" struck":""),type:"button",onclick:fn},dot,el("span",{class:"grow"},el("span",{class:"label",text:title}),sub&&el("div",{class:"small muted",text:sub})),struck&&el("span",{class:"yes",text:"✓"}),el("span",{class:"chev","aria-hidden":"true",text:"›"}));
const section=(title,n,rows,empty,action)=>el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:title}),n!=null&&el("span",{class:"count",text:String(n)})),rows.length?rows:emptyRow(empty),action&&el("div",{class:"cardf"},action));
function ck(page){ guard(()=>{ S.ck=page; S.sig=null; if(S.group!=="kitchen"||S.tab!=="today"){ S.group="kitchen"; S.tab="today"; } render(); window.scrollTo(0,0); }); }
const openDay=day=>ck({page:"day",day:day}), openList=(day,list)=>ck({page:"list",day:day,list:list}), openWeek=()=>ck({page:"week"});
function viewToday(){ const c=S.ck, v={start:Start.page,weekly:Same.page,dishes:DishChecks.page,week:weekPage,day:dayPage,list:listPage,delivery:deliveryPage,review:reviewPage}[c.page]; return v?v(c):weekPage(); }
/* Days with something recorded between two dates, newest last, always with today */
function daysBetween(a,b){ const out=[]; for(let k=a;k<=b&&k<=today();k=addDays(k,1)) if(k===today()||dayClosed(k)||Object.values(enOf(k)).some(e=>e&&(isDaily(e)||["temp","probe","cool","off"].includes(e.kind)))) out.push(k); return out; }
const dayRow=k=>{ const so=dayClosed(k), L=listsFor(k), left=dayLeft(k).length, any=L.some(l=>ckState(l,k).any); return ckRow(dotOf(so,any),longDate(k),so?"Closed by "+so.by:any?(left?(L.length-left)+" of "+L.length+" lists finished":"All finished. Not closed yet"):"Not started",()=>openDay(k),!!so); };
const LEVEL={low:["plain","Low"],medium:["warn","Medium"],high:["fail","High"]}, lvTag=e=>e.kind==="log"&&LEVEL[e.list]&&el("span",{class:"tag "+LEVEL[e.list][0],text:LEVEL[e.list][1]});
const sortedRows=(from,to)=>{ const out=[]; Object.keys(S.days).filter(k=>k>=from&&k<=to).sort().reverse().forEach(k=>entriesOf(k).forEach(e=>{ if(e.resolved&&e.resolvedAt) out.push(el("div",{class:"row struck"},el("div",{class:"grow"},el("div",{class:"label",text:e.label}),e.action&&el("div",{class:"small",text:e.action}),el("div",{class:"small muted",text:"Sorted by "+stamp(e.resolvedBy,e.resolvedAt)})),el("span",{class:"yes",text:"✓"}))); })); return out; };
const actionRows=()=>openActions().map(a=>el("div",{class:"row",style:"flex-wrap:wrap"},el("div",{class:"grow"},el("div",null,a.e.label+" ",lvTag(a.e)),a.e.reason&&el("div",{class:"small",text:"What’s wrong: "+a.e.reason}),el("div",{class:"small",text:"Needs doing: "+(a.e.action||"not said")}),el("div",{class:"small muted",text:stamp(a.e.by,a.e.at)})),el("button",{class:"btn ghost",type:"button",text:"Mark as sorted",onclick:()=>markSorted(a)})));
const revName=(kind,start)=>kind==="week"?shortDate(start)+" to "+shortDate(addDays(start,6)):keyDate(start).toLocaleDateString("en-GB",{month:"long",year:"numeric"});
const monthOf=k=>k.slice(0,8)+"01";
function weekPage(){
  const v=S.ckView||"0", mon=dayKey(mondayOf(new Date())), out=v==="o", from=v==="0"?mon:v==="1"?addDays(mon,-7):v==="m"?monthOf(today()):addDays(mon,-28), to=v==="1"?addDays(mon,-1):today();
  const sel=el("select",{"aria-label":"Which days",onchange:e=>{S.ckView=e.target.value; e.target.blur(); render();}},[["0","This week"],["1","Last week"],["m","This month"],["4","Last 4 weeks"],["o","Everything not finished"]].map(([k,t])=>el("option",{value:k,text:t,selected:k===v})));
  const days=daysBetween(from,to).filter(k=>!out||!dayClosed(k)), dl=Object.keys(S.deliveries).map(id=>Object.assign({id:id},S.deliveries[id])).filter(d=>{const k=dayKey(new Date(d.at)); return k>=from&&k<=to&&!(out&&d.done);}).sort((a,b)=>b.at-a.at), old=out?[]:sortedRows(from,to);
  const rk=v==="1"?addDays(mon,-7):mon, revs=[["month",monthOf(rk),"Monthly review"],["week",rk,sees("weekdone")?"Finish the week":"Weekly review"]], rota=rotaFor(new Date());
  return [!Simple.on()&&!!S.me&&openOn(today())&&Same.card(today()).box,el("div",{class:"bar viewbar"},el("span",{class:"small muted",text:"Showing"}),sel,sees("eho")&&btnTo("Report",()=>go("biz","records"))),
    new Date().getDay()===1&&sees("order")&&S.ingredients.some(i=>i.weekly)&&!weekOrders().length&&el("p",{class:"banner"},"It’s Monday and the weekly order hasn’t been sent yet. ",btnTo("Start the weekly order",()=>go("stock","sunday"))),
    section("Checks and temperatures",days.length,days.map(dayRow),"Nothing recorded in these days.",btnTo("Open a day",startDayDlg,true)),
    section("Actions",openActions().length,actionRows().concat(old),"Nothing waiting to be sorted.",btnTo("Add action",actionDlg,true)),
    section("Deliveries",who()?dl.length:null,dl.map(d=>ckRow(el("span",{class:"cdot "+(d.done?"ok":"warn"),role:"img","aria-label":d.done?"Finished":"Not finished"}),d.supplier,stamp(d.by,d.at),()=>ck({page:"delivery",id:d.id}),d.done)),who()?"No deliveries checked in these days.":"Pick your name to see deliveries.",btnTo("Add delivery",deliveryDlg,true)),
    section("Reviews",null,revs.map(([k,s,t])=>{const so=S.signoffs[k+"-"+s]; return ckRow(el("span",{class:"cdot "+(so?"ok":"warn"),role:"img","aria-label":so?"Signed":"Not signed"}),t,revName(k,s)+(so?" · signed by "+so.by:""),()=>ck({page:"review",kind:k,start:s}),!!so);}),""),
    el("div",{class:"bar"},CLOCK&&el("button",{class:"btn ghost",type:"button",text:who()&&clockedIn(who().id)?"Clock out":"Clock in",onclick:clockToggle}),btnTo("Report a café problem",problemDlg)),
    rota.length?el("p",{class:"muted",text:"On today: "+rota.map(x=>x.m.name+" "+x.s.s+" to "+x.s.e).join(", ")}):null];
}
function startDayDlg(){
  const d=el("input",{type:"date",value:today(),max:today(),min:dayKey(daysAgo(7))});
  openDlg("Open a day",[el("p",{class:"muted",text:"Pick today, or a day in the last week that was missed. Anything filled in later shows when it was really added."}),field("Day",d)],
   [el("button",{class:"btn",type:"button",text:"Open",onclick:()=>{ const k=d.value; if(!k||k>today()||k<dayKey(daysAgo(7))){toast("Pick a day in the last week."); return;} closeDlg(); openDay(k); }}),cancelBtn()]);
}
function actionDlg(){
  if(!needWho(actionDlg)) return; let level="medium"; const what=el("input",{type:"text",maxlength:"200"}), need=el("textarea",{maxlength:"400"}), pick=el("div",{class:"yn",role:"group","aria-label":"How serious is it?"});
  const draw=()=>pick.replaceChildren(...Object.keys(LEVEL).map(k=>el("button",{type:"button",class:"a-pick","aria-pressed":String(level===k),text:LEVEL[k][1],onclick:()=>{level=k; draw();}}))); draw();
  openDlg("Add action",[field("What’s wrong?",what),el("p",{text:"How serious is it?"}),pick,field("What needs doing?",need)],[el("button",{class:"btn",type:"button",text:"Save action",onclick:async()=>{ if(!what.value.trim()||!need.value.trim()){toast("Fill in both boxes."); return;}
    if(await logEntry("l_"+Date.now(),{kind:"log",type:"action",list:level,label:what.value.trim(),action:need.value.trim(),status:"fail",resolved:false})){closeDlg(); toast("Action saved");} }}),cancelBtn()]); what.focus();
}
function dayPage(c){
  const day=c.day, so=dayClosed(day), L=so?listsFor(day):DAILY.concat(EXTRA).filter(l=>ckItems(l,day).length), left=dayLeft(day);
  const out=[Law.under(crumb(longDate(day),day===today()?"Today":so?"Closed":"Not closed yet",openWeek,!!so),"day"),
    el("section",{class:"card"},L.map(l=>{const s=ckState(l,day); return EXTRA.includes(l)?ckRow(foodDot(s),CK[l],foodSay(s,day<today())+(s.last?" · "+stamp(s.last.by,s.last.at):""),()=>openList(day,l)):ckRow(dotOf(s.full,s.any),CK[l],s.week?deepSay(s.week):s.done+" of "+s.total+(s.last?" · "+stamp(s.last.by,s.last.at):""),()=>openList(day,l));}))];
  if(so) out.push(SignOff.card(DAYQ,so));
  else if(lvl()>=1) out.push(el("h2",{text:"Close the day"}),...SignOff.form(day,DAYQ));
  else out.push(el("p",{class:"muted",text:left.length?"When every list is green, a manager closes the day.":"All done. A manager closes the day."}));
  if(c.close&&!Simple.on()) out.splice(1,1); /* straight to the sign-off, without the lists above it */
  return out;
}
/* One question with Yes, No and Not applicable */
function qCard(q,a,set,locked,needText){
  const box=el("div",{class:"q"}), s=a&&a.s;
  const cold=needText==="cold"&&!locked, pick=(v,t)=>el("button",{type:"button",class:"a-"+v,"aria-pressed":String(s===v),disabled:!!locked,text:t,onclick:()=>{ if(s!==v) set({...(cold?Cold.keep(a,v):{}),s:v,d:s==="fail"||v==="fail"?"":a&&a.d||"",x:""},true); }});
  box.append(el("h3",{text:q.text}),el("div",{class:"yn",role:"group","aria-label":q.text},pick("ok","Yes"),pick("fail","No"),pick("na","Not applicable")));
  const inp=(k,label,ph,area)=>field(label,el(area?"textarea":"input",{type:area?null:"text",maxlength:"400",value:a[k]||"",placeholder:ph,disabled:!!locked,oninput:e=>set(Object.assign({},a,{[k]:e.target.value}),false,a=Object.assign({},a,{[k]:e.target.value}))}));
  if(cold&&(s==="ok"||s==="fail")) box.append(...Cold.boxes(()=>a,n=>set(n,false,a=n),s)); else if(coldReads(a).length) box.append(Cold.shown(a));
  if(s==="fail") box.append(inp("d","What’s wrong?","Such as: probe battery has run out"),inp("x","What needs doing?","Such as: replace the batteries"),!locked&&el("p",{class:"small muted",text:"This goes on the Actions list when you save."}));
  else if(needText===true&&s==="ok"){ const f=inp("d","Details: what was cleaned?","",true); f.lastChild.value=a.d||""; box.append(f); if(!locked) box.append(Deep.chips(f.lastChild)||""); }
  else if(s==="ok"&&/^[A-Z][a-z ]{2,24}: /.test(q.text)&&(!locked||a.d)){ const f=inp("d","Details, if needed","",true); f.lastChild.value=a.d||""; box.append(f); }
  if(a&&a.by) box.append(el("div",{class:"small muted by",text:stamp(a.by,a.at)}));
  return box;
}
/* Answers wait in S.draft until Save is pressed. They are kept on this device, so closing HQ doesn't lose them. */
const draftStore=()=>{ try{ S.draft?Dev.setItem("tbn-draft",JSON.stringify(S.draft)):Dev.removeItem("tbn-draft"); }catch(e){} };
try{ const d=JSON.parse(Dev.getItem("tbn-draft")||"null"); if(d&&d.key&&d.a&&d.at>Date.now()-7*864e5) S.draft=d; }catch(e){}
const draftFor=key=>S.draft&&S.draft.key===key?S.draft.a:{};
function answer(key,info,id,v,redraw){ if(!needWho(()=>answer(key,info,id,v,redraw))) return; if(S.draft&&othersDraft()){ const again=()=>answer(key,info,id,v,redraw); return askDraft(S.draft.key===key?again:async()=>{ if(await saveDraft(true)) again(); }); } if(S.draft&&S.draft.key!==key) return askOwn(); if(!S.draft) S.draft=Object.assign({key:key,a:{}},info); S.draft.at=Date.now(); if(!(id in S.draft.a)) (S.draft.saw=S.draft.saw||{})[id]=sawIt(S.draft,id); S.draft.a[id]=v; if(S.me) S.draft.by={id:S.me.id,name:S.me.name}; draftStore(); if(redraw) render(); }
/* Answers somebody else left without saving. They'd go down under the wrong name, so whoever is here now has to say what to do with them first. */
const othersDraft=()=>{ const d=S.draft; return !!(d&&d.by&&S.me&&d.by.id!==S.me.id); };
function askDraft(then){
  const d=S.draft, not=d.list==="open"?Object.keys(d.a).filter(id=>Start.notYours(checkList().find(c=>c.id===id)||{})):[]; if(not.length){ not.forEach(id=>{ delete d.a[id]; }); /* only a manager or a director can give that answer, so it can’t be kept by anyone else */
    if(!Object.keys(d.a).length){ S.draft=null; draftStore(); render(true); return then?then():undefined; } draftStore(); }
  const n=Object.keys(d.a).length, who1=d.by.name.split(" ")[0];
  openDlg(who1+" didn’t save",el("p",{text:who1+" filled in "+n+(n===1?" answer":" answers")+(d.list?" on "+((Simple.on()?Simple.nameOf(d.list):CK[d.list])||"a checklist"):" on a delivery")+" and didn’t press Save. Only keep "+(n===1?"it":"them")+" if you’ve checked "+(n===1?"it":"them")+" yourself, because "+(n===1?"it goes":"they go")+" down under your name."}),[
    el("button",{class:"btn",type:"button",text:"I’ve checked, keep "+(n===1?"it":"them"),onclick:()=>{ d.by={id:S.me.id,name:S.me.name}; draftStore(); closeDlg(); render(true); if(then) then(); }}),
    el("button",{class:"btn quiet",type:"button",text:"Clear "+(n===1?"it":"them"),onclick:()=>{ S.draft=null; draftStore(); closeDlg(); render(true); }})]);
}
/* Your own answers on another list, typed and never saved, such as when the phone closed HQ. Starting a new list would wipe them, so they are saved, finished or cleared first. */
function askOwn(){
  const d=S.draft, n=Object.keys(d.a).length, them=n===1?"it":"them", open=()=>{ S.ck=d.delivery?{page:"delivery",id:d.delivery}:{page:"list",day:d.day,list:d.list}; closeDlg(); render(); window.scrollTo(0,0); };
  openDlg("You didn’t save",el("p",{text:"You filled in "+n+(n===1?" answer":" answers")+(d.list?" on "+((Simple.on()?Simple.nameOf(d.list):CK[d.list])||"a checklist"):" on a delivery")+" and didn’t press Save."}),[
    el("button",{class:"btn",type:"button",text:"Save "+them,onclick:async()=>{ const bad=Object.keys(d.a).map(id=>badAnswer(d,id,d.a[id])).find(Boolean); if(bad||otherSay(d)){ open(); toast(bad||"Check these, then press Save."); return; } closeDlg(); if(await saveDraft(true)){ toast("Saved. Now carry on."); render(); } }}),
    el("button",{class:"btn quiet",type:"button",text:"Go back to "+them,onclick:open}),
    el("button",{class:"btn quiet",type:"button",text:"Clear "+them,onclick:()=>{ S.draft=null; draftStore(); closeDlg(); render(true); }})]);
}
function questions(list,key,info,saved,locked){
  const mine=draftFor(key);
  return el("div",{class:"qs"},ckItems(list).map(q=>{ const no=list==="open"&&!locked&&Start.notYours(q), c=qCard(q,mine[q.id]||saved(q.id),(v,redraw)=>answer(key,info,q.id,v,redraw),locked||no,list==="delivery"&&coldQ(q.text)?"cold":list==="deep"); if(no) c.append(el("p",{class:"small muted",text:"A manager or director answers this one."})); return c; }));
}
/* Save is always there to see on a list that still has something to answer, pale until there is something to save */
const saveBtn=left=>S.draft||left?el("button",{class:"btn savefab"+(S.draft?"":" idle"),type:"button",text:"Save",onclick:()=>S.draft?saveDraft():toast("Nothing to save yet. Answer a question first.")}):null;
const badAnswer=(d,id,v)=>d.list==="delivery"&&Cold.bad(id,v)||(v.s==="fail"&&!(DayGaps.says(v.d)&&DayGaps.says(v.x))?"For each “No”, say what’s wrong and what needs doing, in words.":d.list==="deep"&&v.s==="ok"&&!v.d.trim()?"Say what was deep cleaned.":"");
/* Answers in the draft that would take the place of one somebody else has already given */
function otherSay(d){ if(d.delivery||!who()) return ""; const en=enOf(d.day), E=Object.keys(d.a).filter(id=>!badAnswer(d,id,d.a[id])).map(id=>[d.a[id],en["c_"+id]]).filter(([v,e])=>e&&e.byId!==who().id&&(e.status||"ok")!==v.s).map(x=>x[1]); if(!E.length) return "";
  const by=[...new Set(E.map(e=>(e.by||"someone").split(" ")[0]))].join(", "); return (E.length===1?"One of these was":E.length+" of these were")+" already answered by "+by+". Your answer and your name will take "+(E.length===1?"its":"their")+" place."; }
/* The answer this screen is showing for a question, and when it was given: 0 if nobody has answered yet */
const saidOf=(d,id)=>d.delivery?((S.deliveries[d.delivery]||{}).answers||[]).find(a=>a.id===id):enOf(d.day)["c_"+id], sawIt=(d,id)=>(saidOf(d,id)||{}).at||0;
async function saveDraft(quiet,sure){
  const d=S.draft; if(!d) return true; if(!who()){ if(!quiet) needWho(()=>saveDraft()); return false; } if(othersDraft()){ if(!quiet) askDraft(()=>saveDraft()); return false; }
  const bad=Object.keys(d.a).map(id=>badAnswer(d,id,d.a[id])).find(Boolean); if(bad&&!quiet){ toast(bad); return false; }
  if(!quiet&&!sure&&otherSay(d)){ confirmDlg("Change someone else’s answer?",otherSay(d),"Change it",()=>{ closeDlg(); saveDraft(false,true); }); return false; }
  const seen=Object.fromEntries(Object.keys(d.a).map(id=>[id,!sure&&d.saw&&id in d.saw?d.saw[id]:sawIt(d,id)])), hear=()=>{ if(S.draft) for(const id of Object.keys(S.draft.a)){ const e=saidOf(d,id); if(e&&id in seen&&(e.at||0)!==seen[id]&&(e.byId?e.byId!==who()?.id:e.by!==who()?.name)&&(e.s||e.status)==="fail") delete S.draft.a[id]; } if(S.draft&&!Object.keys(S.draft.a).length) S.draft=null; draftStore(); }; /* a No that came in meanwhile shows instead of the answer it stopped */
  const good=Object.keys(d.a).filter(id=>!badAnswer(d,id,d.a[id])), rest={}; Object.keys(d.a).forEach(id=>{ if(!good.includes(id)) rest[id]=d.a[id]; });
  S.draft=Object.keys(rest).length?Object.assign({},d,{a:rest}):null; draftStore(); if(!good.length) return true; let ok;
  if(d.delivery) ok=await save([{op:"delivery",id:d.delivery,data:{answers:good.map(id=>({id:id,s:d.a[id].s,d:d.a[id].d.trim(),x:d.a[id].x.trim(),...Cold.send(d.a[id]),saw:seen[id]}))}}]);
  else { const at=Date.now(), w=who(), en=(S.days[d.day]=S.days[d.day]||{day:d.day,entries:{}}).entries, was={}, ops=good.map(id=>{ const v=d.a[id], q=checkList().find(c=>c.id===id)||{text:""}, e={kind:"check",list:d.list,label:q.text,status:v.s,reason:v.d.trim(),action:v.s==="fail"?v.x.trim():""}, key="c_"+id;
      if(v.s==="fail") e.resolved=false; was[key]=en[key]; en[key]=Object.assign({},e,{by:w.name,byId:w.id,at:at}); return {op:"entry",key:key,day:d.day,data:e,at:at,saw:seen[id]}; });
    if(d.list==="deep") good.filter(id=>d.a[id].s==="ok").forEach(id=>Nightly.also(d.day,d.a[id].d).forEach(c=>{ const key="c_"+c.id, e={kind:"check",list:"week",label:c.text,status:"ok"}; was[key]=en[key]; en[key]=Object.assign({},e,{by:w.name,byId:w.id,at:at}); ops.push({op:"entry",key:key,day:d.day,data:e,at:at}); }));
    if(!quiet){ S.ck={page:"day",day:d.day}; render(); window.scrollTo(0,0); }
    const p=save(ops); if(!quiet) toast("Checklist saved"); ok=await p;
    if(!ok){ const now=(S.days[d.day]||{entries:{}}).entries; for(const k in was){ const c=now[k]; if(c&&!(c.byId===w.id&&c.at===at)) continue; /* the real answer has come in since */ if(was[k]) now[k]=was[k]; else delete now[k]; } S.draft=S.draft||d; hear(); render(true); return false; }
    return true; }
  if(!ok){ S.draft=d; hear(); render(true); return false; }
  if(!quiet){ toast("Checklist saved"); S.ck={page:"week"}; render(); window.scrollTo(0,0); } return true;
}
/* Leaving with unsaved answers asks first */
function guard(fn){
  if(RecipePage.on()) return RecipePage.leave(fn);
  if(Fridges.here()) return Fridges.leave(fn);
  if(!S.draft||S.tab!=="today"||!["list","delivery","start"].includes(S.ck.page)) return fn();
  if(othersDraft()) return fn(); /* left where they are, for that person to save */
  openDlg("Unsaved changes",[el("p",{text:"Would you like to save your changes?"}),otherSay(S.draft)&&el("p",{class:"banner",text:otherSay(S.draft)})],[
    el("button",{class:"btn",type:"button",text:"Save changes",onclick:async()=>{ const d=S.draft, bad=Object.keys(d.a).map(id=>badAnswer(d,id,d.a[id])).find(Boolean); if(bad){closeDlg(); toast(bad); return;} const known=!!otherSay(d); closeDlg(); const p=saveDraft(true,known); toast("Checklist saved"); fn(); await p; }}),
    el("button",{class:"btn quiet",type:"button",text:"Don’t save",onclick:()=>{ S.draft=null; draftStore(); closeDlg(); fn(); }}),cancelBtn()]);
}
function listPage(c){
  const {day,list}=c, so=dayClosed(day), locked=!canFill(day), sub=longDate(day)+(so?" · closed":""), en=enOf(day);
  const top=Law.under(crumb(Simple.on()?Simple.nameOf(list):CK[list],sub,()=>openDay(day),!!so),list);
  if(QLISTS.includes(list)){ const saved=id=>{const e=en["c_"+id]; return e?{s:e.status||"ok",d:e.reason||"",x:e.action||"",by:e.by,at:e.at}:null;};
    return [top,Start.door(day,list),list==="deep"?Nightly.form(day):questions(list,day+"/"+list,{day:day,list:list},saved,locked),list==="deep"&&Deep.top(),saveBtn(!locked&&ckItems(list).some(q=>!saved(q.id)))]; }
  if(list==="temps"&&!locked&&Fridges.on()) return [top,...Fridges.page(day)];
  const food=EXTRA.includes(list), its=ckItems(list,day), rest=food&&!locked?DishChecks.more(list,day):[], on=its.filter(x=>!en["n_"+x.id]).length, need=ckNeed(list);
  const sw=(checked,label,fn)=>el("label",{class:"sw"},el("input",{type:"checkbox",role:"switch",checked:checked,disabled:locked,"aria-label":label,onchange:fn}),el("span"));
  const flip=(xs,off,why)=>{ if(!needWho(()=>flip(xs,off,why))){ render(); return; } if(off&&why===undefined){ render(); return offDlg(xs,xs.length===on&&on>1,w=>flip(xs,true,w)); } xs.forEach(x=>logEntry("n_"+x.id,off?{kind:"off",list:list,unit:x.id,label:(x.name||x.text)+(list==="temps"?": not in use":": not done today"),reason:why,status:"ok"}:null,{day:day})); };
  return [top,its.length>1&&!food?el("div",{class:"allin"},el("span",{class:"muted",text:"All included"}),sw(on===its.length,"All included",()=>flip(on===its.length?its.filter(x=>!readings(list,x.id,day).length):its.filter(x=>en["n_"+x.id]),on===its.length))):null,
    ...[its,rest].map((X,late)=>{ const box=el("div",{class:"qs"},X.map(x=>{ const out=food?DishChecks.off(list,x.id,day):en["n_"+x.id], off=!!out, r=readings(list,x.id,day), n=ckDone(list,x,day), name=x.name||x.text, id=day+list+x.id, open=S.ckOpen.has(id)&&!off;
      return el("div",{class:"unit"+(off?" off":"")},el("div",{class:"unith"},el("button",{class:"grow",type:"button","aria-expanded":String(open),onclick:()=>{ if(off) return; S.ckOpen.has(id)?S.ckOpen.delete(id):S.ckOpen.add(id); render(); }},el("span",{class:"uname",text:(list!=="temps"?"":x.type==="freezer"?"❄ ":"")+name}),off?el("span",{class:"tag plain",text:list==="temps"?"Not in use":"Not today"}):food?r.length?el("span",{class:"badge "+(n===r.length?"ok":"fail"),text:n+"/"+r.length}):el("span",{class:"tag plain",text:"None"+(day===today()?" yet":"")}):el("span",{class:"badge "+(n>=need?"ok":"fail"),text:Math.min(n,need)+"/"+need})),
          (!food||!late&&!r.length)&&sw(!off,food?name+" today":name+" included",()=>food?DishChecks.flip(list,x,day):flip([x],!off)),el("span",{class:"chev","aria-hidden":"true",text:off?"":open?"⌃":"⌄"})),
        off&&el("p",{class:"small muted offwhy",text:(out.reason?out.reason+" · ":"")+stamp(out.by,out.at)}),
        open&&el("div",{class:"unitb"},r.map(e=>readingRow(list,x,e,day,locked)),goneOf(day).filter(e=>e.unit===x.id&&(list==="cool"?e.kind==="cool":readings(list,x.id,day,{x:e}).length)).map(e=>goneRow(e)),Array.from({length:Math.max(0,need-n)},(z,i)=>el("p",{class:"notyet",text:"Not yet added"+(list==="temps"&&n===1&&day===today()?". The second check counts from "+time(r[0].at+DayGaps.APART)+", two hours after the first":"")})),
          !locked&&el("button",{class:"btn",type:"button",text:"Add new temp",onclick:()=>readingDlg(list,x,day)}))); })); return !late?box:X.length?el("details",{class:"more","data-k":"unset"+list},el("summary",{text:"Something else ("+X.length+")"}),el("p",{class:"muted",text:"These don’t usually come up here, or nobody has chosen their checks yet. If you need to check one, add it here."}),DishChecks.button(),box):null; })];
}
/* A fridge that isn't running. It takes it off everyone's list for the day, so it asks first and keeps why. */
function offDlg(xs,all,done){
  const why=el("input",{type:"text",maxlength:"200"}), many=xs.length>1;
  openDlg(all?"Mark every one as not in use?":many?"Mark "+xs.length+" as not in use?":"Is "+(xs[0].name||xs[0].text)+" not in use today?",[el("p",{text:"Nobody will be asked for "+(many?"their temperatures":"its temperature")+" today. Your name and the reason go on the record."}),all&&el("p",{class:"banner",text:"Only do this if none of them are running. The day still won’t count as finished, and whoever signs it off has to say why."}),field("Why "+(many?"aren’t they":"isn’t it")+" in use?",why)],
   [el("button",{class:"btn",type:"button",text:"Mark as not in use",onclick:()=>{ if(!/[a-z]{2}/i.test(why.value)){ toast("Say why."); return; } closeDlg(); done(why.value.trim()); }}),cancelBtn()]); why.focus();
}
function readingRow(list,x,e,day,locked){
  const bin=(k,what)=>!locked&&who()&&(e.byId===who().id||lvl()>=1)&&el("button",{class:"bin",type:"button","aria-label":"Remove "+what,text:"✕",onclick:()=>confirmDlg("Remove this reading?","It stays on the day’s record, crossed out, with your name.","Remove",()=>logEntry(k,null,{day:day}))});
  const col=st=>el("span",{class:"deg "+st});
  const line=(v,st,at,extra)=>{const b=col(st); b.textContent=deg(v); return el("div",null,b," at "+time(at)+(extra?" · "+extra:""));};
  if(list==="cool"){ const f=e.fin; return el("div",{class:"rd"},el("div",{class:"grow"},el("div",{text:"Start: "+deg(e.value)+" at "+time(e.at)}),f?line(f.value,f.status,f.at,"finished in "+(f.qty||Math.round((f.at-e.at)/60000)+" minutes")):!locked&&el("button",{class:"btn ghost",type:"button",text:"Add finish temp",onclick:()=>readingDlg(list,x,day,e)}),f&&f.action&&el("div",{class:"small",text:"Action: "+f.action}),el("div",{class:"small muted",text:stamp((f||e).by,(f||e).at)+addedLate(f||e,day)})),f?bin("cf_"+e.key.slice(3),"finish temperature"):bin(e.key,"start temperature")); }
  return el("div",{class:"rd"},el("div",{class:"grow"},line(e.value,e.status,e.at,list==="cook"?PROBE_TYPES[e.type]+(e.qty?", "+e.qty:""):""),e.action&&el("div",{class:"small",text:"Action: "+e.action}),el("div",{class:"small muted",text:stamp(e.by,e.at)+addedLate(e,day)})),bin(e.key,"reading"));
}
function readingDlg(list,x,day,start){
  if(!needWho(()=>readingDlg(list,x,day,start))) return;
  let type=list==="temps"?x.type:list==="cook"?"cook":list==="hothold"?"hot":start?"cooling":"start", minus=list==="temps"&&x.type==="freezer";
  const val=el("input",{type:"text",inputmode:"decimal",autocomplete:"off"}), tm=el("input",{type:"time",value:day===today()?time(Date.now()):""}), did=el("textarea",{maxlength:"400"}), didW=el("label",{class:"f",hidden:true},el("span",{text:"What did you do about it?"}),did), verdict=el("p",{class:"muted","aria-live":"polite"}), t0=Date.now(), was=tm.value, H=holdBox();
  const rd=()=>{ let v=degIn(val.value); if(v===null) return null; if(minus&&v>0) v=-v; return Math.round(v*10)/10; };
  const at=()=>{ if(!tm.value) return null; if(day===today()&&tm.value===was) return t0; const [h,m]=tm.value.split(":").map(Number), d=keyDate(day); d.setHours(h,m,0,0); return d.getTime(); };
  const mins=()=>start&&at()?Math.floor(at()/60000)-Math.floor(start.at/60000):0;
  const st=v=>type==="start"?"ok":type==="cooling"?(judge("cooling",v)==="ok"&&mins()<=90?"ok":"fail"):judge(type,v);
  const goal=()=>type==="start"?"Add the finish temperature once it’s cold: 8°C or colder within 90 minutes.":type==="cooling"?"Target: 8°C or colder within 90 minutes.":"Target: "+TARGET[type];
  const draw=()=>{ const v=rd(); H.show(type,v); if(v===null){ targetLine(verdict,type,v,"",goal()); didW.hidden=true; return; } const s=st(v); targetLine(verdict,type,v,s,(type==="start"?deg(v)+". ":deg(v)+" is "+(s==="ok"?(needsHold(type)?"hot enough. ":"fine. "):s==="warn"?"warmer than we want. Check again within the hour. ":type==="cooling"&&v<=8?"cold enough, but it took "+mins()+" minutes. ":"outside the safe limit. "))+goal()); didW.hidden=s!=="fail"; };
  val.addEventListener("input",draw); tm.addEventListener("input",draw);
  const seg=(opts,cur,fn)=>{ const b=el("div",{class:"yn"}); const dr=()=>b.replaceChildren(...opts.map(([k,t])=>el("button",{type:"button",class:"a-pick","aria-pressed":String(cur()===k),text:t,onclick:()=>{fn(k); dr(); draw();}}))); dr(); return b; };
  draw();
  openDlg(x.name||x.text,[list==="temps"&&seg([[true,"−°C"],[false,"+°C"]],()=>minus,k=>{minus=k;}),list==="cook"&&seg([["cook","Cooking"],["reheat","Reheating"]],()=>type,k=>{type=k;}),el("div",{class:"two"},field(start?"Finish temperature, °C":list==="cool"?"Start temperature, °C":"Temperature, °C",val),field(start?"Finish time":"Time",tm)),verdict,H.node,didW],
   [el("button",{class:"btn",type:"button",text:"Save reading",onclick:async()=>{
      const v=rd(), a=at(); if(v===null){toast("Type the temperature as a number."); return;} if(v<-40||v>250){toast("That reading doesn’t look right."); return;} if(!a){toast("Put in the time."); return;} if(a>Date.now()+60000){toast("That time hasn’t happened yet."); return;} if(start&&mins()<0){toast("The finish time is before the start time."); return;}
      const s=st(v); if(s==="fail"&&!DayGaps.says(did.value)){toast("Say what you did about it, in words."); return;} if(!H.ok()) return;
      const n=Date.now(), e={kind:list==="temps"?"temp":list==="cool"?"cool":"probe",unit:x.id,label:x.name||x.text,type:list==="cool"?(start?"finish":"start"):type,value:v,status:s}; if(s==="fail") e.action=did.value.trim(); if(start) e.qty=mins()+" minutes"; H.put(e);
      const key=list==="temps"?"t_"+x.id+"_"+n:list==="cool"?(start?"cf_"+start.key.slice(3):"co_"+x.id+"_"+n):"p_"+x.id+"_"+n;
      closeDlg(); S.ckOpen.add(day+list+x.id); if(await logEntry(key,e,{day:day,at:Math.min(a,Date.now()),typed:true})) toast("Reading saved"); }}),cancelBtn()]);
  val.focus();
}
/* ----- deliveries ----- */
/* Suppliers switched off under Ordering, Suppliers, by their short name */
const noDelivery=()=>new Set(Object.values(S.suppliers).filter(s=>s.noDeliver).map(s=>slug(s.name)));
function deliveryDlg(){
  if(!needWho(deliveryDlg)) return; const now=new Date(), off=noDelivery();
  const names=[...new Set(Object.values(S.suppliers).map(s=>s.name).concat(S.ingredients.map(i=>i.supplier)).filter(n=>n&&!off.has(slug(n))&&!/^manual entry$/i.test(n)))].sort((a,b)=>a.localeCompare(b));
  const sup=el("select",null,el("option",{value:"",text:"Pick a supplier"}),names.map(n=>el("option",{value:n,text:n})),el("option",{value:"*",text:"Someone else"})), other=el("input",{type:"text",maxlength:"80"}), oW=el("label",{class:"f",hidden:true},el("span",{text:"Supplier’s name"}),other), d=el("input",{type:"date",value:today(),max:today(),min:dayKey(daysAgo(7))}), t=el("input",{type:"time",value:time(now)}), was=t.value;
  sup.addEventListener("change",()=>{oW.hidden=sup.value!=="*";});
  openDlg("Delivery check",[field("Supplier",sup),oW,el("div",{class:"two"},field("Date",d),field("Time",t))],[el("button",{class:"btn",type:"button",text:"Save delivery",onclick:async()=>{
    const n=sup.value==="*"?other.value.trim():sup.value; if(!n){toast("Pick the supplier."); return;} if(!d.value||!t.value){toast("Put in the date and time."); return;} const [h,m]=t.value.split(":").map(Number), a=keyDate(d.value); a.setHours(h,m,0,0); const at=d.value===today()&&t.value===was?now.getTime():a.getTime(); if(at>Date.now()+60000){toast("That time hasn’t happened yet."); return;}
    const id="d"+Date.now().toString(36)+Math.random().toString(36).slice(2,8); if(await save([{op:"delivery",id:id,data:{supplier:n,at:at}}])){ closeDlg(); ck({page:"delivery",id:id}); } }}),cancelBtn()]);
}
function deliveryPage(c){
  const d=S.deliveries[c.id]; if(!d) return [crumb("Delivery",null,openWeek),el("p",{class:"muted",text:"Pick your name to see this delivery."})];
  const by={}; (d.answers||[]).forEach(a=>{by[a.id]=a;}); const top=Law.under(crumb(d.supplier,stamp(d.by,d.at)+(d.done?" · finished":""),openWeek,d.done),"delivery");
  if(d.done) return [top,el("div",{class:"qs"},d.answers.map(a=>qCard({text:a.t},a,()=>{},true)))];
  return [top,questions("delivery","delivery/"+c.id,{delivery:c.id,list:"delivery"},id=>by[id]||null,false),saveBtn(ckItems("delivery").some(q=>!by[q.id]))];
}
/* ----- signing off ----- */
const ANS={yes:"Yes",no:"No",na:"Not applicable"};
const sigArt=(d,name)=>{ if(d==="name"||!d) return el("div",{class:"signame",text:name}); const w=el("div"); w.innerHTML='<svg class="sig" viewBox="0 0 300 110" role="img" aria-label="Signature"><path fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'; w.querySelector("path").setAttribute("d",d); return w.firstChild; };
const revStore=()=>{ try{ S.rev?Dev.setItem("tbn-review",JSON.stringify(S.rev)):Dev.removeItem("tbn-review"); }catch(e){} };
try{ const r=JSON.parse(Dev.getItem("tbn-review")||"null"); if(r&&r.id&&r.a) S.rev=r; }catch(e){}
/* The monthly review questions. Answers stay on this device until the review is signed. */
function reviewQs(start){
  const id="month-"+start; if(!S.rev||S.rev.id!==id) S.rev={id:id,a:{}}; let bad=false;
  const put=(q,v,redraw)=>{ S.rev.a[q.id]=Object.assign({},S.rev.a[q.id],v); revStore(); if(redraw) render(); };
  return el("div",{class:"qs"},checkList().filter(c=>c.list==="mq").map(q=>{ const good=mqType(q.id), v=S.rev.a[q.id]||{}, box=el("div",{class:"q"},el("h3",{text:q.text}));
    const note=(label)=>{ const t=el("textarea",{maxlength:"800",oninput:e=>put(q,{d:e.target.value})}); t.value=v.d||""; return field(label,t); };
    if(good==="text"){ box.append(note(bad?"You need to answer this one":"Only needed if the answer above needs it")); bad=false; return box; }
    box.append(el("div",{class:"yn",role:"group","aria-label":q.text},Object.keys(ANS).map(k=>el("button",{type:"button",class:k==="na"?"a-na":k===good?"a-ok":"a-fail","aria-pressed":String(v.a===k),text:ANS[k],onclick:()=>put(q,{a:k},true)})))); bad=!!v.a&&v.a!=="na"&&v.a!==good; if(bad) box.append(note("Details, if needed")); return box; }));
}
/* What still stops the monthly review being signed */
function reviewGap(){ let bad=false; for(const q of checkList().filter(c=>c.list==="mq")){ const v=(S.rev&&S.rev.a[q.id])||{}, good=mqType(q.id); if(good==="text"){ if(bad&&!(v.d||"").trim()) return q; bad=false; } else { if(!v.a) return q; bad=v.a!=="na"&&v.a!==good; } } return null; }
const signedAnswers=so=>(so.answers||[]).length?el("div",{class:"qs"},so.answers.map(a=>el("div",{class:"q"},el("h3",{text:a.t}),a.a&&el("p",null,el("b",{text:ANS[a.a]})),a.d&&el("p",{text:a.d})))):null;
const signedCard=(q,kind,so)=>el("div",null,signedAnswers(so),el("div",{class:"q"},el("h3",{text:q}),el("div",{class:"yn"},Object.keys(ANS).map(k=>el("button",{type:"button",disabled:true,class:"a-pick","aria-pressed":String(so.answer===k),text:ANS[k]}))),so.details&&el("p",{text:so.details}),so.missed?el("p",{class:"small",text:so.missed+" list"+(so.missed>1?"s were":" was")+" not finished when this was signed."}):null),
  el("div",{class:"signed"},el("div",{class:"small muted",text:"Signed off by"}),who()&&sigArt(so.signature,so.by),el("b",{text:so.by}),el("div",{class:"small muted",text:stamp("",so.at).replace("Someone, ","")})),
  kind==="day"&&lvl()>=1&&!S.me.hols&&el("p",{class:"muted",text:"Only "+(S.me.unlocks||"one director")+" can unlock a closed day. Ask them if something needs changing."}),
  (kind==="day"?!!(S.me&&S.me.hols):kind==="week"?sees("weekdone"):lvl()>=1)&&el("div",{class:"bar"},el("button",{class:"btn quiet",type:"button",text:kind==="day"?"Open this day again":kind==="week"?"Open this week again":"Open this review again",onclick:()=>confirmDlg("Open it again?","The sign-off is removed so records can be changed. This is kept in the record of changes with your name.","Open again",async()=>{ if(await save([{op:"reopen",id:kind+"-"+so.day}])) toast("Opened again"); })})));
/* Something on a sign-off page still needs filling in: go to it, ready to type, with what to do beside it until it is done. m is the words, or [the words, which box]. */
function needs(m,box){ const [say,k]=Array.isArray(m)?m:[m,box]; document.querySelectorAll(".needmsg").forEach(n=>n.remove()); document.querySelectorAll(".needs").forEach(n=>n.classList.remove("needs")); const n=k&&document.querySelector('#main [data-need="'+k+'"]'); if(!n){ toast(say); return; }
  const msg=el("p",{class:"needmsg",role:"alert",text:say}), off=()=>{ msg.remove(); n.classList.remove("needs"); }, t=n.matches("textarea,input")?n:n.querySelector("textarea,input"); n.before(msg); n.classList.add("needs"); n.addEventListener("input",off,{once:true}); n.addEventListener("click",()=>{ if(!t) off(); }); /* not on the way down: the page would move under the finger and the tap would miss */
  msg.scrollIntoView({block:"center"}); const f=t||n.querySelector("button"); if(f) f.focus({preventScroll:true}); }
function signForm(q,kind,start,missed,more){
  const id=kind+"-"+start; if(!S.sig||S.sig.id!==id) S.sig={id:id,ans:"",det:"",d:""}; const g=S.sig, bad=kind==="day"?"yes":"no";
  const card=el("div",{class:"q","data-need":"ans"},el("h3",{text:q}),el("div",{class:"yn",role:"group","aria-label":q},Object.keys(ANS).map(k=>el("button",{type:"button",class:k===bad?"a-fail":"a-ok","aria-pressed":String(g.ans===k),text:ANS[k],onclick:()=>{g.ans=k; render();}}))));
  if(g.ans===bad){ const t=el("textarea",{maxlength:"800",oninput:e=>{g.det=e.target.value;}}); t.value=g.det; const f=field("What happened, and what’s being done?",t); f.dataset.need="det"; card.append(f); }
  if(g.ans&&g.ans!==bad&&more&&more.extra) card.append(...more.extra());
  const pad=el("div",{class:"pad","data-need":"sig"}); pad.innerHTML='<svg viewBox="0 0 300 110" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>'; const svg=pad.firstChild, path=svg.firstChild; if(g.d!=="name") path.setAttribute("d",g.d); let last=null;
  const pt=e=>{const r=svg.getBoundingClientRect(); return [Math.max(0,Math.min(300,Math.round((e.clientX-r.left)/r.width*300))),Math.max(0,Math.min(110,Math.round((e.clientY-r.top)/r.height*110)))];};
  svg.addEventListener("pointerdown",e=>{ e.preventDefault(); if(g.d==="name") g.d=""; S.signing=true; svg.setPointerCapture(e.pointerId); last=pt(e); g.d+=(g.d?" ":"")+"M"+last.join(" ")+" L"+last.join(" "); path.setAttribute("d",g.d); hint.hidden=true; });
  svg.addEventListener("pointermove",e=>{ if(!last||g.d.length>5800) return; const p=pt(e); if(Math.hypot(p[0]-last[0],p[1]-last[1])<3) return; last=p; g.d+=" L"+p.join(" "); path.setAttribute("d",g.d); });
  ["pointerup","pointercancel"].forEach(ev=>svg.addEventListener(ev,()=>{last=null; S.signing=false;}));
  const hint=el("span",{class:"muted hint",text:g.d==="name"?S.me.name:"Sign here with your finger",hidden:!!g.d&&g.d!=="name"}); pad.append(hint);
  return [card,pad,el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:kind==="day"?"Close the day":kind==="week"?"Sign off the week":"Sign off this review",onclick:async()=>{
      if(kind==="month"){ const gap=reviewGap(); if(gap){ toast("Still to answer: "+gap.text.slice(0,70)+(gap.text.length>70?"…":"")); return; } }
      const miss=more&&more.check(); if(miss){ needs(miss); return; }
      if(!g.ans){needs("Answer the question first.","ans"); return;} if(g.ans===bad&&!DayGaps.says(g.det)){needs("Say what happened and what’s being done.","det"); return;} if(!g.d){needs("Sign in the box first.","sig"); return;}
      if(await save([{op:"close",kind:kind,day:start,data:{answer:g.ans,details:g.ans===bad?g.det.trim():"",signature:g.d,missed:missed||0,answers:kind==="month"?checkList().filter(c=>c.list==="mq").map(c=>Object.assign({id:c.id},S.rev.a[c.id])):more?more.answers():undefined}}])){ S.sig=null; if(more) more.done(); if(kind==="month"){ S.rev=null; revStore(); } toast(kind==="day"?"Day closed":kind==="week"?"Week signed off":"Review signed off"); render(); } else if(more) more.failed(); }}),
    el("button",{class:"btn ghost",type:"button",text:"Use my name instead",onclick:()=>{g.d="name"; render();}}),el("button",{class:"btn quiet",type:"button",text:"Clear",onclick:()=>{g.d=""; render();}}))];
}
/* ----- weekly and monthly reviews ----- */
const PERIODIC=[["week","Every week"],["month","Every month"]];
const STARTER2=[["week","w1","Deep clean fridges, inside and door seals"],["week","w2","Clean behind and under equipment"],["week","w4","Check date labels and clear out the dry store"],["week","w5","Check the first aid kit and blue plasters"],["week","w6","Check the probe in iced water (should read −1 to 1°C)"],
 ["month","p1","Deep clean extraction filters, walls and high shelves"],["month","p2","Look for signs of pests behind units and in stores"],["month","p3","Review the last four weeks of checks, problems and actions"],["month","p4","Check staff training and certificates are in date"],["month","p5","Check the allergen list against the current menu and suppliers"],["month","p6","Look over fire extinguishers, exits and electrical equipment"]];
const isPeriodic=l=>l==="week"||l==="month";
function periodDone(c,start,end){ let hit=null; for(const k in S.days){ if(k<start||k>end) continue; const e=enOf(k)["c_"+c.id]; if(e&&(!hit||e.at>hit.at)) hit=Object.assign({day:k},e); } return hit; }
function togglePeriodic(c,hit){ if(!needWho(()=>togglePeriodic(c,hit))) return;
  if(!hit) logEntry("c_"+c.id,{kind:"check",list:c.list,label:c.text,status:"ok"});
  else if(hit.day===today()) logEntry("c_"+c.id,null); else toast("Ticked on "+shortDate(hit.day)+" by "+(hit.by||"someone")+". It can’t be unticked now."); }
function reviewPage(c){
  if(c.kind==="week"&&sees("weekdone")) return WeekSign.view(c.start); /* managers and directors finish the week on its own page */
  const {kind,start}=c, end=kind==="week"?addDays(start,6):addDays(monthOf(addDays(start,31)),-1), so=S.signoffs[kind+"-"+start], now=today()>=start&&today()<=end, days=daysBetween(start,end).filter(k=>k!==today()||dayClosed(k)||listsFor(k).some(l=>ckState(l,k).any)), open=days.filter(k=>!dayClosed(k));
  const move=async n=>{ const s=kind==="week"?addDays(start,7*n):monthOf(addDays(start,n<0?-1:31)); if(s<dayKey(daysAgo(34))&&!Hub.covers(s)&&!await Hub.history(s)) return; ck({page:"review",kind:kind,start:s}); };
  const items=checkList().filter(x=>x.list===kind), hits=items.map(x=>periodDone(x,start,end)), q="Has everything that went wrong this "+kind+" been put right?", early=today()<addDays(end,kind==="week"?-1:-2);
  return [crumb(kind==="week"?"Weekly review":"Monthly review",revName(kind,start),openWeek,!!so),
    lvl()>=1&&el("div",{class:"bar"},btnTo("‹ Earlier",()=>move(-1)),!now&&btnTo("Later ›",()=>move(1))),
    section("Checks and temperatures",days.length,days.map(dayRow),"No checks were recorded."),
    section("Actions still open",openActions().length,actionRows(),"Nothing waiting to be sorted."),
    section(kind==="week"?"Weekly checks":"Monthly checks",hits.filter(Boolean).length+" of "+items.length,items.map((x,i)=>{const d=hits[i]; return el("button",{class:"row"+(d?" done":""),type:"button","aria-pressed":String(!!d),disabled:!now||!!so,onclick:()=>togglePeriodic(x,d)},el("span",{class:"tick","aria-hidden":"true",text:d?"✓":""}),el("span",{class:"grow"},el("span",{class:"label",text:x.text}),d&&el("div",{class:"small muted",text:(d.by||"Someone")+", "+shortDate(d.day)})));}),"No checks in this list. A director can add them in Set-up."),
    ...(so?[signedCard(q,kind,so)]:lvl()<1||kind==="week"?[el("p",{class:"muted",text:"A manager signs off this review."})]:open.length?[el("p",{class:"banner",text:"Close every day before you sign off this review. Still open: "+open.map(shortDate).join(", ")+"."})]:early?[el("p",{class:"muted",text:"You can sign this off at the end of the "+kind+"."})]:[kind==="month"?reviewQs(start):null,...signForm(q,kind,start,0)])];
}

/* ---------- weekly and monthly checks, log book, reports, time off, timesheets, cash-up, suppliers ---------- */
const LOG_TYPES={maintenance:["Equipment fault","Which equipment"],pest:["Pest sighting","Where, and what you saw"],complaint:["Complaint or allergy incident","What the customer said"],training:["Training given","Who, and what on"],other:["Something else","What"]};
function logDlg(){
  if(!needWho(logDlg)) return;
  const type=el("select",null,Object.keys(LOG_TYPES).map(k=>el("option",{value:k,text:LOG_TYPES[k][0]})));
  const what=el("input",{type:"text",maxlength:"140"}), whatLab=el("span",{text:LOG_TYPES.maintenance[1]}), temp=el("input",{type:"text",inputmode:"decimal",autocomplete:"off"});
  const tempLab=el("span"), tempWrap=el("label",{class:"f"},tempLab,temp), did=el("textarea",{maxlength:"500"}), done=el("input",{type:"checkbox"}), doneW=dealtBox(done), verdict=el("p",{class:"muted"});
  const st=()=>{ const v=degIn(temp.value); if(v===null||tempWrap.hidden) return null; return type.value==="delivery"?judge("delivery",v):(v<=8?"ok":"fail"); };
  const refresh=()=>{ const t=type.value; whatLab.textContent=LOG_TYPES[t][1]; doneW.hidden=t==="training"; tempWrap.hidden=!(t==="delivery"||t==="cooling");
    tempLab.textContent=t==="delivery"?"Temperature of chilled food in °C (leave blank if none)":"Temperature after 90 minutes in °C"; const s=st();
    verdict.textContent=s==="fail"?(t==="delivery"?"Too warm. Chilled food should arrive at 8°C or colder. Reject it or say what you did.":"Food should be 8°C or colder within 90 minutes. Say what you did."):s==="warn"?"Warmer than we want. Chill it straight away.":""; };
  type.addEventListener("change",refresh); temp.addEventListener("input",refresh); refresh();
  openDlg("Report a café problem",[notAccident(),Recall.link(),field("What kind of entry?",type),el("label",{class:"f"},whatLab,what),tempWrap,verdict,field("What did you do, or what needs doing?",did),doneW],
   [el("button",{class:"btn",type:"button",text:"Save entry",onclick:async()=>{
      if(!what.value.trim()){toast("Fill in the first box."); return;}
      const s=st(), ok=done.checked||type.value==="training", bad=s==="fail"||!ok; if(bad&&!DayGaps.says(did.value)){toast(ok?"Say what was done about it.":"Say what needs doing, or tick “This is dealt with”."); return;}
      const e={kind:"log",type:type.value,label:LOG_TYPES[type.value][0]+": "+what.value.trim(),action:did.value.trim(),status:bad?"fail":"ok",resolved:ok}; const v=degIn(temp.value); if(v!==null&&!tempWrap.hidden) e.value=Math.round(v*10)/10;
      if(await logEntry("l_"+Date.now(),e)){closeDlg(); toast("Saved to the log book");}
   }}),cancelBtn()]); what.focus();
}
function openActions(){ const out=[]; for(const k in S.days){ const en=(S.days[k]||{}).entries||{}; for(const id in en){ const e=en[id]; if(e&&e.resolved===false) out.push({day:k,id:id,e:e}); } } return out.sort((a,b)=>b.e.at-a.e.at); }
function markSorted(a){ if(!needWho(()=>markSorted(a))) return; const t=el("textarea",{maxlength:"400"});
  openDlg("Mark as sorted",[el("p",{text:a.e.label}),field(Recall.is(a.e)?"Where did it go, and was anyone told?":"What was done? (you can leave this blank)",t)],[el("button",{class:"btn",type:"button",text:"It’s sorted",onclick:async()=>{ if(Recall.is(a.e)&&!DayGaps.says(t.value)){ toast("Say where the food went."); t.focus(); return; } if(await save([{op:"resolve",day:a.day,key:a.id,note:t.value.trim()}])){ closeDlg(); toast("Marked as sorted"); } }}),cancelBtn()]); }
function reportText(n){
  const QN={ok:"Yes",fail:"No",na:"Not applicable"}, L=["The Bird’s Nest Café: food safety records, last "+n+" days. Made "+longDate(today())+"."];
  for(let i=0;i<n;i++){ const k=dayKey(daysAgo(i)), en=entriesOf(k).filter(e=>!["clock","prep","waste"].includes(e.kind)), so=dayClosed(k), dl=Object.values(S.deliveries).filter(d=>dayKey(new Date(d.at))===k); if(!en.length&&!so&&!dl.length){ L.push("\n"+longDate(k)+"\nNothing recorded."); continue; }
    L.push("\n"+longDate(k)+"\n"+(so?"Closed by "+so.by+", "+stamp("",so.at).replace("Someone, ","")+". Did anything go wrong? "+ANS[so.answer]+"."+(so.details?" "+so.details:"")+(so.missed&&!SignOff.said(so,"gaps")?" "+so.missed+" lists were not finished.":"")+SignOff.words(so):"Not closed."));
    const late=e=>dayKey(new Date(e.at))!==k?", added "+shortDate(dayKey(new Date(e.at)))+" "+time(e.at):", "+time(e.at);
    QLISTS.forEach(l=>{ const a=en.filter(e=>e.kind==="check"&&e.list===l); if(!a.length) return; L.push("  "+CK[l]+":"); a.forEach(e=>L.push("    "+QN[e.status||"ok"]+": "+e.label+(e.reason?" ["+e.reason+"]":"")+(e.action?". Needs doing: "+e.action+(e.resolved?" (sorted)":" (still open)"):"")+" ("+e.by+late(e)+")")); });
    en.forEach(e=>{ if(e.kind==="check"){ if(isPeriodic(e.list)) L.push("  "+(e.list==="week"?"Weekly":"Monthly")+" check: "+e.label+" ("+e.by+", "+time(e.at)+")"); }
      else if(e.kind==="off") L.push("  "+e.label+(e.reason?" ["+e.reason+"]":"")+" ("+e.by+")");
      else if(e.kind==="cool") L.push("  "+time(e.at)+" "+e.label+": "+(e.type==="finish"?"cooled to "+deg(e.value)+" in "+e.qty+" "+STATUS_WORD[e.status||"ok"]:"started cooling at "+deg(e.value))+(e.action?". Action: "+e.action:"")+" ("+e.by+")");
      else if(e.kind==="temp"||e.kind==="probe") L.push("  "+time(e.at)+" "+e.label+(e.kind==="probe"?" ("+PROBE_TYPES[e.type]+(e.qty?", "+e.qty:"")+")":"")+": "+deg(e.value)+" "+STATUS_WORD[e.status||"ok"]+(e.action?". Action: "+e.action:"")+" ("+e.by+")");
      else if(e.kind==="problem"||e.kind==="log") L.push("  "+time(e.at)+" "+e.label+(e.value!=null?" "+deg(e.value):"")+(e.reason?" ["+e.reason+"]":"")+(e.action?". Action: "+e.action:"")+(e.resolved===false?". Still open":"")+" ("+e.by+")"); });
    goneOf(k).forEach(e=>L.push("  Removed afterwards: "+e.label+", "+deg(e.value)+". "+goneSay(e)));
    dl.forEach(d=>{ L.push("  Delivery from "+d.supplier+", "+time(d.at)+(d.done?"":", check not finished")+" ("+d.by+"):"); (d.answers||[]).forEach(a=>L.push("    "+QN[a.s]+": "+a.t+(coldReads(a).length?" ("+Cold.say(a)+")":"")+(a.d?" ["+a.d+"]":""))); }); }
  Object.values(S.signoffs).filter(x=>x.kind!=="day"&&x.day>=dayKey(daysAgo(n+31))).forEach(x=>L.push("\n"+(x.kind==="week"?"Weekly":"Monthly")+" review, "+revName(x.kind,x.day)+": signed by "+x.by+". All issues resolved? "+ANS[x.answer]+"."+(x.details?" "+x.details:"")+(x.answers||[]).filter(a=>x.kind!=="week"||!WeekSign.PRIVATE.includes(a.id)).map(a=>"\n    "+(a.a?ANS[a.a]+": ":"")+a.t+(a.d?" ["+a.d+"]":"")).join("")));
  return L.join("\n");
}
function reportDlg(n){ const text=reportText(n);
  openDlg("Food safety records, last "+n+" days",el("p",{style:"white-space:pre-wrap;font-size:.95rem",text:text}),[el("button",{class:"btn",type:"button",text:"Print",onclick:()=>Paper.print()}),el("button",{class:"btn ghost",type:"button",text:"Copy as text",onclick:()=>copyText(text)}),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})],true); }
const matrixDlg=()=>Alg.chart();
/* time off */
const onLeave=(id,k)=>Object.keys(S.leave).some(x=>{const l=S.leave[x]; return l.whoId===id&&l.status==="ok"&&l.from<=k&&l.to>=k;});
function leaveDlg(){
  if(!needWho(leaveDlg)) return; const w=who();
  const from=el("input",{type:"date",value:today()}), to=el("input",{type:"date",value:today()}), note=el("input",{type:"text",maxlength:"120"});
  openDlg("Ask for time off",[el("p",{class:"muted",text:"Asking as "+w.name+"."}),el("div",{class:"two"},field("First day off",from),field("Last day off",to)),field("Note (optional)",note)],
   [el("button",{class:"btn",type:"button",text:"Send request",onclick:async()=>{ if(!from.value||!to.value||to.value<from.value){toast("Check the dates."); return;}
      if(await save([{op:"leave",data:{from:from.value,to:to.value,note:note.value.trim()}}])){closeDlg(); toast("Request sent");} }}),cancelBtn()]);
}
async function leaveSet(id,status){ if(!needWho(()=>leaveSet(id,status))) return; await save([{op:"leaveSet",id:id,status:status}]); }
function viewLeave(){
  const mgr=boss(), w=who(), cut=dayKey(daysAgo(14));
  const L=Object.keys(S.leave).map(id=>Object.assign({id:id},S.leave[id])).filter(l=>l.to>=cut).sort((a,b)=>a.from.localeCompare(b.from));
  const words={asked:["warn","Waiting"],ok:["ok","Approved"],no:["fail","Declined"]};
  return [el("h2",{text:"Time off"}),el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Ask for time off",onclick:leaveDlg})),...More.holCard(),el("h3",{text:"Asked for and booked",style:"margin:1.2rem 0 .4rem"}),
    el("div",{class:"sheet"},L.length?L.map(l=>el("div",{class:"row",style:"flex-wrap:wrap"},el("div",{class:"grow"},el("div",{text:String(l.name)}),
      el("div",{class:"small muted",text:shortDate(l.from)+(l.to!==l.from?" to "+shortDate(l.to):"")+(l.note?" · "+l.note:"")+(l.decidedBy?" · decided by "+l.decidedBy:"")})),
      el("span",{class:"tag "+(words[l.status]||words.asked)[0],text:(words[l.status]||words.asked)[1]}),
      mgr&&l.status!=="ok"&&el("button",{class:"btn",type:"button",text:"Approve",onclick:()=>More.approve(l)}),mgr&&l.status!=="no"&&el("button",{class:"btn ghost",type:"button",text:"Decline",onclick:()=>leaveSet(l.id,"no")}),
      (mgr||(w&&w.id===l.whoId&&l.status==="asked"))&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>delDoc("leave",l.id)})))
      :emptyRow("No time off asked for. Approved time off shows on the rota as Holiday."))];
}
function viewTimes(){
  const mon=mondayOf(daysAgo(-7*S.week)), keys=DAYS.map((d,i)=>dayKey(new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()+i))), end=keyDate(keys[6]);
  if(keys[0]<dayKey(daysAgo(34))&&!Hub.covers(keys[0])) Hub.history(keys[0]).then(ok=>ok&&render());
  const hrs=keys.map(k=>hoursFor(k)), pays=lvl()>=2; let tot=0,pay=0; const lines=[];
  const gone={}; let flags=0; keys.forEach(k=>entriesOf(k).forEach(e=>{ if(e.kind==="clock"&&!S.team.some(m=>m.id===e.byId)) gone[e.byId]={id:e.byId,name:e.by+" (left)"}; }));
  const flagOf=(id,k)=>{ const c=entriesOf(k).filter(e=>e.kind==="clock"&&e.byId===id); if(!c.length) return ""; if(c[c.length-1].dir==="in"&&k!==today()) return "no clock out"; return c.some(e=>e.received)?"sent late":""; };
  const body=S.team.concat(Object.values(gone)).map(m=>{ let h=0; const cells=hrs.map((x,ix)=>{const v=x[m.id]||0, fl=flagOf(m.id,keys[ix]); if(fl) flags++; h+=v; return el("td",null,v?String(r2(v)):"–",fl&&el("div",null,el("span",{class:"tag warn",text:fl})));}); const rate=(S.staff[m.id]||{}).rate||0; tot+=h; pay+=h*rate;
    lines.push(m.name+": "+r2(h)+" hours"+(rate?" at "+money(rate)+" = "+money(h*rate):"")+(keys.some(k=>flagOf(m.id,k))?" (check: some clock times are missing or late)":"")); return el("tr",null,el("td",{text:m.name}),cells,el("td",null,el("b",{text:r2(h)+" h"})),pays&&el("td",{text:rate?cash(h*rate):"–"})); });
  const title=mon.toLocaleDateString("en-GB",{day:"numeric",month:"short"})+" to "+end.toLocaleDateString("en-GB",{day:"numeric",month:"short"});
  const text="Timesheet, "+title+"\n"+lines.join("\n")+"\nTotal: "+r2(tot)+" hours"+(pays?", "+money(pay):"");
  return [el("h2",{text:"Timesheets"}),el("div",{class:"bar"},el("button",{class:"btn quiet",type:"button",text:"Earlier week",onclick:()=>{S.week--; render();}}),el("strong",{text:title}),el("button",{class:"btn quiet",type:"button",text:"Later week",onclick:()=>{S.week++; render();}})),
    el("p",{class:"muted",text:"Hours come from clocking in and out on the Today screen. “No clock out” means those hours are missing. “Sent late” means the tablet sent it over 5 minutes after the time shown."}),flags?el("p",{class:"banner",text:flags+" day"+(flags>1?"s need":" needs")+" a look before you pay anyone."}):null,
    S.team.length?el("div",{class:"scroll"},el("table",{class:"rota"},el("thead",null,el("tr",null,el("th",{text:"Name"}),DAYS.map(d=>el("th",{text:d})),el("th",{text:"Hours"}),pays&&el("th",{text:"Pay"}))),el("tbody",null,body))):el("div",{class:"sheet"},emptyRow("Add the team first, under HR, Staff profiles.")),
    el("p",{class:"muted",text:r2(tot)+" hours"+(pays?", "+cash(pay)+" before tax and holiday pay.":".")}),el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:pays?"Copy for payroll":"Copy the hours",onclick:()=>copyText(text)}))];
}
/* cash-up */
function cashDlg(c,on){ /* c: a day already cashed up. on: the day for a new one */
  if(!needWho(()=>cashDlg(c,on))) return; const d=c||{day:on||today()};
  const day=el("input",{type:"date",value:d.day}), mk=v=>el("input",{type:"text",inputmode:"decimal",value:v!=null?String(v):""});
  const tc=mk(d.tillCash), td=mk(d.tillCard), cnt=mk(d.counted), fl=mk(d.float!=null?d.float:(S.settings.float||"")), notes=el("input",{type:"text",maxlength:"200",value:d.notes||""}), note=el("textarea",{rows:"3",maxlength:"600",placeholder:"Like: really busy at 11:30, sent someone home at 2pm"}), res=el("p",{class:"banner"}), clash=el("div",{class:"banner",role:"status",hidden:true});
  note.value=d.dayNote||"";
  const calc=()=>{ const a=num(tc.value), b=num(cnt.value), f=num(fl.value)||0; if(a===null||b===null){res.textContent=a===null?"Type the cash sales the till says. If there weren’t any, type 0.":"Type what’s in the drawer to see the difference."; return null;} const diff=r2(b-f-a);
    res.textContent="Cash to bank: "+money(b-f)+". "+(Math.abs(diff)<0.005?"The drawer matches the till.":"The drawer is "+money(Math.abs(diff))+(diff>0?" over.":" short.")); return diff; };
  [tc,cnt,fl].forEach(i=>i.addEventListener("input",calc)); calc();
  /* Another day's figures are never written over: a day that's done has to be opened first, and one day's figures are never saved under another */
  let typed=false; [tc,td,cnt,fl,notes,note].forEach(i=>i.addEventListener("input",()=>{ typed=true; look(); }));
  function look(){ const k=day.value, x=S.cashups[k], off=!!k&&(c?k!==c.day:!!x); clash.hidden=!off; if(!off) return false;
    clash.replaceChildren(el("div",{text:(x?shortDate(k)+" is already cashed up, by "+(x.by||"someone")+".":"These figures are for "+shortDate(c.day)+".")+(typed?" What you’ve typed here won’t be kept if you open "+shortDate(k)+".":"")}),btnTo(x?"Open "+shortDate(k):"Start "+shortDate(k),()=>x?cashDlg(x):cashDlg(null,k))); return true; }
  day.addEventListener("input",look); look();
  openDlg("Cash up",[field("Day",day),clash,el("div",{class:"two"},field("Till says: cash sales, £",tc),lvl()>=2&&field("Till says: card sales, £",td)),el("div",{class:"two"},field("Cash counted in the drawer, £",cnt),field("Float left in, £",fl)),res,field("Anything about the cash (optional)",notes),field("How was the day? (optional)",note),el("p",{class:"small muted",text:"Managers and directors can read both notes."})],
   [el("button",{class:"btn",type:"button",text:"Save cash-up",onclick:async()=>{ const diff=calc(); if(look()){toast(S.cashups[day.value]?"That day is already cashed up. Open it to change it.":"Start that day first."); return;} const odd=[[tc,"cash sales"],[td,"card sales"],[cnt,"cash counted"],[fl,"float"]].find(x=>x[0].value.trim()&&num(x[0].value)===null); if(odd){toast("Type the "+odd[1]+" as a number, such as 4.50."); odd[0].focus(); return;} if(num(cnt.value)<0||num(fl.value)<0){toast("The cash counted and the float can’t be less than zero."); return;} if(!tc.value.trim()){toast("Type the cash sales the till says. If there weren’t any, type 0."); tc.focus(); return;} if(!day.value||diff===null){toast("Fill in the day and the cash counted."); return;} 
      if(await save([{op:"set",col:"cashups",id:day.value,was:c?c.at||0:null,data:{day:day.value,tillCash:num(tc.value)||0,...(lvl()>=2?{tillCard:num(td.value)}:{}),counted:num(cnt.value),float:num(fl.value)||0,diff:diff,notes:notes.value.trim(),dayNote:note.value.trim(),by:who().name,at:Date.now()}}])){closeDlg(); toast("Cash-up saved");} }}),
    c&&lvl()>=2&&el("button",{class:"btn quiet",type:"button",text:"Delete",onclick:()=>confirmDlg("Delete this cash-up?","","Delete",()=>delDoc("cashups",c.day))}),cancelBtn()]);
}
function viewCash(){
  const keys=Object.keys(S.cashups).sort().reverse();
  return [el("h2",{text:"Cash up"}),!figs()&&hiddenNote("Takings are hidden."),el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Cash up today",onclick:()=>cashDlg(S.cashups[today()]||null)})),Bank.card(),
    el("div",{class:"sheet"},keys.length?keys.map(k=>{ const c=S.cashups[k], ok=Math.abs(c.diff||0)<1;
      return el("button",{class:"row",type:"button",onclick:()=>cashDlg(c)},el("span",{class:"grow"},el("span",{text:shortDate(k)}),el("div",{class:"small muted",text:"cash "+cash(c.tillCash)+(lvl()<2?"":c.tillCard==null?" · card not added yet":" · card "+cash(c.tillCard))+" · by "+(c.by||"someone")+(c.notes?" · "+c.notes:"")}),c.dayNote&&el("div",{class:"small pre",text:c.dayNote})),
        el("span",{class:"tag "+(ok?"ok":"warn"),text:ok?"Balanced":cash(Math.abs(c.diff))+((c.diff||0)>0?" over":" short")}),lvl()>=2&&el("span",{class:"num",text:c.tillCard==null?"":cash((c.tillCash||0)+c.tillCard)})); })
      :emptyRow("No cash-ups yet. At close, type the cash the till says and what’s in the drawer."))];
}
/* suppliers */
function supplierDlg(name){
  const id=Object.keys(S.suppliers).find(k=>S.suppliers[k].name===name)||slug(name), d=S.suppliers[id]||{};
  const mk=(k,max)=>el("input",{type:"text",maxlength:String(max||80),value:d[k]||""}), contact=mk("contact",120), orderDay=mk("orderDay"), cutoff=mk("cutoff"), delivers=mk("delivers"), minOrder=mk("minOrder"), notes=mk("notes",300), brings=el("input",{type:"checkbox",checked:!d.noDeliver});
  openDlg(name,[field("How to order (email, phone or website)",contact),el("div",{class:"two"},field("Order day",orderDay),field("Order by (time)",cutoff)),el("div",{class:"two"},field("Delivers on",delivers),field("Minimum order",minOrder)),field("Notes",notes),el("label",{class:"c"},brings,"Check in their deliveries"),el("p",{class:"small muted",text:"Keep it ticked for chilled, frozen and other high-risk food. Untick it if they bring nothing like that, or you go and buy from them yourselves. They come off the list on “Sign in a delivery” and stay everywhere else."})],
   [el("button",{class:"btn",type:"button",text:"Save supplier",onclick:async()=>{ if(await saveDoc("suppliers",id,{name:name,contact:contact.value.trim(),orderDay:orderDay.value.trim(),cutoff:cutoff.value.trim(),delivers:delivers.value.trim(),minOrder:minOrder.value.trim(),notes:notes.value.trim(),noDeliver:!brings.checked})){closeDlg(); toast("Supplier saved");} }}),cancelBtn()]);
}
const supInfo=name=>{ const d=S.suppliers[slug(name)]; return d?[d.contact,d.orderDay&&"order "+d.orderDay+(d.cutoff?" by "+d.cutoff:""),d.delivers&&"delivers "+d.delivers,d.minOrder&&"minimum "+d.minOrder].filter(Boolean).join(" · "):""; };
function viewSuppliers(){
  const count={}; S.ingredients.forEach(i=>{ if(i.supplier) count[i.supplier]=(count[i.supplier]||0)+1; }); Object.keys(S.suppliers).forEach(k=>{ const n=S.suppliers[k].name; if(n&&!(n in count)) count[n]=0; });
  const names=Object.keys(count).sort(), off=noDelivery();
  return [el("h2",{text:"Suppliers"}),el("p",{class:"muted",text:"Add how and when to order from each supplier. It shows on the weekly order."}),el("div",{class:"bar"},el("button",{class:"btn ghost",type:"button",text:"Add a supplier",onclick:()=>addDlg("Add a supplier","Supplier name",null,async n=>{supplierDlg(n); return false;})})),
    el("div",{class:"sheet"},names.length?names.map(n=>el("button",{class:"row",type:"button",onclick:()=>supplierDlg(n)},el("span",{class:"grow"},el("span",{text:n}),el("div",{class:"small muted",text:[count[n]+" item"+(count[n]===1?"":"s"),supInfo(n),off.has(slug(n))&&"no delivery check"].filter(Boolean).join(" · ")})),!supInfo(n)&&el("span",{class:"tag plain",text:"No details yet"}))):emptyRow("No suppliers yet."))];
}

/* ---------- views: team ---------- */
/* RotaCloud's own colour for each role. The names are in app.css as rc-1 to rc-8. Two of them share a colour in RotaCloud too. A role that isn't here, or a shift typed in by hand, stays teal. */
const ROLECOL={"kitchen":1,"floor":2,"host":3,"coffee machine":4,"table clearer/runner":5,"potwash":6,"admin":7,"floor lead & support":8,"ipad server":8}, roleCls=a=>{ const k=String(a||"").toLowerCase().replace(/\s+/g," ").trim(), n=Object.prototype.hasOwnProperty.call(ROLECOL,k)&&ROLECOL[k]; return n?" rc rc-"+n:""; };
/* A day with two roles shows each part in its own colour */
const shiftBits=(s,txt)=>{ if(!s||!s.s) return [txt==="Holiday"?el("span",{class:"hol",text:txt}):txt]; const P=(s.parts||[]).filter(p=>p.a); return P.length?s.parts.map(p=>el("span",{class:"on"+roleCls(p.a)},p.s+"–"+p.e,p.a&&el("span",{class:"area",text:p.a}))):[el("span",{class:"on"},txt)]; };
function viewRota(){
  const mon=mondayOf(daysAgo(-7*S.week)), wk=dayKey(mon), sh=(S.rota[wk]||{}).shifts||{}, dir=lvl()>=2, mgr=dir&&!Look.on(), ed=mgr||!dir&&sees("rota",2); /* ed: may change one shift at a time */
  const end=new Date(mon); end.setDate(end.getDate()+6);
  const ph=RotaPh.on(), tools=[], out=[el("h2",{text:"Rota"}),el("div",{class:ph?"bar rphbarw":"bar"},el("button",{class:"btn quiet",type:"button","aria-label":"Earlier week",text:ph?"‹":"Earlier week",onclick:()=>{S.week--; render();}}),
    el("strong",{text:mon.toLocaleDateString("en-GB",{day:"numeric",month:"short"})+" to "+end.toLocaleDateString("en-GB",{day:"numeric",month:"short"})}),
    el("button",{class:"btn quiet",type:"button","aria-label":"Later week",text:ph?"›":"Later week",onclick:()=>{S.week++; render();}}))];
  if(mgr) tools.push(el("div",{class:"bar"},btnTo("Bring in a RotaCloud rota",()=>RotaIn.dlg())));
  if(!S.team.length){ out.push(...tools,el("div",{class:"sheet"},el("div",{class:"empty",text:"Add the team first, under HR, Staff profiles."}))); return out; }
  if(dir) tools.push(RotaIn.undoLine(wk));
  if(!ph) out.push(...tools); /* on a phone the rota comes first and these go under it */
  let total=0,cost=0;
  const cell=(m,idx)=>{ const off=onLeave(m.id,dayKey(new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()+idx))); const s=off?null:(sh[m.id]||{})[idx], txt=dir&&(off||s&&s.off)?"Holiday":s&&s.s?s.s+"–"+s.e:"Off", ar=s&&s.parts?shiftAreas(s):""; return {s,txt,ar}; };
  const body=S.team.map(m=>{ let h=0; const cells=DAYS.map((d,idx)=>{ const {s,txt,ar}=cell(m,idx); h+=shiftHours(s);
      return el("td",null,ed?el("button",{type:"button",class:s&&s.s?"shift":"","aria-label":m.name+" "+d+" "+txt+(ar?" "+ar:""),onclick:()=>shiftDlg(wk,m,idx)},shiftBits(s,txt)):el("div",{class:s&&s.s?"shift":"muted"},shiftBits(s,txt))); });
    total+=h; cost+=h*((S.staff[m.id]||{}).rate||0);
    return el("tr",null,el("td",null,m.name),cells,dir&&el("td",null,r2(h)+" h")); });
  if(ph) out.push(RotaPh.view({wk,team:S.team,cell,ed,dir,open:(m,i)=>shiftDlg(wk,m,i)}));
  else out.push(el("div",{class:"scroll"},el("table",{class:"rota rotawk"},el("thead",null,el("tr",null,el("th",{text:"Name"}),DAYS.map((d,i)=>{ const k=addDays(wk,i); return el("th",{class:k===today()?"now":null,"aria-label":longDate(k),text:d+" "+(+k.slice(8))}); }),dir&&el("th",{text:"Hours"}))),el("tbody",null,body))));
  if(!dir){ out.push(el("p",{class:"muted",text:ed?"Tap a shift to change it. Bringing in a whole rota is for directors.":"Only a director can change the rota."})); return out; }
  out.push(el("p",{class:"muted",text:r2(total)+" hours planned after breaks, about "+cash(cost)+" in wages."}));
  if(ph) out.push(...tools);
  if(mgr){ const prev=new Date(mon); prev.setDate(prev.getDate()-7); const pk=dayKey(prev);
    if(S.rota[pk]&&!S.rota[wk]) out.push(el("div",{class:"bar"},el("button",{class:"btn ghost",type:"button",text:"Copy last week’s rota",onclick:async()=>{ if(await saveDoc("rota",wk,{week:wk,shifts:JSON.parse(JSON.stringify(S.rota[pk].shifts||{}))})) toast("Copied"); }}))); }
  return out;
}
const viewPeople=()=>People.view(), viewRoles=()=>People.roles();

/* ---------- views: business ---------- */
function periodStats(from,to){
  const o={net:0,cogs:0,itemNet:0,noRec:0,gaps:0,wages:0,waste:0,checks:0,problems:0,hours:0,labour:0,days:0};
  for(let i=from;i>=to;i--){ const k=dayKey(daysAgo(i)), s=S.sales[k];
    if(s){ o.net+=s.net||0; (s.items||[]).forEach(it=>{const r=matchRec(it.n); if(!r) o.noRec+=it.q||0; else if(gapIn(recipeCalc(r))) o.gaps+=it.q||0; if(r){o.cogs+=costW(r)*(it.q||0); o.itemNet+=exVat(r)*(it.q||0);} }); }
    const ents=entriesOf(k); if(ents.some(isDaily)) o.days++;
    ents.forEach(e=>{ if(e.kind==="waste") o.waste+=e.cost||0; if(isDaily(e)) o.checks++; if(e.status==="fail") o.problems++; });
    const h=hoursFor(k); for(const id in h){ const p=h[id]*((S.staff[id]||{}).rate||0); o.hours+=h[id]; o.labour+=p; if(s) o.wages+=p; } }
  return o;
}
function salesChart(){
  const small=innerWidth<700, N=small?7:14, keys=[]; for(let i=N-1;i>=0;i--) keys.push(dayKey(daysAgo(i)));
  const vals=keys.map(k=>(S.sales[k]||{}).net||0), max=Math.max(1,...vals), W=50*N,H=200,bw=50;
  let s='<svg viewBox="0 0 '+W+' '+(H+34)+'" role="img" aria-label="Sales before VAT for the last '+N+' days">';
  vals.forEach((v,i)=>{ const h=Math.round(v/max*(H-24)), x=i*bw+6, d=keyDate(keys[i]);
    s+='<rect x="'+x.toFixed(1)+'" y="'+(H-h)+'" width="'+(bw-12).toFixed(1)+'" height="'+Math.max(h,1)+'" rx="4" fill="var(--accent)"/>';
    if(v) s+='<text x="'+(x+(bw-12)/2).toFixed(1)+'" y="'+(H-h-6)+'" text-anchor="middle" font-size="13" fill="var(--ink)">'+Math.round(v).toLocaleString("en-GB")+'</text>';
    s+='<text x="'+(x+(bw-12)/2).toFixed(1)+'" y="'+(H+20)+'" text-anchor="middle" font-size="13" fill="var(--muted)">'+d.getDate()+'</text>'; });
  const w=el("div",{class:"chart"}); w.innerHTML=s+'</svg>'; return w;
}
function menuEngineering(){
  const agg=new Map(); for(const k in S.sales) (S.sales[k].items||[]).forEach(it=>{const r=matchRec(it.n); if(!r||r.type!=="dish") return; agg.set(r,(agg.get(r)||0)+(it.q||0));});
  const rows=[...agg].map(([r,q])=>({r,q,m:exVat(r)-costW(r)})); if(rows.length<2) return null;
  const aq=rows.reduce((s,x)=>s+x.q,0)/rows.length, am=rows.reduce((s,x)=>s+x.m,0)/rows.length;
  rows.forEach(x=>{const pop=x.q>=aq, mar=x.m>=am; x.cls=pop&&mar?["ok","Star","Keep it and show it off"]:pop?["warn","Workhorse","Popular but thin. Nudge the price or trim the cost"]:mar?["warn","Sleeper","Good margin. Sell it harder"]:["fail","Dog","Sells little and earns little. Rework or drop"];});
  return rows.sort((a,b)=>b.q*b.m-a.q*a.m);
}
/* What needs doing, for whoever is signed in. Each line: how urgent, the words, and the page that sorts it. */
function alerts(){
  const a=[], n=(x,one,many)=>x+" "+(x===1?one:many), add=(cls,t,grp,tab,cat)=>a.push([cls,t,grp&&(()=>go(grp,tab,cat))]);
  const ents=entriesOf(today()), cold=DayGaps.inUse(S.units,enOf(today())).filter(u=>u.type!=="hot"&&!ents.some(e=>e.unit===u.id&&e.kind==="temp")).length;
  if(cold&&openOn(today())) add("warn",n(cold,"fridge or freezer has","fridges and freezers have")+" no temperature logged today.","kitchen","today","temps");
  const oa=openActions().length; if(oa) add("fail",n(oa,"action is","actions are")+" waiting to be sorted.","kitchen","today");
  const od=daysBetween(dayKey(daysAgo(7)),dayKey(daysAgo(1))).filter(k=>!dayClosed(k)).length; if(od) add("warn",n(od,"day","days")+" in the last week "+(od===1?"hasn’t":"haven’t")+" been closed.","kitchen","today");
  const un=allergenItems().filter(d=>!d.checked).length; if(un) add("fail",n(un,"dish on the menu has","dishes on the menu have")+" allergens not checked against the labels.","kitchen","allergens");
  const aw=Alg.mine().length; if(aw) add("warn",n(aw,"allergen change is","allergen changes are")+" waiting for you to sign off.","kitchen","allergens","signoffs");
  const an=Alg.news().length; if(an) add("warn",n(an,"allergen change has","allergen changes have")+" been signed off since you last looked.","kitchen","allergens","signoffs");
  if(TIMEOFF&&boss()&&lvl()<2){
    const lw=Object.keys(S.leave).filter(k=>S.leave[k].status==="asked").length; if(lw) add("warn",n(lw,"time off request is","time off requests are")+" waiting for an answer.","team","leave"); }
  if(boss()){
    const nx=dayKey(mondayOf(daysAgo(-7))), sh=(S.rota[nx]||{}).shifts||{}; if(lvl()>=2&&S.team.length>1&&!Object.values(sh).some(d=>Object.values(d||{}).some(Boolean))) add("warn","Next week’s rota hasn’t been started.","team","rota");
    fileList().forEach(f=>{ if(f.missing) return; const c=certState(f.expires); if(c==="fail") add("fail",f.name+(f.every?" was due on ":" ran out on ")+niceDate(f.expires)+".",...Docs.at(f)); else if(c==="warn") add("warn",f.name+(f.every?" is due on ":" runs out on ")+niceDate(f.expires)+".",...Docs.at(f)); });
    const nf=fileList().filter(f=>f.missing&&!f.who).length; if(nf) add("warn",n(nf,"document or check has","documents and checks have")+" nothing on file yet.","biz","files");
    S.team.forEach(m=>{const st=S.staff[m.id]||{}; [["foodHygiene","food hygiene certificate"],["allergen","allergen training"]].forEach(([f,t])=>{const c=certState(st[f]), pg=lvl()>=2?["hr","people"]:[]; if(c==="fail") add("fail",m.name+"’s "+t+" has run out.",...pg); else if(c==="warn") add("warn",m.name+"’s "+t+" runs out on "+niceDate(st[f])+".",...pg);});
      if(lvl()>=2&&ROLES[m.role]&&!m.pinHash&&!m.off) add("warn",m.name+" is a "+m.role+" with no PIN, so they can’t sign in yet.","hr","people"); });
    if(lvl()>=2) Away.due().forEach(d=>add(d.bad?"fail":"warn",d.name+"’s "+d.say+niceDate(d.day)+".","hr","people"));
  }
  if(S.me&&S.me.prices){ const np=S.ingredients.filter(i=>i.review&&!(i.packCost>0)).length; if(np) add("warn",n(np,"ingredient needs","ingredients need")+" a price from you.","menu","ingredients","noprice"); }
  More.alerts(add,n);
  const ow=Object.keys(S.orders).filter(k=>!S.orders[k].received).length; if(ow) add("warn",n(ow,"order hasn’t","orders haven’t")+" been checked in yet.","stock","sunday","sent");
  const low=sees("order")?orderLines().length:0; if(low) add("warn",n(low,"stock item is","stock items are")+" below the top-up level.","stock","orders");
  const thin=costs()?S.recipes.filter(r=>{const g=gpOf(r); return onMenu(r)&&g!=null&&g<tgtOf(r)-0.05;}).length:0; if(thin) add("warn",n(thin,"menu item is","menu items are")+" well under the profit target.","menu","menugp");
  return a.sort((p,q)=>(p[0]==="fail"?0:1)-(q[0]==="fail"?0:1));
}
const alertRows=al=>el("div",{class:"sheet"},al.length?al.map(([c,t,fn])=>el(fn?"button":"div",{class:"row",type:fn?"button":null,onclick:fn||null},el("span",{class:"tag "+c,text:c==="fail"?"Now":"Soon"}),el("span",{class:"grow",text:t}),fn&&el("span",{class:"muted","aria-hidden":"true",text:"›"}))):el("div",{class:"empty",text:"Nothing needs you right now."}));

/* ---------- to-do lists ---------- */
const mineToo=t=>t.area==="home"||t.who===S.me.id||t.who==="all"||t.who==="role:"+S.me.role||role()==="K"&&t.who==="role:Team"; /* a kitchen assistant is one of the team, with Prep and Waste as well */
const todoFor=t=>t.who==="all"?"Everyone":t.who==="role:Chef"?"All chefs":t.who==="role:Manager"?"All managers":t.who==="role:Director"?"Both directors":t.who==="role:Team"?"All team members":t.who==="role:Kitchen assistant"?"All kitchen assistants":t.who===S.me.id?"You":((S.team.find(m=>m.id===t.who)||{}).name||"Someone who has left");
const DAYN=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"], wday=k=>keyDate(k).getDay()||7;
const repeatWord=t=>!t.repeat?"":t.repeat==="days"?(t.days==="1234567"?"every day":"every "+[...t.days].map(n=>DAYN[n-1]).join(", ")):t.repeat==="week"?"every "+keyDate(t.due).toLocaleDateString("en-GB",{weekday:"long"}):t.repeat==="2week"?"every 2 weeks":t.repeat==="month"?"every month":"every 3 months";
/* Directors can split their list into Work and Home. Home jobs never leave the server for anyone else. */
const inArea=t=>!S.area||(S.area==="home")===(t.area==="home");
const areaChips=()=>lvl()>=2?el("div",{class:"chips areas",role:"group","aria-label":"Which jobs"},[["","Both"],["work","Work"],["home","Home"]].map(([k,n])=>el("button",{class:"chip",type:"button","aria-pressed":String((S.area||"")===k),text:n,onclick:()=>{S.area=k; render();}}))):null;
const PRI={1:["fail","First"],2:["warn","High"],3:["ok","Medium"]}, priTag=t=>PRI[t.priority]&&el("span",{class:"tag "+PRI[t.priority][0],text:PRI[t.priority][1]});
const daysApart=(a,b)=>Math.round((Date.UTC(...b.split("-").map((x,i)=>i===1?x-1:+x))-Date.UTC(...a.split("-").map((x,i)=>i===1?x-1:+x)))/864e5);
/* Does this job fall on that day, counting its repeats? */
function fallsOn(t,k){ if(!t.due||t.done) return false; if(t.due===k) return true; if(!t.repeat||k<t.due) return false; if(t.repeat==="days") return t.days.includes(wday(k)); const n=daysApart(t.due,k); if(t.repeat==="week") return n%7===0; if(t.repeat==="2week") return n%14===0;
  const [y,m,d]=k.split("-").map(Number), [y0,m0]=t.due.split("-").map(Number); return d===Math.min(+(t.days||t.due.slice(8)),new Date(y,m,0).getDate())&&((y-y0)*12+m-m0)%(t.repeat==="month"?1:3)===0; }
const isToday=ms=>!!ms&&dayKey(new Date(ms))===today();
function todos(){ return Object.keys(S.todos).map(id=>Object.assign({id:id},S.todos[id])).sort((a,b)=>!!a.done-!!b.done||(a.done?b.doneAt-a.doneAt:(a.due||"9").localeCompare(b.due||"9")||(a.time||"99").localeCompare(b.time||"99")||(a.priority||4)-(b.priority||4)||a.at-b.at)); }
async function todoTick(t,undo){ const cur=S.todos[t.id]; if(!cur) return; const was=Object.assign({},cur), on=undo?false:!cur.done;
  if(cur.repeat){ if(on){cur.lastDone=Date.now(); cur.lastBy=S.me.name; cur.steps=(cur.steps||[]).map(x=>({t:x.t,d:false})); cur.prevDue=cur.due; if(Stand.is(cur)) cur.ext=StandLook.plain(cur); cur.due=addDays(cur.due>today()?cur.due:today(),1);} else {cur.lastDone=null; cur.due=cur.prevDue||cur.due;} } else { cur.done=on; cur.doneBy=on?S.me.name:""; cur.doneAt=on?Date.now():null; }
  render(true); if(!await save([{op:"todoDone",id:t.id,done:on,due:was.repeat&&on?was.due:undefined}])&&S.todos[t.id]){ S.todos[t.id]=was; render(true); } }
function todoRow(t,done){ const fin=done===true||t.done, late=!fin&&t.due&&t.due<today(), now=!fin&&t.due===today()&&t.time&&t.time<=time(Date.now()), can=t.byId===S.me.id||lvl()>=2;
  const home=S.tab==="home", sub=fin?"Done by "+((t.repeat?t.lastBy:t.doneBy)||"someone"):[lvl()>=2&&!S.area&&(t.area==="home"?"Home":t.who===S.me.id&&"Work"),t.list&&S.tv!=="lists"&&t.list,t.who!==S.me.id&&"For "+todoFor(t).replace(/^(You|Everyone|All|Both)/,x=>x.toLowerCase()),t.byId!==S.me.id&&"from "+t.by,t.due&&t.due!==today()&&shortDate(t.due),t.time&&S.tab!=="home"&&t.time,repeatWord(t)].filter(Boolean).join(" · ");
  return el("div",{class:"row"+(fin?" done":"")},el("button",{class:"tick",type:"button","aria-pressed":String(!!fin),"aria-label":(fin?"Not done yet: ":"Done: ")+t.text,text:fin?"✓":"",onclick:()=>todoTick(t,!!fin)}),
    S.tab==="home"&&!fin&&el("span",{class:"at"+(now?" now":""),text:t.due===today()&&t.time||""}),
    el(can&&!fin?"button":"div",{class:"grow plain",type:can&&!fin?"button":null,onclick:can&&!fin?()=>todoDlg(t):null},el("span",{class:"label",text:t.text}),sub&&el("div",{class:"small muted",text:sub}),t.notes&&!fin&&!Social.isPost(t)&&el("div",{class:"small",text:t.notes})),
    !fin&&priTag(t),!fin&&Waits.tag("todos",t.id),
    late?el("span",{class:"tag fail",text:"Late"}):now?el("span",{class:"tag warn",text:"Due now"}):t.due===today()&&!fin&&S.tab!=="home"?el("span",{class:"tag warn",text:"Today"}):null,
    !fin&&!Social.isPost(t)&&(t.steps||[]).length>0&&el("div",{class:"steps"},t.steps.map(x=>el("label",null,el("input",{type:"checkbox",checked:x.d,onchange:e=>stepTick(t,x.t,e.target.checked)}),el("span",{class:x.d?"off":"",text:x.t}))))); }
async function stepTick(t,s,on){ const c=S.todos[t.id], x=c&&(c.steps||[]).find(y=>y.t===s); if(!x) return; x.d=on; render(true); if(!await save([{op:"todoStep",id:t.id,t:s,done:on}])){ x.d=!on; render(true); } }
/* What a job said when its box was opened, so saving never undoes a change someone else made since */
const todoSaw=t=>t?["text","who","due","time","repeat","days","priority","list","section","notes","remind","area"].reduce((o,k)=>{ o[k]=t[k]||""; return o; },{steps:(t.steps||[]).map(x=>x.t).join("\n"),ticks:Object.fromEntries((t.steps||[]).map(x=>[x.t,!!x.d]))}):undefined;
function todoDlg(t,pre){
  if(Social.isPost(t)&&lvl()>=2) return Social.open(t); const saw=todoSaw(t);
  const v=t||pre||{area:S.area==="home"?"home":""}, tx=el("input",{type:"text",maxlength:"200",value:v.text||""}), due=el("input",{type:"date",value:v.due||""}), tm=el("input",{type:"time",value:v.time||""}); let days=v.days&&v.repeat==="days"?v.days:"", area=v.area==="home"?"home":"", pri=v.priority||4;
  const opts=[[S.me.id,"Me"],["all","Everyone"],["role:Director","Directors"],["role:Manager","Managers"],["role:Chef","Chefs"],["role:Kitchen assistant","Kitchen assistants"],["role:Team","Team members"],...S.team.filter(m=>m.id!==S.me.id).map(m=>[m.id,m.name])].filter(([k])=>partOn("todos")||k===S.me.id||k==="role:Director"||(S.team.find(m=>m.id===k)||{}).role==="Director"||(t&&t.who===k)); /* with the team’s list off, they’d never see it */
  const w=el("select",null,opts.map(([k,x])=>el("option",{value:k,text:x,selected:k===v.who}))), rep=el("select",null,[["","Just once"],["days","Certain days"],["week","Every week"],["2week","Every 2 weeks"],["month","Every month"],["quarter","Every 3 months"]].map(([k,x])=>el("option",{value:k,text:x,selected:k===(v.repeat||"")})));
  const pick=(label,L,get,set)=>{ const b=el("div",{class:"chips",role:"group","aria-label":label}), d=()=>b.replaceChildren(...L.map(([k,n])=>el("button",{class:"chip",type:"button","aria-pressed":String(get(k)),text:n,onclick:()=>{set(k); d();}}))); d(); b.draw=d; return b; };
  const dw=pick("Which days",DAYN.map((n,i)=>[i+1,n]),i=>days.includes(i),i=>{days=days.includes(i)?days.replace(String(i),""):days+i;}); dw.hidden=rep.value!=="days"; rep.addEventListener("change",()=>{ if(rep.value==="days"&&!days) days="1234567"; dw.hidden=rep.value!=="days"; dw.draw(); });
  const whoF=lvl()>=1&&field("Who’s it for?",w), own=!t||t.byId===S.me.id, ar=lvl()>=2&&own&&pick("Work or home",[["","Work"],["home","Home, only I can see it"]],k=>area===k,k=>{area=k; whoF.hidden=k==="home"; lists();}); if(whoF) whoF.hidden=area==="home";
  const list=el("input",{type:"text",maxlength:"40",value:v.list||"",list:"dl-list"}), sec=el("input",{type:"text",maxlength:"40",value:v.section||"",list:"dl-sec"}), dl=el("datalist",{id:"dl-list"}), ds=el("datalist",{id:"dl-sec"}), uniq=f=>[...new Set(todos().filter(x=>!x.done&&mineToo(x)&&(x.area==="home")===(area==="home")).map(f).filter(Boolean))].map(x=>el("option",{value:x})), lists=()=>{dl.replaceChildren(...uniq(x=>x.list)); ds.replaceChildren(...uniq(x=>x.section));}; lists();
  const notes=el("textarea",{maxlength:"1000"}), steps=el("textarea",{maxlength:"3000",placeholder:"One step on each line"}), rem=el("input",{type:"checkbox",checked:!!v.remind}); notes.value=v.notes||""; steps.value=(v.steps||[]).map(x=>x.t).join("\n");
  const quick=el("div",{class:"chips"},[["Today",0],["Tomorrow",1],["Next week",7]].map(([n,d])=>el("button",{class:"chip",type:"button",text:n,onclick:()=>{due.value=addDays(today(),d);}})));
  const send=async()=>{ if(!tx.value.trim()){toast("Type what needs doing."); return;} if(rep.value==="days"&&!days){toast("Pick at least one day."); return;} if(rem.checked&&!tm.value){toast("Put in a time for the reminder."); return;} if(rem.checked) askNotify(); const was=v.steps||[];
    if(await save([{op:"todo",id:t?t.id:undefined,saw:saw,data:{text:tx.value.trim(),who:lvl()>=1?w.value:t?t.who:S.me.id,due:due.value,time:tm.value,repeat:rep.value,days:days,area:area,priority:pri,list:list.value.trim(),section:sec.value.trim(),notes:notes.value.trim(),ext:v.ext,remind:rem.checked,steps:steps.value.split("\n").map(x=>x.trim()).filter(Boolean).map(x=>({t:x,d:was.some(y=>y.t===x&&y.d)}))}}])){closeDlg(); toast(t?"Saved":"Added");} };
  openDlg(t?"Change this job":"Add a job",[field("What needs doing?",tx),ar,quick,el("div",{class:"two"},field("Day",due),field("Time (optional)",tm)),field("How often?",rep),dw,whoF,
    el("details",{class:"more",open:!!(v.notes||v.list||(v.steps||[]).length||v.remind||pri<4)},el("summary",{text:"Steps, notes, list, priority and reminder"}),field("Steps",steps),field("Notes",notes),el("div",{class:"two"},field("List",list),field("Heading in the list",sec)),dl,ds,el("p",{class:"f",text:"Priority"}),pick("Priority",[[1,"First"],[2,"High"],[3,"Medium"],[4,"Normal"]],k=>pri===k,k=>{pri=k;}),el("label",{class:"chk"},rem," Remind me at that time, if HQ is open"))],
   [el("button",{class:"btn",type:"button",text:t?"Save":"Add it",onclick:send}),t&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove this job?",t.text+(t.repeat?" It won’t come back again.":""),"Remove",()=>delDoc("todos",t.id))}),cancelBtn()]); if(!t&&!pre) tx.focus();
}
/* One line, typed fast. The day, time and repeat are read from the words and shown before it is added. */
const whenWord=o=>[o.due&&(o.due===today()?"Today":o.due===addDays(today(),1)?"Tomorrow":shortDate(o.due)),o.time,repeatWord(o)].filter(Boolean).join(" · ");
/* The round + button. For directors it is a list of things to add. Everyone else goes straight to adding a job. */
const SHORTCUTS=[
  ["A to-do","Type it and when, like “bins Tuesday 7pm”",()=>quickDlg()],
  ["Something for home","Who’s doing what for the family. Only you two see it",()=>Fam.quick(),()=>Fam.on()],
  ["A new dish","Opens a blank recipe. Nobody else sees it until it’s finished",()=>recipeDlg(null,"dish"),()=>!!S.me.prices],
  ["An ingredient","Name, pack size and price",()=>ingDlg()],
  ["An invoice","Drop in the PDFs, or pick them",()=>Bills.add(),()=>!!S.me.prices&&Bills.ready],
  ["The rota","Drop in the RotaCloud PDF, or pick it",()=>RotaIn.dlg()],
  ["The week’s hours","Drop in RotaCloud’s payroll file and the Sage report",()=>Hours.dlg(),()=>Hours.can()]
];
function addSomething(){
  if(lvl()<2) return quickDlg();
  openDlg("What do you want to add?",[el("div",{class:"sheet shorts"},SHORTCUTS.filter(x=>!x[3]||x[3]()).map(([t,say,open])=>el("button",{class:"row",type:"button","aria-label":t,onclick:()=>{ closeDlg(); open(); }},el("span",{class:"grow"},el("b",{text:t}),el("span",{class:"small muted",text:say})),el("span",{class:"chev","aria-hidden":"true",text:"+"}))))],[cancelBtn()]);
}
function quickDlg(){
  if(!needWho(quickDlg)) return; let area=S.area==="home"&&lvl()>=2?"home":""; const tx=el("input",{type:"text",maxlength:"240",autocomplete:"off",enterkeyhint:"done",placeholder:"Bins every Tuesday 7pm"}), out=el("p",{class:"reads","aria-live":"polite"});
  const get=()=>{const o=readJob(tx.value,today()); if(o.area===null||lvl()<2) o.area=area; return o;};
  const seg=el("div",{class:"chips",role:"group","aria-label":"Work or home"}), draw=()=>{ const o=get(); if(lvl()>=2) seg.replaceChildren(...[["","Work"],["home","Home, only I can see it"]].map(([k,n])=>el("button",{class:"chip",type:"button","aria-pressed":String(o.area===k),text:n,onclick:()=>{area=k; tx.value=tx.value.replace(/ ?@(home|work)\b/gi,""); draw(); tx.focus();}})));
    out.replaceChildren(...(o.text?[el("b",{text:o.text}),el("span",{text:whenWord(o)||"No date"}),o.list&&el("span",{text:"List: "+o.list}),priTag(o)].filter(Boolean):[el("span",{class:"muted",text:"Type the job and when. Try “tomorrow 3pm”, “every weekday at 9”, “5 Jan”, or “#Cleaning” to put it on a list."})])); };
  const add=async()=>{ const o=get(); if(!o.text){toast("Type what needs doing."); return;} if(await save([{op:"todo",data:Object.assign({who:S.me.id},o)}])){ closeDlg(); toast("Added"+(whenWord(o)?": "+whenWord(o):"")); } };
  const go1=el("button",{class:"btn",type:"button",text:"Add it",onclick:add}); tx.addEventListener("input",draw); tx.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); go1.click(); } }); draw();
  openDlg("Quick add",[field("What needs doing, and when?",tx),out,lvl()>=2&&seg],[go1,el("button",{class:"btn ghost",type:"button",text:"More details",onclick:()=>todoDlg(null,get())}),cancelBtn()]); tx.focus();
}
/* ----- reminders: while HQ is open on this device ----- */
function askNotify(){ try{ if("Notification" in window&&Notification.permission==="default") Notification.requestPermission(); }catch(e){} }
const reminded=new Set();
function remindDue(){ if(!who()||!S.me) return; const now=time(Date.now()), from=time(Date.now()-6e5);
  todos().forEach(t=>{ const key=t.id+t.due+t.time; if(!t.remind||t.done||!mineToo(t)||t.due!==today()||t.time>now||(from<now&&t.time<from)||reminded.has(key)) return; reminded.add(key); toast("Reminder: "+t.text);
    try{ if("Notification" in window&&Notification.permission==="granted"&&navigator.serviceWorker) navigator.serviceWorker.ready.then(r=>r.showNotification(t.text,{body:"Due at "+t.time,icon:"icon-180.png",tag:key})); }catch(e){} }); }
setInterval(remindDue,3e4);
/* Jobs most café owners repeat. Each opens the normal job form, so nothing is added without being looked at. */
const REGULAR=[["Count the stock","week",1,"09:00"],["Send the weekly order","week",1,"10:00"],["Do the wages","week",1,"11:30"],["Go through last week’s sales, food cost and waste","week",1,"13:00"],["Sign last week’s food safety review","week",1,"14:00"],["Do next week’s rota","week",1,"14:30"],["Look at yesterday’s sales","days","3456","09:00"],["Answer the team’s requests","days","23456","15:00"],["Pay supplier bills","week",5,"11:00"],["VAT return","quarter",0,""]];
function regularDlg(){
  const have=todos().filter(t=>t.repeat).map(t=>t.text), nextW=n=>{let k=today(); while(wday(k)!==n) k=addDays(k,1); return k;}, dom=n=>{let k=today(); while(+k.slice(8)!==n) k=addDays(k,1); return k;};
  const left=REGULAR.filter(r=>S.area!=="home"&&!have.includes(r[0])&&(r[1]==="days"||!Stand.on())), job=([t,r,d,at])=>({text:t,repeat:r,days:r==="days"?d:"",time:at,who:S.me.id,due:r==="days"?today():r==="week"?nextW(d):r==="month"?dom(d):""}), mon=left.filter(x=>x[1]==="week"&&x[2]===1);
  openDlg("Regular jobs",[el("p",{class:"muted",text:"Pick one, change the day and time to suit you, then add it. It comes back by itself each time you tick it."}),mon.length>1&&el("button",{class:"btn",type:"button",text:"Add all "+mon.length+" Monday admin jobs",onclick:async()=>{ if(await save(mon.map(x=>({op:"todo",data:job(x)})))){closeDlg(); toast(mon.length+" jobs added, every Monday");} }}),el("div",{class:"names one"},left.map(x=>btnTo(x[0]+(x[1]==="week"?", "+DAYN[x[2]-1]:""),()=>todoDlg(null,job(x))))),btnTo("Something else",()=>todoDlg(null,{area:S.area==="home"?"home":"",repeat:"week",due:today()}))],[el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})]);
}
const TVIEWS=[["today","Today"],["next","Next 7 days"],["cal","Calendar"],["lists","Lists"]];
function viewTodos(){
  const v=S.tv||"today", all=todos().filter(inArea), mine=all.filter(mineToo), open=mine.filter(t=>!t.done);
  const tabs=TVIEWS.concat(lvl()>=1?[["other",lvl()>=2?"Other people’s":"Ones I gave out"]]:[]), out=[el("div",{class:"head"},el("h2",{text:"To-do list"}),el("div",{class:"bar"},lvl()>=2&&btnTo("Regular jobs",regularDlg),btnTo("Add a job",quickDlg,true))),
    el("div",{class:"chips",role:"group","aria-label":"Which view"},tabs.map(([k,n])=>el("button",{class:"chip pick",type:"button","aria-pressed":String(v===k),text:n,onclick:()=>{S.tv=k; render();}}))),v!=="other"&&areaChips()];
  if(v==="today") out.push(Stand.card(),planCard(true)); else if(v==="next") out.push(weekAhead(true)); else if(v==="cal") out.push(...calendar(open));
  else if(v==="other"){ const L=all.filter(t=>!mineToo(t)); out.push(el("div",{class:"sheet"},L.length?L.map(t=>todoRow(t)):emptyRow("Nothing on anyone else’s list."))); }
  else { const names=[...new Set(open.map(t=>t.list||""))].sort((a,b)=>!a-!b||a.localeCompare(b)); if(!open.length) out.push(el("div",{class:"sheet"},emptyRow("Nothing to do.")));
    names.forEach(n=>{ const L=open.filter(t=>(t.list||"")===n), secs=[...new Set(L.map(t=>t.section||""))].sort((a,b)=>!!a-!!b||a.localeCompare(b)); out.push(el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:n||"No list"}),el("span",{class:"count",text:String(L.length)})),secs.map(s=>[s&&el("h4",{class:"part",text:s}),L.filter(t=>(t.section||"")===s).map(t=>todoRow(t))]),el("div",{class:"cardf"},btnTo("Add to this list",()=>todoDlg(null,{list:n,area:L.every(t=>t.area==="home")?"home":""}))))); }); }
  out.push(el("p",{class:"small muted",text:"Tap a job to change it. Finished jobs disappear after two weeks."+(lvl()>=2?" Home jobs are only ever sent to you.":"")})); return out;
}
/* Week or month. Drag a job to another day, or tap it and change the day. */
async function moveJob(id,k){ const c=S.todos[id]; if(!c||c.due===k) return; const was=c.due; c.due=k; render(true); if(await save([{op:"todoMove",id:id,due:k}])) toast("Moved to "+shortDate(k)); else if(S.todos[id]){ S.todos[id].due=was; render(true); } }
function calendar(open){
  const month=S.calV==="month", at=S.calAt||today(), start=month?dayKey(mondayOf(keyDate(monthOf(at)))):dayKey(mondayOf(keyDate(at))), n=month?42:7, sel=S.calDay||today(), step=d=>{ S.calAt=month?monthOf(d<0?addDays(monthOf(at),-1):addDays(monthOf(at),31)):addDays(at,7*d); render(); };
  const days=[]; for(let i=0;i<n;i++) days.push(addDays(start,i)); while(month&&days.length>28&&days[days.length-7].slice(0,7)>at.slice(0,7)) days.length-=7;
  const jobs=k=>open.filter(t=>fallsOn(t,k)).sort((a,b)=>(a.time||"99").localeCompare(b.time||"99")||(a.priority||4)-(b.priority||4));
  const cell=k=>{ const J=jobs(k), c=el("div",{class:"cal"+(k===today()?" now":"")+(k===sel?" sel":"")+(month&&k.slice(0,7)!==at.slice(0,7)?" out":""),"data-day":k},el("button",{class:"caln",type:"button","aria-pressed":String(k===sel),"aria-label":longDate(k)+", "+(J.length||"no")+" job"+(J.length===1?"":"s"),onclick:()=>{S.calDay=k; render();}},el("span",{text:String(+k.slice(8))}),J.length?el("i",{class:"dots",text:"•".repeat(Math.min(3,J.length))}):null),
      J.slice(0,month?3:20).map(t=>el("button",{class:"pill"+(t.area==="home"?" home":"")+(t.due!==k?" later":""),type:"button",draggable:t.due===k?"true":"false","data-id":t.id,text:(t.time?t.time+" ":"")+t.text,ondragstart:e=>{e.dataTransfer.setData("text/plain",t.id); e.dataTransfer.effectAllowed="move";},onclick:()=>todoDlg(S.todos[t.id]?Object.assign({id:t.id},S.todos[t.id]):t)})),month&&J.length>3&&el("span",{class:"small muted morej",text:"+"+(J.length-3)+" more"}));
    c.addEventListener("dragover",e=>{e.preventDefault(); c.classList.add("over");}); c.addEventListener("dragleave",()=>c.classList.remove("over")); c.addEventListener("drop",e=>{e.preventDefault(); c.classList.remove("over"); moveJob(e.dataTransfer.getData("text/plain"),k);}); return c; };
  const J=jobs(sel);
  return [el("div",{class:"bar calbar"},btnTo("‹",()=>step(-1)),el("b",{class:"grow",text:month?keyDate(at).toLocaleDateString("en-GB",{month:"long",year:"numeric"}):shortDate(days[0])+" to "+shortDate(days[6])}),btnTo("›",()=>step(1)),btnTo("Today",()=>{S.calAt=S.calDay=today(); render();}),btnTo(month?"See a week":"See a month",()=>{S.calV=month?"week":"month"; render();})),
    el("div",{class:"calgrid"+(month?" month":"")},DAYN.map(d=>el("div",{class:"calh",text:d})),days.map(cell)),el("p",{class:"small muted calhint",text:"Drag a job to another day, or tap it to change the day."}),
    el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:sel===today()?"Today":longDate(sel)})),J.length?J.map(t=>todoRow(t)):emptyRow("No jobs on this day."),el("div",{class:"cardf"},btnTo("Add a job",()=>todoDlg(null,{due:sel,area:S.area==="home"?"home":""}))))];
}
/* Today, split by time of day */
function planCard(full){
  const now=time(Date.now()), k=today(), mine=todos().filter(t=>mineToo(t)&&inArea(t)&&!Stand.is(t)), open=mine.filter(t=>!t.done), done=mine.filter(t=>t.repeat?isToday(t.lastDone):t.done&&isToday(t.doneAt)), td=open.filter(t=>t.due===k), other=lvl()>=1?todos().filter(t=>!mineToo(t)&&!t.done).length:0;
  const part=t=>!t.time?"any":t.time<"12:00"?"am":t.time<"17:00"?"pm":"eve", cur=now<"12:00"?"am":now<"17:00"?"pm":"eve", G=[["Late",open.filter(t=>t.due&&t.due<k)],["Morning",td.filter(t=>part(t)==="am"),"am"],["Afternoon",td.filter(t=>part(t)==="pm"),"pm"],["Evening",td.filter(t=>part(t)==="eve"),"eve"],["Any time today",td.filter(t=>part(t)==="any")],["No date yet",open.filter(t=>!t.due&&!Social.isPost(t))]].filter(g=>g[1].length);
  const tot=td.length+done.length+G.filter(g=>g[0]==="Late").reduce((n,g)=>n+g[1].length,0);
  return el("section",{class:"card plan"},el("div",{class:"cardh"},el("h3",{text:"Your day"}),tot>0&&el("span",{class:"count",text:done.length+" of "+tot+" done"})),!full&&lvl()>=2&&el("div",{class:"in"},areaChips()),
    G.length?G.map(([n,L,p])=>[el("h4",{class:"part"+(n==="Late"?" late":""),text:n},p===cur&&el("span",{class:"small muted",text:" now"})),L.map(t=>todoRow(t))]):(done.length?Art.row("art-fly","Everything’s done for today. Good vibes only."):full?Art.row("art-cup","Nothing on your list today."):emptyRow("Nothing on your list today.")),
    done.length>0&&el("details",{class:"donebox","data-k":"done"},el("summary",{text:"Done today ("+done.length+")"}),done.map(t=>todoRow(t,true))),
    el("div",{class:"cardf"},other>0&&el("button",{class:"btn quiet",type:"button",text:other+" on other people’s lists",onclick:()=>{S.tv="other"; go("home","todos");}}),!full&&lvl()>=2&&btnTo("Regular jobs",regularDlg),btnTo("Add a job",quickDlg,!full)));
}
function weekAhead(full){
  const T=todos().filter(t=>mineToo(t)&&inArea(t)&&!t.done), rows=[];
  for(let i=1;i<8;i++){ const k=addDays(today(),i), jobs=T.filter(t=>fallsOn(t,k)), off=Object.values(S.leave).filter(l=>l.status==="ok"&&l.from<=k&&l.to>=k).map(l=>l.name), on=rotaFor(keyDate(k)).length, req=openReqs().filter(r=>r.needBy===k);
    rows.push(el("details",{class:"ahead","data-k":"ahead"+k,open:!!full&&jobs.length>0},el("summary",null,el("b",{text:i===1?"Tomorrow":shortDate(k)}),el("span",{class:"small muted",text:[jobs.length?jobs.length+" job"+(jobs.length>1?"s":""):"no jobs",on?on+" on the rota":"no rota yet",off.length&&off.join(" and ")+" off",req.length&&req.length+" request"+(req.length>1?"s":"")+" needed"].filter(Boolean).join(" · ")})),
      jobs.map(t=>el("button",{class:"row",type:"button",onclick:()=>todoDlg(t)},el("span",{class:"at",text:t.time||""}),el("span",{class:"grow"},el("span",{text:t.text}),lvl()>=2&&!S.area&&t.area==="home"&&el("span",{class:"small muted",text:" · Home"})),priTag(t))),req.map(r=>el("button",{class:"row",type:"button",onclick:()=>go("home","requests")},el("span",{class:"at"}),el("span",{class:"grow",text:r.by+" needs: "+r.text}))),
      el("div",{class:"cardf"},btnTo("Add a job",()=>todoDlg(null,{due:k}))))); }
  return el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:"The week ahead"}),!full&&el("button",{class:"btn quiet",type:"button",text:"Calendar",onclick:()=>{S.tv="cal"; go("home","todos");}})),rows);
}

/* ---------- requests ---------- */
const ASK={buy:"Buy something",fix:"Fix or repair",staff:"Staffing or rota",menu:"Menu or recipe",question:"Question",other:"Something else"};
const reqs=()=>Object.keys(S.requests).map(id=>Object.assign({id:id},S.requests[id]));
const openReqs=()=>reqs().filter(r=>r.status==="open").sort((a,b)=>!!b.urgent-!!a.urgent||(a.needBy||"9").localeCompare(b.needBy||"9")||a.at-b.at);
const bosses=()=>S.team.filter(m=>m.role==="Director").map(m=>m.name.split(" ")[0]).join(" and ")||"the directors";
const RST={open:["warn","Waiting for an answer"],back:["warn","Has a question"],yes:["ok","Yes"],no:["fail","No"],done:["ok","Answered"],closed:["plain","Finished"]};
function requestDlg(){
  let kind=""; const t=el("input",{type:"text",maxlength:"200"}), d=el("textarea",{maxlength:"1000"}), by=el("input",{type:"date",min:today()}), u=el("input",{type:"checkbox"}), k=el("div",{class:"chips",role:"group","aria-label":"What’s it about?"});
  const dr=()=>k.replaceChildren(...Object.keys(ASK).map(x=>el("button",{class:"chip",type:"button","aria-pressed":String(kind===x),text:ASK[x],onclick:()=>{kind=x; dr();}}))); dr();
  openDlg("Ask "+bosses(),[el("p",{class:"f",text:"What’s it about?"}),k,field("What do you need?",t),field("Anything else we should know? (optional)",d),field("Needed by (optional)",by),el("label",{class:"chk"},u," It’s urgent")],
   [el("button",{class:"btn",type:"button",text:"Send request",onclick:async()=>{ if(!kind){toast("Pick what it’s about."); return;} if(!t.value.trim()){toast("Type what you need."); return;}
     if(await save([{op:"request",data:{kind:kind,text:t.value.trim(),details:d.value.trim(),needBy:by.value,urgent:u.checked}}])){closeDlg(); toast("Sent to "+bosses());} }}),cancelBtn()]);
}
function answerDlg(r,st){
  const dirs=lvl()>=2, t=el("textarea",{maxlength:"1000"}), job=el("input",{type:"checkbox"}), due=el("input",{type:"date",value:r.needBy&&r.needBy>=today()?r.needBy:today()}), dw=el("label",{class:"f",hidden:true},el("span",{text:"Do it by"}),due); job.addEventListener("change",()=>{dw.hidden=!job.checked;});
  const need=!dirs||st==="back"||(st==="done"&&r.kind==="question"), T={yes:"Say yes",no:"Say no",back:"Ask a question",done:"Reply",open:"Reply"}[st];
  openDlg(T,[el("p",null,el("b",{text:r.by+": "}),r.text),field(need?"Your reply":st==="no"?"Why? (optional, but it helps)":"Add a note (optional)",t),dirs&&st!=="no"&&st!=="back"&&el("label",{class:"chk"},job," Put it on my to-do list"),dw],
   [el("button",{class:"btn",type:"button",text:"Send",onclick:async()=>{ if(need&&!t.value.trim()){toast("Type your reply."); return;} const ops=[{op:"answer",id:r.id,status:st,text:t.value.trim()}]; if(job.checked) ops.push({op:"todo",data:{text:r.text+" (for "+r.by.split(" ")[0]+")",who:S.me.id,due:due.value}});
     if(await save(ops)){closeDlg(); toast(dirs?r.by.split(" ")[0]+" will see your answer":"Sent");} }}),cancelBtn()]); t.focus();
}
function reqRow(r){
  const dirs=lvl()>=2, st=r.status, tag=RST[st]||RST.open, over=r.needBy&&r.needBy<=addDays(today(),1)&&(st==="open"||st==="back"), b=(t,s,main)=>el("button",{class:"btn"+(main?"":" ghost"),type:"button",text:t,"aria-label":t+": "+r.text,onclick:()=>answerDlg(r,s)});
  return el("div",{class:"row req"},el("div",{class:"grow"},el("div",{class:"small muted",text:[dirs&&r.by,ASK[r.kind],shortDate(dayKey(new Date(r.at)))+" at "+time(r.at)].filter(Boolean).join(" · ")}),el("div",{class:"label",text:r.text}),r.details&&el("div",{class:"small",text:r.details}),
      (r.replies||[]).filter(x=>x.t||x.s==="yes"||x.s==="no").map(x=>el("div",{class:"say"+(x.byId===S.me.id?" me":"")},el("b",{text:x.by.split(" ")[0]+": "}),[x.s==="yes"?"Yes.":x.s==="no"?"No.":"",x.t].filter(Boolean).join(" ")))),
    el("div",{class:"tags"},r.urgent&&st!=="closed"&&el("span",{class:"tag fail",text:"Urgent"}),r.needBy&&st!=="closed"&&el("span",{class:"tag "+(over?"warn":"plain"),text:"Needed "+shortDate(r.needBy)}),!(dirs&&st==="open")&&el("span",{class:"tag "+tag[0],text:st==="back"?(dirs?"Waiting for "+r.by.split(" ")[0]:"Needs your reply"):tag[1]})),
    el("div",{class:"acts"},dirs?(st==="open"?(r.kind==="question"?[b("Reply","done",true)]:[b("Yes","yes",true),b("No","no"),b("Ask a question","back")]):st==="back"?[b("Yes","yes"),b("No","no")]:null)
      :[st==="back"&&b("Reply","open",true),["yes","no","done"].includes(st)&&[el("button",{class:"btn",type:"button",text:"Got it","aria-label":"Got it: "+r.text,onclick:async()=>{ await save([{op:"answer",id:r.id,status:"closed"}]); }}),b("Reply","open")],st==="open"&&el("button",{class:"btn quiet",type:"button",text:"Remove","aria-label":"Remove "+r.text,onclick:()=>confirmDlg("Take this request back?",r.text,"Remove",()=>delDoc("requests",r.id))})]));
}
const askedLeave=()=>!TIMEOFF?[]:Object.keys(S.leave).map(id=>Object.assign({id:id},S.leave[id])).filter(l=>l.status==="asked"&&l.to>=today()).sort((a,b)=>a.from.localeCompare(b.from));
const leaveRow=l=>el("div",{class:"row req"},el("div",{class:"grow"},el("div",{class:"small muted",text:l.name+" · Time off"}),el("div",{class:"label",text:shortDate(l.from)+(l.to!==l.from?" to "+shortDate(l.to):"")}),l.note&&el("div",{class:"small",text:l.note})),el("div",{class:"acts"},el("button",{class:"btn",type:"button",text:"Approve",onclick:()=>More.approve(l)}),el("button",{class:"btn ghost",type:"button",text:"Decline",onclick:()=>leaveSet(l.id,"no")})));
/* On a director's home page: everything waiting for their answer. On everyone else's: what they asked for. */
function requestCard(){
  const dirs=lvl()>=2, L=dirs?openReqs():reqs().filter(r=>r.status!=="closed").sort((a,b)=>(a.status==="open")-(b.status==="open")||b.at-a.at), off=dirs?askedLeave():[], tw=dirs&&Tweak.mayAnswer()?Tweak.waiting():[], idea=Ideas.waiting(), gl=Glitch.waiting(), n=L.length+off.length+tw.length+idea.length+gl.length;
  return el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:dirs?"Waiting for your answer":"Ask "+bosses()}),dirs&&n>0&&el("span",{class:"count",text:String(n)})),
    n?[gl.slice(0,5).map(Glitch.row),tw.slice(0,5).map(x=>Tweak.row(x,{name:true,home:true})),tw.length>5&&el("button",{class:"row",type:"button",onclick:()=>go("menu","recipes")},el("span",{class:"grow",text:"See all "+tw.length+" dish changes"})),L.slice(0,5).map(reqRow),off.slice(0,3).map(leaveRow),idea.slice(0,5).map(Ideas.row)]:dirs?Art.row("art-sit","Nobody is waiting for you."):emptyRow("Need something bought, fixed or decided? Ask here and the answer shows here."),
    el("div",{class:"cardf"},(dirs?reqs().length>0:L.length>5)&&el("button",{class:"btn quiet",type:"button",text:"See all requests",onclick:()=>go("home","requests")}),idea.length>0&&el("button",{class:"btn quiet",type:"button",text:"See all ideas",onclick:()=>go("home","ideas")}),gl.length>0&&el("button",{class:"btn quiet",type:"button",text:"See all glitches",onclick:()=>go("home","glitches")}),!dirs&&btnTo("Make a request",requestDlg,true)));
}
function viewRequests(){
  const dirs=lvl()>=2, all=reqs().sort((a,b)=>b.at-a.at), old=x=>dirs?!["open","back"].includes(x.status):x.status==="closed", L=S.cat==="old"?all.filter(old):dirs?openReqs().concat(all.filter(r=>r.status==="back")):all.filter(r=>!old(r));
  return [el("h2",{text:"Requests"}),!dirs&&el("div",{class:"bar"},btnTo("Make a request",requestDlg,true)),pickChips([["",dirs?"Not answered":"Current"],["old",dirs?"Answered":"Finished"]]),
    el("div",{class:"sheet"},L.length?L.map(reqRow):S.cat!=="old"&&dirs?Art.row("art-sit","Nobody is waiting for you."):emptyRow(S.cat==="old"?"Nothing here yet.":"You haven’t asked for anything.")),dirs&&S.cat!=="old"&&askedLeave().length?[el("h3",{text:"Time off"}),el("div",{class:"sheet"},askedLeave().map(leaveRow))]:null,el("p",{class:"small muted",text:dirs?"Managers and chefs only ever see their own requests.":"Only you"+(S.team.filter(m=>m.role==="Director").length===1?" and ":", ")+bosses()+" can see these."})];
}

const openOn=k=>!Cal.shut(k)&&Cal.openDays(k).includes(wday(k)%7);
const weekOrders=()=>{ const y=addDays(today(),-1); return Object.values(S.orders).filter(o=>o.date>=y); }; /* Monday's order, or one sent early on Sunday */
const lastOpen=()=>{ let k=addDays(today(),-1); for(let i=0;i<6&&!openOn(k)&&!S.sales[k];i++) k=addDays(k,-1); return k; };
/* ---------- sales on the directors' home page ---------- */
const PERIODS=[["week","This week"],["last","Last week"],["yest","Yesterday"],["month","This month"],["year","This year"]];
function periodOf(p){
  const y=addDays(today(),-1), mon=dayKey(mondayOf(new Date())), back=(k,m)=>{const [a,b,d]=k.split("-").map(Number), end=new Date(a,b-m,0).getDate(); return dayKey(new Date(a,b-1-m,Math.min(d,end)));};
  if(p==="yest"){ const y=lastOpen(); return {from:y,to:y,pf:addDays(y,-7),pt:addDays(y,-7),was:"the "+keyDate(y).toLocaleDateString("en-GB",{weekday:"long"})+" before"}; }
  if(p==="week") return {from:mon,to:y,pf:addDays(mon,-7),pt:addDays(y,-7),was:"the same days last week"};
  if(p==="last") return {from:addDays(mon,-7),to:addDays(mon,-1),pf:addDays(mon,-14),pt:addDays(mon,-8),was:"the week before"};
  const f=p==="month"?monthOf(today()):today().slice(0,5)+"01-01", m=p==="month"?1:12; return {from:f,to:y,pf:back(f,m),pt:back(y,m),was:p==="month"?"the same days last month":"the same dates last year"};
}
function salesIn(a,b){ const o={n:0,net:0,gross:0,gd:0,covers:0,cg:0,orders:0,og:0,od:0,items:new Map(),trim:0}; for(const k in S.sales){ if(k<a||k>b) continue; const s=S.sales[k], g=s.gross; o.n++; o.net+=s.net||0; if(g!=null){o.gross+=g; o.gd++;} if(s.covers>0){o.covers+=s.covers; if(g!=null) o.cg+=g;} if(s.orders!=null){o.od++; o.orders+=s.orders; if(g!=null) o.og+=g;} if(s.trimmed) o.trim++; (s.items||[]).forEach(i=>{const x=o.items.get(i.n)||{q:0,t:0}; x.q+=i.q||0; x.t+=i.t||0; o.items.set(i.n,x);}); } return o; }
const pounds=v=>"£"+(Math.round(v*100)/100).toLocaleString("en-GB",{minimumFractionDigits:2,maximumFractionDigits:2});
const whole=v=>"£"+Math.round(v).toLocaleString("en-GB");
function barChart(label,cols,was,noTable){
  const max=Math.max(1,...cols.map(c=>Math.max(c.v||0,c.p||0))), step=[1,2,5].flatMap(a=>[1,10,100,1e3,1e4,1e5].map(b=>a*b)).sort((a,b)=>a-b).find(s=>max/s<=4)||1e6, top=Math.ceil(max/step)*step, W=innerWidth<700?400:700,H=190,L=54,bw=(W-L)/cols.length,w=Math.min(24,bw-4), Y=v=>H-v/top*(H-16), every=Math.ceil(cols.length/(W/44)), NS=(t,a)=>{const n=document.createElementNS("http://www.w3.org/2000/svg",t); for(const k in a) n.setAttribute(k,a[k]); return n;};
  const svg=NS("svg",{viewBox:"0 0 "+W+" "+(H+26),role:"img","aria-label":label}), txt=(x,y,t,an)=>{const n=NS("text",{x:x,y:y,"text-anchor":an,"font-size":13,fill:"var(--muted)"}); n.textContent=t; svg.append(n);};
  for(let v=0;v<=top;v+=step){ svg.append(NS("line",{x1:L,x2:W,y1:Y(v),y2:Y(v),stroke:"var(--line)"})); txt(L-6,Y(v)+4,"£"+v.toLocaleString("en-GB"),"end"); }
  const say=el("div",{class:"small muted chartsay","aria-live":"polite",text:"Tap a bar to see its figure."}), line=c=>c.n+": "+(c.v==null?"no sales added":pounds(c.v))+(was&&c.p!=null?" · "+was+": "+pounds(c.p):"");
  cols.forEach((c,i)=>{ const x=L+i*bw+(bw-w)/2, h=Math.max(0,H-Y(c.v||0)), g=NS("g",{class:"col"}), r=Math.min(4,h,w/2); g.append(NS("rect",{x:L+i*bw,y:0,width:bw,height:H+24,fill:"transparent"}));
    if(h>0) g.append(NS("path",{d:"M"+x+" "+H+"V"+(H-h+r)+"Q"+x+" "+(H-h)+" "+(x+r)+" "+(H-h)+"H"+(x+w-r)+"Q"+(x+w)+" "+(H-h)+" "+(x+w)+" "+(H-h+r)+"V"+H+"Z",fill:"var(--accent)"}));
    if(c.p>0) g.append(NS("line",{x1:x-2,x2:x+w+2,y1:Y(c.p),y2:Y(c.p),stroke:"var(--ink)","stroke-width":2.5}));
    ["pointerenter","click"].forEach(e=>g.addEventListener(e,()=>{say.textContent=line(c);})); svg.append(g); if(i%every===0) txt(L+i*bw+bw/2,H+19,c.s,"middle"); });
  return el("div",{class:"chart"},el("div",{class:"small",text:label}),svg,was&&cols.some(c=>c.p>0)&&el("div",{class:"small muted key"},el("i",{class:"kb"})," this time ",el("i",{class:"kl"})," "+was),say,!noTable&&el("details",{"data-k":"figs"},el("summary",{class:"small",text:"See the figures"}),el("table",{class:"figs"},cols.filter(c=>c.v!=null||c.p!=null).map(c=>el("tr",null,el("td",{text:c.n}),el("td",{class:"num",text:c.v==null?"–":pounds(c.v)}),was&&el("td",{class:"num muted",text:c.p==null?"–":pounds(c.p)}))))));
}
/* The café is run by the week, Monday to Sunday. A new week with no sales yet opens on last week. */
const salesPer=()=>{ if(S.per) return S.per; const w=periodOf("week"); return w.from<=w.to&&salesIn(w.from,w.to).n?"week":"last"; };
function weekTable(pr,P,f,a,b){
  const at=k=>S.sales[k]?S.sales[k][f]:null, rows=[], ch=(v,p)=>{ if(v==null||!(p>0)) return el("span",{class:"muted",text:"–"}); const d=v-p, up=d>0; if(Math.abs(d)<0.5) return el("span",{class:"muted",text:"Same"}); return el("span",{class:"delta "+(up?"up":"down")},(up?"▲ ":"▼ ")+whole(Math.abs(d))+" ",el("span",{class:"pc",text:"("+Math.round(Math.abs(d)/p*100)+"%)"})); };
  for(let i=0;i<7;i++){ const k=addDays(P.from,i), v=at(k), l=at(addDays(k,-7)); if(!openOn(k)&&v==null&&l==null) continue; rows.push(el("tr",{class:k>=today()?"muted":""},el("td",{text:shortDate(k)}),el("td",{class:"num",text:v==null?(k===today()?"Tomorrow":k>today()?"":"–"):pounds(v)}),el("td",{class:"num muted",text:l==null?"–":pounds(l)}),el("td",{class:"num"},k<today()?ch(v,l):null))); }
  return el("table",{class:"figs wk"},el("thead",null,el("tr",null,el("th",{text:"Day"}),el("th",{class:"num",text:pr==="week"?"This week":"Last week"}),el("th",{class:"num",text:"Week before"}),el("th",{class:"num",text:"Change"}))),el("tbody",null,rows),el("tfoot",null,el("tr",null,el("th",{text:pr==="week"&&P.to<addDays(P.from,6)?"Week so far":"Whole week"}),el("th",{class:"num",text:pounds(a[f])}),el("th",{class:"num",text:b.n?pounds(b[f]):"–"}),el("th",{class:"num"},ch(a[f],b.n?b[f]:0)))));
}
function salesCard(){
  const pr=salesPer(), wk=pr==="week"||pr==="last", P=periodOf(pr), a=salesIn(P.from,P.to), b=salesIn(P.pf,P.pt), like=a.n>0&&b.n>0&&(wk||Math.abs(a.n-b.n)<=b.n*0.1), vat=a.gd===a.n&&(b.n===0||b.gd===b.n), sell=()=>go("biz","sales");
  if(!figs()) return el("section",{class:"card pad1"},el("div",{class:"cardh"},el("h3",{text:"Sales"})),el("div",{class:"in"},hiddenNote("Sales are hidden.")));
  const chips=el("div",{class:"chips",role:"group","aria-label":"Which days"},PERIODS.map(([k,t])=>el("button",{class:"chip",type:"button","aria-pressed":String(k===pr),text:k==="yest"&&lastOpen()!==addDays(today(),-1)?keyDate(lastOpen()).toLocaleDateString("en-GB",{weekday:"long"}):t,onclick:()=>{S.per=k; render();}})));
  if(!a.n) return el("section",{class:"card pad1"},el("div",{class:"cardh"},el("h3",{text:"Sales"})),el("div",{class:"in"},chips,el("p",{text:P.from>P.to?"This "+pr+" has only just started. Figures show from tomorrow.":P.to<salesFrom()?SALES_NOTE+" Figures show here once the first day is in.":"No sales added for "+(pr==="yest"?shortDate(P.from):"these days")+" yet."}),btnTo("Add sales",sell)));
  const T=(label,v,p,fmt,ok,note)=>{ const has=v!=null&&isFinite(v)&&ok, cmp=has&&like&&p>0, d=cmp?v-p:0, up=d>=0; return el("div",{class:"stat"},el("span",{class:"small muted",text:label}),el("span",{class:"tv"+(has?"":" none"),text:has?fmt(v):"Not known"}),cmp&&Math.abs(d)<0.005?el("span",{class:"small muted",text:"Same"}):cmp?el("span",{class:"small delta "+(up?"up":"down"),text:(up?"▲ ":"▼ ")+fmt(Math.abs(d))+" ("+Math.round(Math.abs(d)/p*100)+"%)"}):has?null:el("span",{class:"small muted",text:note||""})); };
  const n0=v=>Math.round(v).toLocaleString("en-GB"), f=vat?"gross":"net", at=k=>S.sales[k]?S.sales[k][f]:null, cols=[];
  if(pr==="yest"){ const h=(S.sales[P.from]||{}).hours, q=(S.sales[P.pf]||{}).hours; if(h){ const ks=Object.keys(Object.assign({},h,q||{})).map(Number), hr=x=>(x%12||12)+(x<12?"am":"pm"); for(let i=Math.min(...ks);i<=Math.max(...ks);i++) cols.push({n:hr(i)+" to "+hr(i+1),s:hr(i),v:h[i]||0,p:q?q[i]||0:null}); } }
  else if(pr==="year"){ for(let m=0;m<12;m++){ const mm=pad(m+1), sum=(yr,end)=>{const x=salesIn(yr+"-"+mm+"-01",[yr+"-"+mm+"-31",end].sort()[0]); return x.n?x[f]:null;}, yr=+today().slice(0,4), d=new Date(yr,m,1); cols.push({n:d.toLocaleDateString("en-GB",{month:"long"}),s:d.toLocaleDateString("en-GB",{month:"short"}),v:sum(yr,P.to),p:sum(yr-1,P.pt)}); } }
  else { const end=pr==="week"?addDays(P.from,6):pr==="last"?P.to:addDays(monthOf(addDays(P.from,31)),-1); for(let k=P.from,i=0;k<=end;k=addDays(k,1),i++){ let q=addDays(P.pf,i); if(q>P.pt) q=""; if(openOn(k)||at(k)!=null||(q&&at(q)!=null)) cols.push({n:shortDate(k),s:pr==="month"?String(+k.slice(8)):keyDate(k).toLocaleDateString("en-GB",{weekday:"short"}),v:at(k),p:q?at(q):null}); } }
  const best=[...a.items].sort((x,y)=>y[1].t-x[1].t||y[1].q-x[1].q).slice(0,5);
  return el("section",{class:"card pad1 figc"},el("div",{class:"cardh"},el("h3",{text:"Sales"}),el("span",{class:"small muted",text:pr==="yest"?shortDate(P.from):a.n+" day"+(a.n>1?"s":"")+" of sales"})),el("div",{class:"in"},chips,
    el("div",{class:"stats"},T("Sales with VAT",a.gross,b.gross,whole,vat,"some days were typed in without VAT"),T("Sales before VAT",a.net,b.net,whole,true),T("Orders",a.orders,b.orders,n0,a.od===a.n&&(!like||b.od===b.n),"comes with the Lightspeed files"),T("Average order",a.og/a.orders,b.og/b.orders,pounds,a.od===a.n&&a.orders>0&&(!like||b.od===b.n),"comes with the Lightspeed files"),T("Customers",a.covers,b.covers,n0,a.covers>0),T("Average per customer",a.cg/a.covers,b.cg/b.covers,pounds,vat&&a.covers>0)),
    el("p",{class:"small muted",text:like?"Arrows compare with "+P.was+"."+(a.n!==b.n?" Careful: this has "+a.n+" day"+(a.n>1?"s":"")+" of sales added and that has "+b.n+".":""):b.n?"Not compared with "+P.was+", because that has "+b.n+" day"+(b.n>1?"s":"")+" of sales and this has "+a.n+".":P.pf<salesFrom()?"Nothing to compare with yet. "+SALES_NOTE:"Nothing to compare with yet: no sales added for "+P.was+"."}),
    wk&&weekTable(pr,P,f,a,b),
    cols.length?barChart("Sales "+(vat?"with":"before")+" VAT, "+(pr==="yest"?"hour by hour":pr==="year"?"month by month":"day by day"),cols,b.n?(wk?"the week before":P.was):"",wk):el("p",{class:"small muted",text:"Hour by hour shows here once the day has come from Lightspeed."}),
    best.length>0&&[el("h4",{text:"Best sellers"+(a.trim?" (last 5 weeks only)":"")}),el("ol",{class:"best"},best.map(([n,x])=>{const r=matchRec(n); return el("li",null,el("span",{class:"grow",text:n}),el("span",{class:"small muted",text:n0(x.q)+" sold"}),r&&gpOf(r)!=null&&!gapIn(recipeCalc(r))?gpTag(gpOf(r),r):null,el("span",{class:"num",text:pounds(x.t)}));}))],
    el("div",{class:"bar"},el("button",{class:"btn quiet",type:"button",text:"More in Business",onclick:()=>go("biz","overview")}))));
}

/* ---------- home pages ---------- */
const tile=(label,value,note,go2,cls)=>el("button",{class:"tile"+(cls?" "+cls:""),type:"button",onclick:go2},el("span",{class:"small muted",text:label}),el("span",{class:"tv"+(/\d/.test(value)?"":" none"),text:value}),note&&el("span",{class:"small muted",text:note}));
function homeChecks(){ const k=today(), L=listsFor(k), st=L.map(l=>ckState(l,k)), n=st.filter(s=>s.full).length, so=dayClosed(k), all=n===L.length, half=all&&!so&&SignOff.halves().find(d=>d.day===k);
  return el("button",{class:"hero",type:"button",onclick:()=>openDay(k)},so?Art.img("art-cup"):!openOn(k)&&!st.some(x=>x.any)?Art.img("art-bench"):all&&L.length&&!half?thumb():egg(st.reduce((t,s)=>t+(s.total?s.done/s.total:1),0)/Math.max(1,L.length)),el("span",null,el("span",{class:"big",text:so?"Today is closed":!openOn(k)&&!st.some(x=>x.any)?"Not an open day":half?"Delivery check not finished":all?"All checks done":n+" of "+L.length+" checklists done"}),el("span",{class:"muted",text:so?"Closed by "+so.by+" at "+time(so.at)+".":half?half.supplier+": "+half.say+".":all?"Good vibes only. "+(lvl()>=1?"Tap to close the day.":""):"Tap to carry on with today’s checks."}))); }
function homeOn(){ const r=rotaFor(new Date()), inNow=CLOCK?S.team.filter(m=>clockedIn(m.id)):[];
  return el("div",{class:"sheet"},r.length?r.map(x=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:x.m.name}),shiftAreas(x.s)&&el("div",{class:"small muted",text:shiftAreas(x.s)})),CLOCK&&clockedIn(x.m.id)&&el("span",{class:"tag ok",text:"In now"}),el("span",{class:"num",text:x.s.s+" to "+x.s.e}))):emptyRow("Nobody is on the rota today."),
    inNow.filter(m=>!r.some(x=>x.m.id===m.id)).map(m=>el("div",{class:"row"},el("div",{class:"grow",text:m.name}),el("span",{class:"tag ok",text:"In now, not on the rota"})))); }
const btnTo=(t,fn,main)=>el("button",{class:"btn"+(main?"":" ghost"),type:"button",text:t,onclick:fn});
const clockBtn=()=>CLOCK&&btnTo(clockedIn(S.me.id)?"Clock out":"Clock in",clockToggle,true);
/* One line on top that says where the day stands */
function dayLine(){ const k=today(), T=todos().filter(t=>mineToo(t)&&!t.done), late=T.filter(t=>t.due&&t.due<k).length, td=T.filter(t=>t.due===k).length, q=openReqs().length+askedLeave().length, n=(x,a,b)=>x+" "+(x===1?a:b), nx=T.find(t=>t.due===k&&t.time&&t.time>time(Date.now()));
  return [late&&n(late,"job is late","jobs are late"),td?n(td,"job left today","jobs left today"):!late&&"No jobs left today",q&&n(q,"person needs an answer","people need an answer"),nx&&"next is “"+nx.text+"” at "+nx.time].filter(Boolean).join(", ")+"."; }
/* Monday is admin day: what's left of last week, and the order for this one */
function mondayCard(){
  if(wday(today())!==1||Stand.on()) return null; const f=addDays(today(),-7), t=addDays(today(),-1), a=periodStats(7,1), noRate=S.team.filter(m=>!((S.staff[m.id]||{}).rate)&&[0,1,2,3,4,5,6].some(i=>hoursFor(addDays(f,i))[m.id])).length, sent=weekOrders(), so=S.signoffs["week-"+f], sh=Object.values((S.rota[dayKey(mondayOf(daysAgo(-7)))]||{}).shifts||{}).some(d=>Object.values(d||{}).some(Boolean)), sl=salesIn(f,t);
  const row=(ok,title,sub,fn)=>ckRow(dotOf(ok,true),title,sub,fn);
  return el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:"Monday admin"})),
    row(!!sent.length,"Weekly order",sent.length?sent.length+" sent, "+cash(sent.reduce((n,o)=>n+(o.total||0),0)):"Not sent yet",()=>go("stock","sunday")),
    row(false,"Wages for last week",a.hours>0?r2(a.hours)+" clocked hours, "+cash(a.labour)+(noRate?". "+noRate+" with no pay rate, so this is too low":""):CLOCK?"No clocked hours last week":"Not known, because clocking in is switched off",()=>CLOCK?go("team","times"):go("biz","overview")),
    t>=salesFrom()&&row(sl.n>0,"Last week’s sales",sl.n?cash(sl.net)+" before VAT over "+sl.n+" days":"Not added yet",()=>{S.per="last"; sl.n?render():go("biz","sales");}),
    row(false,"Read last week’s report","Sales, the till and the notes for each day",()=>{ S.repWk=f; go("biz","weekrep"); }),
    row(!!so,"Finish the week",so?"Signed off by "+so.by:"Last week isn’t signed off yet",()=>go("kitchen","weekdone",f)),
    row(sh,"Next week’s rota",sh?"Started":"Not started",()=>go("team","rota")));
}
function costCard(){
  if(!figs()) return null; /* the sales card above says they are hidden and has the button */
  const pr=salesPer(), W=periodOf(pr==="last"?"last":"week"), ago=k=>daysApart(k,today()), a=periodStats(ago(W.from),W.to>=W.from?ago(W.to>addDays(today(),-1)?today():W.to):0), keys=[]; for(let k=W.from;k<=addDays(W.from,6)&&k<=today();k=addDays(k,1)) keys.push(k);
  const od=Object.values(S.orders).filter(o=>o.date>=W.from&&o.date<=addDays(W.from,6)), spend=od.reduce((t,o)=>t+(o.total||0),0), fc=a.itemNet>0?a.cogs/a.itemNet:null, lab=a.net>0&&a.wages>0?a.wages/a.net:null /* only days with sales, so a missing day never makes wages look high */, lt=(S.settings.labourTarget||30)/100, ft=1-targetGP();
  const priced=S.recipes.filter(r=>onMenu(r)&&gpOf(r)!=null), hit=priced.filter(r=>gpOf(r)>=tgtOf(r)).length, gaps=priced.filter(r=>gapIn(recipeCalc(r))).length, wl=keys.reduce((n,k)=>n+entriesOf(k).filter(e=>e.kind==="waste").length,0);
  return el("section",{class:"card pad1 figc"},el("div",{class:"cardh"},el("h3",{text:pr==="last"?"Costs, last week":"Costs, this week"})),el("div",{class:"in"},el("div",{class:"tiles"},
      tile("Food cost",fc==null?"Not known yet":pct(fc),fc==null?"needs item sales from Lightspeed":"aim for "+pct(ft)+" or less"+(a.noRec||a.gaps?" · not complete":""),()=>go("biz","overview"),fc!=null&&fc>ft?"over":""),
      tile("Wages",a.labour>0?money(a.labour):"Not known yet",a.labour>0?r2(a.hours)+" hours"+(lab==null?"":" · "+pct(lab)+" of sales, aim for "+pct(lt)+" or less"):CLOCK?"needs pay rates and clocked hours":"clocking in is switched off",()=>CLOCK?go("team","times"):go("biz","overview"),lab!=null&&lab>lt?"over":""),
      tile("Orders sent",od.length?money(spend):"None yet",od.length?od.length+" order"+(od.length>1?"s":"")+" to suppliers":"",()=>go("stock","sunday")),
      tile("Waste",wl?money(a.waste):"None logged",wl?wl+" thing"+(wl>1?"s":"")+" binned":"",()=>go("stock","waste")),
      tile("Dishes hitting profit target",priced.length?hit+" of "+priced.length:S.recipes.some(onMenu)?"No prices yet":"Nothing on the menu yet",gaps?gaps+" have costing gaps, so those look better than they are":"",()=>go("menu","menugp")))));
}
function homeDirector(){
  const o=(n,x)=>{ if(x) x.style.order=n; return x; };
  return [Stand.card(),el("div",{class:"cols"},el("div",null,o(1,WeekSign.card()),o(1,mondayCard()),o(1,Waits.card()),o(2,planCard()),o(3,requestCard()),o(3,Urgent.card()),o(3,Mails.card()),o(6,weekAhead())),el("div",null,o(4,salesCard()),o(4,Day.sellers()),o(4,Week.card()),o(5,costCard()),el("h2",{text:"In the café today"}),homeChecks(),el("h3",{text:"Who’s on",style:"margin:1.2rem 0 .4rem"}),homeOn(),el("h2",{text:"Needs your attention"}),alertRows(alerts()),Changes.card())),Fam.button()];
}
function homeManager(){
  const so=dayClosed(today());
  return [WeekSign.card(),homeChecks(),el("div",{class:"bar"},clockBtn(),btnTo("Report a café problem",problemDlg),!so&&btnTo("Close the day",()=>openDay(today())),S.me.cash&&btnTo("Cash up",()=>go("biz","cash"))),
    Urgent.card(),planCard(),requestCard(),el("h2",{text:"Needs your attention"}),alertRows(alerts()),
    el("div",{class:"head"},el("h2",{text:"Who’s on today"})),homeOn(),
    el("h2",{text:"Jump to"}),el("div",{class:"bar"},TIMEOFF&&btnTo("Time off",()=>go("team","leave")),CLOCK&&btnTo("Timesheets",()=>go("team","times")),btnTo("Weekly order",()=>go("stock","sunday")),btnTo("EHO inspection",()=>go("biz","records")))];
}
function homeChef(){
  const mi=menuIngs(), um=mi.size?mi:usageMap(), used=S.ingredients.filter(i=>um.has(i.id)), todo=used.filter(i=>!labelChecked(i)), noM=S.recipes.filter(r=>onMenu(r)&&!r.method).length;
  const prep=S.recipes.filter(r=>r.prepPar>0), pe=entriesOf(today()).filter(e=>e.kind==="prep"&&e.done&&!Prep.isMark(e.key)).length, pt=Prep.tally(today());
  return [el("h2",{text:"Food safety"}),homeChecks(),
    el("div",{class:"bar"},clockBtn(),btnTo("Log a probe reading",()=>tempDlg({probe:true})),btnTo("Temperatures",()=>openList(today(),"temps")),btnTo("Report a café problem",problemDlg)),
    el("div",{class:"tiles"},
      tile("Allergen labels checked",(used.length-todo.length)+" of "+used.length,mi.size?"for what’s on the menu":"for ingredients in the recipes",()=>go("menu","ingredients","noalg")),
      tile("Prep done",(pt.done+pe)+" of "+(pt.all+prep.length),pt.all+prep.length?"":"nothing marked on today’s sheet yet",()=>go("kitchen","prep"))),
    todo.length?el("div",{class:"bar"},btnTo("Check the next label",()=>ingDlg(todo[0],todo.slice(1).map(i=>i.id)))):null,
    el("h2",{text:"Needs your attention"}),alertRows(alerts()),planCard(),requestCard(),
    noM?el("p",{class:"muted"},noM+" dishes on the menu have no method written. ",btnTo("Open recipes",()=>go("menu","recipes"))):null];
}
function homeTeam(){
  const now=new Date(), mine=[]; for(let i=0;i<7;i++){ const d=daysAgo(-i), x=rotaFor(d).find(r=>r.m.id===S.me.id); if(x) mine.push([dayKey(d),x.s]); }
  return [homeChecks(),el("div",{class:"bar"},clockBtn(),btnTo("Report a café problem",problemDlg),btnTo("Allergens",()=>go("kitchen","allergens"))),planCard(),
    el("div",{class:"head"},el("h2",{text:"Your next shifts"}),TIMEOFF&&btnTo("Ask for time off",leaveDlg)),el("div",{class:"sheet"},mine.length?mine.map(([k,s])=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:k===today()?"Today":longDate(k)}),shiftAreas(s)&&el("div",{class:"small muted",text:shiftAreas(s)})),el("span",{class:"num",text:s.s+" to "+s.e}))):Art.row("art-bench","No shifts on the rota for the next 7 days."))];
}
function viewHome(){
  if(Stand.here()) return Stand.page();
  if(Dash.on()&&!Day.on()) return Dash.page();
  if(lvl()>=2&&Day.on()) return Day.page();
  const h=new Date().getHours(), v={D:homeDirector,M:homeManager,C:homeChef,K:homeTeam,T:homeTeam}[role()]();
  return [el("div",{class:"hello"},el("div",{class:"hi",text:(h<12?"Good morning, ":h<17?"Good afternoon, ":"Good evening, ")+S.me.name.split(" ")[0]}),el("div",{class:"muted",text:longDate(today())}),lvl()>=2&&el("p",{class:"dayline",text:Fam.first()?"At the café: "+dayLine().replace(/^N/,"n"):dayLine()}),Quote.home()),Quote.daily(),Fam.first()&&Fam.card(),StaffOn.card(),lvl()>=2&&Day.bar(),lvl()>=2&&Cal.late(),lvl()>=2&&Fridges.hint(),SignOff.half(),...More.unread(),...v];
}
function viewOverview(){
  if(!figs()) return [el("h2",{text:"The last 7 days"}),hiddenNote(),el("h2",{text:"Needs your attention"}),alertRows(alerts())];
  const late=S.sales[today()]?0:1, a=periodStats(6+late,late), b=periodStats(13+late,7+late) /* today only counts once its sales are in */, tot=dailyList().length;
  const delta=(x,y)=>y>0?(x>=y?"up ":"down ")+Math.abs(Math.round((x-y)/y*100))+"% on the week before":"";
  const fc=a.itemNet>0?a.cogs/a.itemNet:null, lab=a.net>0&&a.wages>0?a.wages/a.net:null /* only days with sales, so a missing day never makes wages look high */, lt=(S.settings.labourTarget||30)/100, ft=1-targetGP();
  const row=(label,value,note,tag)=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:label}),note&&el("div",{class:"small muted",text:note})),tag,el("span",{class:"num",text:value}));
  const out=[Costs.card(),Costs.labourCard(),el("h2",{text:"The last 7 days"}),salesChart(),el("div",{class:"sheet",style:"margin-top:.8rem"},
    row("Sales before VAT",money(a.net),delta(a.net,b.net)||"Add sales on the Sales page to see this fill in."),
    row("Food cost",pct(fc),fc==null?"Needs item sales from Lightspeed and costed recipes.":"Aim for "+pct(ft)+" or less. From what sold and what each recipe costs."+(a.noRec||a.gaps?" Not complete: "+a.noRec+" sold with no recipe, "+a.gaps+" with a costing gap.":""),fc==null?null:a.noRec||a.gaps?el("span",{class:"tag warn",text:"Not complete"}):el("span",{class:"tag "+(fc<=ft?"ok":fc<=ft+0.05?"warn":"fail"),text:fc<=ft?"On target":"Over"})),
    CLOCK&&row("Wages",pct(lab),lab==null?CLOCK?"Needs sales, pay rates and clocked hours.":"Not known, because clocking in is switched off.":money(a.labour)+" for "+r2(a.hours)+" clocked hours. The % uses only days with sales added. Aim for "+pct(lt)+" or less.",lab==null?null:el("span",{class:"tag "+(lab<=lt?"ok":lab<=lt+0.05?"warn":"fail"),text:lab<=lt?"On target":"Over"})),
    row("Waste",money(a.waste),b.waste?money(b.waste)+" the week before":""),
    row("Food safety checks",a.days&&tot?pct(a.checks/(a.days*tot)):"–",a.days+" days with checks logged",a.problems?el("span",{class:"tag fail",text:a.problems+" problem"+(a.problems>1?"s":"")}):null))];
  const inNow=S.team.filter(m=>clockedIn(m.id)); if(CLOCK) out.push(el("p",{class:"muted",text:inNow.length?"Clocked in now: "+inNow.map(m=>m.name).join(", ")+".":"Nobody is clocked in right now."}));
  out.push(el("h2",{text:"Needs your attention"}),alertRows(alerts()));
  const me=menuEngineering(); out.push(el("h2",{text:"What the menu is earning"}));
  out.push(me?el("div",{class:"sheet"},me.map(x=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:x.r.name}),el("div",{class:"small muted",text:x.q+" sold · "+money(x.m)+" profit each · "+x.cls[2]})),el("span",{class:"tag "+x.cls[0],text:x.cls[1]}),el("span",{class:"num",text:money(x.q*x.m)}))))
    :el("div",{class:"sheet"},el("div",{class:"empty",text:"Once item sales from Lightspeed match your recipes, this ranks every dish by how much it sells and how much it earns."})));
  return out;
}
function viewSales(){
  const out=[el("h2",{text:"Sales"}),el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Import from Lightspeed",onclick:importDlg}),el("button",{class:"btn ghost",type:"button",text:"Bring in past sales",onclick:pastSalesDlg}),el("button",{class:"btn ghost",type:"button",text:"Add a day’s total",onclick:salesDayDlg}))];
  if(!figs()) return out.concat(hiddenNote("Sales are hidden."));
  const all=Object.keys(S.sales).sort().reverse(), months=[...new Set(all.map(k=>k.slice(0,7)))], mo=months.includes(S.salesMonth)?S.salesMonth:months[0], keys=all.filter(k=>k.slice(0,7)===mo);
  if(months.length) out.push(field("Month",el("select",{onchange:e=>{ S.salesMonth=e.target.value; e.target.blur(); render(); }},months.map(m=>el("option",{value:m,text:keyDate(m+"-01").toLocaleDateString("en-GB",{month:"long",year:"numeric"}),selected:m===mo})))),el("p",{class:"muted",text:keys.length+(keys.length===1?" day":" days")+", "+pounds(keys.reduce((t,k)=>t+(S.sales[k].net||0),0))+" before VAT."}));
  out.push(el("div",{class:"sheet"},keys.length?keys.map(k=>{const s=S.sales[k]; const un=(s.items||[]).filter(it=>!matchRec(it.n)).length;
    return el("button",{class:"row",type:"button",onclick:()=>salesDetailDlg(k)},el("span",{class:"grow"},el("span",{text:shortDate(k)}),el("div",{class:"small muted",text:(s.items||[]).length?s.items.length+" items"+(un?" · "+un+" with no recipe":""):s.trimmed?s.trimmed+" items":"Total only"})),el("span",{class:"num",text:money(s.net)})); })
    :el("div",{class:"empty",text:SALES_NOTE+" Import a Product Mix export from Lightspeed for each trading day, or just type the day’s total."})));
  return out;
}
function viewRecords(){
  const total=dailyList().length, cells=[];
  for(let i=13;i>=0;i--){ const dt=daysAgo(i), key=dayKey(dt), ents=entriesOf(key).filter(e=>e.kind!=="clock"&&e.kind!=="prep"&&e.kind!=="waste");
    const n=ents.filter(isDaily).length, bad=ents.some(e=>e.status==="fail"), temps=ents.filter(e=>e.value!=null).length;
    const cls=bad?"bad":!ents.length?"":dayClosed(key)||(n>=total&&total)?"full":"part";
    cells.push(el("button",{class:"day "+cls,type:"button","aria-label":longDate(key),onclick:()=>dayDlg(key)},el("div",{class:"small muted",text:dt.toLocaleDateString("en-GB",{weekday:"short"})}),el("div",{class:"d",text:dt.getDate()}),el("span",{class:"dot"}),el("div",{class:"small muted",text:ents.length?n+" checks, "+temps+" temps":"Nothing"}))); }
  const legend=[["var(--ok)","All done, or closed"],["var(--yolk)","Some missed"],["var(--fail)","A problem was logged"],["var(--line)","Nothing recorded"]];
  const rsel=el("select",{"aria-label":"How many days"},[[7,"Last 7 days"],[14,"Last 14 days"],[30,"Last 30 days"],[90,"Last 3 months"],[180,"Last 6 months"],[365,"Last 12 months"]].map(([v,t])=>el("option",{value:String(v),text:t,selected:v===14})));
  return [...EhoPage.view(),el("h2",{text:"The last 14 days"}),el("div",{class:"bar"},rsel,el("button",{class:"btn ghost",type:"button",text:"Read it on screen",onclick:async()=>{ const n=Number(rsel.value); if(n<=30||await Hub.history(dayKey(daysAgo(n)))) reportDlg(n); }})),el("p",{class:"muted",text:"Tap a day to see every check, reading and problem, with who logged it and when."}),el("div",{class:"days"},cells),el("div",{class:"legend small"},legend.map(([c,t])=>el("span",null,el("i",{style:"background:"+c}),t)))];
}
/* ----- documents: the pages are in files.js ----- */
const fileList=()=>Object.keys(S.files).map(id=>Object.assign({id:id},S.files[id]));
const fileTag=f=>Docs.tag(f);
function viewSetup(){
  const rm=(col,item,label)=>el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove "+label+"?","Past records keep the name. It just stops appearing from now on.","Remove",()=>delDoc(col,item.id))});
  const out=[];
  const gp=el("input",{type:"text",inputmode:"numeric",value:String(S.settings.targetGP||70)}), lt=el("input",{type:"text",inputmode:"numeric",value:String(S.settings.labourTarget||30)}), wst=el("input",{type:"text",inputmode:"decimal",value:String(S.settings.wastage!=null?S.settings.wastage:5)}), vat=el("input",{type:"checkbox",checked:vatOn()});
  out.push(el("h2",{text:"Targets"}),el("div",{class:"two"},field("Gross profit target, %",gp),field("Wages target, % of sales",lt)),field("Wastage allowance added to recipe costs, %",wst),el("label",{class:"c"},vat,"We’re VAT registered"),
    el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Save targets",onclick:async()=>{ if(badFig([gp,"profit target"],[lt,"wages target"],[wst,"wastage"])) return; if(await saveDoc("settings","main",{targetGP:Math.min(95,Math.max(1,num(gp.value)||70)),labourTarget:Math.min(95,Math.max(1,num(lt.value)||30)),wastage:Math.min(50,Math.max(0,num(wst.value)==null?5:num(wst.value))),vat:vat.checked})) toast("Targets saved"); }})));
  out.push(el("h2",{text:"Who sees money"}),el("p",{class:"muted",text:"Sales, wages and profit are for directors only. Managers count the cash drawer each day but never see card sales."}),
    el("p",{class:"muted",text:"What food costs, and menu prices, can be switched on or off for each person under “Who sees what”."+(Sees.may()?"":" Only the owner who looks after HQ can change that.")}),Sees.may()&&el("div",{class:"bar"},btnTo("Open Who sees what",Sees.home)));
  if(S.me.prices){ const D=S.team.filter(m=>m.role==="Director"), now=S.settings.priceBy||[], ids=D.some(m=>now.includes(m.id))?now:D.map(m=>m.id), box=D.map(m=>[m,el("input",{type:"checkbox",checked:ids.includes(m.id)})]);
    out.push(el("h2",{text:"Who can change ingredient prices"}),el("p",{class:"muted",text:"Everyone else can add and adapt dishes, and add a new ingredient without a price."}),el("div",{class:"chips"},box.map(x=>el("label",{class:"c"},x[1],x[0].name))),
      el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Save who can change prices",onclick:async()=>{ const L=box.filter(x=>x[1].checked).map(x=>x[0].id); if(!L.length){toast("Tick at least one person."); return;} if(await saveDoc("settings","main",{priceBy:L})) toast("Saved"); }}))); }
  out.push(...Welcome.setup());
  out.push(...Alg.setup());
  const mails=el("input",{type:"text",value:(S.settings.alertEmails||[]).join(", "),placeholder:"one or more email addresses"}), on=el("input",{type:"checkbox",checked:!!S.settings.alertsOn});
  const od=(S.settings.openDays||[]).length?S.settings.openDays:[2,3,4,5,6], dayBox=DAYS.map((t,i)=>{const v=(i+1)%7; return [v,el("input",{type:"checkbox",checked:od.includes(v)}),t];});
  const by=el("input",{type:"text",inputmode:"numeric",value:String(S.settings.openBy||10)}), cb=el("input",{type:"text",inputmode:"numeric",value:String(S.settings.closeBy||18)}), from=el("input",{type:"date",value:S.settings.alertsFrom||""});
  out.push(el("h2",{text:"Email alerts"}),el("p",{class:"muted",text:"A problem emails you straight away. Missed checks, missed temperatures and a forgotten weekly order email you once that day. If a day hasn’t been signed off an hour after the closing checks are due, you get an email marked URGENT, and another at 8 the next morning if it still isn’t. So does a job with a reminder on it, and anything about to run out or due a service. A new request, idea or glitch report is emailed with what it says, as it comes in. For staffing requests and time off, the reasons stay in HQ. What the team changed is emailed once each evening. A round-up comes on Mondays. Nothing about HR, home jobs or amounts of money is ever emailed."}),
    el("label",{class:"c"},on,"Send email alerts"),field("Send them to",mails),el("p",{text:"Days we’re open"}),el("div",{class:"chips"},dayBox.map(x=>el("label",{class:"c"},x[1],x[2]))),
    el("div",{class:"two"},field("Opening checks done by (hour, 24h)",by),field("Closing checks done by (hour, 24h)",cb)),field("Start missed-check alerts from",from),
    el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Save alerts",onclick:async()=>{ const list=mails.value.split(/[,;\s]+/).filter(Boolean); if(on.checked&&!list.length){toast("Add an email address first."); return;} const hr=(n,d)=>{const v=num(n.value); return v!=null&&v>=0&&v<=23?Math.round(v):d;};
      if(await saveDoc("settings","main",{alertsOn:on.checked,alertEmails:list,openDays:dayBox.filter(x=>x[1].checked).map(x=>x[0]),openBy:hr(by,10),closeBy:hr(cb,18),alertsFrom:from.value})) toast("Alerts saved"); }}),
      el("button",{class:"btn ghost",type:"button",text:"Send a test email",onclick:async()=>{ if(await Hub.ask({do:"testAlert"})) toast("Test email sent"); }})));
  out.push(...More.backups());
  out.push(el("h2",{text:"Café code"}),el("p",{class:"muted",text:"A new phone or tablet needs this code once. A new code signs out every device, so make one if a phone is lost or someone leaves."}),
    el("div",{class:"bar"},el("button",{class:"btn quiet",type:"button",text:"Make a new café code",onclick:()=>confirmDlg("Make a new café code?","Every other phone and tablet will need the new code.","Make it",async()=>{ const c=await Hub.newCode(); if(c) codeDlg(c); })})));
  const ut=()=>el("select",null,Object.keys(UNIT_TYPES).map(k=>el("option",{value:k,text:UNIT_TYPES[k]})));
  out.push(el("h2",{text:"Fridges, freezers and hot holding"}),el("div",{class:"sheet"},S.units.length?S.units.map(u=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:u.name}),el("div",{class:"small muted",text:UNIT_TYPES[u.type]})),rm("units",u,u.name))):el("div",{class:"empty",text:"Add each one by the name staff call it, like “Counter fridge” or “Cake display”."})),
    el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Add equipment",onclick:()=>{const t=ut(); addDlg("Add equipment","Name",{label:"Type",node:t},n=>saveDoc("units",null,{name:n,type:t.value}));}})));
  if(Lists.may()) out.push(el("h2",{text:"Checklists"}),el("p",{class:"muted",text:"The jobs and questions on each list have a page of their own."}),el("div",{class:"bar"},btnTo("Edit the checklists",()=>go("kitchen","lists"),true)),...(Sees.may()?[]:Lists.parts()));
  return out;
}

/* ---------- shell ---------- */
const VIEWS={pots:()=>Pots.view(),tuesday:()=>Tuesday.view(),night:()=>Night.view(),area:()=>Areas.view(),kit:()=>Kit.view(),weekdone:()=>WeekSign.view(),hours:()=>Hours.view(),hrhome:()=>Hr.home(),starters:()=>Hr.starters(),absence:()=>Away.view(),home:viewHome,family:()=>Fam.view(),todos:viewTodos,requests:viewRequests,ideas:()=>Ideas.view(),glitches:()=>Glitch.view(),reviews:()=>Reviews.view(),treats:()=>Treats.view(),weekcount:()=>Counts.view(),social:()=>Social.view(),weekrep:()=>Week.report(),today:viewToday,prep:()=>Prep.view(),bills:()=>Bills.view(),onmenu:viewOnMenu,roles:viewRoles,allergens:viewAllergens,count:viewCount,waste:viewWaste,orders:viewOrders,sunday:viewSunday,log:()=>Cal.problems(),accidents:()=>Accident.view(),lists:()=>Lists.view(),calendar:()=>Cal.view(),leave:viewLeave,times:viewTimes,cash:viewCash,suppliers:viewSuppliers,menugp:viewMenuGP,calc:()=>Calc.view(),recipes:viewRecipes,subs:viewSubs,ingredients:viewIngredients,prices:viewPrices,tocheck:viewToCheck,rota:viewRota,people:viewPeople,hrdocs:()=>Hr.docs(),training:()=>Hr.training(),learn:()=>Learn.view(),sheets:()=>Hr.sheets(),board:()=>More.board(),gear:()=>More.gear(),plan:()=>More.plan(),papers:()=>Papers.view(),tips:()=>More.tips(),holiday:()=>Holiday.view(),overview:viewOverview,sales:viewSales,costs:()=>Costs.view(),records:viewRecords,files:()=>Docs.view(),insure:()=>Insure.view(),setup:()=>Sees.at()?Sees.view():Areas.live()?Areas.setup(viewSetup()):viewSetup()};
function go(group,tab,cat){ guard(()=>{ if(tab==="today") S.ck=cat==="temps"?{page:"list",day:today(),list:"temps"}:{page:"week"}; go2(group,tab,tab==="today"?"":cat); }); }
function go2(group,tab,cat){S.group=group; S.tab=tab; S.q=""; S.cat=cat||""; S.sup=""; render(); window.scrollTo(0,0);}
function render(soft){
  Colours.show(); if(typeof Urgent!=="undefined") Urgent.draw();
  Simple.route();
  const groups=NAV.map(g=>[g[0],g[1],g[2].filter(mayOpen)]).filter(g=>g[2].length);
  let g=groups.find(x=>x[0]===S.group)||groups[0]; if(!g[2].some(t=>t[0]===S.tab)){ S.group=g[0]; S.tab=g[2][0][0]; }
  SignOff.bar(); const ae=(typeof Urgent!=="undefined"&&Urgent.under())||document.activeElement; /* an urgent notice in front doesn’t mean they had finished typing */ if(soft&&ae&&ae.closest&&ae.closest("#main")&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName)&&ae.type!=="checkbox") return;
  if(soft&&(S.signing||Dash.busy()||(soft==="bg"&&How.hold()))) return;
  calcCache=new Map(); if(soft&&!S.gate&&RecipePage.shown()) return; /* never redraw a recipe someone is typing in */
  document.body.dataset.group=S.group;
  Menu.draw(); $("tabs").prepend(el("button",{class:"bird",type:"button",tabindex:"-1","aria-hidden":"true",onclick:goHome}));
  const w=who(); $("whoBtn").replaceChildren(...(w?[el("span",{class:"av","aria-hidden":"true",text:w.name.split(/\s+/).map(p=>p[0]).slice(0,2).join("")}),el("b",null,w.name.split(" ")[0],el("span",{class:"rest",text:w.name.slice(w.name.split(" ")[0].length)})),Look.tag()].filter(Boolean):["Who’s logging?"]));
  const out=[];
  if(S.offline&&(!S.gate||Hub.waiting())) out.push(el("p",{class:"banner",text:Hub.waiting()?"No connection. "+Hub.waiting()+" change"+(Hub.waiting()>1?"s are":" is")+" waiting to save. Keep HQ open.":"No connection. What you see may be out of date."+Kept.line()}));
  if(S.clock&&!S.gate&&!S.offline){ const say=ms=>new Date(ms).toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric"})+", "+time(ms); /* with no connection it can’t tell if it’s been put right */
    out.push(el("p",{class:"banner clockoff"},el("b",{text:"The clock on this device is wrong. "}),"It says "+say(Date.now())+", but it’s "+say(Date.now()+S.clock)+". Anything you log would get the wrong time or day. In the device’s settings, turn on automatic date and time, then open HQ again.")); }
  if(Hub.lost().length&&!S.gate) out.push(el("p",{class:"banner"},Hub.lost().join(" ")+" Put it in again if it’s still needed. ",el("button",{class:"btn ghost",type:"button",text:"OK",onclick:Hub.found})));
  const held=Hub.held(); if(held.length&&!S.gate) out.push(el("p",{class:"banner"},held.length+" record"+(held.length>1?"s":"")+" by "+[...new Set(held.map(q=>q.by.name))].join(" and ")+" didn’t save. "+(held.some(q=>StaffOn.isOff(q.by.id))?"Do any checks that show as not done again, or ask a director to switch them back on so they can sign in here and finish. ":"They need to sign in again on this device to finish. "),w&&w.lvl>=1&&el("button",{class:"btn ghost",type:"button",text:"Throw them away",onclick:()=>confirmDlg("Throw these records away?",held.map(q=>q.by.name+": "+Hub.word(q)).join(", "),"Throw away",()=>Hub.discard())})));
  const clear=S.tab==="allergens"&&!S.gate; document.body.classList.toggle("clear",clear); if(clear) Try.stop(); /* nothing sits on top of allergens: no + and no Notes button there */
  if(w&&!clear&&!S.gate&&!RecipePage.on()&&(w.lvl>=2||S.tab!=="today")&&(w.lvl>=2||partOn("todos"))&&(!w.look||Fam.on())) out.push(el("button",{class:"fab",type:"button","aria-label":w.look?"Add to the home rota":w.lvl>=2?"Add something":"Quick add a job",title:w.look?"Add to the home rota":w.lvl>=2?"Add something":"Add a job",text:"+",onclick:Look.on()?()=>Fam.quick():addSomething}));
  if(!w&&!S.gate&&!Simple.on()) out.push(el("p",{class:"banner",text:"Tap “Who’s logging?” and pick your name to tick checks or see more."}));
  if(w&&!S.gate) out.push(Look.line(),Hr.kept());
  const eye=$("figBtn"), dir=!!w&&!S.gate&&lvl()>=2; eye.hidden=!dir; if(!dir) FigPin.end(); eye.setAttribute("aria-label",S.figs?"Hide figures":"Show figures"); eye.title=S.figs?"Hide figures":"Show figures"; eye.lastElementChild.textContent=S.figs?"Hide figures":"Show figures"; eye.classList.toggle("on",!!S.figs); document.body.dataset.figs=figs()?"":"off";
  document.body.dataset.gate=S.gate||""; document.body.dataset.practice=S.practice?"on":""; document.body.dataset.view=S.view?"on":""; Try.bar(); if(typeof Bell!=="undefined") Bell.draw(); Glitch.draw(); Kit.button();
  const v=S.gate?viewGate():RecipePage.view()||Simple.view()||VIEWS[S.tab]();
  const y=window.scrollY; const unfolded=[...document.querySelectorAll("#main details[data-k]")].map(d=>[d.dataset.k,d.open]); $("main").replaceChildren(...[out,v,w&&!S.gate?Look.foot():null].flat(4).filter(Boolean)); window.scrollTo(0,y);
  document.querySelectorAll("#main details[data-k]").forEach(d=>{ const o=unfolded.find(x=>x[0]===d.dataset.k); if(o) d.open=o[1]; }); /* what was folded open stays open */
  Areas.back(); Kit.back(); Dash.drawn(); How.put(); Art.top(); if(typeof Stay!=="undefined") Stay.put();
}
$("whoBtn").addEventListener("click",()=>guard(()=>pickWho()));
const goHome=()=>{ Day.reset(); if(Simple.on()&&S.me) Simple.home(); else go(S.me?"home":"kitchen",S.me?"home":"today"); };
$("homeBtn").addEventListener("click",goHome);
$("figBtn").addEventListener("click",()=>S.figs?FigPin.hide():FigPin.show());
let lastTouch=Date.now(); ["pointerdown","keydown"].forEach(ev=>document.addEventListener(ev,()=>{ idleOut(); lastTouch=Date.now(); },true)); /* looked at first, or a tap on a tablet that was asleep would count as them still being there */
function idleOut(){ const w=who(), idle=Math.abs(Date.now()-lastTouch), most=(w&&w.lvl>0||S.view?5:10)*60*1000; /* either way, as a clock that is put right can go back. An open box never stops it. One with something typed in it gets twice as long */
  if(w&&idle>most&&(Hr.leave()||!Typed.dirty()||idle>2*most)&&!RecipePage.busy()){ closeDlg(); if(S.draft&&!S.view&&!otherSay(S.draft)) saveDraft(true); S.sig=null; Hub.lock(); render(); } }
setInterval(idleOut,30000); document.addEventListener("visibilitychange",()=>{ if(!document.hidden) idleOut(); });
$("dlg").addEventListener("click",e=>{ if(e.target===$("dlg")&&e.detail<2) Typed.leave(); }); /* not the second half of a double tap, which would shut the box the first half opened */
/* ---------- talking to the Google Sheet ---------- */
const SMAP={days:"days",stock:"stock",rota:"rota",staff:"staff",orders:"orders",leave:"leave",todos:"todos",requests:"requests",ideas:"ideas",glitches:"glitches",reviews:"reviews",says:"says",counts:"counts",suppliers:"suppliers",cashups:"cashups",banking:"banking",costs:"costs",sales:"sales",signoffs:"signoffs",deliveries:"deliveries",files:"files",ncass:"ncass",algchanges:"algchanges",tweaks:"tweaks",feedback:"feedback",hr:"hr",hrlog:"hrlog",menutests:"menutests",menudone:"menudone",training:"training",people:"people",posts:"posts",gear:"gear",tips:"tips",hols:"hols",mails:"mails",family:"family",plan:"plan",papers:"papers",waits:"waits",payweeks:"payweeks",pots:"pots"};
const SLIST=["team","units","checks","dishes","ingredients","recipes"];
const Hub=(()=>{
  const store={get(k){try{return localStorage.getItem(k);}catch(e){return null;}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);}catch(e){}}};
  let device=store.get("tbn-device"), session=null, revs=null, older=null, epoch=0, queue=[], running=false, busyBtn=null;
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  /* A tablet with the wrong date files a reading under the wrong day, so every answer says what the time really is. An answer that took over a minute, such as on a tablet that was asleep, says nothing about it. */
  const heard=(r,from)=>{ if(r&&r.now&&Date.now()-from<60000) { const out=r.now-Date.now(); S.clock=Math.abs(out)>10*60*1000?out:0; } return r; };
  async function post(body){ const from=Date.now();
    /* Plain text and no cookies: this is what lets a page on our own address talk to Google Apps Script. */
    const E=window.TBN_EARLY; if(E&&body.do==="sync"){ window.TBN_EARLY=null; if(!body.session&&!body.known&&!S.practice&&!S.view&&E.device===device&&Date.now()-E.at<30000) return E.ask.then(r=>heard(r,E.at)); } /* already asked, see early.js */
    const c=new AbortController(), t=setTimeout(()=>c.abort(),body.do==="practice"?240000:/^file(Add|Get)$/.test(body.do)?150000:45000);
    try{ const r=await fetch(window.TBN_API,{method:"POST",body:JSON.stringify(Object.assign({device:device,trust:TwoStep.all()},S.practice?{practice:true,as:S.as||undefined}:S.view?{view:S.view.id}:null,body)),credentials:"omit",redirect:"follow",signal:c.signal}); if(!r.ok) throw new Error("http "+r.status); return heard(JSON.parse(await r.text()),from); }
    finally{ clearTimeout(t); }
  }
  /* Checks and readings wait on this device until they are saved, even if HQ is closed. Nothing about money is kept, and nor is a sign-in that could show it. */
  const KEEP={entry:"A check",delivery:"A delivery",close:"Signing off",resolve:"Marking a problem as sorted",countSend:"A stock count",todoDone:"Ticking a job",todoStep:"Ticking a job"}, keep=q=>Object.hasOwn(KEEP,q.op.op)&&!q.p.practice&&!q.p.view, now=()=>({practice:!!S.practice,as:S.as||null,view:S.view?S.view.id:null}), sameP=(a,b)=>a.practice===b.practice&&a.as===b.as&&a.view===b.view; /* practice records are never kept, so they can never be saved to the real HQ later */
  const keepQ=()=>store.set("tbn-waiting",queue.some(keep)?JSON.stringify(queue.filter(keep).map(q=>({op:q.op,by:q.by,b:q.b,session:q.by.lvl?null:q.session}))):null);
  let lost=[]; const late=q=>r=>{ if(r&&r.ok===false&&r.message){ lost.push(KEEP[q.op.op]+" by "+q.by.name+" didn’t save. "+r.message); render("bg"); } }; /* nobody is waiting on the answer any more, so it has to be said on the page */
  try{ JSON.parse(store.get("tbn-waiting")||"[]").forEach(q=>queue.push(Object.assign(q,{p:{practice:false,as:null,view:null},res:late(q)}))); }catch(e){}
  const live=()=>queue.filter(q=>q.session); const noNet=()=>{ const L=live(); return "No connection. "+(!L.length?"Try again in a moment.":L.every(keep)?"It will save when the connection is back.":"Keep HQ open and it will save when the connection is back."); };
  function take(r){
    if(!r.data) return;
    if(r.me&&S.me){ if(r.me.role!==S.me.role||r.me.costs!==S.me.costs||r.me.cash!==S.me.cash||JSON.stringify(r.me.sees)!==JSON.stringify(S.me.sees)) forget(); if(!r.me.fam) S.family={}; S.me=r.me; }
    revs=r.revs; S.mayNote="feedback" in r.revs&&(!!S.view||!(S.me&&S.me.look)); S.mayView=!!r.mayView; S.figPin=!!r.figPin; S.two=r.two||null; if(r.practiceMade!=null) S.practiceMade=r.practiceMade; S.backup=r.backup||null; S.hrDown=r.hrDown||""; S.hrUrl=r.hrUrl||"";
    for(const c of SLIST) if(r.data[c]) S[c]=Object.keys(r.data[c]).map(id=>Object.assign({id:id},r.data[c][id])).sort((a,b)=>c==="checks"||c==="units"?0:(a.name||a.text||"").localeCompare(b.name||b.text||"")); /* checks and fridges stay in the order of the sheet */
    for(const c in SMAP) if(r.data[c]) S[c]=older&&(c==="days"||c==="deliveries")?Object.assign({},older[c],r.data[c]):r.data[c];
    if(S.me) for(const c in SMAP) if(!(c in r.revs)&&!r.data[c]&&S[c]) S[c]=c==="banking"?null:{}; /* a tab this person isn’t sent never stays from whoever was here before */
    if(r.data.settings){ S.settings=r.data.settings.main||{}; S.prepSheet=r.data.settings.prepsheet||null; S.costImport=r.data.settings.costingImport||null; }
    if(r.data.recipes){ S.archived=S.recipes.filter(Arch.is); S.recipes=S.recipes.filter(x=>!Arch.is(x)); }
    S.imap=new Map(S.ingredients.map(i=>[i.id,i])); S.rmap=new Map(S.recipes.concat(S.archived).map(x=>[x.id,x])); calcCache=new Map();
    /* put back anything still waiting to save, so a tick never flickers off */
    queue.forEach(q=>{ if(q.op.op!=="entry"||!sameP(q.p,now())||(!q.session&&StaffOn.isOff(q.by.id))) return; /* someone switched off can’t come back to finish it, so it shows as still to do */ const k=q.op.day||dayKey(new Date(q.op.at)), d=S.days[k]=S.days[k]||{day:k,entries:{}}; if(q.op.data===null) takeOff(d,q.op.key,q.by.name,q.op.at||Date.now()); else d.entries[q.op.key]=Object.assign({},q.op.data,{by:q.by.name,byId:q.by.id,at:q.op.at}); });
    Kept.keep();
  }
  function forget(){ revs=null; older=null; S.inv=null; S.moves=null; S.invTried=false; ["files","todos","requests","tweaks","ideas","glitches","reviews","says","counts","deliveries","orders","suppliers","cashups","staff","sales","costs","feedback","hr","hrlog","menutests","menudone","training","people","posts","gear","tips","hols","mails","family","plan","papers","waits","payweeks","pots"].forEach(c=>{S[c]={};}); S.banking=null; S.bankWk=null; if(typeof Costs!=="undefined") Costs.forget(); if(typeof Pots!=="undefined") Pots.forget(); S.costImport=null; S.prepSheet=null; if(typeof Fam!=="undefined") Fam.reset(); S.backup=null; S.hrDown=""; S.hrUrl=""; if(typeof Accident!=="undefined") Accident.forget(); if(typeof Hr!=="undefined") Hr.leave(); if(typeof Away!=="undefined") Away.forget(); if(typeof Learn!=="undefined") Learn.forget(); }
  function online(ok){ if(S.offline===!ok) return; S.offline=!ok; status(); render("bg"); }
  function problem(r){ /* true if it was dealt with */
    if(r.ok) return false;
    if(r.code==="device"){ Kept.drop(); device=null; store.set("tbn-device",null); session=null; S.me=null; S.avoid.clear(); ViewAs.set(null); forget(); S.gate="pair"; closeDlg(); render(); }
    else if(r.code==="practice"&&S.as){ swap(true); toast("That person isn’t in the practice set any more, so you’re back as yourself."); return true; } /* made again on another device */
    else if(r.code==="view"&&S.view){ swap(false); }
    else if(r.code==="practice"){ S.practice=false; S.practiceMade=""; swap(null); }
    else if(r.code==="setup"){ Kept.drop(); S.gate="setup0"; render(); }
    else if(r.code==="session"&&session){ session=null; S.me=null; S.avoid.clear(); ViewAs.set(null); forget(); render(); sync(); }
    toast(r.message||"Something went wrong. Try again."); return true;
  }
  async function sync(){
    if(S.gate&&S.gate!=="loading") return; const mine=epoch;
    try{ const r=await post({do:"sync",session:session,known:revs}); if(mine!==epoch||running) return; online(true); if(problem(r)) return; take(r); S.gate=null; render("bg"); }
    catch(e){ if(mine!==epoch) return; online(false); if(S.gate==="loading"&&!S.me) later(); }
  }
  async function ask(body){ const mine=epoch; try{ const r=await post(Object.assign({session:session},body)); if(mine!==epoch) return null; online(true); return problem(r)?null:r; }catch(e){ toast(noNet()); return null; } }
  async function login(m,pin,more){ /* more: the welcome page signs in with its code and details as well */
    const known=S.me?null:revs, mine=++epoch;
    let r; try{ r=await post(Object.assign({do:"login",id:m.id,name:m.id?undefined:m.name,pin:pin,known:known,ticket:TwoStep.waiting(m),keep:m.keep},more)); }catch(e){ online(false); toast(more?"No connection. Try again in a moment.":Kept.SORRY); return false; }
    if(mine!==epoch) return false; if(!r.ok){ if(r.code==="second") return more&&more.again?r:TwoStep.step(m,pin,r); if(r.code==="device") problem(r); else { toast(r.message); if(r.code==="hello") sync(); /* this device hadn’t heard yet */ } return false; }
    if(S.me&&S.me.id!==r.me.id) forget(); S.avoid.clear(); ViewAs.set(null); session=r.session; TwoStep.keep(r.me.id,r); S.me=r.me; S.figs=false; FigPin.end(); queue.forEach(q=>{ if(!q.session&&q.by.id===r.me.id) q.session=session; }); S.gate=null; take(r); keepQ(); run(); return true;
  }
  /* What one customer can’t have is never left on for the next person, whether HQ was locked, signed itself out or somebody else signed in */
  function wipe(){ epoch++; forget(); S.avoid.clear(); RecipePage.drop(); S.algchanges={}; S.ingredients=[]; S.recipes=[]; S.archived=[]; S.imap=new Map(); S.rmap=new Map(); S.gate="loading"; }
  function lock(){ Paper.shut(); wipe(); session=null; S.me=null; S.figs=false; S.practice=false; S.as=null; S.mayNote=false; S.mayView=false; ViewAs.set(null); render(); return sync(); }
  /* Into practice, out of it, or on to another made-up person. Everything on the screen is fetched again, so the two never mix. */
  async function swap(on,as,view){ if(running){ toast("Still saving. Try again in a moment."); return false; } wipe(); if(on&&!S.practice) S.likes=S.team.filter(m=>m.role!=="Director").map(m=>({role:m.role,name:m.name.split(" ")[0]})); S.practice=!!on; S.as=as||null; S.team=[]; if(S.view||view) ViewAs.set(view); else S.draft=null; S.sig=null; S.sun=null; S.costImport=null; S.days={}; S.rota={}; S.leave={}; S.signoffs={}; S.stock={}; render(); await sync(); return true; }
  function save(ops){
    if(S.view&&!ops.every(o=>o.op==="note")){ Hub.busyBtn=null; return Promise.resolve(ops.map(()=>({ok:false,message:ViewAs.WHY()}))); } /* and these */
    if(!S.view&&Look.on()&&!ops.every(Look.may)) return Promise.resolve(ops.map(()=>({ok:false,message:Look.why()}))); /* the server refuses these too */
    const by=S.me, s=session, btn=Hub.busyBtn; Hub.busyBtn=null; if(btn&&btn.isConnected) btn.disabled=true;
    const ps=ops.map(op=>new Promise(res=>queue.push({op:op,res:res,session:s,p:now(),by:{id:by.id,name:by.name,lvl:by.lvl}}))); keepQ(); run();
    return Promise.all(ps).finally(()=>{ if(btn) btn.disabled=false; });
  }
  async function run(){
    if(running) return; running=true; status();
    while(live().length){
      const s=live()[0].session, p=live()[0].p, first=live()[0].b||"", batch=live().filter(q=>q.session===s&&sameP(q.p,p)&&(q.b||"")===first).slice(0,60), mineNow=()=>s===session&&sameP(p,now()), id=first||Math.random().toString(36).slice(2)+Date.now().toString(36); let r=null, tries=0;
      if(!first){ batch.splice(40); batch.forEach(q=>{q.b=id;}); keepQ(); } /* the number is kept too, so closing HQ half way through can't save twice */
      while(!r){ /* the same batch number each time, so a retry can never save twice */
        try{ r=await post({do:"save",practice:p.practice||undefined,as:p.as||undefined,view:p.view||undefined,session:s,batch:id,ops:batch.map(q=>q.op),known:mineNow()?revs:{}}); online(true); if(!r.ok&&r.code==="busy"){ r=null; await wait(1500); } }
        catch(e){ if(!tries) toast(noNet()); online(false);
          batch.forEach(q=>{ if(q.op.op==="entry"&&keep(q)){ q.res({ok:true,held:true}); q.res=late(q); } }); /* it is on the page and kept, so don't leave them looking at a grey button */ render("bg"); await wait(Math.min(30000,2000*Math.pow(2,tries++))); }
      }
      if(!r.ok){ /* signed out: hold on to checks and readings until that person signs in again */
        batch.forEach(q=>{ if(Object.hasOwn(KEEP,q.op.op)&&(r.code==="session"||r.code==="device")){ q.session=null; q.res({ok:true,held:true}); q.res=late(q); } else { queue.splice(queue.indexOf(q),1); q.res({ok:false,message:r.message}); } });
        keepQ(); if(r.code==="device"||mineNow()) problem(r); render("bg"); continue; }
      batch.forEach(q=>queue.splice(queue.indexOf(q),1)); keepQ();
      const held=r.results.some(x=>x&&x.waits); if(held&&r.revs) r.revs.todos=""; /* a job drawn in its new place before it was approved is put back by the next look at the server */
      if(mineNow()) take(r); if(held){ Waits.sent(); setTimeout(sync,0); } batch.forEach((q,i)=>q.res(r.results[i]||{ok:false}));
    }
    running=false; status(); if(S.gate==="loading") sync(); render("bg"); /* a load that came back while something was saving was thrown away, so ask again */
  }
  function status(){ const b=$("saving"); if(b) b.hidden=!running||!!S.offline; } /* with no connection the line at the top of the page says what’s waiting */
  async function history(since,over){ /* over: days before this one are swapped for the new copy, not kept */ const r=await ask({do:"history",since:since}); if(!r) return false; older={since:since,days:r.days,deliveries:r.deliveries||{}}; S.days=Object.assign({},r.days,over?Object.fromEntries(Object.entries(S.days).filter(([k])=>k>=over)):S.days); S.deliveries=Object.assign({},older.deliveries,S.deliveries); return true; }
  let again=0; const later=()=>{ clearTimeout(again); again=setTimeout(hello,5000); }; /* one try at a time, however often it is asked for */
  async function hello(){
    if(S.gate!=="loading") return; clearTimeout(again); /* it opened some other way while this was waiting */
    if(!window.TBN_API){ S.gate="noapi"; render(); return; }
    try{ const r=device?{ok:true,ready:true,device:true}:await post({do:"hello"}); /* a device that has been here before asks for the names straight away: that answer says if it has to start again */ online(true); if(!r.ok) return problem(r); if(!r.ready){ Kept.drop(); S.gate="setup"; } else if(!r.device){ Kept.drop(); S.gate="pair"; } else { S.gate="loading"; render(); await sync(); if(live().length) run(); return; } render(); }
    catch(e){ if(S.gate!=="loading") return; online(false); render("bg"); later(); }
  }
  async function enter(body){ let r; try{ r=await post(body); }catch(e){ toast("No connection. Try again in a moment."); return false; } if(!r.ok){ toast(r.message); return false; } device=r.device; store.set("tbn-device",device); S.gate="loading"; render(); await sync(); if(r.code) codeDlg(r.code); if(live().length) run(); return true; }
  /* documents: a file goes up or comes off, and the new list comes straight back */
  async function docs(body){ const r=await ask(Object.assign({known:revs},body)); if(!r) return false; take(r); render(true); return true; }
  /* Your own PIN. It ends every sign-in made with the old one, so this device takes the new sign-in it is sent. Anything asked with the old one meanwhile is ignored. */
  async function newPin(old,pin){
    if(running){ toast("Still saving. Try again in a moment."); return false; } const mine=++epoch, was=session; let r; try{ r=await post({do:"pinSet",session:was,old:old,pin:pin}); }catch(e){ toast("No connection. Try again in a moment."); return false; }
    if(mine!==epoch) return false; epoch++; online(true); if(problem(r)) return false; session=r.session; queue.forEach(q=>{ if(q.session===was) q.session=session; }); sync(); return true;
  }
  /* The email code: turning it on or off ends every older sign-in, so this device takes the new one it is sent */
  async function renew(body){
    if(running){ toast("Still saving. Try again in a moment."); return null; } const mine=++epoch, was=session; let r; try{ r=await post(Object.assign({session:was},body)); }catch(e){ toast("No connection. Try again in a moment."); return null; }
    if(mine!==epoch) return null; epoch++; online(true); if(problem(r)) return null; session=r.session; queue.forEach(q=>{ if(q.session===was) q.session=session; }); S.two=r.two||null; sync(); return r;
  }
  async function newCode(){ const r=await ask({do:"newCafeCode"}); if(!r) return null; Kept.drop(); device=r.device; store.set("tbn-device",device); return r.code; }
  return {save,login,newPin,renew,lock,swap,sync,ask,docs,history,hello,enter,newCode,busyBtn:null,covers:k=>!!(older&&older.since<=k),waiting:()=>live().length,held:()=>queue.filter(q=>!q.session),word:q=>(q.op.data&&q.op.data.label)||KEEP[q.op.op].toLowerCase(),lost:()=>lost,found:()=>{ lost=[]; render(); },discard:()=>{ if(S.view){ toast(ViewAs.WHY()); return; } queue=queue.filter(q=>q.session); keepQ(); sync(); render(); }};
})();
function codeDlg(code){ const t=el("input",{type:"text",readonly:true,value:code,"aria-label":"Café code"}); openDlg("Your café code",[el("p",{text:"Every phone or tablet needs this once. Write it down now, because it won’t be shown again. If you lose it, make a new one in Set-up."}),t],[el("button",{class:"btn",type:"button",text:"Copy it",onclick:async()=>{ try{await navigator.clipboard.writeText(code); toast("Copied");}catch(e){t.select();} }}),el("button",{class:"btn ghost",type:"button",text:"I’ve got it",onclick:closeDlg})]); }
function gateBtn(label,fn){ const b=el("button",{class:"btn",type:"button",text:label}); b.addEventListener("click",async()=>{ b.disabled=true; try{await fn();}finally{b.disabled=false;} }); return b; }
function viewGate(){
  const wrap=(...k)=>[el("div",{class:"gate"},S.gate==="loading"?Art.img("art-run"):el("img",{src:"bird.png",alt:""}),el("span",{class:"logo stack",role:"img","aria-label":"The Bird’s Nest Café"}),...k)];
  if(S.gate==="pair"){ const c=el("input",{type:"password",autocomplete:"off",maxlength:"60"}); return wrap(el("h2",{text:"Welcome to TBN HQ",style:"margin:0"}),el("p",{class:"muted",text:"This phone or tablet is new here. Type the café code once and it will remember. Ask a manager if you don’t have it."}),Who.box("Café code",c,"code"),gateBtn("Open HQ",()=>Hub.enter({do:"pair",code:c.value})),AlgPdf.button()); }
  if(S.gate==="setup"){ const k=el("input",{type:"text",autocomplete:"off"}), n=el("input",{type:"text",autocomplete:"off"}), p=el("input",{type:"password",inputmode:"numeric",autocomplete:"new-password",maxlength:"12"});
    return wrap(el("h2",{text:"First-time set-up",style:"margin:0"}),field("Set-up key",k),field("Your full name",n),Who.box("Choose your PIN, at least 6 numbers",p),gateBtn("Finish set-up",()=>Hub.enter({do:"setup",key:k.value,name:n.value,pin:p.value}))); }
  if(S.gate==="setup0"||S.gate==="noapi") return wrap(el("p",{text:"HQ isn’t connected to its Google Sheet yet."}));
  const kept=typeof Kept!=="undefined"&&Kept.view(); if(kept) return kept; /* the first draw is before the other files have loaded */
  return wrap(S.offline?null:Quote.line(),el("p",{class:"muted",style:"text-align:center",text:S.offline?"HQ can’t open without a connection yet, because this device has nothing kept. Read the packets, and use the paper sheet until it’s back.":"Opening HQ…"}));
}
S.gate="loading"; S.me=null; S.offline=false; render(); if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",()=>Hub.hello()); else Hub.hello(); /* the other files load after this one */
setInterval(()=>{ if(!document.hidden) Hub.sync(); },60000);
document.addEventListener("visibilitychange",()=>{ if(!document.hidden) Hub.sync(); });
window.addEventListener("online",()=>Hub.sync());
window.addEventListener("beforeunload",e=>{ if(Hub.waiting()) e.preventDefault(); });
if("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(()=>{});
