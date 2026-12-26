"use strict";
/* ---------- fixed content ---------- */
const ALLERGENS=[["celery","Celery"],["gluten","Cereals with gluten"],["crustaceans","Crustaceans"],["eggs","Eggs"],["fish","Fish"],["lupin","Lupin"],["milk","Milk"],["molluscs","Molluscs"],["mustard","Mustard"],["peanuts","Peanuts"],["sesame","Sesame"],["soya","Soya"],["sulphites","Sulphites"],["nuts","Tree nuts"]];
const aName=k=>(ALLERGENS.find(a=>a[0]===k)||[k,k])[1];
const LISTS=[["open","Opening"],["clean","Through the day"],["close","Closing"]];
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
const TARGET={fridge:"5°C or colder (8°C is the legal limit)",freezer:"−18°C or colder",hot:"63°C or hotter",cook:"75°C or hotter",reheat:"75°C or hotter",delivery:"8°C or colder"};
const STATUS_WORD={ok:"OK",warn:"Watch",fail:"Problem"};
const BASE={g:{big:"kg",f:1000},ml:{big:"l",f:1000},each:{big:"each",f:1}};
const PACK_UNITS={g:["g",1],kg:["g",1000],ml:["ml",1],l:["ml",1000],each:["each",1]};
const WASTE_REASONS=["Out of date","Spoiled","Dropped or spilt","Made too much","Sent back by customer","Other"];
const DAYS=["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const ROLES={Team:0,Chef:1,Manager:1,Director:2};
/* Who gets each page, by the first letter of their role. "-" is nobody signed in, "$" needs costs, "c" needs the cash-up. */
const ALL="-TCMD";
const NAV=[
 ["home","Home",[["home","Home","TCMD"],["todos","To-do list","TCMD"]]],
 ["kitchen","Kitchen",[["today","Today",ALL],["temps","Temperatures",ALL],["prep","Prep",ALL],["allergens","Allergens",ALL],["periodic","Weekly and monthly",ALL],["log","Log book",ALL]]],
 ["stock","Stock",[["count","Count",ALL],["waste","Waste",ALL],["sunday","Sunday order","CMD"],["orders","Low stock","CMD"],["suppliers","Suppliers","CMD"]]],
 ["menu","Menu",[["menugp","Menu profit","$"],["recipes","Recipes","CMD"],["subs","Sub-recipes","CMD"],["ingredients","Ingredients","CMD"],["prices","Prices","$"],["tocheck","To check","CMD"]]],
 ["team","Team",[["rota","Rota",ALL],["leave","Time off",ALL],["times","Timesheets","MD"],["people","People","D"]]],
 ["biz","Business",[["overview","Overview","D"],["sales","Sales","D"],["cash","Cash up","c"],["records","Records","CMD"],["setup","Set-up","D"]]]];

/* ---------- state ---------- */
const S={db:null,user:null,canEdit:false,confirmed:false,slow:false,dead:false,
  team:[],units:[],checks:[],dishes:[],ingredients:[],recipes:[],days:{},stock:{},staff:{},sales:{},rota:{},settings:{},
  whoId:null,group:"kitchen",tab:"today",avoid:new Set(),open:new Set(),week:0,q:"",cat:"",sup:"",sort:"gap",inv:null,invTried:false,orders:{},sun:null,todos:{},leave:{},cashups:{},suppliers:{},costImport:null,imap:new Map(),rmap:new Map()};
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
function deg(v){return (v<0?"−":"")+Math.abs(v)+"°C";}
const money=n=>"£"+(Math.round((n||0)*100)/100).toFixed(2);
const pct=n=>n==null||!isFinite(n)?"–":Math.round(n*100)+"%";
const r2=n=>Math.round(n*100)/100;
function num(s){ if(typeof s==="number") return s; s=String(s==null?"":s).trim().replace(/[£$€\s]/g,"").replace("−","-").replace(/,(?=\d{3}(\D|$))/g,"").replace(",","."); return s===""||isNaN(Number(s))?null:Number(s); }
function mondayOf(d){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate()); x.setDate(x.getDate()-((x.getDay()+6)%7)); return x;}
let toastT;
function toast(msg){const t=$("toast"); t.textContent=msg; t.hidden=false; clearTimeout(toastT); toastT=setTimeout(()=>{t.hidden=true;},2800);}
/* ---------- derived ---------- */
function who(){return S.me;}
function lvl(){return S.me?S.me.lvl:0;}
const role=()=>S.me?S.me.role.charAt(0):"-";
const boss=()=>role()==="M"||role()==="D"; /* runs the team: rota, time off, hours */
const costs=()=>!!(S.me&&S.me.costs); /* the server decides. Without it the figures are never sent, so these screens leave them out */
const mayOpen=t=>t[2]==="$"?costs():t[2]==="c"?!!(S.me&&S.me.cash):t[2].includes(role());
const targetGP=()=>(S.settings.targetGP||70)/100;
const vatOn=()=>S.settings.vat!==false;
function checkList(){
  const over={}; S.checks.forEach(c=>{over[c.id]=c;});
  const out=[];
  STARTER.concat(STARTER2).forEach(([list,id,text])=>{const o=over[id]; if(o&&o.hidden) return; out.push({id,list,text:(o&&o.text)||text,starter:true});});
  S.checks.forEach(c=>{ if(!STARTER.concat(STARTER2).some(s=>s[1]===c.id)&&!c.hidden&&c.text) out.push({id:c.id,list:c.list||"clean",text:c.text}); });
  return out;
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
function gpTag(g,r){ if(g==null) return el("span",{class:"tag plain",text:"No price"}); const t=tgtOf(r); return el("span",{class:"tag "+(g>=t?"ok":g>=t-0.05?"warn":"fail"),text:pct(g)+" GP"}); }
function matchRec(n){n=String(n||"").trim().toLowerCase(); return S.recipes.find(r=>(r.tillName||"").trim().toLowerCase()===n)||S.recipes.find(r=>r.name.trim().toLowerCase()===n);}
function hoursFor(key){ /* clocked hours per member for a day */
  const by={}, out={};
  entriesOf(key).forEach(e=>{ if(e.kind==="clock") (by[e.byId]=by[e.byId]||[]).push(e); });
  for(const id in by){ let start=null,h=0; by[id].forEach(e=>{ if(e.dir==="in") start=e.at; else if(start){h+=(e.at-start)/36e5; start=null;} });
    if(start&&key===today()) h+=(Date.now()-start)/36e5; out[id]=h; }
  return out;
}
function clockedIn(id){let on=false; entriesOf(today()).forEach(e=>{ if(e.kind==="clock"&&e.byId===id) on=e.dir==="in"; }); return on;}
function shiftHours(s){ if(!s||!s.s||!s.e) return 0; const [a,b]=s.s.split(":").map(Number),[c,d]=s.e.split(":").map(Number); return Math.max(0,(c*60+d-a*60-b)/60); }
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
async function logEntry(key,entry){
  const day=today(), at=Date.now(), w=who(), d=S.days[day]=S.days[day]||{day:day,entries:{}}, before=d.entries[key];
  if(entry===null) delete d.entries[key]; else d.entries[key]=Object.assign({},entry,{by:w.name,byId:w.id,at:at});
  render(true);
  if(await save([{op:"entry",key:key,data:entry,at:at}])) return true;
  const now=(S.days[day]=S.days[day]||{day:day,entries:{}}).entries; if(before) now[key]=before; else delete now[key]; render(true); return false;
}
async function saveDoc(col,id,data,merge){ const r=await save([{op:merge&&merge.exists?"merge":"set",col:col,id:id||undefined,v:merge&&merge.exists?merge.v||0:undefined,data:data}]); return r?(r[0].id||true):false; }
async function delDoc(col,id){ return !!await save([{op:"del",col:col,id:id}]); }

/* ---------- dialogs ---------- */
function openDlg(title,body,actions,wide){
  const d=$("dlg"); d.classList.toggle("wide",!!wide); d.replaceChildren(el("div",{class:"dlg"},el("h2",{text:title}),body,el("div",{class:"bar"},actions)));
  if(!d.open) d.showModal();
  d.querySelectorAll(".dlg>.bar .btn").forEach(b=>b.addEventListener("click",()=>{ Hub.busyBtn=b; },true));
}
function closeDlg(){const d=$("dlg"); if(d.open) d.close();}
const cancelBtn=()=>el("button",{class:"btn quiet",type:"button",onclick:closeDlg,text:"Cancel"});
const field=(label,node)=>el("label",{class:"f"},el("span",{text:label}),node);
async function setWho(m,pin,then){ if(await Hub.login(m,pin)){ closeDlg(); if(then){ render(); then(); } else go("home","home"); return true; } return false; }
function pickWho(then){
  if(!S.team.length){
    openDlg("No team added yet",el("p",{text:lvl()>=2?"Add the people who work here under Team, then People.":"Ask a director to add the team."}),
      [lvl()>=2&&el("button",{class:"btn",type:"button",text:"Add people",onclick:()=>{closeDlg();go("team","people");}}),cancelBtn()]);
    return;
  }
  openDlg("Who’s logging?",el("div",{class:"names"},S.team.map(m=>el("button",{class:"btn ghost",type:"button",text:m.name,onclick:()=>{ m.pinHash?pinDlg(m,then):setWho(m,"",then); }}))),
    [who()&&el("button",{class:"btn quiet",type:"button",text:"Lock the hub",onclick:()=>{closeDlg(); Hub.lock(); go("kitchen","today");}}),cancelBtn()]);
}
function pinDlg(m,then){
  const pin=el("input",{type:"password",inputmode:"numeric",autocomplete:"off",maxlength:"12"}), btn=el("button",{class:"btn",type:"button",text:"Unlock"});
  const ok=async()=>{ if(btn.disabled||!pin.value.trim()) return; btn.disabled=true; btn.textContent="Checking…"; if(!await setWho(m,pin.value.trim(),then)){ pin.value=""; btn.disabled=false; btn.textContent="Unlock"; pin.focus(); } };
  btn.addEventListener("click",ok);
  pin.addEventListener("keydown",e=>{ if(e.key==="Enter") ok(); });
  openDlg("PIN for "+m.name,field("Enter your PIN",pin),[btn,cancelBtn()]); pin.focus();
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

function problemDlg(){
  if(!needWho(problemDlg)) return;
  const what=el("input",{type:"text",maxlength:"120"}), did=el("textarea",{maxlength:"400"});
  openDlg("Report a problem",[field("What’s wrong?",what),field("What did you do about it?",did)],
   [el("button",{class:"btn",type:"button",text:"Save problem",onclick:async()=>{
      if(!what.value.trim()||!did.value.trim()){toast("Fill in both boxes."); return;}
      if(await logEntry("x_"+Date.now(),{kind:"problem",label:what.value.trim(),action:did.value.trim(),status:"fail"})){closeDlg(); toast("Problem saved");}
   }}),cancelBtn()]);
  what.focus();
}
function tempDlg(opts){
  if(!needWho(()=>tempDlg(opts))) return;
  const food=el("input",{type:"text",maxlength:"80"});
  const type=el("select",null,Object.keys(PROBE_TYPES).map(k=>el("option",{value:k,text:PROBE_TYPES[k]})));
  const val=el("input",{type:"text",inputmode:"decimal",autocomplete:"off"});
  const verdict=el("p",{class:"muted"}), did=el("textarea",{maxlength:"400"});
  const didWrap=el("label",{class:"f",hidden:true},el("span",{text:"What did you do about it?"}),did);
  const curType=()=>opts.unit?opts.unit.type:type.value;
  const rd=()=>{const v=num(val.value); return v===null?null:Math.round(v*10)/10;};
  function refresh(){const v=rd(); if(v===null){verdict.textContent="Target: "+TARGET[curType()]; didWrap.hidden=true; return;}
    const st=judge(curType(),v); verdict.textContent=deg(v)+" is "+(st==="ok"?"fine.":st==="warn"?"warmer than we want. Check again within the hour.":"outside the safe limit.")+" Target: "+TARGET[curType()]; didWrap.hidden=st!=="fail";}
  val.addEventListener("input",refresh); type.addEventListener("change",refresh); refresh();
  const body=opts.unit?[el("p",{class:"muted",text:UNIT_TYPES[opts.unit.type]}),field("Reading in °C",val),verdict,didWrap]
    :[field("Food",food),field("What was done",type),field("Probe reading in °C",val),verdict,didWrap];
  openDlg(opts.unit?opts.unit.name:"Log a probe reading",body,[el("button",{class:"btn",type:"button",text:"Save reading",onclick:async()=>{
    const v=rd(); if(v===null){toast("Type the temperature as a number."); return;}
    if(v<-40||v>250){toast("That reading doesn’t look right."); return;}
    if(!opts.unit&&!food.value.trim()){toast("Say which food it was."); return;}
    const st=judge(curType(),v); if(st==="fail"&&!did.value.trim()){toast("Say what you did about it."); return;}
    const e=opts.unit?{kind:"temp",unit:opts.unit.id,label:opts.unit.name,type:opts.unit.type,value:v,status:st}:{kind:"probe",label:food.value.trim(),type:type.value,value:v,status:st};
    if(st==="fail") e.action=did.value.trim();
    if(await logEntry((opts.unit?"t_"+opts.unit.id:"p")+"_"+Date.now(),e)){closeDlg(); toast("Reading saved");}
  }}),cancelBtn()]);
  (opts.unit?val:food).focus();
}
function dishDlg(dish){
  const d=dish||{name:"",section:"",contains:[],may:[],notes:""}, st=segState(d);
  const name=el("input",{type:"text",maxlength:"80",value:d.name}), section=el("input",{type:"text",maxlength:"40",value:d.section||""});
  const notes=el("textarea",{maxlength:"400"}); notes.value=d.notes||"";
  openDlg(dish?"Edit item":"Add a bought-in item",[el("p",{class:"small muted",text:"Use this for things you sell but don’t make, like bought-in cakes or bottled drinks. Dishes you make get their allergens from their recipe."}),
    field("Name",name),field("Menu section",section),allergenSeg(st),field("Notes for staff",notes)],
   [el("button",{class:"btn",type:"button",text:"Save item",onclick:async()=>{
      if(!name.value.trim()){toast("Give it a name."); return;}
      if(await saveDoc("dishes",dish&&dish.id,{name:name.value.trim(),section:section.value.trim(),contains:segOut(st,"yes"),may:segOut(st,"may"),no:segOut(st,"no"),notes:notes.value.trim()},dish&&{exists:true,v:dish.v})){closeDlg(); toast("Saved");}
   }}),dish&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove "+dish.name+"?","It will disappear from the allergen list for everyone.","Remove",()=>delDoc("dishes",dish.id))}),cancelBtn()]);
}
function addDlg(title,label,extra,onSave){
  const name=el("input",{type:"text",maxlength:"80"});
  openDlg(title,[field(label,name),extra&&field(extra.label,extra.node)],
   [el("button",{class:"btn",type:"button",text:"Save",onclick:async()=>{ if(!name.value.trim()){toast("Type a name first."); return;} if(await onSave(name.value.trim())){closeDlg(); toast("Saved");} }}),cancelBtn()]);
  name.focus();
}
function dayDlg(key){
  const list=entriesOf(key).filter(e=>e.kind!=="clock"&&e.kind!=="prep");
  const body=list.length?el("div",{class:"sheet"},list.map(e=>el("div",{class:"row"},
      el("div",{class:"grow"},el("div",{text:(e.kind==="check"?"✓ ":e.kind==="waste"?"Waste: ":"")+e.label+(e.value!=null?" · "+deg(e.value):"")+(e.kind==="waste"?" · "+money(e.cost):"")}),
        e.action&&el("div",{class:"small",text:"Action: "+e.action}),e.received&&el("div",{class:"small",text:"Sent late, at "+e.received}),e.reason&&el("div",{class:"small",text:e.reason}),
        el("div",{class:"small muted",text:(e.by||"Someone")+", "+time(e.at)})),
      (e.kind==="temp"||e.kind==="probe"||e.kind==="problem"||e.kind==="log")&&el("span",{class:"tag "+(e.status||"ok"),text:STATUS_WORD[e.status||"ok"]}))))
    :el("p",{class:"muted",text:"Nothing was recorded on this day."});
  openDlg(longDate(key),body,[el("button",{class:"btn",type:"button",text:"Close",onclick:closeDlg})]);
}

/* ----- menu dialogs ----- */
const niceDate=k=>k?keyDate(k).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}):"";
function usageMap(){ const m=new Map(); S.recipes.forEach(r=>{ if(r.type!=="dish") return; const c=recipeCalc(r); for(const id of c.ids){ /* every ingredient, even on lines that can’t be costed */ if(!m.has(id)) m.set(id,[]); m.get(id).push(r); } }); return m; }
async function loadInv(){
  if(S.inv) return S.inv; const r=await Hub.ask({do:"invoices"}); if(!r) return null; S.inv=r.lines; return S.inv;
}
async function histDlg(ing){
  const title="Price history: "+ing.name, back=()=>el("button",{class:"btn",type:"button",text:"Back to the ingredient",onclick:()=>ingDlg(ing)});
  openDlg(title,el("p",{class:"muted",text:"Loading invoices…"}),[back()]);
  const inv=await loadInv();
  const L=(inv||[]).filter(l=>l.sku===ing.sku&&l.supplier===ing.supplier).sort((a,b)=>String(b.d).localeCompare(String(a.d)));
  openDlg(title,inv===null?el("p",{class:"muted",text:"Couldn’t load the invoices. Check the connection and try again."})
    :L.length?el("div",{class:"sheet"},L.map(l=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:niceDate(l.d)}),el("div",{class:"small muted",text:l.pack+" · "+l.q+" bought · invoice "+l.inv})),el("span",{class:"num",text:money(l.p)}))))
    :el("p",{class:"muted",text:"No invoice lines are stored for this item."}),[back()]);
}
function ingDlg(ing,queue){
  const d=ing||{name:"",supplier:"",base:"g",packQty:0,packCost:0,par:0,contains:[],may:[],use:true}, st=segState(d);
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
  const size0=size.value, par0=par.value;
  const use=el("input",{type:"checkbox",checked:d.use!==false}), review=el("input",{type:"checkbox",checked:!!d.review}), algOk=el("input",{type:"checkbox",checked:!!d.algOk});
  [name,sup,pack].forEach(n=>n.addEventListener("input",()=>{ if(algOk.checked){ algOk.checked=false; toast("Different product? Check its label again, then tick the box."); } }));
  const notes=el("textarea",{maxlength:"600"}); notes.value=d.notes||"";
  const meta=[d.sku&&"Supplier code "+d.sku,d.lastInvoice&&"last invoice "+niceDate(d.lastInvoice)].filter(Boolean).join(", ");
  openDlg(ing?"Edit ingredient":"Add an ingredient",[field("Name",name),el("div",{class:"two"},field("Supplier",sup),field("Category",cat)),dl,dlc,meta&&el("p",{class:"small muted",text:meta}),
    field("Pack, as the supplier describes it",pack),el("div",{class:"two"},field("Pack size",size),field("Unit",unit)),costs()&&field("Pack price in £, before VAT",cost),
    field("Top up to (in kg, litres or each). Leave blank if you don’t count it.",par),
    el("label",{class:"c"},use,"Use in recipes"),el("label",{class:"c"},review,"Needs reviewing"),
    el("h3",{text:"Allergens, from the label"}),allergenSeg(st),el("label",{class:"c"},algOk,"I’ve read the label and all 14 answers are right"),d.algOk&&d.algBy&&el("p",{class:"small muted",text:"Label checked by "+d.algBy+" on "+new Date(d.algAt).toLocaleDateString("en-GB")+"."}),costs()&&field("Notes",notes)],
   [el("button",{class:"btn",type:"button",text:queue&&queue.length?"Save and do the next one":"Save ingredient",onclick:async()=>{
      if(!name.value.trim()){toast("Give it a name."); return;}
      if(algOk.checked&&!segFull(st)){toast("Answer all 14 allergens before you tick the label box."); return;}
      const [base,f]=PACK_UNITS[unit.value]; const q=num(size.value)||0, c=num(cost.value)||0, p=num(par.value)||0;
      const data={name:name.value.trim(),supplier:sup.value.trim(),category:cat.value.trim(),pack:pack.value.trim(),base:base,packCost:c,
        contains:segOut(st,"yes"),may:segOut(st,"may"),no:segOut(st,"no"),use:use.checked,review:review.checked,algOk:algOk.checked,labelAgain:algOk.checked,notes:notes.value.trim()};
      if(!ing||size.value!==size0||unit.value!==pu){ data.packQty=q*f; } else data.base=ing.base; if(!ing||par.value!==par0) data.par=p*BASE[data.base].f;
      if(costs()&&ing&&ing.packCost>0&&Math.abs(c-ing.packCost)>0.004){data.prevCost=ing.packCost; data.histCost=c; data.prevDate=today();}
      if(!costs()){ delete data.packCost; delete data.notes; }
      if(await saveDoc("ingredients",ing&&ing.id,data,ing&&{exists:true,v:ing.v})){closeDlg(); toast("Ingredient saved"); if(queue&&queue.length){ const nx=queue.map(ingById).filter(Boolean); if(nx.length) ingDlg(nx[0],queue.slice(queue.indexOf(nx[0].id)+1)); }}
   }}),costs()&&ing&&d.sku&&el("button",{class:"btn ghost",type:"button",text:"Price history",onclick:()=>histDlg(ing)}),
   ing&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove "+ing.name+"?","Recipes that use it will show a gap, and their allergens will show as not checked, until you replace it.","Remove",()=>delDoc("ingredients",ing.id))}),cancelBtn()]);
}
function recipeDlg(rec,asType,idea){
  const d=rec||{status:idea?"Developing":"",name:"",type:asType||"dish",section:"",portions:1,price:0,lines:[],method:"",tillName:"",prepPar:0,zeroVat:false,live:!idea};
  const name=el("input",{type:"text",maxlength:"80",value:d.name});
  const type=el("select",null,[["dish","Menu item we sell"],["prep","Sub-recipe used in other recipes"]].map(([v,t])=>el("option",{value:v,text:t,selected:d.type===v})));
  const section=el("input",{type:"text",maxlength:"40",value:d.section||"",list:"secs"}), dls=el("datalist",{id:"secs"},[...new Set(S.recipes.map(r=>r.section).filter(Boolean))].sort().map(s=>el("option",{value:s})));
  const portions=el("input",{type:"text",inputmode:"decimal",value:String(d.portions||1)});
  const yunit=el("select",null,["portion","g","ml","each"].map(u=>el("option",{value:u,text:u,selected:(d.yieldUnit||"portion")===u})));
  const price=el("input",{type:"text",inputmode:"decimal",value:d.price?String(d.price):""});
  const zero=el("input",{type:"checkbox",checked:!!d.zeroVat}), live=el("select",null,[["on","On the menu now"],["dev","Being developed"],["off","Off the menu"]].map(([v,t])=>el("option",{value:v,text:t,selected:v===menuState(d)})));
  const waste=el("input",{type:"text",inputmode:"decimal",value:d.wastage!=null?String(d.wastage):"",placeholder:String(wasteOf(null)*100)});
  const tgt=el("input",{type:"text",inputmode:"decimal",value:d.targetGP!=null?String(d.targetGP):"",placeholder:String(Math.round(targetGP()*100))});
  const till=el("input",{type:"text",maxlength:"80",value:d.tillName||""});
  const par=el("input",{type:"text",inputmode:"decimal",value:d.prepPar?String(d.prepPar):""});
  const ta=(v,max)=>{const t=el("textarea",{maxlength:String(max||600)}); t.value=v||""; return t;};
  const method=ta(d.method,3000), storage=ta(d.storage), plating=ta(d.plating), algNote=ta(d.allergenNote);
  const shelf=el("input",{type:"text",maxlength:"80",value:d.shelf||""});
  const linesBox=el("div"), preview=el("p",{class:"banner"}), rows=[];
  const tpl=el("select",null,el("option",{value:"",text:"Choose…"}),
    el("optgroup",{label:"Sub-recipes"},S.recipes.filter(r=>r.type==="prep"&&(!rec||r.id!==rec.id)).map(r=>el("option",{value:"r:"+r.id,text:r.name}))),
    el("optgroup",{label:"Ingredients"},S.ingredients.filter(i=>i.use!==false).map(i=>el("option",{value:"i:"+i.id,text:i.name+(i.supplier?" · "+i.supplier:"")+(i.pack?" · "+i.pack:"")}))));
  function unitOf(v){ if(!v) return ""; const [k,id]=v.split(":"); if(k==="r"){const s=recById(id); return s?(s.yieldUnit||"portion"):"";} const i=ingById(id); return i?i.base:""; }
  function addLine(l){
    const row={orig:l||null};
    const rm=node=>el("button",{type:"button","aria-label":"Remove line",text:"✕",onclick:()=>{rows.splice(rows.indexOf(row),1); row.node.remove(); calc();}});
    if(l&&l.k==="x"){ row.x=l; row.node=el("div",{class:"line"},el("span",{class:"small",text:l.n+(costs()?" (typed cost, "+money(l.c)+" each)":" (typed in)")}),el("span",{class:"small",text:String(l.q)}),el("span",{class:"small muted",text:l.unit||""}),rm()); }
    else{
      const sel=tpl.cloneNode(true); sel.value=l?l.k+":"+l.id:"";
      if(l&&!sel.value){ sel.append(el("option",{value:l.k+":"+l.id,text:(l.n||"Missing item")+" (not in the list)"})); sel.value=l.k+":"+l.id; }
      const q=el("input",{type:"text",inputmode:"decimal",value:l?String(l.q):""}), u=el("span",{class:"small muted",text:(l&&l.u)||unitOf(sel.value)});
      row.sel=sel; row.q=q; row.node=el("div",{class:"line"},sel,q,u,rm());
      sel.addEventListener("change",()=>{u.textContent=unitOf(sel.value); calc();}); q.addEventListener("input",()=>{ if(row.orig&&row.orig.u) u.textContent=unitOf(sel.value); calc(); });
    }
    rows.push(row); linesBox.append(row.node);
  }
  const collect=()=>rows.map(r=>{ if(r.x) return r.x; if(!r.sel.value) return null; const [k,id]=r.sel.value.split(":"); const q=num(r.q.value); if(!(q>0)) return null;
    const o=r.orig, out={k,id,q}; if(o&&o.k===k&&o.id===id){ if(o.n) out.n=o.n; if(o.a) out.a=o.a; if(o.note) out.note=o.note; if(o.u&&o.q===q) out.u=o.u; } return out; }).filter(Boolean);
  const priceWrap=el("div",{class:"two"},costs()&&field("Menu price in £, with VAT",price),field("Name on the till, if different",till));
  const gpWrap=el("div",{class:"two"},field("Wastage allowance, %",waste),field("Profit target, %",tgt));
  const flags=el("div",null,el("label",{class:"c"},zero,"No VAT on this item"),field("Where is it up to?",live));
  const yWrap=field("Measured in",yunit);
  function calc(){
    const prep=type.value==="prep"; priceWrap.hidden=prep; gpWrap.hidden=prep||!costs(); preview.hidden=!costs(); flags.hidden=prep; yWrap.hidden=!prep;
    const tmp={portions:num(portions.value)||1,price:num(price.value)||0,zeroVat:zero.checked,wastage:num(waste.value),targetGP:num(tgt.value),lines:collect()};
    const pc=portionCost(tmp), g=gpOf(tmp);
    const gap=gapIn(recipeCalc(tmp))?"Some lines can’t be costed, so the real cost is higher. ":"";
    preview.textContent=gap+(prep?"Costs "+money(recipeCalc(tmp).cost)+" a batch, "+(pc<0.1?"£"+pc.toFixed(4):money(pc))+" per "+yunit.value+"."
      :"Costs "+money(pc)+" a portion, "+money(costW(tmp))+" with wastage."+(g==null?"":" Makes "+pct(g)+" gross profit.")+" To hit "+pct(tgtOf(tmp))+", charge "+money(recPrice(tmp))+".");
  }
  (d.lines||[]).forEach(addLine); if(!rows.length) addLine(null);
  [portions,price,waste,tgt].forEach(n=>n.addEventListener("input",calc)); [zero,type,yunit].forEach(n=>n.addEventListener("change",calc)); calc();
  openDlg(rec?"Edit recipe":(d.type==="prep"?"Add a sub-recipe":"Add a recipe"),[field("Name",name),field("What is it?",type),field("Category",section),dls,
    el("div",{class:"two"},field("One batch makes",portions),yWrap),priceWrap,gpWrap,flags,
    el("h3",{text:"What goes in one batch"}),el("p",{class:"small muted",text:"Weights in grams, liquids in ml, or a count. Sub-recipes in the unit they’re measured in."}),linesBox,
    el("div",{class:"bar"},el("button",{class:"btn ghost",type:"button",text:"Add a line",onclick:()=>{addLine(null); calc();}})),preview,
    field("Method",method),field("Plating and service",plating),field("Allergen and must-know notes",algNote),el("div",{class:"two"},field("Storage",storage),field("Shelf life",shelf)),
    field("Keep this many ready each day (puts it on the prep list)",par)],
   [el("button",{class:"btn",type:"button",text:"Save recipe",onclick:async()=>{
      if(!name.value.trim()){toast("Give the recipe a name."); return;}
      const blank=rows.find(r=>!r.x&&r.sel.value&&!(num(r.q.value)>0)); if(blank){ toast("Type an amount in numbers for "+blank.sel.selectedOptions[0].text.split(" · ")[0]+"."); blank.q.focus(); return; }
      if(num(portions.value)===null||!(num(portions.value)>0)){ toast("Say how many one batch makes."); portions.focus(); return; }
      const prep=type.value==="prep";
      const data={name:name.value.trim(),type:type.value,section:section.value.trim(),portions:num(portions.value)||1,yieldUnit:prep?yunit.value:"portion",
        price:prep?0:(num(price.value)||0),zeroVat:zero.checked,live:live.value==="on",status:live.value==="dev"&&!prep?"Developing":d.status==="Developing"?"":d.status||"",wastage:num(waste.value),targetGP:num(tgt.value),lines:collect(),method:method.value.trim(),plating:plating.value.trim(),
        allergenNote:algNote.value.trim(),storage:storage.value.trim(),shelf:shelf.value.trim(),tillName:till.value.trim(),prepPar:num(par.value)||0};
      if(prep){ data.live=true; } if(!costs()){ delete data.price; delete data.wastage; delete data.targetGP; }
      if(await saveDoc("recipes",rec&&rec.id,data,rec&&{exists:true,v:rec.v})){closeDlg(); toast("Recipe saved");}
   }}),rec&&el("button",{class:"btn ghost",type:"button",text:"See the card",onclick:()=>recipeCard(rec)}),
   rec&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove "+rec.name+"?","It comes off the costing, allergen list and prep list.","Remove",()=>delDoc("recipes",rec.id))}),cancelBtn()]);
}
const menuState=r=>r.live!==false?"on":r.status==="Developing"?"dev":"off";
const uncheckedNames=c=>[...[...c.unchecked].map(id=>(ingById(id)||{}).name||"an ingredient"),...c.unknown];
function recipeCard(r){
  const mgr=lvl()>=1, seeCost=costs();
  const lines=(r.lines||[]).map(l=>{
    if(l.k==="x") return [l.n,l.q+" "+(l.unit||""),(l.c||0)*(l.q||0)];
    if(l.k==="r"){const s=recById(l.id); return [l.n||(s?s.name:"Missing sub-recipe"),l.q+" "+(s?(s.yieldUnit||"portion"):""),s&&!l.u?recipeCalc(s).cost/(s.portions||1)*l.q:0];}
    const i=ingById(l.id); return [l.n||(i?i.name:"Missing ingredient"),l.q+(i&&i.base!=="each"?" "+i.base:""),i&&!l.u?ingCost(i)*l.q:0]; });
  const c=recipeCalc(r), info=(t,v)=>v?el("p",null,el("b",{text:t+": "}),v):null;
  openDlg(r.name,[el("p",{class:"muted",text:(r.section?r.section+" · ":"")+"One batch makes "+(r.portions||1)+" "+(r.type==="prep"?(r.yieldUnit||"portion"):"portions")+"."}),
    el("div",{class:"sheet"},lines.length?lines.map(([n,q,cost])=>el("div",{class:"row"},el("div",{class:"grow",text:n}),el("span",{text:q}),seeCost&&el("span",{class:"small muted right",text:money(cost)}))):el("div",{class:"empty",text:"No ingredients added yet."})),
    el("p",null,el("b",{text:"Contains: "}),[...c.contains].map(aName).join(", ")||(algReady(c)?"none of the 14 allergens":"not known yet")),
    c.may.size?el("p",null,el("b",{text:"May contain: "}),[...c.may].map(aName).join(", ")):null,
    !algReady(c)&&el("p",{class:"banner",text:"Allergens not checked for "+uncheckedNames(c).join(", ")+". Read the labels before you serve anyone with an allergy."}),
    seeCost&&gapIn(c)?el("p",{class:"banner",text:"Some lines can’t be costed, so the real cost is higher than shown."}):null,
    info("Must know",r.allergenNote),r.method?el("p",{style:"white-space:pre-wrap",text:r.method}):el("p",{class:"muted",text:"No method written yet."}),
    info("Plating and service",r.plating),info("Storage",r.storage),info("Shelf life",r.shelf)],
   [el("button",{class:"btn",type:"button",text:"Print this card",onclick:()=>window.print()}),mgr&&el("button",{class:"btn ghost",type:"button",text:"Edit recipe",onclick:()=>recipeDlg(r)}),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})]);
}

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
function wasteDlg(){
  if(!needWho(wasteDlg)) return;
  const sel=el("select",null,el("option",{value:"",text:"Choose…"}),el("optgroup",{label:"Dishes and prep"},S.recipes.map(r=>el("option",{value:"r:"+r.id,text:r.name}))),el("optgroup",{label:"Ingredients"},S.ingredients.filter(i=>i.use!==false).map(i=>el("option",{value:"i:"+i.id,text:i.name+(i.pack?" · "+i.pack:"")}))));
  const other=el("input",{type:"text",maxlength:"80"}), q=el("input",{type:"text",inputmode:"decimal"}), why=el("select",null,WASTE_REASONS.map(r=>el("option",{value:r,text:r})));
  const hint=el("span",{text:"How much?"}); const ql=el("label",{class:"f"},hint,q);
  sel.addEventListener("change",()=>{const [k,id]=sel.value.split(":"); const i=k==="i"&&ingById(id); hint.textContent=k==="r"?"How many portions?":i?"How much? ("+(BASE[i.base].big==="each"?"count":BASE[i.base].big)+")":"How much?";});
  openDlg("Log waste",[field("What was wasted?",sel),field("Or type it, if it’s not in the list",other),ql,field("Why?",why)],
   [el("button",{class:"btn",type:"button",text:"Save waste",onclick:async()=>{
      const n=num(q.value); if(!(n>0)){toast("Say how much."); return;}
      let label=other.value.trim(), qty=n+"", ing=null, ref="", amount=n;
      if(sel.value){const [k,id]=sel.value.split(":"); if(k==="r"){const r=recById(id); ref=sel.value; label=r.name; qty=n+" "+(r.type==="prep"?(r.yieldUnit||"portion"):"portions");} else {ing=ingById(id); ref=sel.value; amount=n*BASE[ing.base].f; label=ing.name; qty=n+" "+(BASE[ing.base].big==="each"?"":BASE[ing.base].big);} }
      if(!label){toast("Say what was wasted."); return;}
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
function personDlg(m){
  const d=m||{name:"",role:"Team"}, st=(m&&S.staff[m.id])||{};
  const name=el("input",{type:"text",maxlength:"60",value:d.name});
  const role=el("select",null,Object.keys(ROLES).map(r=>el("option",{value:r,text:r,selected:d.role===r})));
  const pin=el("input",{type:"password",inputmode:"numeric",maxlength:"12",autocomplete:"new-password",placeholder:m&&m.pinHash?"Leave blank to keep the current PIN":"4 numbers, or 6 for chefs, managers and directors"});
  const rate=el("input",{type:"text",inputmode:"decimal",value:st.rate?String(st.rate):""});
  const fh=el("input",{type:"date",value:st.foodHygiene||""}), al=el("input",{type:"date",value:st.allergen||""});
  const notes=el("textarea",{maxlength:"600"}); notes.value=st.notes||"";
  openDlg(m?"Edit "+m.name:"Add a person",[field("Name",name),field("Role",role),field("PIN",pin),el("p",{class:"small muted",text:"Without a PIN, anyone on a café device can open that person’s page and to-do list."}),
    el("p",{class:"small muted",text:"Team see the kitchen, stock and rota. Chefs add recipes, labels, orders and records. Managers have all that plus the rota, time off and hours. Only directors see sales, costs, wages and profit, unless you allow more under Business, then Set-up."}),
    field("Hourly pay in £",rate),el("div",{class:"two"},field("Food hygiene certificate runs out",fh),field("Allergen training runs out",al)),field("Notes",notes)],
   [el("button",{class:"btn",type:"button",text:"Save person",onclick:async()=>{
      if(!name.value.trim()){toast("Type a name."); return;}
      if(!await save([{op:"person",id:m&&m.id||undefined,data:{name:name.value.trim(),role:role.value,newPin:pin.value.trim(),staff:{rate:num(rate.value)||0,foodHygiene:fh.value||"",allergen:al.value||"",notes:notes.value.trim()}}}])) return;
      closeDlg(); toast("Saved");
   }}),m&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove "+m.name+"?","Past records keep the name.","Remove",()=>delDoc("team",m.id))}),cancelBtn()]);
}
function shiftDlg(wk,m,idx){
  const cur=((((S.rota[wk]||{}).shifts||{})[m.id])||{})[idx]||{};
  const s=el("input",{type:"time",value:cur.s||"08:00"}), e=el("input",{type:"time",value:cur.e||"16:00"});
  const saveShift=async val=>{ if(await save([{op:"set",col:"rota",id:wk,data:{week:wk,shiftSet:{who:m.id,idx:idx,val:val}}}])) closeDlg(); };
  openDlg(m.name+", "+DAYS[idx],el("div",{class:"two"},field("Starts",s),field("Finishes",e)),
   [el("button",{class:"btn",type:"button",text:"Save shift",onclick:()=>{ if(!s.value||!e.value||e.value<=s.value){toast("The finish time must be after the start."); return;} saveShift({s:s.value,e:e.value}); }}),el("button",{class:"btn ghost",type:"button",text:"Day off",onclick:()=>saveShift(null)}),cancelBtn()]);
}

/* ----- sales dialogs ----- */
function salesDayDlg(){
  const date=el("input",{type:"date",value:today()}), net=el("input",{type:"text",inputmode:"decimal"}), covers=el("input",{type:"text",inputmode:"numeric"});
  openDlg("Add a day’s sales",[field("Day",date),field("Sales in £, before VAT",net),field("Customers served (optional)",covers)],
   [el("button",{class:"btn",type:"button",text:"Save sales",onclick:async()=>{ const n=num(net.value); if(!date.value||n===null){toast("Fill in the day and the sales."); return;}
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
function pastSalesDlg(){
  const rec=el("input",{type:"file",accept:".csv"}), lin=el("input",{type:"file",accept:".csv"}), out=el("div"), btn=el("button",{class:"btn",type:"button",text:"Save these days",disabled:true}); let days=null;
  const read=async()=>{ days=null; btn.disabled=true; if(!rec.files[0]||!lin.files[0]) return; out.replaceChildren(el("p",{class:"muted",text:"Reading the files…"}));
    try{ const r=LightspeedSales.read(await rec.files[0].text(),await lin.files[0].text(),today()); if(!r.days.length) throw {message:"There are no finished trading days in those files."};
      days=r.days; const sum=k=>days.reduce((t,d)=>t+Math.round(d[k]*100),0)/100, again=days.filter(d=>S.sales[d.day]).length;
      out.replaceChildren(el("p",{class:"banner",text:days.length+" days, "+shortDate(days[0].day)+" to "+shortDate(days[days.length-1].day)+". "+money(sum("gross"))+" with VAT, "+money(sum("net"))+" before VAT. Check this against Lightspeed before you save."}),
        ...r.warnings.map(t=>el("p",{class:"banner",text:t})),again?el("p",{class:"banner",text:again+" of these days are already in the hub and will be replaced."}):"",
        el("div",{class:"sheet"},days.map(d=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:shortDate(d.day)}),el("div",{class:"small muted",text:d.items.length+" items · "+d.bills+" bills · "+money(d.gross)+" with VAT"})),el("span",{class:"num",text:money(d.net)}))))); btn.disabled=false; }
    catch(e){ out.replaceChildren(el("p",{class:"banner",text:e&&e.message||"Those files can’t be read."})); } };
  [rec,lin].forEach(i=>i.addEventListener("change",read));
  btn.addEventListener("click",async()=>{ if(!days) return; const L=days; days=null; let n=0; for(let i=0;i<L.length;i+=15){ if(!await save([{op:"salesImport",days:L.slice(i,i+15)}])){ if(n) toast(n+" days saved, then it stopped. Try the same files again."); btn.disabled=false; days=L; return; } n+=L.slice(i,i+15).length; } closeDlg(); toast(n+" days of sales saved"); });
  openDlg("Bring in past sales",[el("p",{class:"muted",text:"Choose the two files from Lightspeed for the same dates. Stock isn’t changed."}),field("Receipts file",rec),field("Transactions file",lin),out],[btn,cancelBtn()]);
}
function salesDetailDlg(key){
  const s=S.sales[key]||{}, items=(s.items||[]).slice().sort((a,b)=>b.q-a.q);
  openDlg(longDate(key),[el("p",{text:"Sales before VAT: "+money(s.net)}),
    items.length?el("div",{class:"sheet"},items.map(it=>{const r=matchRec(it.n); return el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:it.n}),el("div",{class:"small muted",text:it.q+" sold"})),!r&&el("span",{class:"tag warn",text:"No recipe"}),el("span",{class:"num",text:money(it.t)}));}))
      :el("p",{class:"muted",text:s.trimmed?"The "+s.trimmed+" items sold that day are safe in the Google Sheet. The hub only shows items for the last 5 weeks.":"Only the day’s total was entered. Import the Lightspeed file to see each item."})],
   [el("button",{class:"btn",type:"button",text:"Close",onclick:closeDlg}),el("button",{class:"btn quiet",type:"button",text:"Delete this day",onclick:()=>confirmDlg("Delete sales for "+shortDate(key)+"?","Any stock these sales took off goes back on.","Delete",()=>delDoc("sales",key))})]);
}

/* ---------- views: kitchen ---------- */
function thumb(){return el("img",{class:"art",src:"thumb.png",alt:"Thumbs up",width:"360",height:"202"});}
function egg(p){
  const y=124-118*Math.max(0,Math.min(1,p));
  const w=el("div"); w.innerHTML='<svg viewBox="0 0 100 130" role="img" aria-label="'+Math.round(p*100)+' per cent of today’s checks done"><defs><clipPath id="eg"><path d="M50 6C76 6 92 52 92 80c0 28-19 44-42 44S8 108 8 80C8 52 24 6 50 6Z"/></clipPath></defs><g clip-path="url(#eg)"><rect width="100" height="130" fill="var(--surface)"/><rect y="'+y.toFixed(1)+'" width="100" height="130" fill="var(--shell)"/><g fill="var(--ink)" opacity=".55"><circle cx="34" cy="52" r="2.2"/><circle cx="61" cy="38" r="1.6"/><circle cx="70" cy="70" r="2.6"/><circle cx="40" cy="88" r="1.8"/><circle cx="56" cy="104" r="2.2"/><circle cx="24" cy="76" r="1.5"/><circle cx="76" cy="96" r="1.6"/></g></g><path d="M50 6C76 6 92 52 92 80c0 28-19 44-42 44S8 108 8 80C8 52 24 6 50 6Z" fill="none" stroke="var(--teal)" stroke-width="2"/></svg>';
  return w.firstChild;
}
function viewToday(){
  const key=today(), ents=entriesOf(key), checks=dailyList(), w=who(), so=ents.find(e=>e.kind==="signoff");
  const done={}; ents.forEach(e=>{ if(e.kind==="check") done[e.key]=e; });
  const n=checks.filter(c=>done["c_"+c.id]).length;
  const problems=ents.filter(e=>e.status==="fail");
  const out=[el("div",{class:"hero"},n===checks.length&&n?thumb():egg(checks.length?n/checks.length:0),el("div",null,el("div",{class:"big",text:n===checks.length&&n?"All checks done":n+" of "+checks.length+" checks done"}),el("div",{class:"muted",text:(n===checks.length&&n?"Good vibes only. ":"")+longDate(key)})))];
  const on=w&&clockedIn(w.id);
  out.push(el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:on?"Clock out":"Clock in",onclick:clockToggle}),el("button",{class:"btn ghost",type:"button",text:"Report a problem",onclick:problemDlg}),lvl()>=1&&!so&&el("button",{class:"btn ghost",type:"button",text:"Sign off the day",onclick:signOff})));
  if(so) out.push(el("p",{class:"muted",text:"Day signed off by "+so.by+" at "+time(so.at)+"."}));
  if(new Date().getDay()===0&&lvl()>=1&&S.ingredients.some(i=>i.weekly)&&!Object.keys(S.orders).some(k=>k.indexOf(key)===0))
    out.push(el("p",{class:"banner"},"It’s Sunday and the weekly order hasn’t been sent yet. ",el("button",{class:"btn ghost",type:"button",text:"Start the Sunday order",onclick:()=>go("stock","sunday")})));
  const rota=rotaFor(new Date()); if(rota.length) out.push(el("p",{class:"muted",text:"On today: "+rota.map(x=>x.m.name+" "+x.s.s+" to "+x.s.e).join(", ")}));
  if(problems.length) out.push(el("h2",{text:"Problems today"}),el("div",{class:"sheet"},problems.map(e=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:e.label+(e.value!=null?" · "+deg(e.value):"")}),el("div",{class:"small",text:"Action: "+(e.action||"none recorded")}),el("div",{class:"small muted",text:(e.by||"Someone")+", "+time(e.at)})),el("span",{class:"tag fail",text:"Problem"})))));
  LISTS.forEach(([lk,lt])=>{
    const items=checks.filter(c=>c.list===lk); if(!items.length) return;
    out.push(el("h2",{text:lt}),el("div",{class:"sheet"},items.map(c=>{ const d=done["c_"+c.id];
      return el("button",{class:"row"+(d?" done":""),type:"button","aria-pressed":String(!!d),onclick:()=>toggleCheck(c,!!d)},
        el("span",{class:"tick","aria-hidden":"true",text:d?"✓":""}),el("span",{class:"grow"},el("span",{class:"label",text:c.text}),d&&el("div",{class:"small muted",text:(d.by||"Someone")+", "+time(d.at)})));
    })));
  });
  return out;
}
function signOff(){ if(!needWho(signOff)) return; const left=dailyList().filter(c=>!entriesOf(today()).some(e=>e.key==="c_"+c.id)).length;
  confirmDlg("Sign off today?",left?left+" daily checks are not ticked. Signing off records that you have reviewed the day as it stands.":"All daily checks are ticked. Signing off records that you have reviewed the day.","Sign off",()=>logEntry("signoff",{kind:"signoff",label:"Day signed off",status:"ok"})); }
function toggleCheck(c,isDone){ if(!needWho(()=>toggleCheck(c,isDone))) return; logEntry("c_"+c.id,isDone?null:{kind:"check",list:c.list,label:c.text,status:"ok"}); }
async function clockToggle(){ if(!needWho(clockToggle)) return; const w=who(), on=clockedIn(w.id); if(await logEntry("k_"+w.id+"_"+Date.now(),{kind:"clock",dir:on?"out":"in",label:on?"Clocked out":"Clocked in"})) toast(w.name+(on?" clocked out":" clocked in")); }
function viewTemps(){
  const ents=entriesOf(today());
  const out=[el("h2",{text:"Fridges, freezers and hot holding"})];
  if(!S.units.length) out.push(el("div",{class:"sheet"},el("div",{class:"empty",text:"No equipment added yet. A director adds each fridge, freezer and hot cabinet under Business, then Set-up."})));
  else out.push(el("div",{class:"sheet"},S.units.map(u=>{ const last=ents.filter(e=>e.unit===u.id).pop();
    return el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:u.name}),el("div",{class:"small muted",text:last?"Last logged "+time(last.at)+" by "+(last.by||"someone"):"Not logged today. Target "+TARGET[u.type]})),
      last&&el("span",{class:"tag "+last.status,text:STATUS_WORD[last.status]}),el("span",{class:"reading",text:last?deg(last.value):"–"}),el("button",{class:"btn",type:"button",text:"Log",onclick:()=>tempDlg({unit:u})})); })));
  const probes=ents.filter(e=>e.kind==="probe");
  out.push(el("h2",{text:"Probe readings"}),el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Log a probe reading",onclick:()=>tempDlg({probe:true})})),
    el("div",{class:"sheet"},probes.length?probes.slice().reverse().map(e=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:e.label}),el("div",{class:"small muted",text:PROBE_TYPES[e.type]+" · "+time(e.at)+" · "+(e.by||"someone")})),el("span",{class:"tag "+e.status,text:STATUS_WORD[e.status]}),el("span",{class:"reading",text:deg(e.value)})))
      :el("div",{class:"empty",text:"No probe readings yet today. Log one each time food is cooked, reheated or held hot."})));
  return out;
}
function viewPrep(){
  const ents={}; entriesOf(today()).forEach(e=>{ if(e.kind==="prep") ents[e.key]=e; });
  const list=S.recipes.filter(r=>r.prepPar>0);
  const out=[el("h2",{text:"Prep list"})];
  if(!list.length){ out.push(el("div",{class:"sheet"},el("div",{class:"empty",text:"Nothing on the prep list yet. A manager sets “keep this many ready each day” on a recipe and it appears here."}))); return out; }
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
  const out=S.dishes.map(d=>{ const full=allAnswered(d); return {src:"dish",id:d.id,raw:d,name:d.name,section:d.section,contains:d.contains||[],may:d.may||[],notes:d.notes,ready:full,todo:full?[]:["its own label"],checked:full&&!!d.checkedAt,checkedBy:d.checkedBy,checkedAt:d.checkedAt}; });
  S.recipes.forEach(r=>{ if(r.type!=="dish"||r.live===false) return; const c=recipeCalc(r), sig=algSig(c), ready=algReady(c);
    out.push({src:"recipe",id:r.id,raw:r,name:r.name,section:r.section,contains:[...c.contains],may:[...c.may],notes:r.allergenNote||"",sig:sig,ready:ready,todo:uncheckedNames(c),checked:ready&&!!r.checkedAt&&r.checkedSig===sig,checkedBy:r.checkedBy,checkedAt:r.checkedAt}); });
  return out;
}
function viewAllergens(){
  const out=[el("h2",{text:"A customer can’t have…"}),el("div",{class:"chips"},ALLERGENS.map(([k,label])=>el("button",{class:"chip",type:"button","aria-pressed":String(S.avoid.has(k)),text:label,onclick:()=>{S.avoid.has(k)?S.avoid.delete(k):S.avoid.add(k); render();}})))];
  const mgr=lvl()>=1;
  if(mgr) out.push(el("div",{class:"bar"},el("button",{class:"btn ghost",type:"button",text:"Add a bought-in item",onclick:()=>dishDlg(null)}),el("button",{class:"btn ghost",type:"button",text:"Print the allergen sheet",onclick:matrixDlg})));
  const all=allergenItems();
  if(!all.length){ out.push(el("div",{class:"sheet"},el("div",{class:"empty",text:"Nothing here yet. Dishes appear as soon as their recipe is added under Menu. Until then, check the labels."}))); return out; }
  const avoid=[...S.avoid];
  const rank=d=>avoid.some(k=>d.contains.includes(k))?2:avoid.some(k=>d.may.includes(k))?1:0;
  all.sort((a,b)=>rank(a)-rank(b)||(a.section||"").localeCompare(b.section||"")||a.name.localeCompare(b.name));
  if(all.some(d=>!d.checked)) out.push(el("p",{class:"banner",text:all.filter(d=>!d.checked).length+" of "+all.length+" dishes haven’t been checked against the labels. For those, read the packaging of every ingredient before you answer a customer."}));
  out.push(el("div",{class:"sheet"},all.map(d=>{
    const r=rank(d), key=d.src+d.id, isOpen=S.open.has(key);
    const hits=avoid.filter(k=>d.contains.includes(k)||d.may.includes(k)).map(aName);
    return el("div",{class:"row",style:"flex-wrap:wrap"},
      el("button",{class:"grow",type:"button",style:"background:none;border:0;text-align:left;padding:0;min-height:2.6rem","aria-expanded":String(isOpen),onclick:()=>{isOpen?S.open.delete(key):S.open.add(key); render();}},
        el("div",{text:d.name}),el("div",{class:"small muted",text:(d.section?d.section+" · ":"")+(d.contains.length?"Contains "+d.contains.map(aName).join(", ")+(d.checked?"":", and maybe others"):d.checked?"None of the 14 allergens":"Allergens not known yet")})),
      avoid.length?el("span",{class:"tag "+(r===2?"fail":r===1||!d.checked?"warn":"ok"),text:r===2?"Contains "+hits.join(", "):r===1?"May contain "+hits.join(", "):d.checked?"Safe to offer":"Not checked. Read the labels"}):null,
      !d.checked&&!(avoid.length&&r===0)&&el("span",{class:"tag plain",text:"Not checked"}),
      isOpen&&el("div",{style:"flex-basis:100%"},
        el("p",{class:"small",text:"Contains: "+(d.contains.map(aName).join(", ")||(d.checked?"none of the 14":"not known yet"))}),el("p",{class:"small",text:"May contain: "+(d.may.map(aName).join(", ")||(d.checked?"none of the 14":"not known yet"))}),
        d.notes&&el("p",{class:"small",text:"Notes: "+d.notes}),
        el("p",{class:"small muted",text:d.checked?"Checked against labels by "+d.checkedBy+" on "+new Date(d.checkedAt).toLocaleDateString("en-GB"):d.todo.length?"Labels still to check: "+d.todo.join(", ")+".":"Every label is checked. A manager still needs to confirm this dish."}),
        mgr&&el("div",{class:"bar"},el("button",{class:"btn ghost",type:"button",text:d.src==="dish"?"Edit item":"Edit recipe",onclick:()=>d.src==="dish"?dishDlg(d.raw):recipeDlg(d.raw)}),
          !d.checked&&d.ready&&el("button",{class:"btn",type:"button",text:"Mark as checked against labels",onclick:()=>markChecked(d)}))));
  })));
  return out;
}
async function markChecked(d){
  if(!needWho(()=>markChecked(d))) return; if(await save([{op:"checkDish",src:d.src,id:d.id,sig:d.sig}])) toast("Marked as checked");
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
  if(!lines.length){ out.push(el("div",{class:"sheet"},el("div",{class:"empty",text:"Nothing is below its top-up level. The list builds itself from the latest stock count."}))); return out; }
  out.push(el("p",{class:"muted",text:"Built from the latest count."+(costs()?" About "+money(lines.reduce((s,l)=>s+l.cost,0))+" before VAT in total.":"")}));
  const g={}; lines.forEach(l=>{(g[l.i.supplier||"No supplier set"]=g[l.i.supplier||"No supplier set"]||[]).push(l);});
  Object.keys(g).sort().forEach(sup=>{
    const text="Order for The Bird’s Nest\n"+g[sup].map(l=>l.packs+" x "+l.i.name+" ("+(bigQty(l.i,l.i.packQty).trim()||l.i.packQty+" each")+" pack)").join("\n");
    const ta=el("textarea",{readonly:true,rows:String(g[sup].length+1)}); ta.value=text;
    out.push(el("h3",{text:sup+(costs()?" · "+money(g[sup].reduce((s,l)=>s+l.cost,0)):""),style:"margin:1.2rem 0 .4rem"}),ta,
      el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Copy order",onclick:async()=>{ try{await navigator.clipboard.writeText(text); toast("Order copied");}catch(e){ta.focus(); ta.select(); toast("Select and copy the text above.");} }})));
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
const catOpts=(list,key)=>[["","All"],...[...new Set(list.map(key).filter(Boolean))].sort().map(c=>[c,c])];
const emptyRow=t=>el("div",{class:"empty",text:t});
function viewMenuGP(){
  const all=S.recipes.filter(r=>r.type==="dish"), out=[el("h2",{text:"Menu profit"})];
  if(!all.length){ out.push(el("div",{class:"sheet"},emptyRow("No recipes yet. Add ingredients, then build each dish under Recipes."))); return out; }
  const rows=all.map(r=>({r,cw:costW(r),gp:gpOf(r),tgt:tgtOf(r),rec:recPrice(r),miss:gapIn(recipeCalc(r))}));
  const priced=rows.filter(x=>x.gp!=null), hit=priced.filter(x=>x.gp>=x.tgt).length, avg=priced.reduce((s,x)=>s+x.gp,0)/(priced.length||1);
  out.push(el("p",{class:"muted",text:hit+" of "+priced.length+" items hit their profit target. Average gross profit is "+pct(avg)+". Costs include the wastage allowance."}));
  const list=el("div",{class:"sheet"});
  const sort=el("select",{"aria-label":"Sort by"},[["gap","Furthest below target first"],["gp","Lowest profit first"],["name","A to Z"]].map(([v,t])=>el("option",{value:v,text:t,selected:S.sort===v})));
  const fill=()=>{
    const L=rows.filter(x=>(!S.cat||x.r.section===S.cat)&&matchQ(x.r.name));
    L.sort(S.sort==="name"?(a,b)=>a.r.name.localeCompare(b.r.name):S.sort==="gp"?(a,b)=>(a.gp==null?9:a.gp)-(b.gp==null?9:b.gp):(a,b)=>((a.gp==null?9:a.gp)-a.tgt)-((b.gp==null?9:b.gp)-b.tgt));
    list.replaceChildren(...(L.length?L.map(x=>{ const diff=(x.r.price||0)-x.rec;
      return el("button",{class:"row",type:"button",style:"flex-wrap:wrap",onclick:()=>recipeDlg(x.r)},
        el("span",{class:"grow"},el("span",{text:x.r.name}),el("div",{class:"small muted",text:(x.r.section?x.r.section+" · ":"")+"costs "+money(x.cw)+" · sells at "+money(x.r.price)})),
        x.r.live===false&&el("span",{class:"tag plain",text:"Off menu"}),x.miss?el("span",{class:"tag warn",text:"Check costing"}):null,gpTag(x.gp,x.r),
        el("span",{class:"right"},el("span",{class:"num",text:x.gp==null?"–":(diff>=0?"+":"−")+money(Math.abs(diff))}),el("div",{class:"small muted",text:money(x.rec)+" hits "+pct(x.tgt)}))); })
      :[emptyRow("Nothing matches.")]));
  };
  sort.addEventListener("change",()=>{S.sort=sort.value; fill();});
  out.push(el("div",{class:"bar"},searchBox("Search dishes",fill),sort),pickChips(catOpts(all,r=>r.section)),el("p",{class:"small muted",text:"The figure on the right is your menu price minus the price needed to hit the target."}),list);
  fill(); return out;
}
function recipeList(type,emptyText){
  const all=S.recipes.filter(r=>r.type===type), list=el("div",{class:"sheet"});
  const usedIn={}; if(type==="prep") S.recipes.forEach(r=>(r.lines||[]).forEach(l=>{ if(l.k==="r") usedIn[l.id]=(usedIn[l.id]||0)+1; }));
  const fill=()=>{ const L=all.filter(r=>(!S.cat||r.section===S.cat)&&matchQ(r.name));
    list.replaceChildren(...(L.length?L.map(r=>{ const c=recipeCalc(r), pc=c.cost/(r.portions||1);
      return el("button",{class:"row",type:"button",onclick:()=>recipeDlg(r)},el("span",{class:"grow"},el("span",{text:r.name}),
        el("div",{class:"small muted",text:(r.section?r.section+" · ":"")+(type==="dish"?(costs()?"costs "+money(costW(r))+" with wastage"+(r.price?" · sells at "+money(r.price):""):(r.lines||[]).length+" ingredient"+((r.lines||[]).length===1?"":"s")+(r.method?"":" · no method yet"))
          :"makes "+(r.portions||1)+" "+(r.yieldUnit||"portion")+" · used in "+(usedIn[r.id]||0)+" recipe"+(usedIn[r.id]===1?"":"s"))})),
        type==="dish"&&menuState(r)!=="on"&&el("span",{class:"tag plain",text:menuState(r)==="dev"?"Being developed":"Off menu"}),!costs()?null:gapIn(c)?el("span",{class:"tag warn",text:"Check costing"}):null,!costs()?null:type==="dish"?gpTag(gpOf(r),r):el("span",{class:"num",text:(pc<0.1?"£"+pc.toFixed(4):money(pc))+" per "+(r.yieldUnit||"portion")})); })
      :[emptyRow(all.length?"Nothing matches.":emptyText)])); };
  fill(); return {all,list,fill};
}
function viewRecipes(){
  const v=recipeList("dish","No recipes yet. Add your ingredients first, then build each dish.");
  return [el("h2",{text:"Recipes"}),el("div",{class:"bar"},searchBox("Search recipes",v.fill),el("button",{class:"btn",type:"button",text:"Add a recipe",onclick:()=>recipeDlg(null,"dish")})),pickChips(catOpts(v.all,r=>r.section)),el("p",{class:"small muted",text:v.all.length+" recipes."}),v.list];
}
function viewSubs(){
  const v=recipeList("prep","No sub-recipes yet. Use these for sauces, cooked meats, dressings and other batch prep.");
  return [el("h2",{text:"Sub-recipes"}),el("div",{class:"bar"},searchBox("Search sub-recipes",v.fill),el("button",{class:"btn",type:"button",text:"Add a sub-recipe",onclick:()=>recipeDlg(null,"prep")})),pickChips(catOpts(v.all,r=>r.section)),el("p",{class:"small muted",text:v.all.length+" sub-recipes. Change one here and every dish that uses it updates."}),v.list];
}
function viewIngredients(){
  const out=[el("h2",{text:costs()?"Ingredients and prices":"Ingredients"})], um=usageMap(), list=el("div",{class:"sheet"}), foot=el("p",{class:"small muted"});
  if(!S.ingredients.length){ out.push(el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Add an ingredient",onclick:()=>ingDlg(null)})),el("div",{class:"sheet"},emptyRow("No ingredients yet. Add each thing you buy with its pack size, price and allergens from the label."))); return out; }
  const noAlg=i=>!labelChecked(i);
  const sups=[...new Set(S.ingredients.map(i=>i.supplier).filter(Boolean))].sort();
  const supSel=el("select",{"aria-label":"Supplier"},el("option",{value:"",text:"All suppliers"}),sups.map(s=>el("option",{value:s,text:s,selected:S.sup===s})));
  const fill=()=>{
    const L=S.ingredients.filter(i=>(!S.sup||i.supplier===S.sup)&&(S.cat===""||(S.cat==="used"&&um.has(i.id))||(S.cat==="review"&&i.review)||(S.cat==="noalg"&&um.has(i.id)&&noAlg(i)))&&matchQ(i.name+" "+(i.desc||"")+" "+(i.sku||"")));
    list.replaceChildren(...(L.length?L.slice(0,80).map(i=>{ const b=BASE[i.base]||BASE.each, n=(um.get(i.id)||[]).length;
      return el("button",{class:"row",type:"button",onclick:()=>ingDlg(i,S.cat==="noalg"?L.slice(L.indexOf(i)+1).map(x=>x.id):null)},el("span",{class:"grow"},el("span",{text:i.name}),
        el("div",{class:"small muted",text:[i.supplier,i.pack,costs()&&money(i.packCost)+" a pack",n?"in "+n+" dish"+(n>1?"es":""):"",(i.contains||[]).length?"contains "+i.contains.map(aName).join(", "):""].filter(Boolean).join(" · ")})),
        um.has(i.id)&&noAlg(i)&&el("span",{class:"tag plain",text:"Label not checked"}),i.review&&el("span",{class:"tag warn",text:"Review"}),i.use===false&&el("span",{class:"tag plain",text:"Not used"}),
        !costs()?null:i.packQty>0&&i.packCost>0?el("span",{class:"num",text:money(ingCost(i)*b.f)+(b.big==="each"?" each":" per "+b.big)}):el("span",{class:"tag warn",text:"No price"})); })
      :[emptyRow("Nothing matches.")]));
    foot.textContent=L.length>80?"Showing the first 80 of "+L.length+". Search to narrow it down.":L.length+" of "+S.ingredients.length+" ingredients.";
  };
  supSel.addEventListener("change",()=>{S.sup=supSel.value; fill();});
  out.push(el("div",{class:"bar"},searchBox("Search by name or supplier code",fill),supSel,el("button",{class:"btn",type:"button",text:"Add an ingredient",onclick:()=>ingDlg(null)})),
    pickChips([["","All"],["used","Used in dishes"],["review","Needs reviewing"],["noalg","Labels to check"]]),foot,list);
  fill(); return out;
}
function viewPrices(){
  const um=usageMap(), out=[el("h2",{text:"Price changes"})];
  const ch=S.ingredients.filter(i=>i.prevCost>0&&i.histCost>0&&Math.abs(i.histCost-i.prevCost)>0.004).map(i=>({i,pc:(i.histCost-i.prevCost)/i.prevCost,n:(um.get(i.id)||[]).length}));
  if(!ch.length){ out.push(el("div",{class:"sheet"},emptyRow("No price changes recorded yet. When you change a pack price, the old and new price show here with the dishes it affects."))); return out; }
  const up=ch.filter(x=>x.pc>0).length;
  out.push(el("p",{class:"muted",text:ch.length+" items changed price between their last two invoices: "+up+" went up and "+(ch.length-up)+" came down. Recipes already use the newest price."}));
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
  if(used.length&&noAlg.length) out.push(el("p",{class:"banner"},noAlg.length+" of the "+used.length+" ingredients used in your dishes haven’t been checked against the label. "+blank.length+" of them have no allergens recorded at all. Dishes that use them show as not checked. ",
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

/* ---------- Sunday order ---------- */
const groupFor=s=>(S.ingredients.find(i=>i.supplier===s&&i.orderGroup)||{}).orderGroup||"";
const slug=t=>String(t||"x").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"x";
function sunDraft(){ if(S.sun&&S.sun.day===today()) return S.sun; let d=null; try{d=JSON.parse(localStorage.getItem("tbn-sun")||"null");}catch(e){} S.sun=(d&&d.day===today()&&d.have&&d.order)?d:{day:today(),have:{},order:{}}; return S.sun; }
function sunSave(){ try{localStorage.setItem("tbn-sun",JSON.stringify(S.sun));}catch(e){} }
function weekAvg(i){ if(!S.inv||!i.sku) return null; const L=S.inv.filter(l=>l.supplier===i.supplier&&l.sku===i.sku&&l.d); if(L.length<2) return null;
  const all=S.inv.filter(l=>l.supplier===i.supplier&&l.d).map(l=>l.d).sort(); const weeks=Math.max(1,(keyDate(all[all.length-1])-keyDate(all[0]))/6048e5); return L.reduce((s,l)=>s+(l.q||0),0)/weeks; }
const sunSuggest=(i,d)=>Math.max(0,Math.ceil((i.usual||0)-(num(d.have[i.id])||0)-1e-9));
const sunQty=(i,d)=>d.order[i.id]!=null&&d.order[i.id]!==""?Math.max(0,num(d.order[i.id])||0):sunSuggest(i,d);
const sunText=lines=>"Order for The Bird’s Nest, "+longDate(today())+"\n"+lines.map(x=>x.q+" x "+x.i.name+(x.i.pack?" ("+x.i.pack+")":"")).join("\n");
async function copyText(text){ try{await navigator.clipboard.writeText(text); toast("Order copied");}catch(e){ const ta=el("textarea",{readonly:true,rows:"10"}); ta.value=text; openDlg("Copy this order",ta,[el("button",{class:"btn",type:"button",text:"Close",onclick:closeDlg})]); ta.focus(); ta.select(); } }
async function sunSend(sup,L,d){
  if(!needWho(()=>sunSend(sup,L,d))) return;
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
function sunPickDlg(){
  const sups=[...new Set(S.ingredients.map(i=>i.supplier).filter(Boolean))].sort();
  const first=sups.find(s=>groupFor(s))||sups[0]||"";
  const sel=el("select",null,sups.map(s=>el("option",{value:s,text:s,selected:s===first})));
  const grp=el("input",{type:"text",maxlength:"30",value:groupFor(first)}), q=el("input",{type:"text",autocomplete:"off"}), box=el("div",{class:"sheet"});
  const fill=()=>{ const t=q.value.trim().toLowerCase(); const L=S.ingredients.filter(i=>i.supplier===sel.value&&i.use!==false&&(!t||i.name.toLowerCase().includes(t))).slice(0,80);
    box.replaceChildren(...(L.length?L.map(i=>{ const cb=el("input",{type:"checkbox",checked:!!i.weekly,style:"width:1.5rem;height:1.5rem;flex:none"});
      cb.addEventListener("change",async()=>{ const on=cb.checked; if(await saveDoc("ingredients",i.id,{weekly:on,orderGroup:grp.value.trim()||groupFor(i.supplier)||i.category||"Other"},{exists:true})) i.weekly=on; else cb.checked=!on; });
      return el("label",{class:"row"},cb,el("span",{class:"grow"},el("span",{text:i.name}),el("div",{class:"small muted",text:[i.pack,costs()&&money(i.packCost)+" a pack"].filter(Boolean).join(" · ")}))); }):[emptyRow("Nothing matches.")])); };
  sel.addEventListener("change",()=>{grp.value=groupFor(sel.value); fill();}); q.addEventListener("input",fill); fill();
  openDlg("What’s on the Sunday order",[el("p",{class:"small muted",text:"Tick everything you order weekly from this supplier. Untick anything you no longer buy."}),field("Supplier",sel),field("Show these under (for example Coffee, Cakes or Bread)",grp),field("Search",q),box],
    [el("button",{class:"btn",type:"button",text:"Done",onclick:()=>{closeDlg(); render();}})]);
}
function viewSunday(){
  const d=sunDraft(), out=[el("h2",{text:"Sunday order"})];
  if(!S.inv&&!S.invTried){ S.invTried=true; loadInv().then(()=>render(true)); }
  const items=S.ingredients.filter(i=>i.weekly);
  out.push(el("p",{class:"muted",text:"Count what’s left, check the order, copy it to the supplier, then mark it as sent. All amounts are in packs, as the supplier sells them."}),
    el("div",{class:"bar"},el("button",{class:"btn ghost",type:"button",text:"Choose what’s on the order",onclick:sunPickDlg})));
  if(!items.length) out.push(el("div",{class:"sheet"},emptyRow("Nothing is on the Sunday order yet. Choose the items you order every week.")));
  else{
    const groups=[...new Set(items.map(i=>i.orderGroup||"Other"))].sort();
    out.push(pickChips([["","All"],...groups.map(g=>[g,g])]));
    const bySup={}; items.forEach(i=>{const k=i.supplier||"No supplier set"; (bySup[k]=bySup[k]||[]).push(i);}); if(S.cat) Object.keys(bySup).forEach(k=>{ if(!bySup[k].some(i=>(i.orderGroup||"Other")===S.cat)) delete bySup[k]; });
    const mini=(t,inp)=>el("label",{class:"mini"},el("span",{text:t}),inp);
    Object.keys(bySup).sort((a,b)=>(bySup[a][0].orderGroup||"").localeCompare(bySup[b][0].orderGroup||"")||a.localeCompare(b)).forEach(sup=>{
      const L=bySup[sup], totalEl=el("span",{class:"num"}), sent=S.orders[today()+"-"+slug(sup)];
      const lines=()=>L.map(i=>({i,q:sunQty(i,d)})).filter(x=>x.q>0);
      const total=()=>{ const ls=lines(); totalEl.textContent=ls.length+" line"+(ls.length===1?"":"s")+(costs()?", "+money(ls.reduce((s,x)=>s+x.q*(x.i.packCost||0),0)):""); };
      const rows=L.map(i=>{ const avg=weekAvg(i), a1=avg!=null?String(Math.round(avg*10)/10):null;
        const usual=el("input",{type:"text",inputmode:"decimal",value:i.usual?String(i.usual):"",placeholder:a1||"0","aria-label":"Usual weekly amount of "+i.name});
        const have=el("input",{type:"text",inputmode:"decimal",value:d.have[i.id]!=null?String(d.have[i.id]):"",placeholder:"0","aria-label":"How many "+i.name+" we have"});
        const order=el("input",{type:"text",inputmode:"decimal",value:d.order[i.id]!=null?String(d.order[i.id]):"",placeholder:String(sunSuggest(i,d)),"aria-label":"How many "+i.name+" to order"});
        usual.addEventListener("change",async()=>{ const v=Math.max(0,num(usual.value)||0); i.usual=v; order.placeholder=String(sunSuggest(i,d)); total();
          await saveDoc("ingredients",i.id,{usual:v},{exists:true}); });
        have.addEventListener("input",()=>{ if(have.value==="") delete d.have[i.id]; else d.have[i.id]=have.value; sunSave(); order.placeholder=String(sunSuggest(i,d)); total(); });
        order.addEventListener("input",()=>{ if(order.value==="") delete d.order[i.id]; else d.order[i.id]=order.value; sunSave(); total(); });
        return el("div",{class:"row sun"},el("div",{class:"grow"},el("div",{text:i.name}),el("div",{class:"small muted",text:[i.pack,costs()&&money(i.packCost)+" a pack",a1&&"we buy about "+a1+" a week"].filter(Boolean).join(" · ")})),
          mini("Usual",usual),mini("Have",have),mini("Order",order)); });
      out.push(el("h3",{style:"margin:1.4rem 0 .4rem"},(L[0].orderGroup?L[0].orderGroup+", ":"")+sup+" ",sent&&el("span",{class:"tag ok",text:sent&&sent.received?"Arrived":"Sent today"})),supInfo(sup)&&el("p",{class:"small muted",text:supInfo(sup)}),el("div",{class:"sheet"},rows),
        el("div",{class:"bar"},totalEl,el("button",{class:"btn ghost",type:"button",text:"Copy order",onclick:()=>{ const ls=lines(); ls.length?copyText(sunText(ls)):toast("Nothing to order from "+sup+"."); }}),
          el("button",{class:"btn",type:"button",text:sent?"Send again":"Mark as sent",disabled:!!(sent&&sent.received),onclick:()=>sunSend(sup,L,d)})));
      total();
    });
  }
  const keys=Object.keys(S.orders).sort().reverse();
  out.push(el("h2",{text:"Orders sent"}),el("div",{class:"sheet"},keys.length?keys.slice(0,30).map(k=>{ const o=S.orders[k];
    return el("div",{class:"row",style:"flex-wrap:wrap"},el("button",{class:"grow",type:"button",style:"background:none;border:0;text-align:left;padding:0;min-height:2.6rem",onclick:()=>sunOrderDlg(k,o)},
      el("div",{text:String(o.supplier)}),el("div",{class:"small muted",text:shortDate(o.date)+" · "+(o.lines||[]).length+" line"+((o.lines||[]).length===1?"":"s")+" · sent by "+(o.by||"someone")})),
      el("span",{class:"tag "+(o.received?"ok":"warn"),text:o.received?"Arrived":"Waiting"}),costs()&&el("span",{class:"num",text:money(o.total)}),
      !o.received&&el("button",{class:"btn",type:"button",text:"Arrived",onclick:()=>sunArrived(k,o)})); })
    :emptyRow("No orders sent yet. When you mark an order as sent it shows here until the delivery arrives.")));
  return out;
}

/* ---------- weekly and monthly checks, log book, reports, time off, timesheets, cash-up, suppliers ---------- */
const PERIODIC=[["week","Every week"],["month","Every month"]];
const STARTER2=[["week","w1","Deep clean fridges, inside and door seals"],["week","w2","Clean behind and under equipment"],["week","w3","Deep clean and descale the coffee machine"],["week","w4","Check date labels and clear out the dry store"],["week","w5","Check the first aid kit and blue plasters"],["week","w6","Check the probe in iced water (should read −1 to 1°C)"],
 ["month","p1","Deep clean extraction filters, walls and high shelves"],["month","p2","Look for signs of pests behind units and in stores"],["month","p3","Review the last four weeks of checks, problems and actions"],["month","p4","Check staff training and certificates are in date"],["month","p5","Check the allergen list against the current menu and suppliers"],["month","p6","Look over fire extinguishers, exits and electrical equipment"]];
const isPeriodic=l=>l==="week"||l==="month";
const isDaily=e=>e.kind==="check"&&!isPeriodic(e.list);
const dailyList=()=>checkList().filter(c=>!isPeriodic(c.list));
function periodDone(c){ const now=new Date(), sk=dayKey(c.list==="week"?mondayOf(now):new Date(now.getFullYear(),now.getMonth(),1)); let hit=null;
  for(const k in S.days){ if(k<sk) continue; const e=((S.days[k]||{}).entries||{})["c_"+c.id]; if(e&&(!hit||e.at>hit.at)) hit=Object.assign({day:k},e); } return hit; }
function togglePeriodic(c,hit){ if(!needWho(()=>togglePeriodic(c,hit))) return;
  if(!hit) logEntry("c_"+c.id,{kind:"check",list:c.list,label:c.text,status:"ok"});
  else if(hit.day===today()) logEntry("c_"+c.id,null); else toast("Ticked on "+shortDate(hit.day)+" by "+(hit.by||"someone")+". It can’t be unticked now."); }
function viewPeriodic(){
  const all=checkList(), out=[];
  PERIODIC.forEach(([lk,lt])=>{ const items=all.filter(c=>c.list===lk), hits=items.map(c=>periodDone(c)), n=hits.filter(Boolean).length;
    out.push(el("h2",{text:lt}),el("p",{class:"muted",text:n+" of "+items.length+" done this "+(lk==="week"?"week":"month")+"."}),
      el("div",{class:"sheet"},items.length?items.map((c,ix)=>{ const d=hits[ix];
        return el("button",{class:"row"+(d?" done":""),type:"button","aria-pressed":String(!!d),onclick:()=>togglePeriodic(c,d)},el("span",{class:"tick","aria-hidden":"true",text:d?"✓":""}),
          el("span",{class:"grow"},el("span",{class:"label",text:c.text}),d&&el("div",{class:"small muted",text:(d.by||"Someone")+", "+shortDate(d.day)}))); }):emptyRow("No checks in this list. A director can add them in Set-up."))); });
  return out;
}
const LOG_TYPES={delivery:["Delivery check","Supplier and what arrived"],cooling:["Cooling food","Which food"],maintenance:["Equipment fault","Which equipment"],pest:["Pest sighting","Where, and what you saw"],accident:["Accident or near miss","What happened"],complaint:["Complaint or allergy incident","What the customer said"],training:["Training given","Who, and what on"],other:["Something else","What"]};
function logDlg(){
  if(!needWho(logDlg)) return;
  const type=el("select",null,Object.keys(LOG_TYPES).map(k=>el("option",{value:k,text:LOG_TYPES[k][0]})));
  const what=el("input",{type:"text",maxlength:"140"}), whatLab=el("span",{text:LOG_TYPES.delivery[1]}), temp=el("input",{type:"text",inputmode:"decimal",autocomplete:"off"});
  const tempLab=el("span"), tempWrap=el("label",{class:"f"},tempLab,temp), did=el("textarea",{maxlength:"500"}), done=el("input",{type:"checkbox",checked:true}), verdict=el("p",{class:"muted"});
  const st=()=>{ const v=num(temp.value); if(v===null||tempWrap.hidden) return null; return type.value==="delivery"?judge("delivery",v):(v<=8?"ok":"fail"); };
  const refresh=()=>{ const t=type.value; whatLab.textContent=LOG_TYPES[t][1]; tempWrap.hidden=!(t==="delivery"||t==="cooling");
    tempLab.textContent=t==="delivery"?"Temperature of chilled food in °C (leave blank if none)":"Temperature after 90 minutes in °C"; const s=st();
    verdict.textContent=s==="fail"?(t==="delivery"?"Too warm. Chilled food should arrive at 8°C or colder. Reject it or say what you did.":"Food should be 8°C or colder within 90 minutes. Say what you did."):s==="warn"?"Warmer than we want. Chill it straight away.":""; };
  type.addEventListener("change",refresh); temp.addEventListener("input",refresh); refresh();
  openDlg("Add to the log book",[field("What kind of entry?",type),el("label",{class:"f"},whatLab,what),tempWrap,verdict,field("What was done about it",did),el("label",{class:"c"},done,"This is dealt with")],
   [el("button",{class:"btn",type:"button",text:"Save entry",onclick:async()=>{
      if(!what.value.trim()){toast("Fill in the first box."); return;}
      const s=st(), bad=s==="fail"||!done.checked; if(bad&&!did.value.trim()){toast("Say what was done about it."); return;}
      const e={kind:"log",type:type.value,label:LOG_TYPES[type.value][0]+": "+what.value.trim(),action:did.value.trim(),status:bad?"fail":"ok",resolved:done.checked}; const v=num(temp.value); if(v!==null&&!tempWrap.hidden) e.value=Math.round(v*10)/10;
      if(await logEntry("l_"+Date.now(),e)){closeDlg(); toast("Saved to the log book");}
   }}),cancelBtn()]); what.focus();
}
function openActions(){ const out=[]; for(const k in S.days){ const en=(S.days[k]||{}).entries||{}; for(const id in en){ const e=en[id]; if(e&&e.kind==="log"&&e.resolved===false) out.push({day:k,id:id,e:e}); } } return out.sort((a,b)=>b.e.at-a.e.at); }
async function markSorted(a){ if(!needWho(()=>markSorted(a))) return;
  if(await save([{op:"resolve",day:a.day,key:a.id}])) toast("Marked as sorted"); }
function viewLog(){
  const out=[el("h2",{text:"Log book"}),el("p",{class:"muted",text:"For deliveries, cooling, equipment faults, pests, accidents, complaints and training."}),el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Add to the log book",onclick:logDlg}))];
  const open=openActions();
  if(open.length) out.push(el("h3",{text:"Still to sort",style:"margin:1.2rem 0 .4rem"}),el("div",{class:"sheet"},open.map(a=>el("div",{class:"row",style:"flex-wrap:wrap"},el("div",{class:"grow"},el("div",{text:a.e.label}),
    el("div",{class:"small",text:"So far: "+(a.e.action||"nothing recorded")}),el("div",{class:"small muted",text:(a.e.by||"Someone")+", "+shortDate(a.day)})),el("button",{class:"btn",type:"button",text:"Mark as sorted",onclick:()=>markSorted(a)})))));
  const rows=[]; for(let i=0;i<14;i++){ const k=dayKey(daysAgo(i)); entriesOf(k).forEach(e=>{ if(e.kind==="log") rows.push([k,e]); }); }
  out.push(el("h3",{text:"Last 14 days",style:"margin:1.2rem 0 .4rem"}),el("div",{class:"sheet"},rows.length?rows.sort((a,b)=>b[1].at-a[1].at).map(([k,e])=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:e.label+(e.value!=null?" · "+deg(e.value):"")}),
    e.action&&el("div",{class:"small",text:"Action: "+e.action}),el("div",{class:"small muted",text:(e.by||"Someone")+", "+shortDate(k)+" "+time(e.at)})),el("span",{class:"tag "+(e.resolved===false?"warn":e.status==="fail"?"fail":"ok"),text:e.resolved===false?"Open":e.status==="fail"?"Problem":"Logged"})))
    :emptyRow("Nothing logged yet.")));
  return out;
}
function reportText(n){
  const tot=dailyList().length, L=[]; L.push("The Bird’s Nest Café: food safety records, last "+n+" days. Made "+longDate(today())+".");
  for(let i=0;i<n;i++){ const k=dayKey(daysAgo(i)), en=entriesOf(k).filter(e=>e.kind!=="clock"&&e.kind!=="prep"&&e.kind!=="waste"); if(!en.length) { L.push("\n"+longDate(k)+"\nNothing recorded."); continue; }
    const so=en.find(e=>e.kind==="signoff"); L.push("\n"+longDate(k)+"\nDaily checks done: "+en.filter(isDaily).length+" of "+tot+"."+(so?" Signed off by "+so.by+" at "+time(so.at)+".":" Not signed off."));
    en.forEach(e=>{ if(e.kind==="check"){ if(isPeriodic(e.list)) L.push("  "+(e.list==="week"?"Weekly":"Monthly")+" check: "+e.label+" ("+e.by+", "+time(e.at)+")"); }
      else if(e.kind==="temp"||e.kind==="probe") L.push("  "+time(e.at)+" "+e.label+(e.kind==="probe"?" ("+PROBE_TYPES[e.type]+")":"")+": "+deg(e.value)+" "+STATUS_WORD[e.status||"ok"]+(e.action?". Action: "+e.action:"")+" ("+e.by+")");
      else if(e.kind==="problem"||e.kind==="log") L.push("  "+time(e.at)+" "+e.label+(e.value!=null?" "+deg(e.value):"")+(e.action?". Action: "+e.action:"")+(e.resolved===false?". Still open":"")+" ("+e.by+")"); });
    const missed=dailyList().filter(c=>!en.some(e=>e.key==="c_"+c.id)); if(missed.length&&missed.length<tot) L.push("  Not ticked: "+missed.map(c=>c.text).join("; ")); }
  return L.join("\n");
}
function reportDlg(n){ const text=reportText(n);
  openDlg("Food safety records, last "+n+" days",el("p",{style:"white-space:pre-wrap;font-size:.95rem",text:text}),[el("button",{class:"btn",type:"button",text:"Print",onclick:()=>window.print()}),el("button",{class:"btn ghost",type:"button",text:"Copy as text",onclick:()=>copyText(text)}),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})],true); }
function matrixDlg(){
  const items=allergenItems().sort((a,b)=>(a.section||"").localeCompare(b.section||"")||a.name.localeCompare(b.name)), un=items.filter(d=>!d.checked).length;
  const t=el("table",{class:"mx"},el("thead",null,el("tr",null,el("th",{text:"Dish"}),ALLERGENS.map(a=>el("th",null,el("span",{text:a[1]}))))),
    el("tbody",null,items.map(d=>el("tr",null,el("td",{text:d.name+(d.checked?"":" *")}),ALLERGENS.map(a=>el("td",{class:d.contains.includes(a[0])||d.may.includes(a[0])||d.checked?"":"unk",text:d.contains.includes(a[0])?"●":d.may.includes(a[0])?"○":d.checked?"–":"?"}))))));
  openDlg("Allergen sheet",[el("p",{class:"small",text:"● contains. ○ may contain. – does not contain. ? not checked yet. Made "+longDate(today())+". Always check with the kitchen before serving a customer with an allergy."}),
    un?el("p",{class:"banner",text:un+" dishes marked * have not been checked against the labels. Don’t hand this sheet to customers until they have."}):null,el("div",{class:"scroll"},t)],
   [el("button",{class:"btn",type:"button",text:"Print",onclick:()=>window.print()}),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})],true);
}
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
  return [el("h2",{text:"Time off"}),el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Ask for time off",onclick:leaveDlg})),
    el("div",{class:"sheet"},L.length?L.map(l=>el("div",{class:"row",style:"flex-wrap:wrap"},el("div",{class:"grow"},el("div",{text:String(l.name)}),
      el("div",{class:"small muted",text:shortDate(l.from)+(l.to!==l.from?" to "+shortDate(l.to):"")+(l.note?" · "+l.note:"")+(l.decidedBy?" · decided by "+l.decidedBy:"")})),
      el("span",{class:"tag "+(words[l.status]||words.asked)[0],text:(words[l.status]||words.asked)[1]}),
      mgr&&l.status!=="ok"&&el("button",{class:"btn",type:"button",text:"Approve",onclick:()=>leaveSet(l.id,"ok")}),mgr&&l.status!=="no"&&el("button",{class:"btn ghost",type:"button",text:"Decline",onclick:()=>leaveSet(l.id,"no")}),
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
    lines.push(m.name+": "+r2(h)+" hours"+(rate?" at "+money(rate)+" = "+money(h*rate):"")+(keys.some(k=>flagOf(m.id,k))?" (check: some clock times are missing or late)":"")); return el("tr",null,el("td",{text:m.name}),cells,el("td",null,el("b",{text:r2(h)+" h"})),pays&&el("td",{text:rate?money(h*rate):"–"})); });
  const title=mon.toLocaleDateString("en-GB",{day:"numeric",month:"short"})+" to "+end.toLocaleDateString("en-GB",{day:"numeric",month:"short"});
  const text="Timesheet, "+title+"\n"+lines.join("\n")+"\nTotal: "+r2(tot)+" hours"+(pays?", "+money(pay):"");
  return [el("h2",{text:"Timesheets"}),el("div",{class:"bar"},el("button",{class:"btn quiet",type:"button",text:"Earlier week",onclick:()=>{S.week--; render();}}),el("strong",{text:title}),el("button",{class:"btn quiet",type:"button",text:"Later week",onclick:()=>{S.week++; render();}})),
    el("p",{class:"muted",text:"Hours come from clocking in and out on the Today screen. “No clock out” means those hours are missing. “Sent late” means the tablet sent it over 5 minutes after the time shown."}),flags?el("p",{class:"banner",text:flags+" day"+(flags>1?"s need":" needs")+" a look before you pay anyone."}):null,
    S.team.length?el("div",{class:"scroll"},el("table",{class:"rota"},el("thead",null,el("tr",null,el("th",{text:"Name"}),DAYS.map(d=>el("th",{text:d})),el("th",{text:"Hours"}),pays&&el("th",{text:"Pay"}))),el("tbody",null,body))):el("div",{class:"sheet"},emptyRow("Add the team first, under People.")),
    el("p",{class:"muted",text:r2(tot)+" hours"+(pays?", "+money(pay)+" before tax and holiday pay.":".")}),el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:pays?"Copy for payroll":"Copy the hours",onclick:()=>copyText(text)}))];
}
/* cash-up */
function cashDlg(c){
  if(!needWho(()=>cashDlg(c))) return; const d=c||{day:today()};
  const day=el("input",{type:"date",value:d.day}), mk=v=>el("input",{type:"text",inputmode:"decimal",value:v!=null?String(v):""});
  const tc=mk(d.tillCash), td=mk(d.tillCard), cnt=mk(d.counted), fl=mk(d.float!=null?d.float:(S.settings.float||"")), notes=el("input",{type:"text",maxlength:"200",value:d.notes||""}), res=el("p",{class:"banner"});
  const calc=()=>{ const a=num(tc.value)||0, b=num(cnt.value), f=num(fl.value)||0; if(b===null){res.textContent="Type what’s in the drawer to see the difference."; return null;} const diff=r2(b-f-a);
    res.textContent="Cash to bank: "+money(b-f)+". "+(Math.abs(diff)<0.005?"The drawer matches the till.":"The drawer is "+money(Math.abs(diff))+(diff>0?" over.":" short.")); return diff; };
  [tc,cnt,fl].forEach(i=>i.addEventListener("input",calc)); calc();
  openDlg("Cash up",[field("Day",day),el("div",{class:"two"},field("Till says: cash sales, £",tc),lvl()>=2&&field("Till says: card sales, £",td)),el("div",{class:"two"},field("Cash counted in the drawer, £",cnt),field("Float left in, £",fl)),res,field(lvl()>=2?"Notes (managers can read these)":"Notes",notes)],
   [el("button",{class:"btn",type:"button",text:"Save cash-up",onclick:async()=>{ const diff=calc(); if(!day.value||diff===null){toast("Fill in the day and the cash counted."); return;}
      if(await saveDoc("cashups",day.value,{day:day.value,tillCash:num(tc.value)||0,...(lvl()>=2?{tillCard:num(td.value)}:{}),counted:num(cnt.value),float:num(fl.value)||0,diff:diff,notes:notes.value.trim(),by:who().name,at:Date.now()})){closeDlg(); toast("Cash-up saved");} }}),
    c&&lvl()>=2&&el("button",{class:"btn quiet",type:"button",text:"Delete",onclick:()=>confirmDlg("Delete this cash-up?","","Delete",()=>delDoc("cashups",c.day))}),cancelBtn()]);
}
function viewCash(){
  const keys=Object.keys(S.cashups).sort().reverse();
  return [el("h2",{text:"Cash up"}),el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Cash up today",onclick:()=>cashDlg(S.cashups[today()]||null)})),
    el("div",{class:"sheet"},keys.length?keys.map(k=>{ const c=S.cashups[k], ok=Math.abs(c.diff||0)<1;
      return el("button",{class:"row",type:"button",onclick:()=>cashDlg(c)},el("span",{class:"grow"},el("span",{text:shortDate(k)}),el("div",{class:"small muted",text:"cash "+money(c.tillCash)+(lvl()<2?"":c.tillCard==null?" · card not added yet":" · card "+money(c.tillCard))+" · by "+(c.by||"someone")+(c.notes?" · "+c.notes:"")})),
        el("span",{class:"tag "+(ok?"ok":"warn"),text:ok?"Balanced":money(Math.abs(c.diff))+((c.diff||0)>0?" over":" short")}),lvl()>=2&&el("span",{class:"num",text:c.tillCard==null?"":money((c.tillCash||0)+c.tillCard)})); })
      :emptyRow("No cash-ups yet. At close, type the cash the till says and what’s in the drawer."))];
}
/* suppliers */
function supplierDlg(name){
  const id=slug(name), d=S.suppliers[id]||{};
  const mk=(k,max)=>el("input",{type:"text",maxlength:String(max||80),value:d[k]||""}), contact=mk("contact",120), orderDay=mk("orderDay"), cutoff=mk("cutoff"), delivers=mk("delivers"), minOrder=mk("minOrder"), notes=mk("notes",300);
  openDlg(name,[field("How to order (email, phone or website)",contact),el("div",{class:"two"},field("Order day",orderDay),field("Order by (time)",cutoff)),el("div",{class:"two"},field("Delivers on",delivers),field("Minimum order",minOrder)),field("Notes",notes)],
   [el("button",{class:"btn",type:"button",text:"Save supplier",onclick:async()=>{ if(await saveDoc("suppliers",id,{name:name,contact:contact.value.trim(),orderDay:orderDay.value.trim(),cutoff:cutoff.value.trim(),delivers:delivers.value.trim(),minOrder:minOrder.value.trim(),notes:notes.value.trim()})){closeDlg(); toast("Supplier saved");} }}),cancelBtn()]);
}
const supInfo=name=>{ const d=S.suppliers[slug(name)]; return d?[d.contact,d.orderDay&&"order "+d.orderDay+(d.cutoff?" by "+d.cutoff:""),d.delivers&&"delivers "+d.delivers,d.minOrder&&"minimum "+d.minOrder].filter(Boolean).join(" · "):""; };
function viewSuppliers(){
  const count={}; S.ingredients.forEach(i=>{ if(i.supplier) count[i.supplier]=(count[i.supplier]||0)+1; }); Object.keys(S.suppliers).forEach(k=>{ const n=S.suppliers[k].name; if(n&&!(n in count)) count[n]=0; });
  const names=Object.keys(count).sort();
  return [el("h2",{text:"Suppliers"}),el("p",{class:"muted",text:"Add how and when to order from each supplier. It shows on the Sunday order."}),el("div",{class:"bar"},el("button",{class:"btn ghost",type:"button",text:"Add a supplier",onclick:()=>addDlg("Add a supplier","Supplier name",null,async n=>{supplierDlg(n); return false;})})),
    el("div",{class:"sheet"},names.length?names.map(n=>el("button",{class:"row",type:"button",onclick:()=>supplierDlg(n)},el("span",{class:"grow"},el("span",{text:n}),el("div",{class:"small muted",text:[count[n]+" item"+(count[n]===1?"":"s"),supInfo(n)].filter(Boolean).join(" · ")})),!supInfo(n)&&el("span",{class:"tag plain",text:"No details yet"}))):emptyRow("No suppliers yet."))];
}

/* ---------- views: team ---------- */
function viewRota(){
  const mon=mondayOf(daysAgo(-7*S.week)), wk=dayKey(mon), sh=(S.rota[wk]||{}).shifts||{}, mgr=boss(), dir=lvl()>=2;
  const end=new Date(mon); end.setDate(end.getDate()+6);
  const out=[el("h2",{text:"Rota"}),el("div",{class:"bar"},el("button",{class:"btn quiet",type:"button",text:"Earlier week",onclick:()=>{S.week--; render();}}),
    el("strong",{text:mon.toLocaleDateString("en-GB",{day:"numeric",month:"short"})+" to "+end.toLocaleDateString("en-GB",{day:"numeric",month:"short"})}),
    el("button",{class:"btn quiet",type:"button",text:"Later week",onclick:()=>{S.week++; render();}}))];
  if(!S.team.length){ out.push(el("div",{class:"sheet"},el("div",{class:"empty",text:"Add the team first, under People."}))); return out; }
  let total=0,cost=0;
  const body=S.team.map(m=>{ let h=0; const cells=DAYS.map((d,idx)=>{ const off=onLeave(m.id,dayKey(new Date(mon.getFullYear(),mon.getMonth(),mon.getDate()+idx))); const s=off?null:(sh[m.id]||{})[idx]; h+=shiftHours(s); const txt=off?"Holiday":s&&s.s?s.s+"–"+s.e:"Off";
      return el("td",null,mgr?el("button",{type:"button",class:s&&s.s?"on":"",text:txt,"aria-label":m.name+" "+d+" "+txt,onclick:()=>shiftDlg(wk,m,idx)}):el("span",{class:s&&s.s?"on":"muted",text:txt})); });
    total+=h; cost+=h*((S.staff[m.id]||{}).rate||0);
    return el("tr",null,el("td",null,m.name),cells,el("td",null,r2(h)+" h")); });
  out.push(el("div",{class:"scroll"},el("table",{class:"rota"},el("thead",null,el("tr",null,el("th",{text:"Name"}),DAYS.map(d=>el("th",{text:d})),el("th",{text:"Hours"}))),el("tbody",null,body))));
  out.push(el("p",{class:"muted",text:r2(total)+" hours planned"+(dir?", about "+money(cost)+" in wages.":".")}));
  if(mgr){ const prev=new Date(mon); prev.setDate(prev.getDate()-7); const pk=dayKey(prev);
    if(S.rota[pk]&&!S.rota[wk]) out.push(el("div",{class:"bar"},el("button",{class:"btn ghost",type:"button",text:"Copy last week’s rota",onclick:async()=>{ if(await saveDoc("rota",wk,{week:wk,shifts:JSON.parse(JSON.stringify(S.rota[pk].shifts||{}))})) toast("Copied"); }}))); }
  return out;
}
function viewPeople(){
  const out=[el("h2",{text:"People"}),el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Add a person",onclick:()=>personDlg(null)}))];
  if(!S.team.length){ out.push(el("div",{class:"sheet"},el("div",{class:"empty",text:"Add yourself first as a Director with a PIN, then everyone else."}))); return out; }
  const wkKeys=[]; for(let i=6;i>=0;i--) wkKeys.push(dayKey(daysAgo(i)));
  out.push(el("div",{class:"sheet"},S.team.map(m=>{ const st=S.staff[m.id]||{}; let h=0; wkKeys.forEach(k=>{h+=hoursFor(k)[m.id]||0;});
    const c1=certState(st.foodHygiene), c2=certState(st.allergen);
    return el("button",{class:"row",type:"button",style:"flex-wrap:wrap",onclick:()=>personDlg(m)},el("span",{class:"grow"},el("span",{text:m.name}),el("div",{class:"small muted",text:m.role+" · "+r2(h)+" hours clocked in 7 days"+(clockedIn(m.id)?" · in now":"")})),
      !m.pinHash&&el("span",{class:"tag warn",text:"No PIN"}),
      el("span",{class:"tag "+(c1||"plain"),text:"Hygiene "+(c1==="fail"?"expired":c1==="warn"?"due soon":c1==="ok"?"in date":"not set")}),
      el("span",{class:"tag "+(c2||"plain"),text:"Allergens "+(c2==="fail"?"expired":c2==="warn"?"due soon":c2==="ok"?"in date":"not set")})); })));
  return out;
}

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
  const keys=[]; for(let i=13;i>=0;i--) keys.push(dayKey(daysAgo(i)));
  const vals=keys.map(k=>(S.sales[k]||{}).net||0), max=Math.max(1,...vals), W=700,H=200,bw=W/14;
  let s='<svg viewBox="0 0 '+W+' '+(H+34)+'" role="img" aria-label="Sales before VAT for the last 14 days">';
  vals.forEach((v,i)=>{ const h=Math.round(v/max*(H-24)), x=i*bw+6, d=keyDate(keys[i]);
    s+='<rect x="'+x.toFixed(1)+'" y="'+(H-h)+'" width="'+(bw-12).toFixed(1)+'" height="'+Math.max(h,1)+'" rx="4" fill="var(--accent)"/>';
    if(v) s+='<text x="'+(x+(bw-12)/2).toFixed(1)+'" y="'+(H-h-6)+'" text-anchor="middle" font-size="13" fill="var(--ink)">'+Math.round(v)+'</text>';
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
  const ents=entriesOf(today()), cold=S.units.filter(u=>u.type!=="hot"&&!ents.some(e=>e.unit===u.id)).length;
  if(cold) add("warn",n(cold,"fridge or freezer has","fridges and freezers have")+" no temperature logged today.","kitchen","temps");
  const oa=openActions().length; if(oa) add("fail",n(oa,"log book entry is","log book entries are")+" still open.","kitchen","log");
  const y=dayKey(daysAgo(1)), ye=entriesOf(y), tot=dailyList().length; if(ye.length&&ye.filter(isDaily).length<tot) add("warn","Yesterday’s checks weren’t all ticked.","biz","records");
  const un=allergenItems().filter(d=>!d.checked).length; if(un) add("fail",n(un,"dish on the menu has","dishes on the menu have")+" allergens not checked against the labels.","menu","ingredients","noalg");
  if(boss()){
    const lw=Object.keys(S.leave).filter(k=>S.leave[k].status==="asked").length; if(lw) add("warn",n(lw,"time off request is","time off requests are")+" waiting for an answer.","team","leave");
    const nx=dayKey(mondayOf(daysAgo(-7))), sh=(S.rota[nx]||{}).shifts||{}; if(S.team.length>1&&!Object.values(sh).some(d=>Object.values(d||{}).some(Boolean))) add("warn","Next week’s rota hasn’t been started.","team","rota");
    S.team.forEach(m=>{const st=S.staff[m.id]||{}; [["foodHygiene","food hygiene certificate"],["allergen","allergen training"]].forEach(([f,t])=>{const c=certState(st[f]), pg=lvl()>=2?["team","people"]:[]; if(c==="fail") add("fail",m.name+"’s "+t+" has run out.",...pg); else if(c==="warn") add("warn",m.name+"’s "+t+" runs out on "+keyDate(st[f]).toLocaleDateString("en-GB")+".",...pg);});
      if(lvl()>=2&&m.role!=="Team"&&!m.pinHash) add("warn",m.name+" is a "+m.role+" with no PIN, so they can’t sign in yet.","team","people"); });
  }
  const ow=Object.keys(S.orders).filter(k=>!S.orders[k].received).length; if(ow) add("warn",n(ow,"order hasn’t","orders haven’t")+" been checked in yet.","stock","sunday");
  const low=orderLines().length; if(low) add("warn",n(low,"stock item is","stock items are")+" below the top-up level.","stock","orders");
  const thin=costs()?S.recipes.filter(r=>{const g=gpOf(r); return r.type==="dish"&&r.live!==false&&g!=null&&g<tgtOf(r)-0.05;}).length:0; if(thin) add("warn",n(thin,"menu item is","menu items are")+" well under the profit target.","menu","menugp");
  return a.sort((p,q)=>(p[0]==="fail"?0:1)-(q[0]==="fail"?0:1));
}
const alertRows=al=>el("div",{class:"sheet"},al.length?al.map(([c,t,fn])=>el(fn?"button":"div",{class:"row",type:fn?"button":null,onclick:fn||null},el("span",{class:"tag "+c,text:c==="fail"?"Now":"Soon"}),el("span",{class:"grow",text:t}),fn&&el("span",{class:"muted","aria-hidden":"true",text:"›"}))):el("div",{class:"empty",text:"Nothing needs you right now."}));

/* ---------- to-do lists ---------- */
const mineToo=t=>t.who===S.me.id||t.who==="all"||t.who==="role:"+S.me.role;
const todoFor=t=>t.who==="all"?"Everyone":t.who==="role:Chef"?"All chefs":t.who==="role:Manager"?"All managers":t.who==="role:Director"?"Both directors":t.who==="role:Team"?"All team members":t.who===S.me.id?"You":((S.team.find(m=>m.id===t.who)||{}).name||"Someone who has left");
function todos(){ return Object.keys(S.todos).map(id=>Object.assign({id:id},S.todos[id])).sort((a,b)=>!!a.done-!!b.done||(a.done?b.doneAt-a.doneAt:(a.due||"9").localeCompare(b.due||"9")||a.at-b.at)); }
async function todoTick(t){ const cur=S.todos[t.id]; if(!cur) return; const was=!!cur.done; cur.done=!was; cur.doneBy=was?"":S.me.name; cur.doneAt=was?null:Date.now(); render(true);
  if(!await save([{op:"todoDone",id:t.id,done:!was}])&&S.todos[t.id]){ S.todos[t.id].done=was; render(true); } }
function todoRow(t){ const late=!t.done&&t.due&&t.due<today();
  return el("div",{class:"row"+(t.done?" done":"")},el("button",{class:"tick",type:"button","aria-pressed":String(!!t.done),"aria-label":(t.done?"Not done yet: ":"Done: ")+t.text,text:t.done?"✓":"",style:"background:none;cursor:pointer",onclick:()=>todoTick(t)}),
    el("div",{class:"grow"},el("div",{class:"label",text:t.text}),el("div",{class:"small muted",text:t.done?"Done by "+(t.doneBy||"someone"):["For "+todoFor(t).replace(/^(You|Everyone|All|Both)/,x=>x.toLowerCase()),t.byId!==S.me.id&&"from "+t.by,t.due&&"by "+shortDate(t.due)].filter(Boolean).join(" · ")})),
    late&&el("span",{class:"tag fail",text:"Late"}),t.due===today()&&!t.done&&el("span",{class:"tag warn",text:"Today"}),
    (t.byId===S.me.id||lvl()>=2)&&el("button",{class:"btn quiet",type:"button",text:"Remove","aria-label":"Remove "+t.text,onclick:()=>confirmDlg("Remove this job?",t.text,"Remove",()=>delDoc("todos",t.id))})); }
function todoDlg(){
  const t=el("input",{type:"text",maxlength:"200"}), due=el("input",{type:"date"});
  const opts=[[S.me.id,"Me"],["all","Everyone"],["role:Director","Directors"],["role:Manager","Managers"],["role:Chef","Chefs"],["role:Team","Team members"],...S.team.filter(m=>m.id!==S.me.id).map(m=>[m.id,m.name])];
  const w=el("select",null,opts.map(([v,x])=>el("option",{value:v,text:x})));
  openDlg("Add a job",[field("What needs doing?",t),lvl()>=1&&field("Who’s it for?",w),field("Do it by (optional)",due)],
   [el("button",{class:"btn",type:"button",text:"Add it",onclick:async()=>{ if(!t.value.trim()){toast("Type what needs doing."); return;} if(await save([{op:"todo",data:{text:t.value.trim(),who:lvl()>=1?w.value:S.me.id,due:due.value}}])){closeDlg(); toast("Added");} }}),cancelBtn()]); t.focus();
}
function viewTodos(){
  const all=todos(), other=all.filter(t=>!mineToo(t)), L=S.cat==="other"?other:all.filter(mineToo);
  return [el("h2",{text:"To-do list"}),el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Add a job",onclick:todoDlg})),lvl()>=1&&pickChips([["","Mine"],["other",lvl()>=2?"Everyone else’s":"Ones I gave out"]]),
    el("div",{class:"sheet"},L.length?L.map(todoRow):emptyRow(S.cat==="other"?"Nothing on anyone else’s list.":"Nothing to do. Add a job and it shows here until it’s ticked.")),el("p",{class:"small muted",text:"Finished jobs disappear after two weeks."})];
}

/* ---------- home pages ---------- */
const tile=(label,value,note,go2,cls)=>el("button",{class:"tile"+(cls?" "+cls:""),type:"button",onclick:go2},el("span",{class:"small muted",text:label}),el("span",{class:"tv"+(/\d/.test(value)?"":" none"),text:value}),note&&el("span",{class:"small muted",text:note}));
function homeTodos(){ const L=todos().filter(t=>mineToo(t)&&!t.done), other=todos().filter(t=>!mineToo(t)&&!t.done).length;
  return [el("div",{class:"head"},el("h2",{text:"To do"}),el("button",{class:"btn ghost",type:"button",text:"Add a job",onclick:todoDlg})),
    el("div",{class:"sheet"},L.length?L.slice(0,6).map(todoRow):emptyRow("Your list is clear.")),
    (L.length>6||other>0)&&el("div",{class:"bar"},el("button",{class:"btn quiet",type:"button",text:L.length>6?"See all "+L.length+" jobs":other+" more on other people’s lists",onclick:()=>go("home","todos",L.length>6?"":"other")}))]; }
function homeChecks(){ const L=dailyList(), en=entriesOf(today()), n=L.filter(c=>en.some(e=>e.key==="c_"+c.id)).length;
  return el("button",{class:"hero",type:"button",onclick:()=>go("kitchen","today")},egg(L.length?n/L.length:0),el("span",null,el("span",{class:"big",text:n===L.length&&n?"All checks done":n+" of "+L.length+" checks done"}),el("span",{class:"muted",text:n===L.length&&n?"Good vibes only.":"Tap to carry on with today’s checks."}))); }
function homeOn(){ const r=rotaFor(new Date()), inNow=S.team.filter(m=>clockedIn(m.id));
  return el("div",{class:"sheet"},r.length?r.map(x=>el("div",{class:"row"},el("div",{class:"grow",text:x.m.name}),clockedIn(x.m.id)&&el("span",{class:"tag ok",text:"In now"}),el("span",{class:"num",text:x.s.s+" to "+x.s.e}))):emptyRow("Nobody is on the rota today."),
    inNow.filter(m=>!r.some(x=>x.m.id===m.id)).map(m=>el("div",{class:"row"},el("div",{class:"grow",text:m.name}),el("span",{class:"tag ok",text:"In now, not on the rota"})))); }
const btnTo=(t,fn,main)=>el("button",{class:"btn"+(main?"":" ghost"),type:"button",text:t,onclick:fn});
const clockBtn=()=>btnTo(clockedIn(S.me.id)?"Clock out":"Clock in",clockToggle,true);
function homeDirector(){
  const a=periodStats(6,0), b=periodStats(13,7), keys=[0,1,2,3,4,5,6].map(i=>dayKey(daysAgo(i))), had=keys.filter(k=>S.sales[k]).length, y=S.sales[dayKey(daysAgo(1))], sell=()=>go("biz","sales");
  const fc=a.itemNet>0?a.cogs/a.itemNet:null, lab=a.net>0&&a.wages>0?a.wages/a.net:null /* only days with sales, so a missing day never makes wages look high */, lt=(S.settings.labourTarget||30)/100, ft=1-targetGP();
  const priced=S.recipes.filter(r=>r.type==="dish"&&r.live!==false&&gpOf(r)!=null), hit=priced.filter(r=>gpOf(r)>=tgtOf(r)).length, gaps=priced.filter(r=>gapIn(recipeCalc(r))).length, wl=keys.reduce((n,k)=>n+entriesOf(k).filter(e=>e.kind==="waste").length,0);
  const out=[el("h2",{text:"How the business is doing"}),
    !had&&el("p",{class:"banner"},"There are no sales figures for the last 7 days, so sales, food cost and wages can’t be worked out yet. ",btnTo("Add sales",sell)),
    el("div",{class:"tiles"},
      tile("Sales yesterday",y?money(y.net):"Not added yet",y&&y.covers?y.covers+" customers":"before VAT",sell),
      tile("Sales, last 7 days",had?money(a.net):"Not added yet",had?had+" of 7 days added"+(b.net>0&&had===7?" · "+money(b.net)+" the week before":""):"before VAT",sell),
      tile("Food cost",fc==null?"Not known yet":pct(fc),fc==null?"needs item sales from Lightspeed":"aim for "+pct(ft)+" or less"+(a.noRec||a.gaps?" · not complete":""),()=>go("biz","overview"),fc!=null&&fc>ft?"over":""),
      tile("Wages",lab==null?"Not known yet":pct(lab),lab==null?"needs sales, pay rates and clocked hours":"aim for "+pct(lt)+" or less",()=>go("biz","overview"),lab!=null&&lab>lt?"over":""),
      tile("Waste, last 7 days",wl?money(a.waste):"None logged",wl?wl+" thing"+(wl>1?"s":"")+" binned":"",()=>go("stock","waste")),
      tile("Dishes hitting profit target",priced.length?hit+" of "+priced.length:"No prices yet",gaps?gaps+" have costing gaps, so those look better than they are":"",()=>go("menu","menugp")))];
  if(had) out.push(salesChart());
  out.push(...homeTodos(),el("h2",{text:"Needs your attention"}),alertRows(alerts()),el("h2",{text:"In the café today"}),homeChecks(),el("h3",{text:"Who’s on",style:"margin:1.2rem 0 .4rem"}),homeOn());
  return out;
}
function homeManager(){
  const so=entriesOf(today()).find(e=>e.kind==="signoff");
  return [homeChecks(),el("div",{class:"bar"},clockBtn(),btnTo("Report a problem",problemDlg),!so&&btnTo("Sign off the day",signOff),S.me.cash&&btnTo("Cash up",()=>go("biz","cash"))),so&&el("p",{class:"muted",text:"Day signed off by "+so.by+" at "+time(so.at)+"."}),
    ...homeTodos(),el("h2",{text:"Needs your attention"}),alertRows(alerts()),
    el("div",{class:"head"},el("h2",{text:"Who’s on today"}),btnTo("Rota",()=>go("team","rota"))),homeOn(),
    el("h2",{text:"Jump to"}),el("div",{class:"bar"},btnTo("Time off",()=>go("team","leave")),btnTo("Timesheets",()=>go("team","times")),btnTo("Sunday order",()=>go("stock","sunday")),btnTo("Records for an inspector",()=>go("biz","records")))];
}
function homeChef(){
  const um=usageMap(), used=S.ingredients.filter(i=>um.has(i.id)), todo=used.filter(i=>!labelChecked(i)), dev=S.recipes.filter(r=>r.type==="dish"&&menuState(r)==="dev"), noM=S.recipes.filter(r=>r.type==="dish"&&r.live!==false&&!r.method).length;
  const prep=S.recipes.filter(r=>r.prepPar>0), pe=entriesOf(today()).filter(e=>e.kind==="prep"&&e.done).length;
  return [el("h2",{text:"Food safety"}),homeChecks(),
    el("div",{class:"bar"},clockBtn(),btnTo("Log a probe reading",()=>tempDlg({probe:true})),btnTo("Temperatures",()=>go("kitchen","temps")),btnTo("Report a problem",problemDlg)),
    el("div",{class:"tiles"},
      tile("Allergen labels checked",(used.length-todo.length)+" of "+used.length,"for ingredients used in our dishes",()=>go("menu","ingredients","noalg")),
      tile("Prep done",prep.length?pe+" of "+prep.length:"No prep list yet",prep.length?"":"set “keep this many ready” on a recipe",()=>go("kitchen","prep"))),
    todo.length?el("div",{class:"bar"},btnTo("Check the next label",()=>ingDlg(todo[0],todo.slice(1).map(i=>i.id)))):null,
    el("h2",{text:"Needs your attention"}),alertRows(alerts()),...homeTodos(),
    el("div",{class:"head"},el("h2",{text:"Menu development"}),btnTo("New dish idea",()=>recipeDlg(null,"dish",true),true)),
    el("div",{class:"sheet"},dev.length?dev.map(r=>el("button",{class:"row",type:"button",onclick:()=>recipeDlg(r)},el("span",{class:"grow"},el("span",{text:r.name}),el("div",{class:"small muted",text:[(r.lines||[]).length?(r.lines||[]).length+" ingredients":"no ingredients yet",r.method?"method written":"no method yet",(r.lines||[]).length&&!algReady(recipeCalc(r))?"allergens not checked":""].filter(Boolean).join(" · ")})),costs()&&gpTag(gpOf(r),r))):emptyRow("Nothing being developed. Start one with “New dish idea”. It stays off the menu and the allergen list until you move it on.")),
    noM?el("p",{class:"muted"},noM+" dishes on the menu have no method written. ",btnTo("Open recipes",()=>go("menu","recipes"))):null];
}
function homeTeam(){
  const now=new Date(), mine=[]; for(let i=0;i<7;i++){ const d=daysAgo(-i), x=rotaFor(d).find(r=>r.m.id===S.me.id); if(x) mine.push([dayKey(d),x.s]); }
  return [homeChecks(),el("div",{class:"bar"},clockBtn(),btnTo("Report a problem",problemDlg),btnTo("Allergens",()=>go("kitchen","allergens"))),...homeTodos(),
    el("div",{class:"head"},el("h2",{text:"Your next shifts"}),btnTo("Ask for time off",leaveDlg)),el("div",{class:"sheet"},mine.length?mine.map(([k,s])=>el("div",{class:"row"},el("div",{class:"grow",text:k===today()?"Today":longDate(k)}),el("span",{class:"num",text:s.s+" to "+s.e}))):emptyRow("No shifts on the rota for the next 7 days."))];
}
function viewHome(){
  const h=new Date().getHours(), v={D:homeDirector,M:homeManager,C:homeChef,T:homeTeam}[role()]();
  return [el("div",{class:"hello"},el("div",{class:"hi",text:(h<12?"Good morning, ":h<17?"Good afternoon, ":"Good evening, ")+S.me.name.split(" ")[0]}),el("div",{class:"muted",text:longDate(today())})),...v];
}
function viewOverview(){
  const a=periodStats(6,0), b=periodStats(13,7), tot=dailyList().length;
  const delta=(x,y)=>y>0?(x>=y?"up ":"down ")+Math.abs(Math.round((x-y)/y*100))+"% on the week before":"";
  const fc=a.itemNet>0?a.cogs/a.itemNet:null, lab=a.net>0&&a.wages>0?a.wages/a.net:null /* only days with sales, so a missing day never makes wages look high */, lt=(S.settings.labourTarget||30)/100, ft=1-targetGP();
  const row=(label,value,note,tag)=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:label}),note&&el("div",{class:"small muted",text:note})),tag,el("span",{class:"num",text:value}));
  const out=[el("h2",{text:"The last 7 days"}),salesChart(),el("div",{class:"sheet",style:"margin-top:.8rem"},
    row("Sales before VAT",money(a.net),delta(a.net,b.net)||"Add sales under Sales to see this fill in."),
    row("Food cost",pct(fc),fc==null?"Needs item sales from Lightspeed and costed recipes.":"Aim for "+pct(ft)+" or less. From what sold and what each recipe costs."+(a.noRec||a.gaps?" Not complete: "+a.noRec+" sold with no recipe, "+a.gaps+" with a costing gap.":""),fc==null?null:a.noRec||a.gaps?el("span",{class:"tag warn",text:"Not complete"}):el("span",{class:"tag "+(fc<=ft?"ok":fc<=ft+0.05?"warn":"fail"),text:fc<=ft?"On target":"Over"})),
    row("Wages",pct(lab),lab==null?"Needs sales, pay rates and clocked hours.":money(a.labour)+" for "+r2(a.hours)+" clocked hours. The % uses only days with sales added. Aim for "+pct(lt)+" or less.",lab==null?null:el("span",{class:"tag "+(lab<=lt?"ok":lab<=lt+0.05?"warn":"fail"),text:lab<=lt?"On target":"Over"})),
    row("Waste",money(a.waste),b.waste?money(b.waste)+" the week before":""),
    row("Food safety checks",a.days&&tot?pct(a.checks/(a.days*tot)):"–",a.days+" days with checks logged",a.problems?el("span",{class:"tag fail",text:a.problems+" problem"+(a.problems>1?"s":"")}):null))];
  const inNow=S.team.filter(m=>clockedIn(m.id)); out.push(el("p",{class:"muted",text:inNow.length?"Clocked in now: "+inNow.map(m=>m.name).join(", ")+".":"Nobody is clocked in right now."}));
  out.push(el("h2",{text:"Needs your attention"}),alertRows(alerts()));
  const me=menuEngineering(); out.push(el("h2",{text:"What the menu is earning"}));
  out.push(me?el("div",{class:"sheet"},me.map(x=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:x.r.name}),el("div",{class:"small muted",text:x.q+" sold · "+money(x.m)+" profit each · "+x.cls[2]})),el("span",{class:"tag "+x.cls[0],text:x.cls[1]}),el("span",{class:"num",text:money(x.q*x.m)}))))
    :el("div",{class:"sheet"},el("div",{class:"empty",text:"Once item sales from Lightspeed match your recipes, this ranks every dish by how much it sells and how much it earns."})));
  return out;
}
function viewSales(){
  const out=[el("h2",{text:"Sales"}),el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Import from Lightspeed",onclick:importDlg}),el("button",{class:"btn ghost",type:"button",text:"Bring in past sales",onclick:pastSalesDlg}),el("button",{class:"btn ghost",type:"button",text:"Add a day’s total",onclick:salesDayDlg}))];
  const keys=Object.keys(S.sales).sort().reverse();
  out.push(el("div",{class:"sheet"},keys.length?keys.map(k=>{const s=S.sales[k]; const un=(s.items||[]).filter(it=>!matchRec(it.n)).length;
    return el("button",{class:"row",type:"button",onclick:()=>salesDetailDlg(k)},el("span",{class:"grow"},el("span",{text:shortDate(k)}),el("div",{class:"small muted",text:(s.items||[]).length?s.items.length+" items"+(un?" · "+un+" with no recipe":""):s.trimmed?s.trimmed+" items":"Total only"})),el("span",{class:"num",text:money(s.net)})); })
    :el("div",{class:"empty",text:"No sales yet. Import a Product Mix export from Lightspeed for each trading day, or just type the day’s total."})));
  return out;
}
function viewRecords(){
  const total=dailyList().length, cells=[];
  for(let i=13;i>=0;i--){ const dt=daysAgo(i), key=dayKey(dt), ents=entriesOf(key).filter(e=>e.kind!=="clock"&&e.kind!=="prep"&&e.kind!=="waste");
    const n=ents.filter(isDaily).length, bad=ents.some(e=>e.status==="fail"), temps=ents.filter(e=>e.value!=null).length;
    const cls=bad?"bad":!ents.length?"":n>=total&&total?"full":"part";
    cells.push(el("button",{class:"day "+cls,type:"button","aria-label":longDate(key),onclick:()=>dayDlg(key)},el("div",{class:"small muted",text:dt.toLocaleDateString("en-GB",{weekday:"short"})}),el("div",{class:"d",text:dt.getDate()}),el("span",{class:"dot"}),el("div",{class:"small muted",text:ents.length?n+" checks, "+temps+" temps":"Nothing"}))); }
  const legend=[["var(--ok)","All checks done"],["var(--yolk)","Some missed"],["var(--fail)","A problem was logged"],["var(--line)","Nothing recorded"]];
  const rsel=el("select",{"aria-label":"How many days"},[[7,"Last 7 days"],[14,"Last 14 days"],[30,"Last 30 days"],[90,"Last 3 months"],[180,"Last 6 months"],[365,"Last 12 months"]].map(([v,t])=>el("option",{value:String(v),text:t,selected:v===14})));
  return [el("h2",{text:"The last 14 days"}),el("div",{class:"bar"},rsel,el("button",{class:"btn",type:"button",text:"Open the report for an inspector",onclick:async()=>{ const n=Number(rsel.value); if(n<=30||await Hub.history(dayKey(daysAgo(n)))) reportDlg(n); }})),el("p",{class:"muted",text:"Tap a day to see every check, reading and problem, with who logged it and when."}),el("div",{class:"days"},cells),el("div",{class:"legend small"},legend.map(([c,t])=>el("span",null,el("i",{style:"background:"+c}),t)))];
}
function viewSetup(){
  const rm=(col,item,label)=>el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove "+label+"?","Past records keep the name. It just stops appearing from now on.","Remove",()=>delDoc(col,item.id))});
  const out=[];
  const gp=el("input",{type:"text",inputmode:"numeric",value:String(S.settings.targetGP||70)}), lt=el("input",{type:"text",inputmode:"numeric",value:String(S.settings.labourTarget||30)}), wst=el("input",{type:"text",inputmode:"decimal",value:String(S.settings.wastage!=null?S.settings.wastage:5)}), vat=el("input",{type:"checkbox",checked:vatOn()});
  out.push(el("h2",{text:"Targets"}),el("div",{class:"two"},field("Gross profit target, %",gp),field("Wages target, % of sales",lt)),field("Wastage allowance added to recipe costs, %",wst),el("label",{class:"c"},vat,"We’re VAT registered"),
    el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Save targets",onclick:async()=>{ if(await saveDoc("settings","main",{targetGP:Math.min(95,Math.max(1,num(gp.value)||70)),labourTarget:Math.min(95,Math.max(1,num(lt.value)||30)),wastage:Math.min(50,Math.max(0,num(wst.value)==null?5:num(wst.value))),vat:vat.checked})) toast("Targets saved"); }})));
  const cc=el("input",{type:"checkbox",checked:S.settings.chefCosts!==false});
  out.push(el("h2",{text:"Who sees money"}),el("p",{class:"muted",text:"Sales, wages and profit are for directors only. Managers count the cash drawer each day but never see card sales."}),
    el("label",{class:"c"},cc,"Chefs can see what ingredients and dishes cost, and menu prices"),
    el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Save who sees money",onclick:async()=>{ if(await saveDoc("settings","main",{chefCosts:cc.checked})) toast("Saved"); }})));
  const mails=el("input",{type:"text",value:(S.settings.alertEmails||[]).join(", "),placeholder:"one or more email addresses"}), on=el("input",{type:"checkbox",checked:!!S.settings.alertsOn});
  const od=S.settings.openDays||[], dayBox=DAYS.map((t,i)=>{const v=(i+1)%7; return [v,el("input",{type:"checkbox",checked:od.includes(v)}),t];});
  const by=el("input",{type:"text",inputmode:"numeric",value:String(S.settings.openBy||10)}), cb=el("input",{type:"text",inputmode:"numeric",value:String(S.settings.closeBy||18)}), from=el("input",{type:"date",value:S.settings.alertsFrom||""});
  out.push(el("h2",{text:"Email alerts"}),el("p",{class:"muted",text:"A problem emails you straight away. Missed checks, missed temperatures and a forgotten Sunday order email you once that day. A round-up comes on Mondays."}),
    el("label",{class:"c"},on,"Send email alerts"),field("Send them to",mails),el("p",{text:"Days we’re open"}),el("div",{class:"chips"},dayBox.map(x=>el("label",{class:"c"},x[1],x[2]))),
    el("div",{class:"two"},field("Opening checks done by (hour, 24h)",by),field("Closing checks done by (hour, 24h)",cb)),field("Start missed-check alerts from",from),
    el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Save alerts",onclick:async()=>{ const list=mails.value.split(/[,;\s]+/).filter(Boolean); if(on.checked&&!list.length){toast("Add an email address first."); return;} const hr=(n,d)=>{const v=num(n.value); return v!=null&&v>=0&&v<=23?Math.round(v):d;};
      if(await saveDoc("settings","main",{alertsOn:on.checked,alertEmails:list,openDays:dayBox.filter(x=>x[1].checked).map(x=>x[0]),openBy:hr(by,10),closeBy:hr(cb,18),alertsFrom:from.value})) toast("Alerts saved"); }}),
      el("button",{class:"btn ghost",type:"button",text:"Send a test email",onclick:async()=>{ if(await Hub.ask({do:"testAlert"})) toast("Test email sent"); }})));
  out.push(el("h2",{text:"Café code"}),el("p",{class:"muted",text:"A new phone or tablet needs this code once. A new code signs out every device, so make one if a phone is lost or someone leaves."}),
    el("div",{class:"bar"},el("button",{class:"btn quiet",type:"button",text:"Make a new café code",onclick:()=>confirmDlg("Make a new café code?","Every other phone and tablet will need the new code.","Make it",async()=>{ const c=await Hub.newCode(); if(c) codeDlg(c); })})));
  const ut=()=>el("select",null,Object.keys(UNIT_TYPES).map(k=>el("option",{value:k,text:UNIT_TYPES[k]})));
  out.push(el("h2",{text:"Fridges, freezers and hot holding"}),el("div",{class:"sheet"},S.units.length?S.units.map(u=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:u.name}),el("div",{class:"small muted",text:UNIT_TYPES[u.type]})),rm("units",u,u.name))):el("div",{class:"empty",text:"Add each one by the name staff call it, like “Counter fridge” or “Cake display”."})),
    el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Add equipment",onclick:()=>{const t=ut(); addDlg("Add equipment","Name",{label:"Type",node:t},n=>saveDoc("units",null,{name:n,type:t.value}));}})));
  out.push(el("h2",{text:"Daily checks"}),el("p",{class:"muted",text:"These are starter checks. Remove any that don’t fit and add your own so they match your NCASS diary."}));
  const all=checkList();
  LISTS.concat(PERIODIC).forEach(([lk,lt2])=>{
    out.push(el("h3",{text:lt2,style:"margin:1rem 0 .4rem"}),el("div",{class:"sheet"},all.filter(c=>c.list===lk).map(c=>el("div",{class:"row"},el("div",{class:"grow",text:c.text}),
      el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove this check?",c.text,"Remove",()=>c.starter?saveDoc("checks",c.id,{hidden:true}):delDoc("checks",c.id))})))),
      el("div",{class:"bar"},el("button",{class:"btn ghost",type:"button",text:"Add a check to "+lt2,onclick:()=>addDlg("Add a check","What should staff check?",null,n=>saveDoc("checks",null,{list:lk,text:n}))})));
  });
  const hidden=S.checks.filter(c=>c.hidden);
  if(hidden.length) out.push(el("div",{class:"bar"},el("button",{class:"btn quiet",type:"button",text:"Bring back removed starter checks ("+hidden.length+")",onclick:async()=>{for(const c of hidden) await delDoc("checks",c.id);}})));
  return out;
}

/* ---------- shell ---------- */
const VIEWS={home:viewHome,todos:viewTodos,today:viewToday,temps:viewTemps,prep:viewPrep,allergens:viewAllergens,count:viewCount,waste:viewWaste,orders:viewOrders,sunday:viewSunday,periodic:viewPeriodic,log:viewLog,leave:viewLeave,times:viewTimes,cash:viewCash,suppliers:viewSuppliers,menugp:viewMenuGP,recipes:viewRecipes,subs:viewSubs,ingredients:viewIngredients,prices:viewPrices,tocheck:viewToCheck,rota:viewRota,people:viewPeople,overview:viewOverview,sales:viewSales,records:viewRecords,setup:viewSetup};
function go(group,tab,cat){S.group=group; S.tab=tab; S.q=""; S.cat=cat||""; S.sup=""; render(); window.scrollTo(0,0);}
function render(soft){
  const groups=NAV.map(g=>[g[0],g[1],g[2].filter(mayOpen)]).filter(g=>g[2].length);
  let g=groups.find(x=>x[0]===S.group)||groups[0]; if(!g[2].some(t=>t[0]===S.tab)){ S.group=g[0]; S.tab=g[2][0][0]; }
  const ae=document.activeElement; if(soft&&ae&&ae.closest&&ae.closest("#main")&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName)) return;
  calcCache=new Map();
  document.body.dataset.group=S.group;
  $("tabs").replaceChildren(...groups.map(x=>el("button",{type:"button","aria-current":x[0]===S.group?"page":null,text:x[1],onclick:()=>go(x[0],x[2][0][0])})));
  $("sub").replaceChildren(...g[2].map(t=>el("button",{type:"button","aria-current":t[0]===S.tab?"page":null,text:t[1],onclick:()=>go(g[0],t[0])})));
  const w=who(); $("whoBtn").replaceChildren(...(w?[el("b",{text:w.name}),", change"]:["Who’s logging?"]));
  const out=[];
  if(S.offline) out.push(el("p",{class:"banner",text:Hub.waiting()?"No connection. "+Hub.waiting()+" change"+(Hub.waiting()>1?"s are":" is")+" waiting to save. Keep the hub open.":"No connection. What you see may be out of date."}));
  const held=Hub.held(); if(held.length&&!S.gate) out.push(el("p",{class:"banner"},held.length+" record"+(held.length>1?"s":"")+" by "+[...new Set(held.map(q=>q.by.name))].join(" and ")+" didn’t save. They need to sign in again on this device to finish. ",w&&w.lvl>=1&&el("button",{class:"btn ghost",type:"button",text:"Throw them away",onclick:()=>confirmDlg("Throw these records away?",held.map(q=>q.by.name+": "+((q.op.data&&q.op.data.label)||"a check")).join(", "),"Throw away",()=>Hub.discard())})));
  if(!w&&!S.gate) out.push(el("p",{class:"banner",text:"Tap “Who’s logging?” and pick your name to tick checks or see more."}));
  document.body.dataset.gate=S.gate||"";
  const v=S.gate?viewGate():VIEWS[S.tab]();
  const y=window.scrollY; $("main").replaceChildren(...out,...v.filter(Boolean)); window.scrollTo(0,y);
}
$("whoBtn").addEventListener("click",()=>pickWho());
let lastTouch=Date.now(); ["pointerdown","keydown"].forEach(ev=>document.addEventListener(ev,()=>{lastTouch=Date.now();},true));
setInterval(()=>{ const w=who(); if(w&&Date.now()-lastTouch>(w.lvl>0?5:10)*60*1000&&!$("dlg").open){ Hub.lock(); render(); } },30000);
$("dlg").addEventListener("click",e=>{ if(e.target===$("dlg")) closeDlg(); });
/* ---------- talking to the Google Sheet ---------- */
const SMAP={days:"days",stock:"stock",rota:"rota",staff:"staff",orders:"orders",leave:"leave",todos:"todos",suppliers:"suppliers",cashups:"cashups",sales:"sales"};
const SLIST=["team","units","checks","dishes","ingredients","recipes"];
const Hub=(()=>{
  const store={get(k){try{return localStorage.getItem(k);}catch(e){return null;}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v);}catch(e){}}};
  let device=store.get("tbn-device"), session=null, revs=null, older=null, epoch=0, queue=[], running=false, busyBtn=null;
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  async function post(body){
    /* Plain text and no cookies: this is what lets a page on our own address talk to Google Apps Script. */
    const c=new AbortController(), t=setTimeout(()=>c.abort(),45000);
    try{ const r=await fetch(window.TBN_API,{method:"POST",body:JSON.stringify(Object.assign({device:device},body)),credentials:"omit",redirect:"follow",signal:c.signal}); if(!r.ok) throw new Error("http "+r.status); return JSON.parse(await r.text()); }
    finally{ clearTimeout(t); }
  }
  /* Checks and readings wait on this device until they are saved, even if the hub is closed. Nothing about money is kept, and nor is a sign-in that could show it. */
  const keepQ=()=>store.set("tbn-waiting",queue.some(q=>q.op.op==="entry")?JSON.stringify(queue.filter(q=>q.op.op==="entry").map(q=>({op:q.op,by:q.by,session:q.by.lvl?null:q.session}))):null);
  try{ JSON.parse(store.get("tbn-waiting")||"[]").forEach(q=>queue.push(Object.assign(q,{res:()=>{}}))); }catch(e){}
  const live=()=>queue.filter(q=>q.session);
  function take(r){
    if(!r.data) return;
    if(r.me&&S.me){ if(r.me.role!==S.me.role||r.me.costs!==S.me.costs||r.me.cash!==S.me.cash) forget(); S.me=r.me; }
    revs=r.revs;
    for(const c of SLIST) if(r.data[c]) S[c]=Object.keys(r.data[c]).map(id=>Object.assign({id:id},r.data[c][id])).sort((a,b)=>(a.name||a.text||"").localeCompare(b.name||b.text||""));
    for(const c in SMAP) if(r.data[c]) S[c]=c==="days"&&older?Object.assign({},older.days,r.data[c]):r.data[c];
    if(r.data.settings){ S.settings=r.data.settings.main||{}; S.costImport=r.data.settings.costingImport||null; }
    S.imap=new Map(S.ingredients.map(i=>[i.id,i])); S.rmap=new Map(S.recipes.map(x=>[x.id,x])); calcCache=new Map();
    /* put back anything still waiting to save, so a tick never flickers off */
    queue.forEach(q=>{ if(q.op.op!=="entry") return; const k=dayKey(new Date(q.op.at)), d=S.days[k]=S.days[k]||{day:k,entries:{}}; if(q.op.data===null) delete d.entries[q.op.key]; else d.entries[q.op.key]=Object.assign({},q.op.data,{by:q.by.name,byId:q.by.id,at:q.op.at}); });
  }
  function forget(){ revs=null; older=null; S.inv=null; S.invTried=false; ["todos","orders","suppliers","cashups","staff","sales"].forEach(c=>{S[c]={};}); S.costImport=null; }
  function online(ok){ if(S.offline===!ok) return; S.offline=!ok; render(true); }
  function problem(r){ /* true if it was dealt with */
    if(r.ok) return false;
    if(r.code==="device"){ device=null; store.set("tbn-device",null); session=null; S.me=null; forget(); S.gate="pair"; closeDlg(); render(); }
    else if(r.code==="setup"){ S.gate="setup0"; render(); }
    else if(r.code==="session"&&session){ session=null; S.me=null; forget(); render(); sync(); }
    toast(r.message||"Something went wrong. Try again."); return true;
  }
  async function sync(){
    if(S.gate&&S.gate!=="loading") return; const mine=epoch;
    try{ const r=await post({do:"sync",session:session,known:revs}); if(mine!==epoch||running) return; online(true); if(problem(r)) return; take(r); S.gate=null; render(true); }
    catch(e){ if(mine!==epoch) return; online(false); }
  }
  async function ask(body){ const mine=epoch; try{ const r=await post(Object.assign({session:session},body)); if(mine!==epoch) return null; online(true); return problem(r)?null:r; }catch(e){ toast("No connection. Try again in a moment."); return null; } }
  async function login(m,pin){
    const known=S.me?null:revs, mine=++epoch;
    let r; try{ r=await post({do:"login",id:m.id,pin:pin,known:known}); }catch(e){ toast("No connection. Try again in a moment."); return false; }
    if(mine!==epoch) return false; if(!r.ok){ if(r.code==="device") problem(r); else toast(r.message); return false; }
    if(S.me&&S.me.id!==r.me.id) forget(); session=r.session; S.me=r.me; queue.forEach(q=>{ if(!q.session&&q.by.id===r.me.id) q.session=session; }); S.gate=null; take(r); keepQ(); run(); return true;
  }
  function lock(){ epoch++; session=null; S.me=null; forget(); S.ingredients=[]; S.recipes=[]; S.imap=new Map(); S.rmap=new Map(); S.gate="loading"; render(); sync(); }
  function save(ops){
    const by=S.me, s=session, btn=Hub.busyBtn; Hub.busyBtn=null; if(btn&&btn.isConnected) btn.disabled=true;
    const ps=ops.map(op=>new Promise(res=>queue.push({op:op,res:res,session:s,by:{id:by.id,name:by.name,lvl:by.lvl}}))); keepQ(); run();
    return Promise.all(ps).finally(()=>{ if(btn) btn.disabled=false; });
  }
  async function run(){
    if(running) return; running=true; status();
    while(live().length){
      const s=live()[0].session, batch=live().filter(q=>q.session===s).slice(0,40), id=Math.random().toString(36).slice(2)+Date.now().toString(36); let r=null, tries=0;
      while(!r){ /* the same batch number each time, so a retry can never save twice */
        try{ r=await post({do:"save",session:s,batch:id,ops:batch.map(q=>q.op),known:s===session?revs:{}}); online(true); if(!r.ok&&r.code==="busy"){ r=null; await wait(1500); } }
        catch(e){ if(!tries) toast("No connection. It will save when the connection is back."); online(false); render(true); await wait(Math.min(30000,2000*Math.pow(2,tries++))); }
      }
      if(!r.ok){ /* signed out: hold on to checks and readings until that person signs in again */
        batch.forEach(q=>{ if(q.op.op==="entry"&&(r.code==="session"||r.code==="device")){ q.session=null; q.res({ok:true,held:true}); } else { queue.splice(queue.indexOf(q),1); q.res({ok:false,message:r.message}); } });
        keepQ(); if(r.code==="device"||s===session) problem(r); render(true); continue; }
      batch.forEach(q=>queue.splice(queue.indexOf(q),1)); keepQ();
      if(s===session) take(r); batch.forEach((q,i)=>q.res(r.results[i]||{ok:false}));
    }
    running=false; status(); render(true);
  }
  function status(){ const b=$("saving"); if(b) b.hidden=!running; }
  async function history(since){ const r=await ask({do:"history",since:since}); if(!r) return false; older={since:since,days:r.days}; S.days=Object.assign({},r.days,S.days); return true; }
  async function hello(){
    if(!window.TBN_API){ S.gate="noapi"; render(); return; }
    try{ const r=await post({do:"hello"}); online(true); if(!r.ok) return problem(r); if(!r.ready) S.gate="setup"; else if(!r.device) S.gate="pair"; else { S.gate="loading"; render(); await sync(); if(live().length) run(); return; } render(); }
    catch(e){ online(false); render(); setTimeout(hello,5000); }
  }
  async function enter(body){ let r; try{ r=await post(body); }catch(e){ toast("No connection. Try again in a moment."); return false; } if(!r.ok){ toast(r.message); return false; } device=r.device; store.set("tbn-device",device); S.gate="loading"; render(); await sync(); if(r.code) codeDlg(r.code); if(live().length) run(); return true; }
  async function newCode(){ const r=await ask({do:"newCafeCode"}); if(!r) return null; device=r.device; store.set("tbn-device",device); return r.code; }
  return {save,login,lock,sync,ask,history,hello,enter,newCode,busyBtn:null,covers:k=>!!(older&&older.since<=k),waiting:()=>live().length,held:()=>queue.filter(q=>!q.session),discard:()=>{ queue=queue.filter(q=>q.session); keepQ(); sync(); render(); }};
})();
function codeDlg(code){ const t=el("input",{type:"text",readonly:true,value:code,"aria-label":"Café code"}); openDlg("Your café code",[el("p",{text:"Every phone or tablet needs this once. Write it down now, because it won’t be shown again. If you lose it, make a new one in Set-up."}),t],[el("button",{class:"btn",type:"button",text:"Copy it",onclick:async()=>{ try{await navigator.clipboard.writeText(code); toast("Copied");}catch(e){t.select();} }}),el("button",{class:"btn ghost",type:"button",text:"I’ve got it",onclick:closeDlg})]); }
function gateBtn(label,fn){ const b=el("button",{class:"btn",type:"button",text:label}); b.addEventListener("click",async()=>{ b.disabled=true; try{await fn();}finally{b.disabled=false;} }); return b; }
function viewGate(){
  const wrap=(...k)=>[el("div",{class:"gate"},el("img",{src:"bird.png",alt:""}),...k)];
  if(S.gate==="pair"){ const c=el("input",{type:"password",autocomplete:"off",maxlength:"60"}); return wrap(el("h2",{text:"Welcome to TBN Hub",style:"margin:0"}),el("p",{class:"muted",text:"This phone or tablet is new here. Type the café code once and it will remember. Ask a manager if you don’t have it."}),field("Café code",c),gateBtn("Open the hub",()=>Hub.enter({do:"pair",code:c.value}))); }
  if(S.gate==="setup"){ const k=el("input",{type:"text",autocomplete:"off"}), n=el("input",{type:"text",autocomplete:"off"}), p=el("input",{type:"password",inputmode:"numeric",autocomplete:"new-password",maxlength:"12"});
    return wrap(el("h2",{text:"First-time set-up",style:"margin:0"}),field("Set-up key",k),field("Your full name",n),field("Choose your PIN, at least 6 numbers",p),gateBtn("Finish set-up",()=>Hub.enter({do:"setup",key:k.value,name:n.value,pin:p.value}))); }
  if(S.gate==="setup0"||S.gate==="noapi") return wrap(el("p",{text:"The hub isn’t connected to its Google Sheet yet."}));
  return wrap(el("p",{class:"muted",style:"text-align:center",text:"Opening the hub…"}));
}
S.gate="loading"; S.me=null; S.offline=false; render(); Hub.hello();
setInterval(()=>{ if(!document.hidden) Hub.sync(); },60000);
document.addEventListener("visibilitychange",()=>{ if(!document.hidden) Hub.sync(); });
window.addEventListener("online",()=>Hub.sync());
window.addEventListener("beforeunload",e=>{ if(Hub.waiting()) e.preventDefault(); });
if("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(()=>{});
