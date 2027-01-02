"use strict";
/* ---- The parts of the menu ----
   Breakfast, Lunch and Cakes, each split into smaller parts. A dish keeps its part in its own "section", so choosing it on the dish is all it takes, and every page works from that.
   "Breakfast", "Lunch" and "Cakes" are spelt as they always were: "Lunch" is the main dishes. Anything else typed there in the past is kept, and shows under "Everything else" until someone picks a part. */
const Sections=(()=>{
  const TREE=[["Breakfast",[["Breakfast","Breakfast"],["Breakfast sides","Breakfast sides"],["Kids breakfast","Kids breakfast"]]],["Lunch",[["Lunch","Main dishes"],["Lunch sides","Sides"],["Kids menu","Kids menu"],["Fries","Fries"]]],["Cakes",[["Cakes","Cakes"]]]], REST="Everything else";
  const ALL=TREE.flatMap(([top,P])=>P.map(([id,tab])=>({id,tab,top,word:id==="Lunch"?"Lunch main dishes":id}))), low=t=>String(t||"").trim().toLowerCase().replace(/\s+/g," ").replace(/^cake$/,"cakes");
  const find=s=>ALL.find(p=>p.id.toLowerCase()===low(s)), top=s=>(find(s)||{top:REST}).top, rank=s=>{ const i=ALL.indexOf(find(s)); return i<0?ALL.length:i; }, by=(a,b)=>rank(a)-rank(b)||!a-!b||String(a||"").localeCompare(String(b||""));
  const word=s=>(find(s)||{word:String(s||"").trim()}).word, parts=t=>ALL.filter(p=>p.top===t), cake=t=>t==="Cakes", count=(t,n)=>n+(cake(t)?" cake":" dish")+(n===1?"":cake(t)?"s":"es");
  /* A list to pick from. Other names already in use, such as Coffee, can still be picked, and what is there already is never lost. */
  const others=()=>[...new Set([...S.recipes.filter(r=>r.type==="dish"),...S.dishes].map(d=>String(d.section||"").trim()).filter(t=>t&&!find(t)))].sort();
  function picker(v){ const p=find(v), old=String(v||"").trim(); const s=el("select",null,el("option",{value:"",text:"Choose one"}),ALL.map(x=>el("option",{value:x.id,text:x.word})),[...new Set([...others(),...(!p&&old?[old]:[])])].map(t=>el("option",{value:t,text:t}))); s.value=p?p.id:old; return s; }

  /* ---------- sorting what is on the menu into parts ---------- */
  const called=r=>r.menuName||r.name, dishes=()=>S.recipes.filter(onMenu).sort((a,b)=>by(a.section,b.section)||called(a).localeCompare(called(b)));
  /* Only ever a suggestion, from the dish's name. Someone looks it over and presses Save. */
  function suggest(r){
    const p=find(r.section), N=[low(r.name),low(called(r))], any=x=>N.some(t=>x.test(t)); if(!p||p.id!==p.top||cake(p.top)) return ""; const am=p.top==="Breakfast";
    return any(/\b(kids?|child(ren)?)\b/)?am?"Kids breakfast":"Kids menu":!am&&N.every(t=>!/[,&+\/]|\b(and|with)\b/.test(t))&&any(/\bfries\b/)?"Fries":any(/^(side\b|extra:)|\bside$/)?am?"Breakfast sides":"Lunch sides":"";
  }
  const now=r=>(find(r.section)||{id:String(r.section||"").trim()}).id, picks=new Map(); let whose="", busy=false; /* picks not saved yet, {to, was}, kept until somebody else signs in */
  const pickOf=r=>{ const k=picks.get(r.id); if(k&&(k.was!==now(r)||k.to===k.was||!k.to)){ picks.delete(r.id); return null; } return k||null; }; /* dropped once it's saved, or if someone else has moved the dish since */
  async function send(L){
    if(busy) return; busy=true; render(); let ok=true;
    for(let i=0;ok&&i<L.length;i+=10) ok=!!await save(L.slice(i,i+10).map(([r,to])=>({op:"merge",col:"recipes",id:r.id,v:r.v||0,data:{section:to}})));
    busy=false; render(); if(ok) toast(L.length===1?"Saved":"Saved for "+L.length+" dishes");
  }
  function sortPage(){
    if(whose!==S.me.id){ picks.clear(); whose=S.me.id; }
    const D=dishes(), changed=()=>D.filter(pickOf).map(r=>[r,picks.get(r.id).to]), ideas=()=>D.filter(r=>suggest(r)&&!pickOf(r)), put=(r,to)=>picks.set(r.id,{to,was:now(r)});
    const btn=el("button",{class:"btn savefab",type:"button",onclick:()=>send(changed())}), all=btnTo("",()=>{ ideas().forEach(r=>put(r,suggest(r))); render(); }), draw=()=>{ const n=changed().length, i=ideas().length; btn.hidden=!n; btn.disabled=all.disabled=busy; btn.textContent=busy?"Saving…":n===1?"Save 1 change":"Save "+n+" changes"; all.hidden=i<2; all.textContent="Use all "+i+" suggestions"; };
    const row=r=>{ const k=pickOf(r), s=picker(k?k.to:now(r)), idea=suggest(r), say=el("span"), use=btnTo("Use it",()=>{ s.value=idea; set(); s.focus(); }), at=now(r)?"It’s in "+word(now(r))+" now.":"Not in a section yet.";
      const tell=()=>{ const k=pickOf(r); use.hidden=!idea||!!k; say.textContent=k?at:idea?"Suggested: "+word(idea)+".":now(r)?"":at; }, set=()=>{ s.value?put(r,s.value):picks.delete(r.id); if(!s.value) s.value=now(r); tell(); draw(); };
      s.setAttribute("aria-label","Section for "+called(r)); s.disabled=use.disabled=busy; use.setAttribute("aria-label","Use "+word(idea)+" for "+called(r)); tell(); s.addEventListener("change",set);
      return el("div",{class:"row wrap secrow","data-dish":r.id},el("div",{class:"grow"},el("div",{class:"label",text:called(r)}),el("div",{class:"small muted"},say)),use,s); };
    const need=D.filter(r=>!find(r.section)||suggest(r)), rest=D.filter(r=>!need.includes(r)); draw();
    return [back(),el("h2",{text:"Sort dishes into sections"}),el("p",{class:"muted",text:"Pick where each dish goes, then press Save. Nothing moves until you do. To move a bought-in item, such as a cake, tap it on the menu instead."}),el("div",{class:"bar"},all),
      need.length>0&&section("To look over",need.length,need.map(row),""),section(need.length?"Already in a section":"On the menu now",rest.length,rest.map(row),need.length?"None yet.":"Nothing is on the menu yet."),btn].filter(Boolean);
  }
  /* A dish going on the menu with no section yet: a director is asked where it goes, so it never lands nowhere. */
  function ask(r,then){ const s=picker(""); openDlg("Where does "+called(r)+" go?",[field("Which part of the menu?",s)],[el("button",{class:"btn",type:"button",text:"Put it on",onclick:()=>{ if(!s.value){ toast("Choose which part of the menu it goes in."); s.focus(); return; } closeDlg(); then(s.value); }}),cancelBtn()]); }

  /* ---------- On the menu: big buttons, then one part at a time. S.cat says which is open. ---------- */
  const open=c=>go("menu","onmenu",c), back=()=>el("button",{class:"btn quiet backbtn",type:"button",text:"‹ On the menu",onclick:()=>open("")}), G={Breakfast:"alg-breakfast",Lunch:"alg-lunch",Cakes:"alg-cakes"};
  const at=()=>{ const c=String(S.cat||""); return c==="sort"?{sort:true}:Arch.on()||c==="put"||c.startsWith("put:")?{put:c.startsWith("put:")?c.slice(4):""}:c.startsWith("in:")?{part:c.slice(3)}:{}; };
  const unread=L=>{ const n=L.filter(d=>!d.checked).length; return n?", "+(n===L.length?n>1?"none checked":"not checked":n+" not checked"):""; }; /* allergens still to check, so nobody has to open every part to find them */
  function squares(items,ed){
    tickOn=false; const n=t=>inTop(items,t).length, lost=mayBuild()?S.recipes.filter(r=>onMenu(r)&&!find(r.section)).length:0, ideas=mayBuild()?S.recipes.filter(r=>onMenu(r)&&suggest(r)).length:0;
    return Kit.squares([...TREE.map(x=>x[0]),n(REST)&&REST].filter(Boolean).map(t=>({id:"m-"+slug(t),n:t,say:n(t)?count(t,n(t))+unread(items.filter(d=>top(d.section)===t)):"Nothing on yet",g:G[t]||"onmenu",go:()=>open("in:"+firstOf(items,t))})).concat(
      ed?[{id:"m-put",n:"Put a dish on",say:"Find a recipe and switch it on",g:"recipes",go:()=>open("put")}]:[],mayBuild()?[{id:"m-sort",n:"Sort into sections",say:lost?lost+" not in a section yet":ideas?ideas+" suggestion"+(ideas===1?"":"s")+" to look over":"Move a dish to another section",g:"lists",badge:lost,go:()=>open("sort")}]:[]));
  }
  /* ---------- ticking several, then moving them, taking them off the menu or archiving them together ---------- */
  const ticked=new Set(); let tickOn=false, tickAt="", sending=false; const keyOf=d=>d.src+":"+d.id, several=n=>n===1?"it":"them";
  const mayTick=ed=>ed&&!Look.on(); /* somebody whose changes need approval sends them one at a time, as now */
  const fresh=()=>{ const at=S.me.id+"|"+S.cat; if(at!==tickAt){ if(tickAt.split("|")[0]!==S.me.id) tickOn=false; ticked.clear(); tickAt=at; } }; /* ticks never follow someone to another part, or to another person */
  /* Ten at a time. What saved is unticked, and what didn't stays ticked so it can be tried again. v is the dish as it was on the screen, so nobody else's change is written over. */
  async function apply(L,op,said){
    if(sending||!needWho(()=>apply(L,op,said))) return; if(!L.length) return toast("Nothing to change."); const J=L.map(d=>[d,op(d.raw,d)]), me=S.me.id, box=$("dlg").firstChild; let done=0, why=""; sending=true; render(); /* the box stays until it has saved, so a second tap can’t land on the page behind */
    try{ for(let i=0;i<J.length&&S.me&&S.me.id===me;i+=10){ const part=J.slice(i,i+10), res=await Hub.save(part.map(x=>x[1])); res.forEach((x,n)=>{ if(x.ok){ done++; ticked.delete(keyOf(part[n][0])); } else why=why||x.message||"The rest didn’t save, so try them again."; }); } }
    finally{ sending=false; if($("dlg").firstChild===box) closeDlg(); render(); } if(S.me&&S.me.id===me) toast(done===J.length?said(done):done+" of "+J.length+" done. "+why);
  }
  const n1=(L,t)=>count(t,L.length), sure=(title,say,L,left,word,go)=>{ const from=Date.now(); openDlg(title,[el("p",{text:say}),el("ul",null,L.map(d=>el("li",{text:d.name}))),left>0&&el("p",{class:"muted",text:(left===1?"1 bought-in item you ticked stays as it is.":left+" bought-in items you ticked stay as they are.")})],[btnTo(word,()=>{ if(Date.now()-from>500) go(); },true),cancelBtn()]); }; /* a double tap on the button before must not answer this one */
  function changeDlg(L,t){
    const made=L.filter(d=>d.src==="recipe"), left=L.length-made.length, s=picker(""), now1=d=>now(d.raw), onNow=()=>made.filter(d=>{ const r=recById(d.id); return r&&onMenu(r); });
    const move=()=>{ const to=s.value; if(!to){ toast("Choose where to move "+several(L.length)+"."); s.focus(); return; } const M=L.filter(d=>now1(d)!==to); if(!M.length) return toast((L.length===1?"It’s":"They’re")+" in "+word(to)+" already."); apply(M,(r,d)=>({op:"merge",col:d.src==="recipe"?"recipes":"dishes",id:r.id,v:r.v||0,data:{section:to}}),n=>count(t,n)+" moved to "+word(to)); };
    const off=()=>sure("Take "+n1(made,t)+" off the menu?","This also takes "+several(made.length)+" off the Allergens page and the prep sheet. The recipe"+(made.length===1?" stays":"s stay")+" in Recipes, and you can put "+several(made.length)+" back on any time.",made,left,"Take "+several(made.length)+" off",()=>apply(onNow(),r=>({op:"merge",col:"recipes",id:r.id,v:r.v||0,data:{onMenu:false}}),n=>count(t,n)+(n===1?" is":" are")+" off the menu"));
    const holds=(a,b)=>(a.raw.lines||[]).some(l=>l.k==="r"&&l.id===b.id), away=()=>sure("Archive "+n1(made,t)+"?","This takes "+several(made.length)+" off the menu and the Allergens page, and out of Recipes. Nothing is deleted, and you can unarchive "+several(made.length)+" any time.",made,left,"Archive "+several(made.length),()=>apply(onNow().sort((a,b)=>made.some(x=>holds(x,a))-made.some(x=>holds(x,b))),r=>({op:"archive",id:r.id,v:r.v||0,on:true,off:true}),n=>count(t,n)+(n===1?" is":" are")+" archived"));
    openDlg("Change "+n1(L,t),[el("p",{class:"muted",text:L.map(d=>d.name).join(", ")}),mayBuild()&&field("Move "+several(L.length)+" to",s),!made.length&&el("p",{class:"muted",text:"Bought-in items can only be moved here. To stop selling one, open it instead."})],
      [mayBuild()&&el("button",{class:"btn",type:"button",text:"Move",onclick:move}),made.length>0&&btnTo("Take off the menu",off),made.length>0&&Arch.can()&&btnTo("Archive",away),cancelBtn()]);
  }
  const first=()=>{ const b=document.querySelector("#main .tickbar .btn"); if(b) b.focus(); }; /* so a keyboard isn’t sent back to the top */
  /* The same list with a box to tick beside each one */
  function tickList(title,L,t){
    const bar=btnTo("",()=>{ const all=L.every(d=>ticked.has(keyOf(d))); L.forEach(d=>all?ticked.delete(keyOf(d)):ticked.add(keyOf(d))); render(); first(); }), fab=el("button",{class:"btn savefab",type:"button",onclick:()=>{ const P=L.filter(d=>ticked.has(keyOf(d))); if(P.length) changeDlg(P,t); }});
    const draw=()=>{ const n=L.filter(d=>ticked.has(keyOf(d))).length; fab.hidden=!n&&!sending; fab.disabled=bar.disabled=sending; fab.textContent=sending?"Saving…":"Change "+count(t,n); bar.textContent=n===L.length?"Untick all":"Tick all "+L.length; }; draw();
    return [el("div",{class:"bar tickbar"},bar,btnTo("Done ticking",()=>{ tickOn=false; ticked.clear(); render(); })),
      section(title,L.length,L.map(d=>el("label",{class:"archpick tickrow"},el("input",{type:"checkbox",checked:ticked.has(keyOf(d)),disabled:sending,onchange:e=>{ e.target.checked?ticked.add(keyOf(d)):ticked.delete(keyOf(d)); draw(); }}),el("span",{class:"grow"},el("span",{class:"label",text:d.name}),d.src==="dish"&&el("span",{class:"small muted",style:"display:block",text:"bought in"})),!d.checked&&el("span",{class:"tag warn",text:"Not checked"}))),""),fab];
  }

  /* One section: the other sections along the top, a button for each of its parts, and the dishes in the one that is pressed */
  const inTop=(items,t)=>items.filter(d=>top(d.section)===t), firstOf=(items,t)=>{ const P=parts(t); return (P.find(x=>items.some(d=>find(d.section)===x))||P[0]||{id:REST}).id; };
  const jump=(items,t)=>el("div",{class:"sectabs",role:"group","aria-label":"Sections of the menu"},[...TREE.map(x=>x[0]),(t===REST||inTop(items,REST).length>0)&&REST].filter(Boolean).map(x=>el("button",{type:"button",class:"sectab","data-t":x,"aria-pressed":String(x===t),onclick:()=>{ if(x!==t) open("in:"+firstOf(items,x)); }},el("b",{text:x})," ",el("span",{class:"small",text:String(inTop(items,x).length)}))));
  function partPage(c,items,list,ed){
    const p=find(c), t=p?p.top:REST, P=parts(t), inP=id=>items.filter(d=>(find(d.section)||{}).id===id), cur=p, L=p?inP(cur.id):items.filter(d=>!find(d.section)), title=p?cur.tab:REST, T=mayBuild()?L:L.filter(d=>d.src==="recipe") /* a chef can only take off what we make */, can=mayTick(ed)&&T.length>0; fresh();
    return [back(),el("h2",{text:t}),jump(items,t),P.length>1&&el("div",{class:"algtabs",role:"group","aria-label":"Which part of "+t.toLowerCase()},P.map(x=>{ const n=inP(x.id).length; return el("button",{class:"mfbig algtab","data-t":t,type:"button","aria-pressed":String(x===cur),onclick:()=>{ S.cat="in:"+x.id; render(); }},el("span",{class:"grow"},el("b",{text:x.tab})," ",el("span",{class:"small",text:count(t,n)+unread(inP(x.id))}))); })),
      ...(can&&tickOn?tickList(title,T,t):[can&&el("div",{class:"bar"},btnTo("Tick several",()=>{ tickOn=true; render(); first(); })),list(title,L,t)])].filter(Boolean);
  }
  return {TOPS:TREE.map(x=>x[0]),REST,find,top,by,word,picker,suggest,ask,at,open,back,squares,partPage,sortPage};
})();
