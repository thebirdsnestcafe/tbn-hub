"use strict";
/* ---- Food labels and use-by dates ----
   The words for an ingredients label are worked out here from the recipe and from what is printed on each packet.
   A label is only offered when every part of it is known. A gap always stops it. Nothing is guessed. */
const Lab=(()=>{
  /* Each allergen: the words that must stand out, and the words the law accepts as naming it. */
  const WORDS={
    celery:[/\b(celery|celeriac)\b/gi],
    gluten:[/\b(wheat|rye|barley|oats?|oatmeal)\b/gi],
    crustaceans:[/\bcrustaceans?\b/gi,/\b(prawns?|shrimps?|crabs?|lobsters?|crayfish|langoustines?|scampi)\b/gi],
    eggs:[/\beggs?\b/gi],
    fish:[/\bfish\b/gi,/\b(anchov(?:y|ies)|cod|haddock|salmon|tuna|sardines?|mackerel|trout|pollock)\b/gi],
    lupin:[/\blupins?\b/gi],
    milk:[/\bmilk\b/gi],
    molluscs:[/\bmolluscs?\b/gi,/\b(mussels?|oysters?|squid|octopus|clams?|scallops?|whelks?)\b/gi],
    mustard:[/\bmustard\b/gi],
    peanuts:[/\bpeanuts?\b/gi],
    sesame:[/\bsesame\b/gi],
    soya:[/\b(soya|soy|soybeans?|soyabeans?)\b/gi],
    sulphites:[/\b(sulph?ites?|sulfites?|sul(?:ph|f)ur dioxide|metabisul(?:ph|f)ites?)\b/gi],
    nuts:[/\b(almonds?|hazelnuts?|walnuts?|cashews?|pecans?|brazil nuts?|pistachios?|macadamias?|queensland nuts?)\b/gi]};
  /* Words that look like an allergen but aren't one. The allergen in "almond milk" is the almond. */
  const NOT={milk:/\b(coconut|almond|oat|rice|soya|soy|cashew|hazelnut|hemp|pea) milk\b|\bmilk thistle\b/gi,eggs:/\begg ?plants?\b/gi};
  const FREE=/\b(gluten|wheat|milk|egg|nut|soya|soy)[- ]free\b/gi;
  /* Where every allergen word sits in some text: [start, end, allergen, names it properly] */
  function marks(t){
    const skip=[]; [[null,FREE]].concat(Object.keys(NOT).map(k=>[k,NOT[k]])).forEach(([k,re])=>{ for(const m of t.matchAll(re)) skip.push([m.index,m.index+m[0].length,k]); });
    const out=[]; for(const k in WORDS) WORDS[k].forEach((re,i)=>{ for(const m of t.matchAll(re)){ const a=m.index,b=a+m[0].length; if(!skip.some(s=>(s[2]===null||s[2]===k)&&a>=s[0]&&b<=s[1])) out.push([a,b,k,i===0]); } });
    return out.sort((x,y)=>x[0]-y[0]||y[1]-x[1]).filter((m,i,L)=>!i||m[0]>=L[i-1][1]);
  }
  const named=t=>new Set(marks(t).filter(m=>m[3]).map(m=>m[2]));
  /* [text, stands out] pieces */
  function pieces(t){ const out=[]; let at=0; marks(t).forEach(m=>{ if(m[0]>at) out.push([t.slice(at,m[0]),false]); out.push([t.slice(m[0],m[1]),true]); at=m[1]; }); if(at<t.length) out.push([t.slice(at),false]); return out; }
  const tidy=t=>String(t||"").replace(/\s+/g," ").replace(/^ingredients?\s*:\s*/i,"").replace(/[\s.]+$/,"").trim();
  const callIt=i=>(i.labelName||i.name||"").trim();
  /* What is wrong with the packet words for one ingredient. Empty when they can be used. */
  function packetTrouble(i,aName){
    const t=tidy(i.label), all=callIt(i)+", "+t, has=named(all), out=[], maybe=i.may||[];
    if(!t) return ["Type the ingredients from the packet."];
    if(/\bmay (also )?contain\b|\bcontains?:|\ballerg/i.test(t)) out.push("Leave out the “may contain” and “contains” lines. They come from the 14 answers.");
    if((t.match(/[([]/g)||[]).length!==(t.match(/[)\]]/g)||[]).length) out.push("A bracket is missing.");
    (i.contains||[]).forEach(k=>{ if(!has.has(k)) out.push("The answers say it contains "+aName(k).toLowerCase()+", but the packet words don’t name it"+(k==="gluten"?" (wheat, rye, barley or oats)":k==="nuts"?" (say which nut)":k==="fish"?" (write it like “tuna (fish)”)":k==="crustaceans"?" (write it like “prawns (crustaceans)”)":k==="molluscs"?" (write it like “mussels (molluscs)”)":"")+"."); });
    new Set(marks(all).map(m=>m[2])).forEach(k=>{ if((i.contains||[]).indexOf(k)<0) out.push("The packet words mention "+aName(k).toLowerCase()+", but the answer says "+(maybe.indexOf(k)>=0?"“may contain”":"it doesn’t contain it")+"."); });
    return out;
  }
  /* Weight in grams of what goes in. ml counts as grams. null when it can't be known. */
  function weigh(l,x,recById,ingById,depth){
    if(l.k==="i") return !x||(l.u&&l.u!==x.base)?null:x.base==="each"?(x.eachG>0?l.q*x.eachG:null):l.q;
    if(!x||l.u||depth>6) return null; if(x.yieldUnit==="g"||x.yieldUnit==="ml") return l.q;
    let t=0; for(const m of x.lines||[]){ const w=weigh(m,m.k==="i"?ingById(m.id):m.k==="r"?recById(m.id):null,recById,ingById,(depth||0)+1); if(w===null) return null; t+=w; } return t>0?t/(x.portions||1)*l.q:null;
  }
  /* The words for one recipe, heaviest first. stop: [what is missing, ingredient to fix or null] */
  function list(r,ingById,recById,aName,stop,depth){
    depth=depth||0; if(depth>6){ stop.push(["“"+r.name+"” has a recipe inside a recipe too many times.",null]); return []; }
    if(!(r.lines||[]).length) stop.push(["“"+r.name+"” has no ingredients in its recipe.",null]);
    const by=new Map();
    (r.lines||[]).forEach(l=>{
      if(l.k==="x"){ stop.push(["“"+(l.n||"A typed item")+"” is typed into “"+r.name+"”. Pick a real ingredient for it instead.",null]); return; }
      const x=l.k==="r"?recById(l.id):ingById(l.id); if(!x){ stop.push(["“"+(l.n||"An item")+"” in “"+r.name+"” isn’t on the ingredient list any more.",null]); return; }
      const w=weigh(l,x,recById,ingById,depth); if(w===null) stop.push([l.k==="i"&&x.base==="each"&&!(l.u&&l.u!==x.base)?"How many grams is one “"+x.name+"”? The list has to run from heaviest to lightest.":"The weight of “"+x.name+"” in “"+r.name+"” can’t be worked out.",l.k==="i"?x:null]);
      const key=l.k+x.id, had=by.get(key); if(had){ had.w+=w||0; return; }
      let t; if(l.k==="r"){ const inside=list(x,ingById,recById,aName,stop,depth+1); t=x.name.trim()+" ("+inside.join(", ")+")"; }
      else { if(!labelChecked(x)) stop.push(["Check the 14 allergens on “"+x.name+"”.",x]); packetTrouble(x,aName).forEach(m=>stop.push(["“"+x.name+"”: "+m,x])); const p=tidy(x.label), n=callIt(x); t=p.toLowerCase()===n.toLowerCase()?n:n+" ("+p+")"; }
      by.set(key,{t:t,w:w||0});
    });
    return [...by.values()].sort((a,b)=>b.w-a.w).map(x=>x.t);
  }
  /* The whole label for a dish. ok is true only when nothing is missing. */
  function food(r,ingById,recById,aName){
    const c=calcRecipe(r,ingById,recById), stop=[], words=list(r,ingById,recById,aName,stop).join(", ");
    if(!stop.length){ const got=named(r.name+", "+words), has=[...c.contains]; has.forEach(k=>{ if(!got.has(k)) stop.push(["The recipe says it contains "+aName(k).toLowerCase()+", but no ingredient names it.",null]); });
      if(!algReady(c)) stop.push(["Some allergens still need checking.",null]);
      else if(!(r.checkedAt&&r.checkedSig===algSig(c))) stop.push(["Mark this dish as checked on the Allergens page.",null,"dish"]); }
    const seen=new Set(); return {words:words,may:[...c.may],stop:stop.filter(s=>!seen.has(s[0])&&seen.add(s[0])),ok:!stop.length,meat:/\b(beef|pork|ham|bacon|chicken|turkey|lamb|duck|sausages?|chorizo|salami|pepperoni|gammon|pastrami|venison|pancetta|prosciutto|nduja)\b/i.test(r.name+" "+words)};
  }
  return {marks:marks,named:named,pieces:pieces,tidy:tidy,packetTrouble:packetTrouble,food:food,callIt:callIt};
})();

