"use strict";
/* ---- Pages of big buttons ----
   All pages, More, Food safety, Ordering, Team, Business, Settings and HR. Each is only big buttons, two to a row, with no list underneath.
   It only lists pages. Who may open each one is still decided by mayOpen() and by the server. The Kitchen page is in kit.js and the dashboard is in dash.js.
   To add a page: put its id in IN below. One that is forgotten shows on All pages or More by itself, so nothing can go missing. */
const Areas=(()=>{
  const live=()=>!window.TBN_FULL, wide=()=>matchMedia("(min-width:68.75rem)").matches, D=()=>lvl()>=2;
  const IN={safety:["records","calendar","log","accidents","gear","today","weekdone","plan","papers","lists","files"],order:["night","sunday","count","weekcount","orders","suppliers","bills","prices"],
    team:["rota","people","holiday","leave","times","hr","todos","learn","hours","roles","requests","board"],hr:["training","starters","absence","learn","sheets","hrdocs"],biz:["overview","sales","costs","pots","menugp","cash","weekrep","tips","reviews","treats","social","insure"]};
  const INFO={safety:["Food safety",()=>D()?"Inspections, problems and accidents":"Inspections, problems, accidents","g-safety","mfsoft"],kitchen:["Kitchen",()=>"Allergens, prep and the menu","kit","mfwarm"],order:["Ordering",()=>"Orders, stock and suppliers","g-stock","mfsand"],team:["Team",()=>D()?"Rota, staff and training":role()==="M"?"Rota, HR and jobs":"Jobs, training and requests","g-team","mfrose"],
    biz:["Business",()=>"Sales, costs and profit","g-biz","mflilac"],setup:["Settings",()=>"How HQ is set up","setup","mfgrey"],hr:["HR",()=>"Training, new starters, lateness","hrhome","mfrose"]};
  const MORE={D:["safety","kitchen","order","team","biz","setup","family","ideas","glitches"],M:["safety","kitchen","order","team","cash","treats","ideas","glitches"],C:["safety","kitchen","order","team","treats","ideas","glitches"],K:["kitchen","log","accidents","todos","learn","today","plan","papers","treats","ideas","glitches"],T:["kitchen","log","accidents","todos","learn","today","plan","papers","treats","ideas","glitches"]};
  /* A director's Business page already has Insurance inside Documents, and HR for a manager is the HR page itself */
  const page=id=>Simple.find(id), inside=a=>IN[a].filter(id=>id==="hr"?D():!!page(id)&&!(a==="team"&&id==="learn"&&role()!=="C")).concat(a==="team"&&page("hrhome")?["hrhome"]:[]);
  const has=a=>a==="kitchen"||a==="setup"?!!page(a==="kitchen"?"kit":"setup"):!!IN[a]&&inside(a).length>0&&(!["hr","biz"].includes(a)||D())&&!["K","T"].includes(role());
  const kitchen=id=>Kit.has(id);
  /* Pages nobody put anywhere. A part of another page, such as Sub-recipes, is reached from that page. */
  function left(){ const on=new Set(["home","kit","area","setup","allergens"]), L=MORE[role()]||[]; L.forEach(id=>{ on.add(id); if(IN[id]&&has(id)) inside(id).forEach(x=>on.add(x)); }); IN.hr.forEach(x=>on.add(x)); if(D()) on.add("hrhome"); const tabs=new Set(Menu.build().groups.flatMap(g=>g.items.flatMap(i=>i.tabs.slice(1))));
    return Simple.pages().map(p=>p.tab).filter(id=>!on.has(id)&&!kitchen(id)&&!(page("recipes")&&["onmenu","subs","ingredients","tocheck"].includes(id))&&!tabs.has(id)&&Simple.under(id)===id&&!(id==="today"&&D())); }

  /* ---------- opening one, and the way back ----------
     from: the page of buttons somebody came through, so the way back says where it goes. It is forgotten as soon as they are on any other page. */
  let from=null;
  const key=()=>S.tab+"|"+(S.tab==="home"||S.tab==="area"||S.tab==="family"?S.cat||"":"")+(S.tab==="home"&&Simple.on()?"|"+Simple.where():""), here=()=>{ const a=S.cat; return {n:INFO[a][0],fn:()=>open(a)}; };
  function through(up,fn){ const mine=from={who:S.me&&S.me.id,up,was:key(),at:null}; fn(); if(from===mine&&!mine.at) from=null; }
  function open(a){ if(!a) return Simple.on()?Simple.more():go("home","area",""); if(a==="kitchen") return go("kitchen","kit"); if(a==="setup") return go("biz","setup"); if(a==="hr"&&page("hrhome")) return go("hr","hrhome"); go("home","area",a); }
  const homeOf=id=>{ const a=["safety","order","hr","team","biz"].find(a=>has(a)&&inside(a).includes(id)); return a?{n:INFO[a][0],fn:()=>open(a)}:(MORE[role()]||[]).includes(id)?{n:D()?"All pages":"More",fn:()=>open("")}:null; };
  const parent=()=>S.tab==="setup"?Sees.one()?{n:"Who sees what",fn:Sees.home}:S.cat?{n:"Settings",fn:()=>open("setup")}:{n:"All pages",fn:()=>open("")}:S.tab==="area"?!S.cat?null:S.cat==="hr"?{n:"Team",fn:()=>open("team")}:{n:D()?"All pages":"More",fn:()=>open("")}:null;
  /* The way back from a page inside one of these. On a laptop the side menu is the way back, except out of a page that isn't in the menu. */
  function back(){
    if(!live()||!S.me||S.gate||RecipePage.on()) return; if(from&&!from.at&&key()!==from.was) from.at=key(); const m=$("main"), old=m.querySelector(".backbtn"), came=from&&from.who===S.me.id&&from.at===key()?from.up:null, set=S.tab==="setup"&&!!S.cat;
    if(!came&&from&&from.at) from=null; if(S.tab==="home"&&!came||S.tab==="today"&&m.querySelector(".crumb")) return; if(S.tab==="papers"&&m.querySelector(".crumb")){ if(old) old.remove(); return; } /* an open document has its own way back, to the list */
    if(wide()&&!set&&S.tab!=="area"&&!came) return;
    const up=set||S.tab==="area"?parent():came||parent()||(old&&old.textContent==="‹ More"||!old?Kit.on()&&S.tab!=="kit"?null:S.tab==="kit"&&!Kit.phone()?{n:D()?"All pages":"More",fn:()=>open("")}:homeOf(S.tab):null);
    if(!up||(old&&!came&&old.textContent!=="‹ More")) return; if(old&&came&&!/^‹ (More|HR|Back to Menu)$/.test(old.textContent)) return;
    const b=el("button",{class:"btn quiet backbtn areaback",type:"button",text:"‹ "+up.n,onclick:up.fn}); if(old) old.replaceWith(b); else m.prepend(b);
  }

  /* ---------- drawing them ---------- */
  /* Directors' own pages, which the team's list of words doesn't have */
  const OWN={overview:["Overview","How the café is doing"],sales:["Sales","What we’ve sold"],costs:["Costs and profit","What goes out, what’s left"],pots:["Money pots","Share out the bank each Monday"],weekrep:["Week report","The week on one page"],tips:["Tips","Share them out"],social:["Social media","Plan our posts"],reviews:["Reviews","Google, TripAdvisor and our card"],treats:["Treat codes","Check a customer’s code"],insure:["Insurance","Certificates and when they run out"],people:["Staff profiles","Everyone’s details"],holiday:["Holiday","Who’s off, and days left"],hours:["Weekly hours and pay","Hours worked each week"],bills:["Invoices","Every bill, by supplier"],lists:["Edit the checklists","Change the daily jobs"]};
  const area=id=>({id,n:INFO[id][0],say:INFO[id][1](),g:INFO[id][2],tint:INFO[id][3],go:()=>open(id)});
  const one=id=>{ if(INFO[id]) return has(id)||(id==="hr"&&D())?area(id):null; const p=page(id); if(!p) return null; const n=id==="learn"&&D()?["Menu tests and lessons","Who’s passed what"]:id==="weekcount"?["Stock counts","The end of week count"]:id==="family"?["Home rota","Our week at home"]:id==="ideas"&&S.me.look?["Ideas","What the team has suggested"]:OWN[id]||Simple.about(p); return {id,n:n[0],say:n[1],g:id,badge:id==="reviews"?Reviews.waiting().length:0,go:()=>Menu.open(id)}; };
  const squares=(L,up,opt)=>Kit.squares(L.map(x=>typeof x==="string"?one(x):x).filter(Boolean).map(x=>Object.assign({},x,{go:()=>through(up,x.go)})),opt);
  function more(){ const L=(MORE[role()]||[]).filter(id=>id!=="kitchen"||!Kit.phone()||D()), al=!D()&&lvl()>=1?alerts():[];
    return [el("h2",{text:D()?"All pages":"More"}),squares(L.concat(left(),al.length?[{id:"reminders",n:"Reminders",say:al.length+(al.length===1?" thing":" things")+" coming up or overdue",g:"bell",go:()=>open("reminders")}]:[]),{n:D()?"All pages":"More",fn:()=>open("")})]; }
  function view(){ const a=S.cat; if(a==="reminders"&&!D()&&lvl()>=1&&alerts().length) return [el("h2",{text:"Reminders"}),alertRows(alerts())]; if(!a||!IN[a]||!has(a)) return more(); return [el("h2",{text:INFO[a][0]}),squares(inside(a),here(),{wide:a!=="hr"&&!!page(IN[a][0])})]; }

  /* ---------- HR for a manager: the same buttons, each saying what needs doing ----------
     said: {page id: what it says now}. due: what is overdue, which has a button of its own while there is any. */
  function hr(said,due){
    if(S.cat==="due"&&due.length) return [el("button",{class:"btn quiet backbtn",type:"button",text:"‹ HR",onclick:()=>go("hr","hrhome")}),el("h2",{text:"Overdue"}),el("section",{class:"card"},due)];
    const up={n:"HR",fn:()=>go("hr","hrhome")}, L=inside("hr").map(one).map(x=>said[x.id]?Object.assign(x,{say:said[x.id]}):x); if(due.length) L.unshift({id:"due",n:"Overdue",say:"Needs doing now",g:"log",badge:due.length,go:()=>go("hr","hrhome","due")});
    return [el("h2",{text:"HR"}),squares(L,up)];
  }

  /* ---------- Settings: each heading on the old long page is a button that opens just that part ---------- */
  const SET={"Email alerts":["Email alerts","Who gets them, and opening days","board"],"Who sees money":["Who sees money","Costs, prices and who can change them","cash"],"Who can change ingredient prices":"Who sees money","Targets":["Targets","Profit, wages and wastage","sales"],"Fridges, freezers and hot holding":["Fridges and freezers","Add one or take one away","cold"],"PINs":["PINs","Everyone’s sign-in","lock"],"Who signs off allergen changes":["Allergen sign-offs","Who checks and signs","alg-signoffs"],"For the whole café":["Switches for the whole café","Noticeboard, Tuesday report, to-do list","setup"],"Café code":["Café code","For a new phone or tablet","lock"],"Backups":["Backups","Keep a copy of everything","files"]};
  const ORDER=["Who sees what","Email alerts","Who sees money","Targets","Fridges and freezers","PINs","Edit the checklists","Allergen sign-offs","Switches for the whole café","Café code","Backups","Fixed buttons"];
  const slug=n=>n.toLowerCase().replace(/[^a-z]+/g,"-");
  function setup(nodes){
    const parts=new Map(); let cur=null; nodes.flat(3).filter(Boolean).forEach(n=>{ if(n.tagName==="H2"){ const t=n.textContent, a=typeof SET[t]==="string"?SET[SET[t]]:SET[t]||[t,"",""]; cur=t==="Checklists"?[]:parts.get(a[0])&&parts.get(a[0]).nodes; if(!cur){ cur=[]; parts.set(a[0],{a,nodes:cur}); } } if(cur) cur.push(n); });
    const open1=[...parts].find(([n])=>slug(n)===S.cat); if(open1) return [...open1[1].nodes]; if(S.cat==="fixed-buttons"&&Lists.may()) return Dash.locks();
    const L=[...parts].map(([n,p])=>({id:"s-"+slug(n),n,say:p.a[1],g:p.a[2],go:()=>go("biz","setup",slug(n))})); if(Sees.may()) L.push({id:"s-sees",n:"Who sees what",say:"What each person can open",g:"people",go:Sees.home}); if(Lists.may()) L.push(one("lists"),{id:"s-fixed",n:"Fixed buttons",say:"What nobody can take off",g:"lock",go:()=>go("biz","setup","fixed-buttons")});
    const at=x=>{ const i=ORDER.indexOf(x.n); return i<0?99:i; }; return [el("h2",{text:"Settings"}),squares(L.filter(Boolean).sort((a,b)=>at(a)-at(b)),{n:"Settings",fn:()=>open("setup")})];
  }
  return {live,wide,view,more,back,open,hr,setup,one,has,inside,left,through};
})();
