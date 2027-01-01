"use strict";
/* ---- Dish changes: chefs and managers suggest, and whoever writes the recipes says yes or no ----
   The box beside each dish, the form for a new dish, and the answers. The rules live on the server: nothing changes a recipe until it is approved.
   The one exception is a missing allergen, which warns everyone as soon as it is sent. */
const Tweak=(()=>{
  const KIND={method:["How it’s made","A new method, or how to plate it"],recipe:["What goes in it","Add, take out or change an amount"],allergens:["Allergens","Something missing, or that shouldn’t be there"],spice:["Spicy or not","Say if it’s spicy"],other:["Something else","Name, price, storage or anything else"],new:["New dish",""]};
  const first=n=>String(n||"").split(" ")[0], boss=()=>(S.me&&S.me.priceNames)||"A director", locked=()=>!!(S.me&&S.me.look);
  const mayAnswer=()=>!!(S.me&&S.me.prices)&&!locked(), maySend=()=>lvl()>=1&&sees("recipes")&&!(S.me&&S.me.prices)&&(!locked()||Look.asks());
  const all=()=>Object.keys(S.tweaks||{}).map(id=>Object.assign({id:id},S.tweaks[id])).filter(x=>x.kind==="new"||recById(x.item)), waiting=()=>all().filter(x=>x.status==="waiting").sort((a,b)=>a.at-b.at);
  const stamp=ms=>shortDate(dayKey(new Date(ms)))+", "+time(ms), names=L=>(L||[]).map(aName).join(", ");
  /* which answers this person has already looked at, on this device */
  const seen=()=>{ try{ return JSON.parse(Dev.getItem("tbn-tweaks")||"[]"); }catch(e){ return []; } }, markSeen=x=>{ const L=seen(); if(!L.includes(x.id)) try{ Dev.setItem("tbn-tweaks",JSON.stringify(L.concat(x.id).slice(-300))); }catch(e){} };
  const news=()=>S.me?all().filter(x=>x.byId===S.me.id&&(x.status==="yes"||x.status==="no")&&x.decidedAt>Date.now()-14*864e5&&!seen().includes(x.id)):[];

  /* ---------- saying what a change is ---------- */
  const thing=o=>o.k==="i"?ingById(o.id):o.k==="r"?recById(o.id):null, nameOf=o=>{ const d=thing(o); return d?d.name:o.n||"an old item"; };
  const unitOf=o=>{ if(o.k==="x") return o.unit==="each"?"":o.unit||""; if(o.u) return o.u; const d=thing(o); return !d?"":o.k==="r"?((d.yieldUnit||"portion")==="each"?"":d.yieldUnit||"portion"):d.base==="each"?"":d.base; };
  const amt=(q,o)=>q+(unitOf(o)?" "+unitOf(o):"");
  const line=o=>o.a==="out"?"Take out "+nameOf(o)+" ("+amt(o.was,o)+")":o.a==="q"?nameOf(o)+": "+amt(o.was,o)+" now, change to "+amt(o.q,o):"Add "+amt(o.q,o)+" "+nameOf(o)+(o.k==="x"?" (not on our list yet)":"");
  function says(x,short){
    const w=x.want||{}, cut=t=>short&&t.length>160?t.slice(0,160).trim()+"…":t;
    if(x.kind==="method") return ["method","plating"].filter(f=>f in w).map(f=>el("p",{class:"pre"},el("b",{text:f==="method"?"How to make it: ":"Plating: "}),cut(w[f])||"Take it off"));
    if(x.kind==="recipe") return el("ul",{class:"plainl"},w.ops.map(o=>el("li",{text:line(o)})));
    if(x.kind==="allergens") return [w.add.length>0&&el("p",null,el("b",{text:"Contains: "}),names(w.add)),(w.may||[]).length>0&&el("p",null,el("b",{text:"May contain: "}),names(w.may)),w.off.length>0&&el("p",null,el("b",{text:"Take off: "}),names(w.off))];
    if(x.kind==="other") return el("p",{class:"pre",text:cut(w.text)}); if(x.kind==="spice") return el("p",{text:Learn.spiceWord(w.spice)});
    return el("p",{class:"muted",text:w.ops.length+(w.ops.length===1?" ingredient":" ingredients")+", makes "+w.portions+" "+(w.yieldUnit==="each"?"":w.yieldUnit+(w.yieldUnit==="portion"&&w.portions!==1?"s":""))+(w.spice?". "+Learn.spiceWord(w.spice):"")});
  }
  const TAG={waiting:"warn",yes:"ok",no:"fail"}, word=x=>x.status==="waiting"?"Waiting for "+boss():x.status==="yes"?(x.kind==="other"?"Done":"Approved"):"Turned down";
  function row(x,opts){
    const o=opts||{}, mine=!!S.me&&x.byId===S.me.id; if(mine&&x.status!=="waiting"&&!o.home) markSeen(x);
    return el("div",{class:"row req tweak","data-tweak":x.kind},el("div",{class:"grow"},el("div",{class:"small muted",text:[mine&&!o.home?"You":x.by,stamp(x.at)].join(" · ")}),el("div",{class:"label",text:(x.kind==="new"?(x.want.type==="prep"?"New sauce or mix: ":"New dish: ")+x.name:(o.name?(recById(x.item)||{name:x.name}).name+": ":"")+KIND[x.kind][0].toLowerCase()).replace(/^./,c=>c.toUpperCase())}),
        says(x,true),x.why&&el("div",{class:"small",text:"Why: "+x.why}),x.note&&el("div",{class:"say"},el("b",{text:first(x.decidedBy)+": "}),x.note)),
      el("div",{class:"tags"},el("span",{class:"tag "+(TAG[x.status]||"plain"),text:x.status==="waiting"&&mayAnswer()?"Waiting for you":word(x)})),
      el("div",{class:"acts"},x.status==="waiting"&&mayAnswer()&&[btnTo("Look at it",()=>review(x),true),btnTo("Turn down",()=>refuse(x))],x.status==="waiting"&&mine&&el("button",{class:"btn quiet",type:"button",text:"Take it back",onclick:()=>confirmDlg("Take this back?","It won’t be sent to "+boss()+" any more."+(x.kind==="allergens"&&x.want.add.concat(x.want.may||[]).length?" The extra allergen warning comes off too.":""),"Take it back",async()=>{ if(await save([{op:"tweakBack",id:x.id}])) toast("Taken back"); })})));
  }

  /* ---------- the box beside a dish ---------- */
  function box(r,parts){
    const ids=[r.id].concat((parts||[]).map(p=>p.id)), L=all().filter(x=>ids.includes(x.item)&&x.kind!=="new"), now=L.filter(x=>x.status==="waiting").sort((a,b)=>a.at-b.at), old=L.filter(x=>x.status!=="waiting").sort((a,b)=>b.decidedAt-a.decidedAt).slice(0,10), send=maySend();
    if(!send&&!L.length) return null; const many=ids.length>1;
    return el("section",{class:"card pad1 noprint tweakbox"},el("div",{class:"cardh"},el("h3",{text:send?"Suggest a change":"Suggested changes"}),now.length>0&&el("span",{class:"count",text:String(now.length)})),
      send&&el("div",{class:"in stack"},el("p",{class:"muted",text:"What should change? "+boss()+" has to approve it before the recipe changes."}),el("div",{class:"tweaks"},["method","recipe",role()!=="M"&&"allergens",r.type==="dish"&&"spice","other"].filter(Boolean).map(k=>el("button",{class:"btn ghost",type:"button","aria-label":KIND[k][0],onclick:()=>start(k,r,parts||[])},el("span",null,el("b",{text:KIND[k][0]}),el("span",{class:"small",text:KIND[k][1]})))))),
      now.map(x=>row(x,{name:many})),!send&&!now.length&&emptyRow("Nothing is waiting."),old.length>0&&el("details",{class:"donebox","data-k":"tw"+r.id,open:old.some(x=>S.me&&x.byId===S.me.id&&!seen().includes(x.id))},el("summary",{text:"Answered ("+old.length+")"}),old.map(x=>row(x,{name:many}))));
  }
  /* Typing is kept while HQ is open, so closing the box by accident loses nothing */
  const kept={}, keyOf=(k,id)=>Dev.mode()+S.me.id+"|"+k+"|"+id, keep=(node,k,id)=>{ const n=keyOf(k,id); if(kept[n]!=null) node.value=kept[n]; node.addEventListener("input",()=>{ kept[n]=node.value; }); return node; }, unkeep=id=>Object.keys(kept).forEach(k=>{ if(k.startsWith(S.me.id+"|")&&k.endsWith("|"+id)) delete kept[k]; });
  const area=(v,max)=>{ const t=el("textarea",{maxlength:String(max),rows:"4"}); t.value=v||""; return t; };
  function start(kind,r,parts){ const P=[r].concat(parts); if(P.length<2||kind==="spice") return form(kind,r); openDlg("Which part?",[el("p",{class:"muted",text:"This dish is made from more than one recipe."}),el("div",{class:"names"},P.map((p,i)=>el("button",{class:"btn ghost",type:"button",text:i?p.name:p.name+" (the finished dish)",onclick:()=>form(kind,p)})))],[cancelBtn()]); }
  function form(kind,r){
    const id=r.id, why=keep(area("",500),"why-"+kind,id), body=[]; let get;
    if(kind==="method"){
      const m=keep(area(r.method,3000),"method",id), p=keep(area(r.plating,600),"plating",id); m.rows=9; body.push(field("How to make it",m),field("Plating and service",p),field("Why? (optional)",why));
      get=()=>{ const w={}; if(m.value.trim()!==String(r.method||"").trim()) w.method=m.value.trim(); if(p.value.trim()!==String(r.plating||"").trim()) w.plating=p.value.trim(); if(!Object.keys(w).length) return "Change the method or the plating first."; if(w.method==="") return "Write how it’s made."; return {want:w,was:{method:r.method||"",plating:r.plating||""}}; };
    }
    if(kind==="recipe"){
      const L=(r.lines||[]).map(l=>{ const q=el("input",{type:"text",inputmode:"decimal","aria-label":"Amount of "+(l.n||nameOf(l)),value:String(l.q)}), x={l,q,out:false}, b=el("button",{type:"button",class:"tout",onclick:()=>{ x.out=!x.out; draw(); }}), nm=el("span",{text:nameOf(l)}); const draw=()=>{ q.disabled=x.out; x.node.classList.toggle("gone",x.out); b.textContent=x.out?"Put back":"Take out"; b.setAttribute("aria-label",(x.out?"Put back ":"Take out ")+nameOf(l)); }; x.node=el("div",{class:"tline"},nm,q,el("span",{class:"small muted",text:unitOf(l)}),b); draw(); return x; });
      const add=adder(id); body.push(el("p",{class:"muted",text:(r.type==="prep"?"This is for one batch, which makes "+(r.portions||1)+" "+(r.yieldUnit||"portion")+((r.yieldUnit||"portion")==="portion"&&r.portions>1?"s":""):(r.portions||1)===1?"This is for one portion":"This is for "+r.portions+" portions")+". Change an amount, take something out, or add something."}),el("div",null,L.map(x=>x.node)),el("h3",{text:"Add something"}),add.node,field("Why? (optional)",why));
      get=()=>{ const ops=[]; for(const x of L){ const l=x.l, base={k:l.k,was:l.q}; if(l.k==="x") base.n=l.n; else base.id=l.id; if(x.out){ ops.push(Object.assign({a:"out"},base)); continue; } const q=num(x.q.value); if(!(q>0)){ x.q.focus(); return "Type an amount in numbers for "+nameOf(l)+"."; } if(q!==l.q) ops.push(Object.assign({a:"q",q:q},base)); }
        const more=add.get(); if(typeof more==="string") return more; const T=ops.concat(more); if(!T.length) return "Nothing has changed yet."; if(!tweakLines(r.lines,T).length) return "That would leave nothing in it."; return {want:{ops:T}}; };
    }
    if(kind==="allergens"){
      const base=algFrom(r.lines), was=algHand(r.also,r.alsoMay), hand=algHand(r.also,r.alsoMay), H=r.held||{}, has=(L,k)=>(L||[]).includes(k);
      const fixed=k=>base.yes[k]?["yes","In "+algList(base.yes[k])]:has(r.asked,k)?["yes","Already suggested"]:has(H.contains,k)&&was.get(k)!=="yes"?["yes","Kept on until it’s signed off"]:base.may[k]?["may","From "+algList(base.may[k])]:has(r.askedMay,k)?["may","Already suggested"]:has(H.may,k)&&was.get(k)!=="may"?["may","Kept on until it’s signed off"]:["",""];
      const pick=algPick(k=>{ const f=fixed(k), v=hand.get(k), moved=v!==was.get(k); return {v:v,floor:f[0],why:f[0]==="yes"?f[1]:moved&&v?"You say so":v&&(v==="yes"||!f[0])?"Added by hand":f[1],none:moved?"You say it isn’t in there":""}; },(k,v)=>hand.set(k,v));
      body.push(el("p",{class:"banner",text:"Press one, then “Contains” or “May contain”. If you add a warning, everyone sees it straight away. If you take one off or bring it down, the old one stays until "+boss()+" has checked."}),pick.node,el("p",{class:"small muted",text:"What an ingredient contains can’t be taken off here. If the packet says something else, change that ingredient on the Allergens page."}),field("How do you know?",why));
      get=()=>{ const L=ALLERGENS.map(a=>a[0]).filter(k=>fixed(k)[0]!=="yes"&&hand.get(k)!==was.get(k)), w={add:L.filter(k=>hand.get(k)==="yes"),may:L.filter(k=>hand.get(k)==="may"&&(was.get(k)==="yes"||fixed(k)[0]!=="may")),off:L.filter(k=>!hand.get(k))}; return !w.add.length&&!w.may.length&&!w.off.length?"Pick what’s missing, or clear what shouldn’t be there.":!why.value.trim()?(why.focus(),"Say how you know, such as what the packet says."):{want:w}; };
    }
    if(kind==="spice"){ const p=Learn.spicePick(r.spice); body.push(el("p",{class:"muted",text:"HQ says: "+Learn.spiceWord(r.spice).toLowerCase()+"."}),el("div",{class:"hq"},el("b",{text:"Is it spicy?"}),p.box),field("Why? (optional)",why)); get=()=>!p.value?"Pick spicy or not spicy.":p.value===(r.spice||"")?"It already says that.":{want:{spice:p.value}}; }
    if(kind==="other"){ const t=keep(area("",1500),"other",id); body.push(field("What should change?",t)); get=()=>t.value.trim()?{want:{text:t.value.trim()}}:"Type what should change."; }
    openDlg(r.name+": "+KIND[kind][0].toLowerCase(),body,[btnTo("Send to "+boss(),async()=>{ const g=get(); if(typeof g==="string"){ toast(g); return; } if(await save([{op:"tweakSend",id:id,data:Object.assign({kind:kind,why:kind==="other"?"":why.value.trim()},g)}])){ unkeep(id); closeDlg(); toast("Sent to "+boss()); } },true),cancelBtn()],kind==="recipe"||kind==="method");
  }

  /* ---------- adding ingredients: type "250g chicken breast", or search and then type the amount ---------- */
  const SIZE={g:["g",1],gram:["g",1],grams:["g",1],kg:["g",1000],ml:["ml",1],l:["ml",1000],litre:["ml",1000],litres:["ml",1000]};
  function parse(t){ const m=/^\s*(\d+(?:[.,]\d+)?)\s*([a-z]*)\s*$/i.exec(t); if(!m) return null; const u=m[2].toLowerCase(), s=SIZE[u]; return u&&!s?null:{q:r3(num(m[1])*(s?s[1]:1)),u:s?s[0]:""}; }
  const r3=n=>Math.round(n*1000)/1000;
  function adder(skip,changed){
    const wrap=el("div"), list=el("div"), rows=[], tell=()=>{ if(changed) changed(); };
    function more(){
      const row={size:""}, q=el("input",{type:"text",inputmode:"text",autocapitalize:"off","aria-label":"How much"}), u=el("span",{class:"small muted"}), us=el("select",{"aria-label":"Measured in"},["g","ml","each"].map(x=>el("option",{value:x,text:x}))), how=el("p",{class:"small muted how"});
      const baseOf=v=>{ const o=v[0]==="r"?recById(v.slice(2)):ingById(v.slice(2)); return !o?"":v[0]==="r"?o.yieldUnit||"portion":o.base; };
      const sel=itemPicker({value:"",skip:skip,loose:true,amount:(n,unit)=>{ const p=parse(n+unit); if(!p) return false; q.value=String(p.q); row.size=p.u; if(p.u) us.value=p.u; return true; },onpick:cleared=>{ draw(); if(!cleared) (q.value?addBtn:q).focus(); }});
      function draw(){ const v=sel.value, x=v[0]==="x"; us.hidden=!x; u.hidden=x; const b=v&&!x?baseOf(v):""; u.textContent=b||row.size; const p=parse(q.value); row.bad=!!b&&!!row.size&&row.size!==b; how.textContent=row.bad?"HQ measures this in "+(b==="each"?"whole ones, so type how many":b)+". Type the amount again.":x?"Not on our list yet, so "+boss()+" will add its price and allergens.":v&&p?lineSay({k:v[0],q:p.q},v[0]==="r"?recById(v.slice(2)):ingById(v.slice(2))):""; how.hidden=!how.textContent; tell(); }
      q.addEventListener("input",()=>{ const p=parse(q.value); row.size=p?p.u:""; if(p&&p.u) us.value=p.u; draw(); });
      q.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); addBtn.click(); } });
      row.sel=sel; row.q=q; row.val=()=>{ const typed=sel.typed(), v=sel.value; if(!v&&!typed&&!q.value.trim()) return null; if(!v){ sel.box.focus(); return typed?"Pick “"+typed+"” from the list, or tap “Use” under it if it isn’t there.":"Say what that amount is for, or clear the line."; } const p=parse(q.value), n=nameIn(v); if(!p||!(p.q>0)){ q.focus(); return "Type how much "+n+" goes in, such as 250."; } if(row.bad){ q.focus(); return "Check the amount of "+n+"."; } return v[0]==="x"?{a:"in",k:"x",n:v.slice(2),q:p.q,unit:us.value}:{a:"in",k:v[0],id:v.slice(2),q:p.q}; };
      row.node=el("div",{class:"line item"},sel.box,q,el("span",{class:"tunit"},u,us),el("button",{type:"button","aria-label":"Remove line",text:"✕",onclick:()=>{ rows.splice(rows.indexOf(row),1); row.node.remove(); if(!rows.length) more(); tell(); }}),sel.list,how); draw(); rows.push(row); list.append(row.node); return row;
    }
    const nameIn=v=>v[0]==="x"?v.slice(2):(thing({k:v[0],id:v.slice(2)})||{name:"that"}).name, addBtn=btnTo("Add another",()=>{ const last=rows[rows.length-1]; (last&&!last.sel.value&&!last.sel.typed()?last:more()).sel.box.focus(); });
    more(); wrap.append(list,el("div",{class:"bar"},addBtn));
    return {node:wrap,get(){ const out=[]; for(const r of rows){ const v=r.val(); if(typeof v==="string") return v; if(v) out.push(v); } return out; },quiet:()=>rows.map(r=>{ const p=parse(r.q.value), v=r.sel.value; return !v||!p||!(p.q>0)||r.bad?null:v[0]==="x"?{a:"in",k:"x",n:v.slice(2),q:p.q}:{a:"in",k:v[0],id:v.slice(2),q:p.q}; }).filter(Boolean)};
  }

  /* ---------- a new dish ----------
     Kept as it is while HQ is open, so looking something up on another page never loses what has been written. */
  let draft=null;
  function newForm(){
    if(draft&&draft.who===S.me.id) return draft.node;
    const name=el("input",{type:"text",maxlength:"80"}), type=el("select",null,[["dish","A dish we’d sell"],["prep","A sauce, mix or other part"]].map(([v,t])=>el("option",{value:v,text:t}))), section=el("input",{type:"text",maxlength:"40",list:"twsecs"}), secs=el("datalist",{id:"twsecs"},[...new Set(S.recipes.map(r=>r.section).filter(Boolean))].sort().map(s=>el("option",{value:s})));
    let from=algFrom([]);
    const makes=el("input",{type:"text",inputmode:"decimal",value:"1"}), unit=el("select",{"aria-label":"Measured in"},[["portion","portions"],["g","g"],["ml","ml"],["each","whole ones"]].map(([v,t])=>el("option",{value:v,text:t}))), unitW=field("Measured in",unit), secW=field("Which part of the menu? (optional)",section), method=area("",3000), plating=area("",600), storage=el("input",{type:"text",maxlength:"200"}), shelf=el("input",{type:"text",maxlength:"80"}), why=area("",500), hand=algHand(), spice=Learn.spicePick(""), spiceW=el("div",{class:"hq"},el("b",{text:"Is it spicy?"}),spice.box), sum=el("p",{class:"banner good sofar"}), algs=algPick(k=>{ const y=from.yes[k], m=from.may[k]; return {v:hand.get(k),floor:y?"yes":m?"may":"",why:y?"In "+algList(y):hand.get(k)?"You said so":m?"From "+algList(m):""}; },(k,v)=>hand.set(k,v)), algSay=el("p",{class:"muted"}); method.rows=7;
    let add=null; add=adder("",()=>draw());
    function draw(){ if(!add) return; const prep=type.value==="prep"; unitW.hidden=!prep; secW.hidden=prep; spiceW.hidden=prep; const ops=add.quiet(), tmp={name:"This",portions:num(makes.value)||1,lines:tweakLines([],ops)}, c=calcRecipe(tmp,ingById,recById), n=num(makes.value)||1;
      sum.hidden=!costs()||!ops.length; if(costs()) sum.textContent="So far it costs "+money(c.cost)+" to make"+(n!==1&&!prep?", "+money(c.cost/n)+" a portion":"")+"."+(gapIn(c)?" Something in it has no price yet, so the real cost is higher.":"");
      from=algFrom(tmp.lines); algs.draw(); algSay.textContent=!ops.length?"These fill in as you add ingredients.":"The ones from your ingredients are filled in."+(algReady(c)?"":" Not every packet has been checked, so there may be more."); }
    [makes,type,unit].forEach(x=>{ x.addEventListener("input",draw); x.addEventListener("change",draw); });
    const send=btnTo("Send to "+boss()+" to approve",async()=>{
      const stop=(t,n)=>{ toast(t); if(n) n.focus(); }; if(!name.value.trim()) return stop("Give it a name.",name); const n=num(makes.value); if(!(n>0)) return stop("Say how much it makes.",makes); const ops=add.get(); if(typeof ops==="string") return stop(ops); if(!ops.length) return stop("Add what goes in it.");
      send.disabled=true; const ok=await save([{op:"tweakSend",data:{kind:"new",why:why.value.trim(),want:{name:name.value.trim(),type:type.value,section:type.value==="prep"?"":section.value.trim(),portions:n,yieldUnit:unit.value,ops:ops,also:hand.list("yes"),alsoMay:hand.list("may"),method:method.value.trim(),plating:plating.value.trim(),storage:storage.value.trim(),shelf:shelf.value.trim(),spice:type.value==="prep"?"":spice.value}}}]); send.disabled=false; if(!ok) return; draft=null; toast("Sent to "+boss()); render(); window.scrollTo(0,0);
    },true);
    const node=el("section",{class:"card pad1 newdish"},el("div",{class:"cardh"},el("h3",{text:"Write it here"})),el("div",{class:"in stack"},el("p",{class:"muted",text:"Fill this in as you make it. "+boss()+" has to approve it before it goes into HQ."}),
      el("div",{class:"two"},field("What’s it called?",name),field("What is it?",type)),el("div",{class:"two"},field("How much does this make?",makes),unitW,secW),secs,
      el("h4",{text:"What goes in it"}),el("p",{class:"small muted",text:"Type it like “250g chicken breast”, then pick the match."}),add.node,sum,field("How do you make it?",method),field("How do you plate it? (optional)",plating),el("div",{class:"two"},field("How is it stored? (optional)",storage),field("How long does it keep? (optional)",shelf)),
      spiceW,
      el("h4",{text:"Allergens"}),algSay,el("p",{class:"small muted",text:"Press any others, then “Contains” or “May contain”. Leaving one alone doesn’t mean it’s free from it."}),algs.node,field("Anything "+boss()+" should know? (optional)",why),el("div",{class:"bar"},send,el("button",{class:"btn quiet",type:"button",text:"Clear it",onclick:()=>confirmDlg("Clear this form?","Everything typed in it goes.","Clear it",()=>{ draft=null; render(); })}))));
    draft={who:S.me.id,node:node}; draw(); return node;
  }
  /* The page behind "Trying a new dish" on the Menu */
  function trying(){ const L=all().filter(x=>x.kind==="new"&&S.me&&(x.byId===S.me.id||mayAnswer()||locked())), now=L.filter(x=>x.status==="waiting"), old=L.filter(x=>x.status!=="waiting").sort((a,b)=>b.decidedAt-a.decidedAt);
    return [now.concat(old).length>0&&section("Sent to "+boss(),now.length,now.concat(old).slice(0,8).map(x=>row(x)),""),Sheets.card(),maySend()&&newForm()].filter(Boolean); }

  /* ---------- the answer ---------- */
  function refuse(x){ const t=area("",500); openDlg("Turn this down?",[el("p",null,el("b",{text:x.by+": "}),x.name),says(x,true),x.kind==="allergens"&&x.want.add.concat(x.want.may||[]).length>0&&el("p",{class:"banner",text:"Any extra warning for "+names(x.want.add.concat(x.want.may||[]))+" comes off for everyone as soon as you do."}),field("Why? "+first(x.by)+" will see this.",t)],[btnTo("Turn it down",async()=>{ if(!t.value.trim()){ toast("Say why, so "+first(x.by)+" knows."); t.focus(); return; } if(await save([{op:"tweakDecide",id:x.id,v:x.v,yes:false,note:t.value.trim()}])){ closeDlg(); toast("Turned down. "+first(x.by)+" will see why."); } },true),cancelBtn()]); t.focus(); }
  const both=(a,b,ta,tb)=>el("div",{class:"twocol"},el("div",null,el("h4",{text:ta||"Now"}),a),el("div",null,el("h4",{text:tb||"If you approve"}),b));
  function review(x){
    const w=x.want, isNew=x.kind==="new", r=isNew?null:recById(x.item); if(!isNew&&!r){ toast("That dish isn’t here any more."); return; } const body=[el("p",{class:"muted",text:"From "+x.by+", "+stamp(x.at)}),x.why&&el("p",null,el("b",{text:isNew?"Note: ":"Why: "}),x.why)], extra={}; let price=null, tick=null, stuck=false, word2="Approve";
    const cost=a=>{ const c=recipeCalc(a), g=a.type==="dish"?gpOf(a):null; return [money(a.type==="dish"?costW(a):c.cost)+(a.type==="dish"?" with wastage":" a batch"),g==null?"":pct(g)+" gross profit",gapIn(c)?"not the full cost yet":""].filter(Boolean).join(", "); };
    const moves=(a,b)=>{ const A=calcRecipe(a,ingById,recById), B=calcRecipe(b,ingById,recById), up=[...B.contains].filter(k=>!A.contains.has(k)), upM=[...B.may].filter(k=>!A.may.has(k)&&!A.contains.has(k)), dn=[...A.contains].filter(k=>!B.contains.has(k)).concat([...A.may].filter(k=>!B.may.has(k)&&!B.contains.has(k))); return [(up.length>0||upM.length>0)&&el("p",{class:"banner",text:[up.length&&"This adds "+names(up)+" to the dish.",upM.length&&"It may now contain "+names(upM)+"."].filter(Boolean).join(" ")}),dn.length>0&&el("p",{class:"banner",text:names(dn)+" would no longer come from the ingredients. If the dish has been on the menu, that warning stays until it’s signed off on the Allergens page."})]; };
    if(x.kind==="method") ["method","plating"].filter(f=>f in w).forEach(f=>{ const now=r[f]||"", moved=(x.was||{})[f]!=null&&String(x.was[f]).trim()!==now.trim(); body.push(moved&&el("p",{class:"banner",text:"This has been changed since "+first(x.by)+" wrote it. Approving replaces what’s there now."}),el("h3",{text:f==="method"?"How to make it":"Plating and service"}),both(el("p",{class:"pre",text:now||"Nothing written yet."}),el("p",{class:"pre",text:w[f]||"Nothing"}))); });
    if(x.kind==="recipe"){ const lines=tweakLines(r.lines,w.ops); body.push(says(x)); if(!lines){ stuck=true; body.push(el("p",{class:"banner",text:"The recipe has changed since this was sent, so it no longer fits. Turn it down, or change the recipe yourself."})); } else { const after=Object.assign({},r,{lines:lines}); body.push(both(el("p",{text:cost(r)}),el("p",{text:cost(after)}),"Costs now"),...moves(r,after)); } }
    if(x.kind==="allergens"){ tick=el("input",{type:"checkbox"}); const lower=(w.may||[]).filter(k=>(r.also||[]).includes(k)), up=w.add.concat((w.may||[]).filter(k=>!lower.includes(k))), held=Alg.waitFor("recipes",x.item); body.push(says(x),up.length>0&&el("p",{class:"muted",text:"Staff can already see the warning for "+names(up)+". Approving keeps it on for good."}),lower.length>0&&el("p",{class:"banner",text:"This dish says it contains "+names(lower)+" now. "+(held?"Another allergen change to it is waiting on the Allergens page, so that stays until it’s signed off too.":"Approving brings that down to “may contain” for everyone, straight away.")}),w.off.length>0&&el("p",{class:"banner",text:Alg.waitFor("recipes",x.item)?"Another allergen change to this dish is waiting on the Allergens page, so "+names(w.off)+" stays on until that’s signed off too.":"Approving takes "+names(w.off)+" off this dish for everyone, straight away."}),el("label",{class:"chk"},tick," I’ve checked this against the packets and the recipe")); }
    if(x.kind==="spice") body.push(both(el("p",{text:Learn.spiceWord(r.spice)}),el("p",{text:Learn.spiceWord(w.spice)})));
    if(x.kind==="other"){ word2="Mark as done"; body.push(says(x),el("p",{class:"banner",text:"This one is a note, so nothing changes by itself. Make the change first, then mark it as done."}),el("div",{class:"bar"},btnTo("Edit the recipe",()=>{ closeDlg(); recipeDlg(r); }))); }
    if(isNew){ const tmp=()=>({name:w.name,type:w.type,portions:w.portions,yieldUnit:w.yieldUnit,price:price?num(price.value)||0:0,lines:tweakLines([],w.ops),also:w.also||[],alsoMay:w.alsoMay||[]}), c=calcRecipe(tmp(),ingById,recById), say=el("p",{class:"banner good"}), typed=w.ops.filter(o=>o.k==="x"); price=w.type==="dish"?el("input",{type:"text",inputmode:"decimal"}):null; const draw=()=>{ say.textContent="Costs "+cost(tmp())+"."; }; if(price) price.addEventListener("input",draw); draw();
      const t=(h,v)=>v?[el("h4",{text:h}),el("p",{class:"pre",text:v})]:null;
      body.push(el("p",{text:[w.section,"Makes "+w.portions+(w.yieldUnit==="each"?"":" "+w.yieldUnit+(w.yieldUnit==="portion"&&w.portions!==1?"s":""))].filter(Boolean).join(" · ")}),el("div",{class:"lines"},w.ops.map(o=>el("div",{class:"row"},el("span",{class:"grow",text:nameOf(o)}),o.k==="x"&&el("span",{class:"tag warn",text:"Not on our list"}),el("b",{text:amt(o.q,o)})))),typed.length>0&&el("p",{class:"banner",text:"Add "+typed.map(o=>o.n).join(", ")+" as "+(typed.length===1?"an ingredient":"ingredients")+" with a price and allergens, then swap "+(typed.length===1?"it":"them")+" in on the recipe. Until then the cost and the allergens aren’t complete."}),say,
        el("p",null,el("b",{text:"Contains: "}),names([...c.contains])||"nothing known yet",c.may.size?[". ",el("b",{text:"May contain: "}),names([...c.may])]:null),!algReady(c)&&el("p",{class:"small muted",text:"Not every packet in it has been checked."}),w.type!=="prep"&&el("p",null,el("b",{text:"Spicy? "}),Learn.spiceWord(w.spice)),t("How to make it",w.method),t("Plating",w.plating),t("Storage",w.storage),t("Shelf life",w.shelf),price&&field("Menu price in £, with VAT (optional, you can add it later)",price),el("p",{class:"small muted",text:"Approving adds it to your recipes. It doesn’t go on the menu until you put it there."})); }
    openDlg(isNew?"New "+(w.type==="prep"?"sauce or mix":"dish")+": "+x.name:r.name,body,[!stuck&&btnTo(word2,async()=>{
      if(tick&&!tick.checked){ toast("Tick to say you’ve checked it."); return; } const o={op:"tweakDecide",id:x.id,v:x.v,yes:true}; if(r) o.rv=r.v||0; if(tick) o.read=true; if(price&&price.value.trim()){ const n=num(price.value); if(n===null||n<0){ toast("Type the price in numbers."); price.focus(); return; } o.price=n; }
      const got=await save([o]); if(!got) return; closeDlg(); toast(isNew?"Added to your recipes, not on the menu yet":word2==="Approve"?"Approved. The recipe has changed.":"Marked as done"); if(isNew){ const made=recById(got[0].id); if(made) recipeDlg(made); }
    },true),btnTo("Turn down",()=>refuse(x)),cancelBtn()],x.kind!=="allergens"&&x.kind!=="other");
  }
  /* For whoever answers: everything waiting, on the Recipes page */
  function card(){ const L=mayAnswer()||locked()?waiting():[]; return L.length?el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:locked()?"Dish changes waiting for "+boss():"Waiting for your yes or no"}),el("span",{class:"count",text:String(L.length)})),L.map(x=>row(x,{name:true,home:true}))):null; }
  /* On the page where a recipe is edited: a way to what has been suggested for it */
  function note(r){ const n=r&&mayAnswer()?waiting().filter(x=>x.item===r.id).length:0; return n?el("div",{class:"banner"},el("p",{text:n===1?"A change to this has been suggested.":n+" changes to this have been suggested."}),btnTo("Look at "+(n===1?"it":"them"),()=>RecipePage.read(r))):null; }
  function openNews(){ const L=news(); if(!L.length) return; const r=L[0].item&&recById(L[0].item); if(L[0].kind!=="new"&&r) recipeCard(r); else Simple.trying(); }
  const tagFor=r=>waiting().some(x=>x.item===r.id)?el("span",{class:"tag plain",text:"Change waiting"}):null;
  return {parse,box,card,note,row,trying,waiting,mayAnswer,news,openNews,tagFor,forget:()=>{ draft=null; }};
})();
