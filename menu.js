"use strict";
/* ---- The menu ----
   Where every page sits for every role: a full side menu on a laptop, icons on an iPad held upright, and a bar along the bottom of a phone.
   It only decides where a page is listed. Who may open it is still decided by mayOpen() and by the server, and a page that isn't in HQ yet is left out until it is.
   To add a page: add it to NAV in app.js. It then shows for directors at the end of the heading in HOLDS for its NAV group, and under More for everyone else. To put it somewhere better, add its id to BOSS, and to the roles in STAFF that use it most. */
const Menu=(()=>{
  /* Directors: [key, heading, pages]. A page written as a list has the others as buttons along its top. */
  const BOSS=[["top","",["home","checks","weekdone","todos","family"]],
    ["safety","Food safety",["allergens",["today"],"calendar","log","accidents","plan","papers","gear","lists","records","files"]],
    ["kitchen","Kitchen",[["prep","tuesday"],["recipes","onmenu","subs","ingredients","tocheck"],"calc","waste"]],
    ["stock","Ordering",["night","sunday",["count","weekcount","orders"],"suppliers",["bills","prices"]]],
    ["team","Team",[["rota","hours","roles"],"holiday","leave","times","people",["hrhome","training","learn","starters","absence","sheets","hrdocs"],"board","requests"]],
    ["biz","Business",[["overview","weekrep"],"sales","costs","pots","menugp","cash","tips","social","reviews"]],
    ["end","",["ideas","glitches","setup"]]];
  const HOLDS={home:"team",kitchen:"safety",stock:"stock",menu:"kitchen",team:"team",hr:"team",biz:"biz"};
  /* Everyone else: a short list of what they use most. The rest is under More. */
  const STAFF={
    T:[["top","",["home","checks"]],["safety","Food safety",["allergens","log","accidents"]],["team","Team",["board","learn","todos"]],["end","",["ideas","more"]]],
    K:[["top","",["home","checks"]],["safety","Food safety",["allergens","log","accidents"]],["kitchen","Kitchen",["prep","waste"]],["team","Team",["board","learn","todos"]],["end","",["ideas","more"]]],
    C:[["top","",["home","checks"]],["safety","Food safety",["allergens","calendar","log","accidents","records"]],["kitchen","Kitchen",[["prep","tuesday"],"recipes","waste"]],["team","Team",["board","learn","todos","requests"]],["end","",["ideas","more"]]],
    M:[["top","",["home","checks","weekdone"]],["safety","Food safety",["allergens","calendar","log","accidents","records"]],["kitchen","Kitchen",["recipes","waste","weekcount","cash"]],["team","Team",["rota","hrhome","board","todos","requests"]],["end","",["ideas","more"]]],
    "-":[["top","",["home","allergens"]]]};
  /* What fits along the bottom of a phone, in the menu's own order. “kit” is the Kitchen page in kit.js, which holds the kitchen's pages. Only a phone's bar has it: wider screens list those pages themselves. */
  const PHONE={D:["home","checks","kit","todos","more"],T:["home","checks","kit","more"],K:["home","checks","kit","more"],C:["home","checks","kit","more"],M:["home","checks","kit","hrhome","more"],"-":["home","allergens"]};
  /* The menu's own words, where the page's title is too long or means something else on its own */
  const NAME={sunday:"Orders",home:"Dashboard",checks:"Checks and temps",more:"More",today:"This week’s checks",weekdone:"Finish the week",recipes:"Menu",count:"Stock",weekcount:"Stock counts",hrhome:"HR",records:"EHO inspection",bills:"Invoices",overview:"Overview",people:"Staff profiles",setup:"Settings",ideas:"Suggest",glitches:"Glitches"};

  const TOP={recipes:"Recipes",count:"Stock count",hrhome:"HR",rota:"Rota"};

  const pages=()=>{ const m={}; NAV.forEach(g=>g[2].filter(mayOpen).forEach(t=>{ m[t[0]]={id:t[0],group:g[0],title:t[1]}; })); if(S.me&&S.me.look) delete m.ideas; return m; };
  const list=x=>Array.isArray(x)?x:[x], plain=()=>Simple.on(), at=()=>Simple.where(), wide=()=>matchMedia("(min-width:68.75rem)").matches;
  const nameOf=(id,P)=>id==="learn"&&!sees("learn")?"Your training":id==="board"&&!partOn("board")?"Urgent notice":id==="recipes"&&!plain()?"Menu and recipes":NAME[id]||(P[id]?P[id].title:id);
  function open(id,P){
    if(id==="home") return S.me?plain()?Simple.home():go("home","home"):go("kitchen","today");
    if(id==="checks") return plain()?Simple.checks():openDay(today());
    if(id==="more") return plain()?Simple.more():Areas.live()?Areas.open(""):sheet();
    return plain()?Simple.open(id):go((P[id]||{group:NAV.find(g=>g[2].some(t=>t[0]===id))[0]}).group,id); /* a page left out of the menu, such as Ideas for someone who can only look, still opens from its button */
  }
  /* The menu for whoever is signed in, with only the pages they have: [{key, name, items:[{id, name, tabs}]}] */
  function build(){
    const P=pages(), simple=plain(), seen=new Set(["home","kit","area"]), here=id=>id==="home"||(id==="checks"&&!!S.me)||(id==="more"&&simple&&!!S.me)||!!P[id];
    const L=(simple?STAFF[role()]:BOSS).map(([key,name,items])=>({key,name,items:items.map(x=>[list(x)[0],list(x).filter(here)]).filter(x=>x[1].length).map(([lead,x])=>{ x.forEach(id=>seen.add(id)); return {id:x[0],icon:lead,name:nameOf(x.length>1?lead:x[0],P),tabs:x}; }) /* a line keeps its name and icon when its first page is one this person hasn't got */}));
    if(!simple){ if(P.calendar&&P.today){ const s=L.find(g=>g.key==="safety"), a=s.items.find(i=>i.id==="calendar"), b=s.items.findIndex(i=>i.id==="today"); s.items.splice(b,1); a.tabs=["calendar","today"]; } /* the calendar is the way in to the weeks */
      Object.keys(P).filter(id=>!seen.has(id)).forEach(id=>L.find(g=>g.key===HOLDS[P[id].group]||g.key==="end").items.push({id,icon:id,name:nameOf(id,P),tabs:[id]})); }
    return {P,groups:L.filter(g=>g.items.length)};
  }
  /* Which line of the menu the page on screen belongs to */
  function current(M){
    if(Kit.on()) return "kit"; if(!plain()&&S.tab==="area") return "more";
    if(plain()){ const w=at(); if(w) return w; const t=Simple.under(S.tab), ids=M.groups.flatMap(g=>g.items.map(i=>i.id)); return ids.includes(t)?t:"more"; }
    if(S.tab==="today"&&S.me&&S.ck.page!=="week"&&S.ck.page!=="review"&&(!S.ck.day||S.ck.day===today())) return "checks";
    if(S.tab==="today"&&!S.me) return "home";
    const it=M.groups.flatMap(g=>g.items).find(i=>i.tabs.includes(S.tab)); return it?it.id:"";
  }

  /* ---------- folding ----------
     Every heading starts open, so every line is one press. Directors can fold one away, and HQ remembers that for each person on each device. The part you're in is always open when you arrive. */
  const store=()=>{ try{ return JSON.parse(Dev.getItem("tbn-menu")||"{}")||{}; }catch(e){ return {}; } };
  let into="", shut="";
  const mine=()=>store()[S.me?S.me.id:"-"]||{}, isOpen=(g,cur)=>plain()||!g.name||(g.key===cur?shut!==g.key:mine()[g.key]!==false);
  function fold(g,cur){ const now=!isOpen(g,cur), all=store(), id=S.me?S.me.id:"-"; all[id]=Object.assign({},all[id],{[g.key]:now}); try{ Dev.setItem("tbn-menu",JSON.stringify(all)); }catch(e){} shut=!now&&g.key===cur?g.key:""; draw(); const b=$("tabs").querySelector('.navh[data-k="'+g.key+'"]'); if(b) b.focus(); }

  /* ---------- drawing it ---------- */
  function draw(){
    const M=build(), cur=current(M), inG=M.groups.find(g=>g.items.some(i=>i.id===cur)), curG=S.tab==="area"?{safety:"safety",order:"stock",team:"team",hr:"team",biz:"biz"}[S.cat]||"":S.tab==="kit"?"kitchen":inG?inG.key:"", bar=PHONE[plain()||!S.me?role():"D"], nav=$("tabs"), y=nav.scrollTop;
    if(curG!==into){ into=curG; shut=""; }
    document.body.dataset.simple=plain()?S.me?"on":"door":""; document.body.dataset.menu=plain()?"staff":"boss";
    const item=i=>el("div",{class:"navg"+(bar.includes(i.id)?" inbar":"")+(i.id===cur?" on":"")},el("button",{type:"button","data-p":i.id,"data-g":i.icon,"aria-current":i.id===cur?"page":null,"aria-label":i.id==="checks"?"Checks and temps":null,onclick:()=>open(i.id,M.P)},el("span",{class:"ic","aria-hidden":"true"}),i.id==="checks"?el("span",null,"Checks",el("span",{class:"rest",text:" and temps"})):i.name));
    const kit=()=>el("div",{class:"navg inbar onphone"+(cur==="kit"?" on":"")},el("button",{type:"button","data-p":"kit","data-g":"kit","aria-current":cur==="kit"?"page":null,onclick:()=>go("kitchen","kit")},el("span",{class:"ic","aria-hidden":"true"}),"Kitchen"));
    const group=g=>{ if(!g.name) return el("div",{class:"navs n-"+g.key},g.items.flatMap(i=>i.id==="checks"&&bar.includes("kit")?[item(i),kit()]:[item(i)])); const o=isOpen(g,curG), id="nav-"+g.key;
      return el("div",{class:"navs"+(o?"":" shut")+(g.key===curG?" in":"")},plain()?el("p",{class:"navh",id:id+"-h",text:g.name}):[el("button",{class:"navh",type:"button","data-k":g.key,"aria-expanded":String(o),"aria-controls":id,onclick:()=>fold(g,curG)},g.name),
          el("div",{class:"navg rail"+(g.key===curG?" on":"")},el("button",{type:"button","data-g":"g-"+g.key,"aria-haspopup":Areas.live()?null:"dialog","aria-current":g.key===curG?"true":null,onclick:()=>Areas.live()?Areas.open({safety:"safety",kitchen:"kitchen",stock:"order",team:"team",biz:"biz"}[g.key]):sheet(g.key)},el("span",{class:"ic","aria-hidden":"true"}),g.name))],
        el("div",{class:"navl",id,role:"group","aria-label":g.name},g.items.map(item))); };
    const known=bar.includes(cur), more=!plain()&&S.me&&el("div",{class:"navg inbar onphone"+(known?"":" on")},el("button",{type:"button","data-g":"more","aria-haspopup":Areas.live()?null:"dialog","aria-current":known?null:"true",onclick:()=>Areas.live()?Areas.open(""):sheet()},el("span",{class:"ic","aria-hidden":"true"}),"All pages"));
    nav.classList.toggle("known",known); nav.replaceChildren(...M.groups.map(group),...(more?[more]:[])); nav.scrollTop=y;
    const on=nav.querySelector(".navl [aria-current],.navs>.navg [aria-current]"); if(on&&cur!==seen&&wide()){ const r=on.getBoundingClientRect(), n=nav.getBoundingClientRect(); if(r.bottom>n.bottom-8||r.top<n.top) on.scrollIntoView({block:"nearest"}); } seen=cur;
    const it=!plain()&&cur!=="checks"&&M.groups.flatMap(g=>g.items).find(i=>i.id===cur||cur==="kit"&&S.tab!=="kit"&&i.tabs.includes(S.tab)); /* on a phone the Kitchen button stands for these, and this row is the way to On the menu, Sub-recipes and the rest */
    $("sub").replaceChildren(...(it&&it.tabs.length>1?it.tabs.map(id=>el("button",{type:"button","data-p":id,"aria-current":id===S.tab?"page":null,text:M.P[id].title,onclick:()=>go(M.P[id].group,id)})):[]));
  }
  let seen="";
  /* Every page in one place, for a phone, or one heading's pages for an iPad held upright */
  function sheet(key){
    const done=()=>{ closeDlg(); $("dlg").replaceChildren(); }; /* nothing of one person's list is left behind for the next */
    const M=build(), cur=current(M), G=M.groups.filter(g=>key?g.key===key:true);
    /* the pages that are buttons along the top of another page are listed here on their own, so nothing is more than two taps away */
    const b=([id,name,icon])=>el("button",{class:"pg",type:"button","data-g":icon,"data-p":id,"aria-current":id===(cur==="checks"?cur:S.tab)?"page":null,onclick:()=>{ done(); open(id,M.P); }},el("span",{class:"ic","aria-hidden":"true"}),el("span",{text:name})), flat=g=>g.items.flatMap(i=>i.tabs.map((id,n)=>[id,n?nameOf(id,M.P):i.tabs.length>1&&TOP[id]||(n||i.tabs.length<2?i.name:M.P[id].title),i.icon]));
    openDlg(key?G[0].name:"All pages",[el("div",{class:"pgs"},G.map(g=>el("section",{"aria-label":g.name||null},!key&&g.name&&el("h3",{text:g.name}),el("div",{class:"pgl"},flat(g).map(b)))))],[btnTo("Close",done)]);
  }
  /* For the More page: what the side menu lists that a phone's bar has no room for, and everything the side menu lists */
  const listed=()=>build().groups.flatMap(g=>g.items.map(i=>i.id)), offBar=()=>{ const bar=PHONE[role()]; return build().groups.map(g=>[g.name||"HQ",g.items.map(i=>i.id).filter(id=>!bar.includes(id)&&id!=="more"&&!Kit.has(id))]).filter(g=>g[1].length); };
  return {draw,build,sheet,open:id=>open(id,pages()),listed,offBar,nameOf:id=>nameOf(id,pages())};
})();
