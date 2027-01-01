"use strict";
/* ---- The Tuesday report: what sold last week, how this week will be, and roughly what to prep ----
   The server sends how many of each thing sold, never the money. What each dish uses comes from its recipe. What a chef agrees goes on the week's prep sheets as ordinary notes, and never over something already typed. */
const Tuesday=(()=>{
  const HOW=[["Quieter",.8],["About the same",1],["Busier",1.2]], KEY="pr_s-", low=t=>String(t||"").replace(/\s+/g," ").trim().toLowerCase(), D=k=>DAYS[wday(k)-1], n0=v=>Math.round(v).toLocaleString("en-GB"), may=()=>lvl()>=1&&!(S.me&&S.me.look)&&!S.view;
  let got=null, whose="", busy=false, failed=false, step=1, how=null, out=new Set(), back=new Set(), typed=new Map(), all=false, matching=false, done=null;
  const mark=()=>[S.me&&S.me.id,S.practice,S.as,S.view&&S.view.id,dayKey(mondayOf(new Date()))].join("|");
  function reset(){ got=null; failed=false; step=1; how=null; out=new Set(); back=new Set(); typed=new Map(); all=matching=false; done=null; }
  async function load(){ if(busy) return; busy=true; const m=mark(), r=await Hub.ask({do:"tuesday"}); busy=false; if(m!==mark()) return; if(r&&r.sold) got={at:Date.now(),week:r.week,sold:r.sold,names:r.links.names,jobs:r.links.jobs}; else failed=true; if(S.tab==="tuesday") render("bg"); }

  /* ---------- the sums ---------- */
  const link=n=>Object.hasOwn(got.names,low(n))?got.names[low(n)]:null, DRINK=/coffee|drink|cake/i;
  /* What a thing the till sold is: a dish, something only counted, nothing to do with the kitchen (null), or not known yet ("") */
  function dishOf(n){ const l=link(n); if(l){ if(l.x) return null; if(l.c) return {key:"t:"+low(n),name:n,r:null}; const r=recById(l.r); return r?{key:"r:"+r.id,name:r.menuName||n,r:r}:""; }
    const r=matchRec(n); return !r?"":r.type!=="dish"||DRINK.test(r.section||"")?null:{key:"r:"+r.id,name:r.menuName||n,r:r}; }
  function rows(){
    const R=new Map(), lost=new Map();
    for(const k in got.sold) for(const x of got.sold[k]){ const d=dishOf(x.n); if(d===null||!x.q) continue; if(d===""){ lost.set(x.n,(lost.get(x.n)||0)+x.q); continue; }
      const o=R.get(d.key)||Object.assign(d,{day:{},till:new Map(),last:0,before:0}); R.set(d.key,o); o.day[k]=(o.day[k]||0)+x.q; o.till.set(low(x.n),(o.till.get(low(x.n))||0)+x.q); if(o.r&&!o.r.menuName&&/^\W/.test(o.name)&&!/^\W/.test(x.n)) o.name=x.n; /* “Fries” reads better than “+fries” */ if(k>=addDays(got.week,-7)) o.last+=x.q; else o.before+=x.q; }
    return {list:[...R.values()].filter(o=>o.last>0||o.before>0).sort((a,b)=>b.last-a.last||a.name.localeCompare(b.name)),lost:[...lost].sort((a,b)=>b[1]-a[1])};
  }
  /* Everything that goes into q of a recipe, down through its sauces and mixes: {"r:id":how much, "i:id":how much} */
  function into(r,q,use,deep){ if(!r||deep>6) return use; use["r:"+r.id]=(use["r:"+r.id]||0)+q; const f=q/(r.portions||1);
    (r.lines||[]).forEach(l=>{ if(l.k==="r"&&!l.u) into(recById(l.id),(l.q||0)*f,use,deep+1); else if(l.k==="i"){ const i=S.imap.get(l.id); if(i&&(!l.u||l.u===i.base)) use["i:"+l.id]=(use["i:"+l.id]||0)+(l.q||0)*f; } }); return use; }
  const off=o=>!!o.r&&!onMenu(o.r), isOut=o=>off(o)?!back.has(o.key):out.has(o.key); /* a dish that has come off the menu is left out unless someone puts it back */
  const lastDays=()=>[0,1,2,3,4,5,6].map(i=>addDays(got.week,i-7)), has=k=>!!(got.sold[k]||[]).length, missing=()=>lastDays().filter(k=>openOn(k)&&!has(k));
  const days=()=>[0,1,2,3,4,5,6].map(i=>addDays(got.week,i)).filter(k=>k>=today()&&openOn(k)), nextOne=()=>{ let k=addDays(got.week,7); for(let i=0;i<60&&!openOn(k);i++) k=addDays(k,1); return k; };
  function unitOf(l){ if(l.k==="t") return ""; const x=l.k==="r"?recById(l.ids[0]):S.imap.get(l.ids[0]); return x?String(l.k==="r"?x.yieldUnit||"":x.base||"").toLowerCase():null; }
  function jobs(){
    const R=rows().list.filter(o=>!isOut(o)), W=days(), use=new Map(R.map(o=>[o,o.r?into(o.r,1,{},0):{}])), first=new Map(), L=[], none=[], used=new Set(); let head="";
    for(const g of S.prepSheet?S.prepSheet.dishes:[]){ if(g.head) head=g.name; if(!PrepMenu.shows(g,today(),()=>false)) continue;
      for(const i of g.items){ const l=Object.hasOwn(got.jobs,i.id)?got.jobs[i.id]:null, u=l&&unitOf(l); if(!l||u===null){ none.push(i.t); continue; }
        const id=l.k+l.ids.join(), owner=first.get(id); if(owner&&owner!==g){ continue; } first.set(id,g); /* the same sauce under two dishes is only counted once, under the first */
        const each=o=>l.k==="t"?l.ids.reduce((t,n)=>t+(o.till.has(n)?1:0),0):l.ids.reduce((t,x)=>t+((l.k==="i"?unitOf({k:"i",ids:[x]}):unitOf({k:"r",ids:[x]}))===u?use.get(o)[l.k+":"+x]||0:0),0);
        R.forEach(o=>{ if(each(o)>0) used.add(o.key); }); const raw=W.map(k=>R.reduce((t,o)=>t+each(o)*Math.max(0,o.day[addDays(k,-7)]||0),0)*(how||1)); if(!raw.some(q=>q>0)) continue;
        const big=/^(g|ml)$/.test(u)&&Math.max(...raw)>=1000, w=u==="g"?big?"kg":"g":u==="ml"?big?"litres":"ml":l.w||(/portion/.test(u)?"portions":""), up=(q,n)=>Math.ceil(Math.round(q/n*1000)/1000)*n;
        const n=raw.map(q=>!q?"":big?up(q/1000,.5):/^(g|ml)$/.test(u)?up(q,50):up(q,q>20?5:1)).map(String);
        L.push({i:i,g:g.name,head:g.head,w:w,n:W.map((k,x)=>typed.has(k+i.id)?typed.get(k+i.id):n[x])}); } }
    return {L,W,none,used};
  }
  /* Dishes that will sell but have nothing to prep: made to order, as the prep sheet says with “Nothing to prep”. bare: on the menu, and nobody has said yet what there is to prep. A dish that one of the amounts is for (used) is neither. */
  function noPrep(used){
    const made=[], bare=[], none=PrepMenu.none(); for(const o of rows().list) if(o.r&&o.last>0&&!isOut(o)&&!used.has(o.key)){ const G=(S.prepSheet?S.prepSheet.dishes:[]).filter(g=>(g.rids||[]).includes(o.r.id)); if(none.includes(o.r.id)||(G.length&&!G.some(g=>g.items.length))) made.push(o.name); else if(!G.length) bare.push(o.name); } return {made,bare}; }
  const words=(n,w)=>n+(w?" "+(Number(n)===1&&/[^s]s$/.test(w)&&w!=="litres"?w.slice(0,-1):w):""), total=j=>{ const N=j.n.map(x=>x.trim()===""?0:Number(x)); return N.some(x=>!isFinite(x))?"":words(...(q=>/^(g|ml)$/.test(j.w)&&q>=1000?[String(Math.round(q/10)/100),j.w==="g"?"kg":"litres"]:[String(q),j.w])(Math.round(N.reduce((a,b)=>a+b,0)*100)/100))+" in all"; };

  /* ---------- the pages ---------- */
  const next=(t,fn)=>el("button",{class:"btn",type:"button",text:t,onclick:fn}), to=n=>()=>{ step=n; render(); window.scrollTo(0,0); };
  const dots=()=>el("div",{class:"tuedots",role:"img","aria-label":"Step "+step+" of 3"},[1,2,3].map(n=>el("i",{class:n<=step?"on":""}))), and=L=>L.length<2?L.join(""):L.slice(0,-1).join(", ")+" and "+L[L.length-1];
  const longDay=k=>longDate(k).split(" ")[0].replace(",","");
  function gaps(){ const M=missing(); return M.length?el("p",{class:"banner",text:"There are no sales in HQ for "+and(M.map(longDate))+", so "+(M.length>1?"those days are":"that day is")+" left out of these numbers."}):null; }
  function lostNote(lost){ return lost.length&&may()?el("p",{class:"banner"},(lost.length===1?"One thing":lost.length+" things")+" the till sold "+(lost.length===1?"isn’t":"aren’t")+" matched to a recipe, so "+(lost.length===1?"it isn’t":"they aren’t")+" counted. ",btnTo("Match dishes and jobs",()=>{ matching=true; render(); })):null; }
  const table=(heads,L)=>el("div",{class:"sheet"},el("table",{class:"tuet"},el("thead",null,el("tr",null,heads.map((h,i)=>el("th",{class:i?"n":"",scope:"col",text:h})))),el("tbody",null,L)));
  const more=n=>n>12&&el("div",{class:"bar"},btnTo(all?"Show the top 12":"Show all "+n,()=>{ all=!all; render("bg"); }));
  function one(){ const {list,lost}=rows(), was=Object.keys(got.sold).some(k=>k<addDays(got.week,-7)), L=list.filter(o=>o.last>0||was), show=all?L:L.slice(0,12);
    return [dots(),el("h3",{text:"What sold last week"}),el("p",{class:"muted",text:shortDate(addDays(got.week,-7))+" to "+shortDate(addDays(got.week,-1))+". How many of each dish."}),gaps(),
      table(["Dish",...(was?["Week before"]:[]),"Last week"],show.map(o=>el("tr",null,el("td",{text:o.name}),was&&el("td",{class:"n",text:n0(o.before)}),el("td",{class:"n",text:n0(o.last)})))),more(L.length),lostNote(lost),el("div",{class:"bar"},next("Next: this week",to(2)))]; }
  function two(){ const L=rows().list.filter(o=>o.last>0), on=L.filter(o=>!isOut(o)), left=L.filter(isOut), show=all?on:on.slice(0,12), flip=o=>()=>{ const s=off(o)?back:out; if(!s.delete(o.key)) s.add(o.key); render("bg"); }, exp=o=>Math.ceil(Math.round(o.last*(how||1)/5*1000)/1000)*5;
    return [dots(),el("h3",{text:"How will this week be?"}),el("p",{class:"muted",text:"You know best. Pick one."}),el("div",{class:"tuepick",role:"group","aria-label":"How will this week be?"},HOW.map(([t,f])=>el("button",{type:"button","aria-pressed":String(how===f),text:t,onclick:()=>{ if(how!==f) typed=new Map(); how=f; render("bg"); }}))),gaps(),
      table(["Dish","Last week","Expect"],show.map(o=>el("tr",null,el("td",null,el("span",{class:"tuename",text:o.name}),el("button",{class:"tueoff",type:"button",text:"Leave out","aria-label":"Leave out "+o.name,onclick:flip(o)})),el("td",{class:"n",text:n0(o.last)}),el("td",{class:"n",text:how?n0(exp(o)):"–"})))),more(on.length),
      left.length>0&&section("Left out",left.length,left.map(o=>el("div",{class:"row"},el("span",{class:"grow"},o.name,off(o)&&el("span",{class:"small muted",style:"display:block",text:"Not on the menu now"})),el("button",{class:"btn ghost",type:"button",text:"Put back","aria-label":"Put back "+o.name,onclick:flip(o)})))),
      el("div",{class:"bar"},next("Next: what to prep",()=>how?to(3)():toast("Pick how busy this week will be.")),btnTo("Back",to(1)))]; }
  function three(){
    const {L,W,none,used}=jobs(), {made,bare}=noPrep(used), M=missing().map(k=>addDays(k,7)).filter(k=>W.includes(k)), box=el("div",{class:"sheet"},L.length?L.map(j=>{ const t=el("span",{class:"small muted",text:total(j)});
      return el("div",{class:"tuejob"},el("div",{class:"tj"},el("span",null,el("b",{text:j.i.t}),!j.head&&el("span",{class:"small muted",text:" under "+j.g})),t),el("div",{class:"tuedays"},W.map((k,x)=>{ const b=el("input",{type:"text",inputmode:"decimal",maxlength:"20",value:j.n[x],"aria-label":j.i.t+", "+longDate(k)+(j.w?", in "+j.w:""),autocomplete:"off"}); b.addEventListener("input",()=>{ typed.set(k+j.i.id,b.value); j.n[x]=b.value; t.textContent=total(j); }); return el("label",null,D(k),b); }))); }):el("div",{class:"empty",text:"Nothing to work out yet. Match your prep jobs first."}));
    return [dots(),el("h3",{text:"Roughly what to prep"}),el("p",{class:"muted",text:"For "+(W.length>1?longDate(W[0])+" to "+longDate(W[W.length-1]):longDate(W[0]))+", from last week’s sales and your recipes. Change anything."}),
      M.length>0&&el("p",{class:"banner",text:"Last week has no sales for "+and(M.map(longDay))+", so there’s nothing to go by. Fill "+(M.length>1?"those days":"that day")+" in yourself."}),box,
      made.length>0&&section("Made to order, nothing to prep",made.length,made.map(n=>el("div",{class:"row"},el("span",{class:"grow",text:n})))),
      bare.length>0&&el("p",{class:"muted",text:"On the menu, but nobody has said what there is to prep: "+and(bare)+". Add the jobs, or press “Nothing to prep”, on the prep sheet."}),
      el("p",{class:"banner tuenote"},el("b",{text:"What this can’t know. "}),"School holidays, a big booking, a new dish, or what’s already in the fridge. You know best."),
      none.length>0&&el("p",{class:"muted",text:"HQ doesn’t work these out: "+and(none.map(t=>t.charAt(0).toLowerCase()+t.slice(1)))+"."}),
      el("div",{class:"bar"},L.length&&may()?next("Put on this week’s prep sheets",()=>put(L,W)):null,may()&&btnTo("Match dishes and jobs",()=>{ matching=true; render(); }),btnTo("Back",to(2)))]; }
  /* Only fills gaps. A job that is done, or has something typed beside it, is left as it is. */
  async function put(L,W){
    const ops=[]; let kept=0, bad=null; for(const j of L) W.forEach((k,x)=>{ const q=j.n[x].trim(); if(!q||q==="0") return; if(!(Number(q)>0)){ bad=bad||j.i.t; return; } const e=((S.days[k]||{}).entries||{})[KEY+j.i.id], on=e&&!e.removed?e:null, list=on&&["todo","done"].includes(on.list)?on.list:"off", had=list==="off"?"":on.qty||"", say=words(q,j.w);
      if(list==="done"||had){ if(had!==say) kept++; return; } ops.push({op:"entry",key:KEY+j.i.id,day:k===today()?undefined:k,at:Date.now(),data:{kind:"prep",label:j.i.t,list:"todo",done:false,qty:say,fill:true,was:{list:list,qty:""}}}); });
    if(bad) return toast("Type a number for "+bad+", or leave it empty.");
    if(ops.length&&!await save(ops)) return;
    const late=ops.filter(o=>{ const e=((S.days[o.day||today()]||{}).entries||{})[o.key]; return e&&(e.list!=="todo"||e.qty!==o.data.qty); }).length; /* somebody else got there first, so the server left theirs */
    done={n:ops.length-late,kept:kept+late}; render(); window.scrollTo(0,0);
  }
  const finished=()=>[el("h3",{text:done.n?"On this week’s prep sheets":"Nothing new to add"}),el("p",{text:(done.n?done.n+(done.n===1?" amount is":" amounts are")+" on the prep sheets, marked “To do”. ":"")+(done.kept?done.kept+(done.kept===1?" was":" were")+" left alone, because the job is done or something was already typed there.":"")}),
    el("div",{class:"bar"},next("Open today’s prep sheet",()=>go("kitchen","prep")),btnTo("Back to the amounts",()=>{ done=null; render(); }))];
  const nothing=()=>[el("section",{class:"card"},el("div",{class:"empty"},el("h3",{text:"No report this week"}),el("p",{text:"There are no sales in HQ for last week. The next report is "+longDate(nextOne())+"."}))),el("div",{class:"bar"},next("Open today’s prep sheet",()=>go("kitchen","prep")))];

  /* ---------- what the till calls things, and what a job is counted by ---------- */
  async function keep(op,is){ if(await save([Object.assign({op:"tueLink"},op)])){ const m=op.job?got.jobs:got.names, k=op.job?op.key:low(op.key); if(op.link) m[k]=op.link; else delete m[k]; typed=new Map(); toast(is||"Saved"); } const f=document.activeElement; if(f&&f.closest&&f.closest("#main")) f.blur(); render(); }
  function match(){
    const {lost}=rows(), dishes=S.recipes.filter(r=>r.type==="dish"), called=r=>r.menuName&&low(r.menuName)!==low(r.name)?r.menuName+" ("+r.name+")":r.name, opt=(v,t,on)=>el("option",{value:v,text:t,selected:on}), group=(t,L)=>L.length?el("optgroup",{label:t},L):null, AZ=(a,b)=>a.textContent.localeCompare(b.textContent);
    const known=new Map(); for(const k in got.sold) for(const x of got.sold[k]) if(link(x.n)) known.set(low(x.n),x.n);
    const nameRow=(n,q)=>{ const l=link(n), v=!l?"":l.x?"x":l.c?"c":"r:"+l.r, D=on=>dishes.filter(r=>onMenu(r)===on).map(r=>opt("r:"+r.id,called(r),v==="r:"+r.id)).sort(AZ);
      const s=el("select",{"aria-label":"What is "+n+"?"},opt("",l?"Not matched":"Pick one",v===""),opt("x","Nothing to do with the kitchen",v==="x"),opt("c","Just count it, there’s no recipe",v==="c"),group("On the menu",D(true)),group("Other dishes",D(false)));
      s.addEventListener("change",()=>keep({key:n,link:!s.value?null:s.value==="x"?{x:1}:s.value==="c"?{c:1}:{r:s.value.slice(2)}},n+" is matched")); return el("div",{class:"tuematch"},el("b",{text:n}),q!=null&&el("span",{class:"small muted",text:" "+n0(q)+" sold in two weeks"}),s); };
    const using=new Set(); dishes.filter(onMenu).forEach(r=>Object.keys(into(r,1,{},0)).forEach(k=>using.add(k)));
    const subs=S.recipes.filter(r=>r.type==="prep"), goods=S.ingredients.filter(i=>using.has("i:"+i.id)), counts=Object.keys(got.names).filter(k=>got.names[k].c);
    const jobRow=(g,i)=>{ const l=Object.hasOwn(got.jobs,i.id)?got.jobs[i.id]:null, v=!l?"":l.k+":"+l.ids.join(), one=l&&l.ids.length===1, sel=x=>one&&v===x, w=el("input",{type:"text",maxlength:"20",value:l&&l.w||"",placeholder:"Such as rashers","aria-label":"The word for "+i.t,autocomplete:"off"});
      const s=el("select",{"aria-label":"What to count for "+i.t},opt("","HQ doesn’t work this out",!l),l&&l.ids.length>1&&opt("as","As it is now: "+l.ids.map(x=>(l.k==="r"?recById(x):S.imap.get(x))||{}).map(x=>x.name||"something removed").join(", "),true),group("How many of a dish sold",counts.map(k=>opt("t:"+k,k.charAt(0).toUpperCase()+k.slice(1),sel("t:"+k))).concat(dishes.filter(onMenu).map(r=>opt("r:"+r.id,called(r),sel("r:"+r.id))).sort(AZ))),group("Made in the kitchen",subs.map(r=>opt("r:"+r.id,r.name,sel("r:"+r.id))).sort(AZ)),group("Ingredients",goods.map(x=>opt("i:"+x.id,x.name,sel("i:"+x.id))).sort(AZ)));
      if(l&&s.value==="") s.prepend(opt("as","As it is now",true));
      const send=()=>keep({job:true,key:i.id,link:!s.value?null:s.value==="as"?Object.assign({},l,{w:w.value.trim()}):{k:s.value[0],ids:[s.value.slice(2)],w:w.value.trim()}},i.t+" is saved"); s.addEventListener("change",send); w.addEventListener("change",()=>{ if(l) send(); });
      const u=l&&unitOf(l); return el("div",{class:"tuematch"},el("b",{text:i.t}),!g.head&&el("span",{class:"small muted",text:" under "+g.name}),s,l&&!/^(g|ml)$/.test(u||"")&&el("div",{class:"w"},el("span",{class:"small",text:"Counted in"}),w)); };
    const J=(S.prepSheet?S.prepSheet.dishes:[]).filter(g=>PrepMenu.shows(g,today(),()=>false)).flatMap(g=>g.items.map(i=>[g,i])), un=J.filter(([,i])=>!Object.hasOwn(got.jobs,i.id)), fine=J.filter(([,i])=>Object.hasOwn(got.jobs,i.id));
    return [el("p",{class:"muted",text:"The till and the recipes use different names. Match each one once and it’s kept."}),el("div",{class:"bar"},next("Finished",()=>{ matching=false; render(); })),
      lost.length?section("Sold, not matched yet",lost.length,lost.map(([n,q])=>nameRow(n,q))):el("p",{class:"banner tuenote",text:"Everything the till sold in the last two weeks is matched."}),
      un.length>0&&section("Prep jobs HQ doesn’t work out",un.length,un.map(x=>jobRow(...x))),
      fine.length>0&&el("details",{class:"donebox","data-k":"tuejobs"},el("summary",{text:"Prep jobs already matched ("+fine.length+")"}),el("div",{class:"sheet"},fine.map(x=>jobRow(...x)))),
      known.size>0&&el("details",{class:"donebox","data-k":"tuenames"},el("summary",{text:"Till names already matched ("+known.size+")"}),el("div",{class:"sheet"},[...known.values()].sort((a,b)=>a.localeCompare(b)).map(n=>nameRow(n,null))))];
  }
  const view=()=>[el("button",{class:"btn quiet backbtn",type:"button",text:"‹ Prep",onclick:()=>go("kitchen","prep")}),...page()];
  function page(){
    const m=mark(); if(m!==whose){ whose=m; reset(); } const fresh=!document.querySelector("#main .tueh"); /* just opened: sales may have come in since */ if(fresh&&got&&!busy){ if(!lastDays().some(has)) got=null; else if(Date.now()-got.at>6e4) load(); }
    const top=el("div",{class:"head tueh"},el("h2",{text:"Tuesday report"})); if(!got){ if(failed) return [top,el("div",{class:"empty",text:"Couldn’t get last week’s sales."}),el("div",{class:"bar"},btnTo("Try again",()=>{ failed=false; render(); }))]; load(); return [top,el("p",{class:"muted",text:"Getting last week’s sales…"})]; }
    if(matching&&may()) return [top,...match()]; if(!lastDays().some(has)||!days().length) return [top,...nothing()];
    return [top,...(done?finished():step===1?one():step===2?two():three())].filter(Boolean);
  }
  /* A line on a chef's first page, on the first day we're open each week. It opens the report, which says so if there were no sales */
  const on=()=>partOn("tuesday")&&lvl()>=1&&sees("prep"); /* the owner turns it on in Settings */
  const today1=()=>{ if(role()!=="C"||!on()) return null; const mon=dayKey(mondayOf(new Date())); let k=mon; while(!openOn(k)&&k<today()) k=addDays(k,1); return k===today()&&openOn(k)?["warn","See what sold last week and plan the prep",()=>go("kitchen","tuesday")]:null; };
  return {view,on,today:today1};
})();
