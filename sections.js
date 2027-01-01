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
    const n=t=>items.filter(d=>top(d.section)===t).length, lost=mayBuild()?S.recipes.filter(r=>onMenu(r)&&!find(r.section)).length:0, ideas=mayBuild()?S.recipes.filter(r=>onMenu(r)&&suggest(r)).length:0, first=t=>{ const p=parts(t); return (p.find(x=>items.some(d=>find(d.section)===x))||p[0]||{id:REST}).id; };
    return Kit.squares([...TREE.map(x=>x[0]),n(REST)&&REST].filter(Boolean).map(t=>({id:"m-"+slug(t),n:t,say:n(t)?count(t,n(t))+unread(items.filter(d=>top(d.section)===t)):"Nothing on yet",g:G[t]||"onmenu",go:()=>open("in:"+first(t))})).concat(
      ed?[{id:"m-put",n:"Put a dish on",say:"Find a recipe and switch it on",g:"recipes",go:()=>open("put")}]:[],mayBuild()?[{id:"m-sort",n:"Sort into sections",say:lost?lost+" not in a section yet":ideas?ideas+" suggestion"+(ideas===1?"":"s")+" to look over":"Move a dish to another section",g:"lists",badge:lost,go:()=>open("sort")}]:[]));
  }
  /* One section: a button for each of its parts, and the dishes in the one that is pressed */
  function partPage(c,items,list){
    const p=find(c), t=p?p.top:REST, P=parts(t), inP=id=>items.filter(d=>(find(d.section)||{}).id===id), cur=p;
    return [back(),el("h2",{text:t}),P.length>1&&el("div",{class:"algtabs",role:"group","aria-label":"Which part of "+t.toLowerCase()},P.map(x=>{ const n=inP(x.id).length; return el("button",{class:"mfbig algtab","data-t":t,type:"button","aria-pressed":String(x===cur),onclick:()=>{ S.cat="in:"+x.id; render(); }},el("span",{class:"grow"},el("b",{text:x.tab})," ",el("span",{class:"small",text:count(t,n)+unread(inP(x.id))}))); })),
      list(p?cur.tab:REST,p?inP(cur.id):items.filter(d=>!find(d.section)),t)].filter(Boolean);
  }
  return {TOPS:TREE.map(x=>x[0]),REST,find,top,by,word,picker,suggest,ask,at,open,back,squares,partPage,sortPage};
})();
