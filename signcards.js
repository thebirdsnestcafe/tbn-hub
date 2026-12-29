"use strict";
/* ---- Allergens, Sign-offs: one short card for each change ----
   Red is "contains", yellow is "may contain", as everywhere in HQ. All 14 are on every card: anything that isn't a warning is named as "not in it", or counted as "not checked yet" and one tap away.
   Nothing is signed off by itself. A card needs its box ticked and its button pressed. Only warnings that come from a supplier's price list, or from what a food plainly is, can be signed off together: they are already showing to staff, nothing comes off, and the label still counts as not read. */
const Signs=(()=>{
  const KEYS=ALLERGENS.map(a=>a[0]), names=L=>L.map(aName).join(", "), n=(x,a,b)=>x+" "+(x===1?a:b), FIRST=9;
  /* Who sent it, when it wasn't a person */
  const IN={cakes:"cakes",firm:"firm",plain:"plain",note:"team"}, last=w=>w.who[w.who.length-1].name, FROM=w=>w.auto==="plain"?"Because of what the food is":w.auto==="note"?"From the note on the recipe":"From "+last(w); /* w.auto and the names come from the server, so no supplier is named in this file */
  const GROUPS=[["team","Dishes and changes","Changes somebody made, or that came from a recipe’s own note."],["cakes","Cakes","Read the label on the box before you sign one off."],["firm","","What the supplier says about what it sells."],["plain","Plain foods","Foods that are an allergen by what they are, such as milk in butter."]];
  const auto=w=>!!IN[w.auto], firm=L=>{ const N=[...new Set(L.map(w=>last(w).split("’")[0]))]; return N.length===1?N[0]:"Suppliers"; };
  function groupOf(w){ if(auto(w)) return IN[w.auto]; return Alg.cakeWait(w)?"cakes":"team"; }

  /* What a change says about each of the 14, now and before. "" is not answered, or not listed for a recipe. */
  const at=(w,o,k)=>w.col!=="recipes"?(o.s||{})[k]||"":(o.contains||[]).includes(k)?"yes":(o.may||[]).includes(k)?"may":"";
  function facts(w){
    const now={}, was={}; KEYS.forEach(k=>{ now[k]=at(w,w.want,k); was[k]=at(w,w.before,k); }); const of=v=>KEYS.filter(k=>now[k]===v), known=KEYS.some(k=>was[k]);
    /* a warning staff see now that would come off, whether it is old or was added while this waited */
    return {now,was,known,yes:of("yes"),may:of("may"),no:of("no"),none:of(""),off:(w.down||[]).filter(k=>Alg.oldWarn(w,k)||(w.up||[]).includes(k)),lost:!!w.before.ok&&!w.want.ok};
  }
  const WAS={yes:"was contains",may:"was may contain",no:"was not in it"};
  const pill=(k,v,f)=>el("span",{class:"apill "+v},el("i",{"aria-hidden":"true",text:v==="yes"?"!":"M"}),aName(k),f.known&&f.was[k]!==f.now[k]?el("small",{text:f.was[k]?WAS[f.was[k]]:"new"}):null);
  const line=(cls,label,...kids)=>el("div",{class:"aline "+cls},el("b",{text:label}),el("span",{class:"apills"},kids));
  /* The whole change at a glance. all: name every one of the 14 rather than counting them. */
  function sum(w,all){
    const f=facts(w), rec=w.col==="recipes", rest=f.none, quiet=(label,L)=>line("quiet",label,el("span",{text:names(L)}));
    return el("div",{class:"asum"},
      f.yes.length?line("yes","Contains",f.yes.map(k=>pill(k,"yes",f))):null,
      f.may.length?line("may","May contain",f.may.map(k=>pill(k,"may",f))):null,
      f.off.length?el("div",{class:"aoff"},el("b",{text:"Takes a warning off: "}),f.off.map(k=>aName(k)+(f.now[k]==="may"?" (goes down to may contain)":f.now[k]==="no"?" (will say it’s not in it)":rec?" (nothing in the recipe has it)":" (will say not checked)")).join(", ")):null,
      f.lost?el("div",{class:"aoff"},"The label needs checking again."):null,
      f.no.length?quiet("Not in it",f.no):null,
      !rest.length?null:rec?quiet("Not listed",rest):all||rest.length<7?quiet("Not checked yet",rest):
        el("details",{class:"arest","data-k":"arest"+w.id},el("summary",null,"Not checked yet: the other "+rest.length+". ",el("u",{text:"See them"})),el("div",{class:"small muted",text:names(rest)})),
      all&&!rec&&w.want.ok&&!w.before.ok?el("p",{class:"small",text:"Signing it off says the label has been read"}):null);
  }
  /* How this compares with the supplier's own list. The server works it out from the list itself each time. */
  function match(w){
    const g=w.guide; if(!g) return null; const NAME=g.by+"’ own list", d=new Date(g.given+"T12:00:00").toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
    return g.diff.length?el("div",{class:"aoff"},el("b",{text:"Not the same as "+NAME+": "}),g.diff.map(x=>aName(x.k)+(x.v==="yes"?" (it says contains)":x.v==="may"?" (it says may contain)":" (it says not in it)")).join(", ")):el("div",{class:"amatch",title:"Given to HQ "+d,text:"✓ Matches "+NAME});
  }

  /* ---------- one card ---------- */
  const ticked=S.signTicks=S.signTicks||new Set(), key=w=>w.id+"|"+w.v+"|"+w.at;
  const says=w=>w.col!=="recipes"&&w.want.ok?"I’ve read the label and all 14 are right":w.col==="recipes"?"I’ve checked this against the recipe":"I’ve checked this and it’s right";
  const doing=new Set();
  function card(w){
    const can=Alg.canSign(w), own=Alg.mayWait(w)&&!can, box=el("input",{type:"checkbox",checked:ticked.has(key(w))}), from=auto(w)?FROM(w):"Sent by "+(w.who||[]).map(p=>p.name).join(", then ");
    const go=el("button",{class:"btn",type:"button",text:"Sign off","aria-label":"Sign off "+w.name,disabled:!box.checked||doing.has(w.id)}); box.addEventListener("change",()=>{ box.checked?ticked.add(key(w)):ticked.delete(key(w)); go.disabled=!box.checked; });
    go.addEventListener("click",async()=>{
      if(!box.checked||doing.has(w.id)) return; doing.add(w.id); go.disabled=box.disabled=true; let ok=null;
      try{ ok=await save([{op:"algDecide",id:w.id,v:w.v,yes:true,read:true,note:""}]); } finally{ doing.delete(w.id); }
      if(ok){ ticked.delete(key(w)); toast(w.name+" signed off"); } else box.disabled=false, render(true);
    });
    return el("article",{class:"acardw signrow","data-wait":w.id},el("div",{class:"atop"},el("h4",{text:w.name}),Alg.where(w)?el("div",{class:"small muted",text:Alg.where(w)}):null),sum(w),
      el("div",{class:"afrom"},match(w),el("div",{class:"small muted",text:from+", "+Alg.stamp(w.at)}),own?el("div",{class:"small",text:"You made this change, so someone else has to sign it off."}):null),
      can?el("div",{class:"asign"},el("label",{class:"c"},box,says(w)),el("div",{class:"acts"},go,el("button",{class:"btn ghost",type:"button",text:"Don’t sign off","aria-label":"Don’t sign off "+w.name,onclick:()=>Alg.decide(w,false)}))):null);
  }

  /* ---------- several together ----------
     On since 29 Dec 2026. To switch it off, make this false. */
  let TOGETHER=true;
  /* Only warnings going on, from a list and not a person, with nothing coming off and no label being called read */
  function quick(w){ if(w.col!=="ingredients"||!auto(w)||!Alg.canSign(w)||w.want.ok||w.before.ok||(w.down||[]).length) return false; const f=facts(w); return !f.off.length&&!f.no.length&&KEYS.every(k=>f.now[k]===f.was[k]||f.now[k]==="yes"||f.now[k]==="may"); }
  function together(L){
    const out=new Set(), sets=new Map(); L.forEach(w=>{ const f=facts(w), k=f.yes.join()+"|"+f.may.join(); if(!sets.has(k)) sets.set(k,[]); sets.get(k).push(w); });
    const read=el("input",{type:"checkbox"}), go=el("button",{class:"btn",type:"button"}), left=()=>L.filter(w=>!out.has(w.id)), word=()=>{ go.textContent="Sign off "+left().length; go.disabled=!left().length||!read.checked; };
    read.addEventListener("change",word);
    const lists=[...sets.values()].sort((a,b)=>b.length-a.length).map(G=>{ const f=facts(G[0]); f.known=false; /* the same answer for all of them, so what each said before is on its own card */
      return el("section",{class:"aset"},f.yes.length?line("yes","Contains",f.yes.map(k=>pill(k,"yes",f))):null,f.may.length?line("may","May contain",f.may.map(k=>pill(k,"may",f))):null,
        el("div",{class:"chips"},G.sort((a,b)=>a.name.localeCompare(b.name)).map(w=>el("button",{class:"chip pick",type:"button","aria-pressed":"true",text:w.name,onclick:e=>{ const b=e.currentTarget; out.has(w.id)?out.delete(w.id):out.add(w.id); b.setAttribute("aria-pressed",String(!out.has(w.id))); read.checked=false; word(); }})))); });
    go.addEventListener("click",async()=>{
      const W=left(); if(!read.checked||!W.length) return; read.disabled=true; let done=0, bad="";
      for(let i=0;i<W.length&&!bad;i+=5){ go.disabled=true; go.textContent="Signed off "+done+" of "+W.length+"…"; const r=await Hub.save(W.slice(i,i+5).map(w=>({op:"algDecide",id:w.id,v:w.v,yes:true,read:true,note:""}))); done+=r.filter(x=>x.ok).length; const b=r.find(x=>!x.ok); if(b) bad=b.message||"Couldn’t save. Try again."; }
      if(go.isConnected) closeDlg(); toast(bad?done+" of "+W.length+" signed off. "+bad:n(done,"warning","warnings")+" signed off"); render(true);
    });
    openDlg("Check "+L.length+" together",[el("p",{text:"Look down the names. Tap any that look wrong, and it’s left out for you to do by itself."}),lists,
      el("p",{class:"banner",text:"This only confirms these warnings. Staff see them already and nothing comes off. Their other allergens still say not checked, and the labels still count as not read."}),el("label",{class:"c"},read,"I’ve looked down the list and these are right")],[go,el("button",{class:"btn quiet",type:"button",text:"Cancel",onclick:closeDlg})],true); word();
  }

  /* ---------- the page ---------- */
  function view(){
    const W=Alg.waiting(); if(!W.length) return null; const by={}; W.forEach(w=>{ (by[groupOf(w)]=by[groupOf(w)]||[]).push(w); });
    const G=GROUPS.filter(g=>by[g[0]]), g=G.find(x=>x[0]===S.signG)||G[0], L=by[g[0]], all=S.signAll===g[0]||L.length<=FIRST+3, Q=L.filter(quick), show=all?L:L.slice(0,FIRST);
    return el("div",{class:"signcard"},el("div",{class:"head"},el("h3",null,"Waiting to be signed off ",el("span",{class:"count",text:String(W.length)}))),
      G.length>1?el("div",{class:"chips asub",role:"group","aria-label":"Which ones"},G.map(x=>el("button",{class:"chip pick",type:"button","aria-pressed":String(x===g),onclick:()=>{ S.signG=x[0]; S.signAll=""; render(); }},(x[1]||firm(by[x[0]]))+" ",el("span",{class:"count",text:String(by[x[0]].length)})))):null,
      el("p",{class:"muted",text:g[2]}),
      TOGETHER&&Q.length>1?el("div",{class:"abulk"},el("div",{class:"grow"},el("b",{text:Q.length===L.length?"All "+L.length+" only add a warning":Q.length+" of these only add a warning"}),el("div",{class:"small",text:"Staff see it already, and the label still counts as not read."})),btnTo("Check "+Q.length+" together",()=>together(Q),true)):null,
      el("div",{class:"acards"},show.map(card)),
      all?null:el("div",{class:"bar"},btnTo("Show "+(L.length-FIRST)+" more",()=>{ S.signAll=g[0]; render(); })),
      W.some(Alg.canSign)?el("p",{class:"small muted",text:"Staff already see every warning here while it waits. When you sign one off, your name, the time and what it said before are kept, and the directors are told."}):null);
  }
  return {view,sum,groupOf,quick,bulk:on=>{ TOGETHER=on; render(); }};
})();