/* ---------- printing ---------- */
const LAB_SIZES=[["62","Label roll, 62 mm wide"],["102","Label roll, 102 mm wide"],["a4","A4 paper, to cut out"]];
const labSize=v=>{ try{ if(v) localStorage.setItem("tbn-label",v); const s=localStorage.getItem("tbn-label"); return LAB_SIZES.some(x=>x[0]===s)?s:"62"; }catch(e){ return v||"62"; } };
const sizePick=()=>el("select",{onchange:e=>labSize(e.target.value)},LAB_SIZES.map(([k,t])=>el("option",{value:k,text:t,selected:k===labSize()})));
const shout=t=>Lab.pieces(t).map(([s,on])=>on?el("b",{class:"al",text:s.toUpperCase()}):s);
const bigDate=k=>keyDate(k).toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
function foodLabel(r,f,useBy){ return el("div",{class:"lab"},el("h4",null,shout(r.name)),el("p",null,el("b",{text:"Ingredients: "}),shout(f.words),"."),f.may.length?el("p",null,"May contain: ",f.may.map((k,i)=>[i?", ":"",el("b",{text:aName(k)})]),"."):null,useBy&&el("p",null,el("b",{text:"Use by "+bigDate(useBy)})),el("p",{text:"The Bird’s Nest Café, Shrewsbury Market Hall"})); }
function prepLabel(b){ return el("div",{class:"lab"},el("h4",{text:b.name}),el("p",{class:"by"},el("b",{text:"Use by "+bigDate(b.useBy)})),el("p",{text:(b.kind==="i"?"Opened ":"Made ")+bigDate(b.made)+" by "+b.by}),
  el("p",{text:b.algs===null?"Allergens not checked. Read the packets.":b.algs.length?"Contains: "+b.algs.map(aName).join(", "):"Contains none of the 14 allergens"}),b.may&&b.may.length?el("p",{text:"May contain: "+b.may.map(aName).join(", ")}):null); }
/* Prints on its own, so nothing else on the screen can end up on the paper. */
function printLabels(make,n){
  const size=labSize(), box=$("labels"), page=$("labelPage"); box.className="s"+size; box.replaceChildren(...Array.from({length:Math.min(40,Math.max(1,n))},make));
  document.body.classList.add("labelling"); let tall=0; if(size!=="a4"){ [...box.children].forEach(x=>{tall=Math.max(tall,x.getBoundingClientRect().height);}); tall=Math.max(25,Math.ceil(tall*25.4/96)+1); }
  page.textContent=size==="a4"?"@page{size:A4;margin:10mm}":"@page{size:"+size+"mm "+tall+"mm;margin:0}";
  const done=()=>{ document.body.classList.remove("labelling"); box.replaceChildren(); page.textContent=""; window.removeEventListener("afterprint",done); }; window.addEventListener("afterprint",done); window.print();
}

/* ---------- use-by dates ---------- */
const batches=()=>Object.keys(S.batches).map(id=>Object.assign({id:id},S.batches[id]));
const liveBatches=()=>batches().filter(b=>!b.gone).sort((a,b)=>a.useBy.localeCompare(b.useBy)||a.name.localeCompare(b.name));
const batchTag=b=>b.useBy<today()?["fail","Past its date. Throw it away"]:b.useBy===today()?["warn","Use today"]:["ok","Use by "+shortDate(b.useBy)];
const lateBatches=()=>liveBatches().filter(b=>b.useBy<today());
const thing=(k,id)=>k==="i"?ingById(id):recById(id);
function batchAlg(b){ const x=thing(b.kind,b.ref); if(!x) return {algs:null,may:[]}; if(b.kind==="i") return labelChecked(x)?{algs:x.contains||[],may:x.may||[]}:{algs:null,may:[]}; const c=recipeCalc(x); return algReady(c)?{algs:[...c.contains],may:[...c.may]}:{algs:null,may:[]}; }
const keepText=d=>d==null?"Not set":d===0?"Same day":d===1?"1 day after":d+" days after";
function batchDlg(kind,id){
  if(!needWho(()=>batchDlg(kind,id))) return;
  const list=S.recipes.filter(r=>r.useDays!=null&&(r.type==="prep"||r.live!==false)).map(r=>["r:"+r.id,r.name]).concat(S.ingredients.filter(i=>i.useDays!=null&&i.use!==false).map(i=>["i:"+i.id,i.name+" (opened)"]));
  if(!list.length&&!id){ openDlg("Make a prep label",[el("p",{text:"No food has a shelf life yet. "+(lvl()>=1?"Tap “Set shelf life” on the Labels page first.":"Ask a chef or manager to set it.")})],[el("button",{class:"btn",type:"button",text:"Close",onclick:closeDlg})]); return; }
  const what=el("select",null,el("option",{value:"",text:"Choose…"}),list.map(([v,t])=>el("option",{value:v,text:t,selected:v===kind+":"+id})));
  const made=el("input",{type:"date",value:today(),min:addDays(today(),-7),max:today()}), first=el("input",{type:"date",min:today()}), n=el("input",{type:"text",inputmode:"numeric",value:"1"});
  const says=el("p",{class:"banner"}), madeT=el("span"), firstT=el("span");
  const now=()=>{ const [k,i]=what.value.split(":"), x=i&&thing(k,i); return x?{k:k,x:x}:null; };
  const calc=()=>{ const o=now(); madeT.textContent=o&&o.k==="i"?"Day it was opened":"Day it was made"; firstT.textContent=o&&o.k==="i"?"Use-by date printed on the packet":"Earliest use-by date of anything in it, if that’s sooner"; says.hidden=!o||!made.value; if(!o||!made.value) return null;
    let u=addDays(made.value,o.x.useDays); if(first.value&&first.value<u) u=first.value; says.textContent=u<today()?"This is already past its date. Throw it away.":"Use by "+bigDate(u)+"."; return u; };
  [what,made,first].forEach(x=>x.addEventListener("input",calc)); calc();
  openDlg("Make a prep label",[field("What is it?",what),el("label",{class:"f"},madeT,made),el("label",{class:"f"},firstT,first),says,el("div",{class:"two"},field("How many labels?",n),field("Label size",sizePick()))],
   [el("button",{class:"btn",type:"button",text:"Save and print",onclick:async()=>{
      const o=now(), k=num(n.value); if(!o){ toast("Choose what it is."); return; } if(!made.value){ toast("Pick the day."); return; } if(o.k==="i"&&!first.value){ toast("Type the use-by date printed on the packet."); return; } if(!(k>=1&&k<=40)){ toast("Print between 1 and 40 labels."); return; }
      const r=await save([{op:"batch",kind:o.k,ref:o.x.id,made:made.value,first:first.value}]); if(!r) return; const b=S.batches[r[0].id]; closeDlg(); toast("Saved on the use-by list"); if(b) printLabels(()=>prepLabel(Object.assign({},b,batchAlg(b))),k); }}),cancelBtn()]);
}
function reprint(b){ const n=el("input",{type:"text",inputmode:"numeric",value:"1"}); openDlg(b.name,[prepLabel(Object.assign({},b,batchAlg(b))),el("div",{class:"two"},field("How many labels?",n),field("Label size",sizePick()))],[el("button",{class:"btn",type:"button",text:"Print",onclick:()=>{ const k=num(n.value); if(!(k>=1&&k<=40)){ toast("Print between 1 and 40 labels."); return; } closeDlg(); printLabels(()=>prepLabel(Object.assign({},b,batchAlg(b))),k); }}),cancelBtn()]); }
async function batchGone(b,how){ if(!needWho(()=>batchGone(b,how))) return; if(await save([{op:"batchGone",id:b.id,how:how}])) toast(how==="used"?"Marked as used up":how==="binned"?"Marked as thrown away":"Put back on the list"); }

/* ---------- shelf life and wrapped food ---------- */
function shelfDlg(){
  if(!needWho(shelfDlg)) return;
  const all=S.recipes.filter(r=>r.type==="prep"||r.live!==false).map(r=>["r:"+r.id,r.name+(r.type==="prep"?" (sub-recipe)":"")]).concat(S.ingredients.filter(i=>i.use!==false).map(i=>["i:"+i.id,i.name+" (once opened)"]));
  const what=el("select",null,el("option",{value:"",text:"Choose…"}),all.map(([v,t])=>el("option",{value:v,text:t}))), d=el("input",{type:"text",inputmode:"numeric",autocomplete:"off"}), hint=el("p",{class:"small muted"});
  const cur=()=>{ const [k,i]=what.value.split(":"); return i?{k:k,x:thing(k,i)}:null; };
  what.addEventListener("change",()=>{ const o=cur(); d.value=o&&o.x.useDays!=null?String(o.x.useDays):""; hint.textContent=o?"Now: "+keepText(o.x.useDays)+(o.x.shelf?". The recipe says “"+o.x.shelf+"”.":"."):""; });
  openDlg("Set shelf life",[el("p",{class:"muted",text:"How long it’s safe to keep after the day it’s made or opened. Use your food safety plan or the packet. Leave it blank if you’re not sure, and no label can be made."}),field("What is it?",what),hint,field("Days it keeps after that day (0 means use it the same day)",d)],
   [el("button",{class:"btn",type:"button",text:"Save shelf life",onclick:async()=>{ const o=cur(), v=d.value.trim()===""?null:num(d.value); if(!o){ toast("Choose what it is."); return; } if(d.value.trim()!==""&&!(Number.isInteger(v)&&v>=0&&v<=365)){ toast("Type a whole number of days."); return; }
      if(await saveDoc(o.k==="i"?"ingredients":"recipes",o.x.id,{useDays:v},{exists:true,v:o.x.v})){ closeDlg(); toast("Shelf life saved"); } }}),cancelBtn()]);
}
function wrapDlg(){
  if(!needWho(wrapDlg)) return; const L=S.recipes.filter(r=>r.type==="dish"&&!r.wrapped), what=el("select",null,el("option",{value:"",text:"Choose…"}),L.map(r=>el("option",{value:r.id,text:r.name})));
  openDlg("Add a wrapped food",[el("p",{class:"muted",text:"Food you make and wrap here before a customer picks or orders it needs a full ingredients label by law. Food you make or wrap after they order doesn’t."}),field("Which dish?",what)],
   [el("button",{class:"btn",type:"button",text:"Add it",onclick:async()=>{ const r=recById(what.value); if(!r){ toast("Choose a dish."); return; } if(await saveDoc("recipes",r.id,{wrapped:true},{exists:true,v:r.v})){ closeDlg(); toast("Added"); } }}),cancelBtn()]);
}
const foodOf=r=>Lab.food(r,ingById,recById,aName);
function foodDlg(r){
  const f=foodOf(r), mgr=lvl()>=1, off=mgr&&el("button",{class:"btn quiet",type:"button",text:"Not sold wrapped",onclick:async()=>{ if(await saveDoc("recipes",r.id,{wrapped:false},{exists:true,v:r.v})){ closeDlg(); toast("Taken off the list"); } }});
  if(!f.ok){ openDlg(r.name,[el("p",{class:"banner",text:"This label can’t be printed yet. "+f.stop.length+(f.stop.length===1?" thing needs":" things need")+" sorting first. Don’t sell it wrapped until then."}),
      el("div",{class:"sheet"},f.stop.map(([t,i,k])=>el("div",{class:"row"},el("div",{class:"grow",text:t}),mgr&&(i||k)&&el("button",{class:"btn ghost",type:"button",text:i?"Fix it":"Go there",onclick:()=>{ if(i) ingDlg(i); else { closeDlg(); go("kitchen","allergens"); } }})))) ],[mgr&&el("button",{class:"btn ghost",type:"button",text:"Edit recipe",onclick:()=>recipeDlg(r)}),off,el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})]); return; }
  const n=el("input",{type:"text",inputmode:"numeric",value:"1"}), u=r.useDays!=null?addDays(today(),r.useDays):"";
  openDlg(r.name,[foodLabel(r,f,u),f.meat&&el("p",{class:"banner",text:"This has meat in it. Some meat products must also show how much meat, as a percentage. Check that with Environmental Health before you sell it."}),
    el("p",{class:"small muted",text:"Is water or anything else added that isn’t in the recipe? Add it to the recipe first. "+(u?"It’s dated as made today.":"No use-by date will print, because no shelf life is set.")}),
    el("div",{class:"two"},field("How many labels?",n),field("Label size",sizePick()))],
   [el("button",{class:"btn",type:"button",text:u?"Save and print":"Print",onclick:async()=>{ const k=num(n.value); if(!(k>=1&&k<=40)){ toast("Print between 1 and 40 labels."); return; } if(!needWho(()=>foodDlg(r))) return;
      const fresh=recById(r.id), g=fresh&&foodOf(fresh); if(!g||!g.ok||g.words!==f.words){ toast("This recipe has just changed. Look at the label again."); if(fresh) foodDlg(fresh); return; }
      if(u&&!await save([{op:"batch",kind:"r",ref:r.id,made:today(),first:""}])) return; closeDlg(); printLabels(()=>foodLabel(fresh,g,u),k); }}),off,el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})]);
}
function viewLabels(){
  const L=liveBatches(), late=lateBatches(), mgr=lvl()>=1, W=S.recipes.filter(r=>r.wrapped), gone=batches().filter(b=>b.gone&&b.goneDay===today());
  return [el("h2",{text:"Use-by dates"}),late.length?el("p",{class:"banner",text:late.length+(late.length===1?" item is":" items are")+" past the use-by date. Throw "+(late.length===1?"it":"them")+" away now."}):null,
    el("div",{class:"bar"},el("button",{class:"btn",type:"button",text:"Make a prep label",onclick:()=>batchDlg()}),mgr&&el("button",{class:"btn ghost",type:"button",text:"Set shelf life",onclick:shelfDlg})),
    el("div",{class:"sheet"},L.length?L.map(b=>{ const t=batchTag(b); return el("div",{class:"row",style:"flex-wrap:wrap"},el("button",{class:"grow",type:"button",style:"background:none;border:0;text-align:left;padding:0;min-height:2.6rem","aria-label":"Print "+b.name+" again",onclick:()=>reprint(b)},el("div",{class:"label",text:b.name}),el("div",{class:"small muted",text:(b.kind==="i"?"Opened ":"Made ")+shortDate(b.made)+" by "+b.by})),el("span",{class:"tag "+t[0],text:t[1]}),
        b.useBy>=today()&&el("button",{class:"btn ghost",type:"button",text:"Used up",onclick:()=>batchGone(b,"used")}),el("button",{class:"btn "+(b.useBy<today()?"":"quiet"),type:"button",text:"Thrown away",onclick:()=>batchGone(b,"binned")})); }):el("div",{class:"empty",text:"Nothing on the list. Make a prep label and it appears here with its use-by date."})),
    ...(gone.length?[el("div",{class:"sheet"},gone.map(b=>el("div",{class:"row struck"},el("div",{class:"grow"},el("div",{class:"label",text:b.name}),el("div",{class:"small muted",text:(b.gone==="used"?"Used up":"Thrown away")+", "+b.goneBy})),el("button",{class:"btn quiet",type:"button",text:"Put it back",onclick:()=>batchGone(b,"")}))))]:[]),
    el("h2",{text:"Wrapped food labels"}),el("p",{class:"muted",text:"For food you wrap here before a customer picks it. A label only prints when every ingredient has been checked."}),
    mgr&&el("div",{class:"bar"},el("button",{class:"btn ghost",type:"button",text:"Add a wrapped food",onclick:wrapDlg})),
    el("div",{class:"sheet"},W.length?W.map(r=>{ const f=foodOf(r); return el("button",{class:"row",type:"button",onclick:()=>foodDlg(r)},el("span",{class:"grow label",text:r.name}),el("span",{class:"tag "+(f.ok?"ok":"warn"),text:f.ok?"Ready to print":f.stop.length+" to sort"}),el("span",{class:"chev","aria-hidden":"true",text:"›"})); }):el("div",{class:"empty",text:"No wrapped food yet."+(mgr?" Add the ones you wrap yourselves.":"")}))];
}
