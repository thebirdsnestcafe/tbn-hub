"use strict";
/* ---- The dashboard, as big buttons ----
   Every button opens one thing. Each person can move their own, take some off and add others, and their choice follows them to any device (dashSet in src/dash.js).
   A button never opens anything new: one for a page the person can't open is left out, and mayOpen() and the server still decide.
   The owner chooses which buttons are fixed (keepSet). A fixed one is on the dashboard of everyone who can open it. It can be moved but not taken off.
   Warnings that can't wait still come first: no connection, urgent and unread notices, anything running late, and a delivery check left half done. */
const Dash=(()=>{
  const on=()=>Areas.live()&&window.TBN_HOME!=="old"&&!!S.me&&!S.gate&&!(typeof Fam!=="undefined"&&Fam.first()); /* someone whose home rota comes first keeps the dashboard they have */
  const KEEP0={next:true,d_checks:true,allergens:true,d_sort:true}, fixed=id=>{ const k=(S.settings.keep||{})[id]; return typeof k==="boolean"?k:!!KEEP0[id]; };
  const USUAL={D:["d_checks","d_you","d_sort","allergens","todos","d_sales","d_in","d_week","d_mail","d_new","family"],
    M:["d_checks","todos","delivery","sunday","cash","d_sort","problem","accidents","allergens","rota","waste","weekcount","weekdone"],
    C:["d_checks","d_sort","allergens","prep","todos","records","log"],K:["d_checks","allergens","prep","delivery","problem","accidents","todos"],T:["d_checks","allergens","delivery","problem","accidents","todos"]};
  const many=(n,a,b)=>n+" "+(n===1?a:b), dir=()=>lvl()>=2, home=()=>{ if(Simple.on()) Simple.home(); else go("home","home"); }, sect=id=>()=>go("home","home",id);

  /* ---------- what each of the dashboard's own buttons says and opens ---------- */
  const unclosed=()=>lvl()>=1?daysBetween(dayKey(daysAgo(7)),dayKey(daysAgo(1))).filter(d=>!dayClosed(d)):[];
  const asks=()=>openReqs().length+askedLeave().length+(Tweak.mayAnswer()?Tweak.waiting().length:0)+Ideas.waiting().length+Glitch.waiting().length+Waits.waiting().filter(x=>!Waits.asks()||x.byId===S.me.id).length;
  const wsign=()=>WeekSign.late()?1:0, mine=()=>todos().filter(t=>mineToo(t)&&!Stand.is(t)&&!t.done&&t.due&&t.due<=today()).length, mails=()=>{ const L=(S.mails||{}).list, d=L&&L.done||{}; return L?(L.items||[]).filter(i=>i.need&&!(Object.hasOwn(d,i.id)&&!(i.last>d[i.id]))).length:0; };
  const late=()=>alerts().filter(a=>a[0]==="fail").length, you=()=>dir()?asks()+unclosed().length+wsign()+late():Simple.also().length+wsign();
  const B={
    d_checks:{n:"Today’s checks",g:"checks",say:()=>{ const k=today(), c=Same.card(k); return dayClosed(k)?"Today is closed":c.n?c.n+" of "+c.all+" done":"Nothing done yet"; },go:()=>dir()?go("home","home","d_checks"):Simple.checks()},
    d_you:{n:"Needs you",g:"bell",can:()=>dir()||you()>0,say:()=>you()?dir()?[asks()&&many(asks(),"answer","answers")+" to give",unclosed().length&&many(unclosed().length,"day","days")+" not closed",wsign()&&"last week to sign off",late()&&many(late(),"reminder","reminders")+" overdue"].filter(Boolean).join(", "):many(you(),"thing","things")+" waiting for you":"Nothing is waiting",badge:you},
    d_sort:{n:"Problems to fix",g:"log",can:()=>lvl()>=1,say:()=>openActions().length?openActions().length+" reported, not fixed yet":"Nothing to fix",badge:()=>openActions().length},
    d_sales:{n:"Sales and costs",g:"sales",can:dir,say:()=>figs()?"This week against last":"Hidden until you put your PIN in"},
    d_in:{n:"Who’s in today",g:"g-team",can:dir,say:()=>{ const n=rotaFor(new Date()).length; return n?many(n,"person","people")+" on":"Nobody on the rota"; }},
    d_week:{n:"The week ahead",g:"calendar",can:dir,say:()=>"Jobs and who’s on, day by day"},
    d_mail:{n:"Emails",g:"requests",can:()=>!!S.me.hols&&!!(S.mails||{}).list,say:()=>mails()?mails()+" to look at":"Nothing needs you",badge:mails},
    d_new:{n:"What’s changed",g:"lists",can:dir,say:()=>"What the team changed"},
    delivery:{n:"A delivery has come",g:"suppliers",can:()=>!S.me.look,say:()=>"Check it in",go:()=>deliveryDlg()},
    problem:{n:"Report a café problem",g:"log",can:()=>!S.me.look,say:()=>"Something broken or not right",go:()=>problemDlg()}};
  const SAY={reviews:()=>Reviews.waiting().length?many(Reviews.waiting().length,"review","reviews")+" to answer":"All answered",todos:()=>mine()?many(mine(),"job","jobs")+" for today":"No jobs for today"}, BADGE={todos:mine,reviews:()=>Reviews.waiting().length};
  function item(id){
    const b=B[id]; if(b) return b.can&&!b.can()?null:{id,n:b.n,g:b.g,say:b.say(),badge:b.badge?b.badge():0,go:b.go||sect(id)};
    const x=Simple.find(id)&&!["home","today","kit","area","setup"].includes(id)?Areas.one(id):null; return x&&Object.assign(x,{say:SAY[id]?SAY[id]():x.say,badge:BADGE[id]?BADGE[id]():0});
  }

  /* ---------- whose buttons, in what order ---------- */
  let local=null, moving=false, timer=null; /* local: changes still saving, {who,ids} */
  const saved=()=>local&&local.who===S.me.id?local.ids:S.me.dash||null;
  const every=()=>{ const L=[...(USUAL[role()]||[]),...Object.keys(B),...Simple.pages().map(p=>p.tab)]; return [...new Set(L)].filter(id=>id!=="d_you"||dir()).filter(id=>item(id)&&(Simple.under(id)===id||Simple.on()===false)); };
  /* Their own list, without anything they can't open now, and with every fixed button. A fixed one they don't have yet goes at the end. */
  function ids(){ const L=(saved()||USUAL[role()]||[]).filter(id=>id!=="next_off"), add=every().filter(id=>fixed(id)&&!L.includes(id)); return [...new Set(L.concat(add))].filter(id=>item(id)&&!(id==="d_you"&&!dir())); }
  const showNext=()=>fixed("next")||!(saved()||[]).includes("next_off");
  function put(L,next){ const keepOff=next==null?!showNext():!next; local={who:S.me.id,ids:L&&L.filter(x=>x!=="next_off").concat(keepOff?["next_off"]:[])}; clearTimeout(timer); timer=setTimeout(send,900); }
  async function send(){
    clearTimeout(timer); timer=null; const mark=local; if(!mark||!S.me||S.me.id!==mark.who) return; if(S.view){ local=null; toast("You’re only looking, so their buttons stay as they are."); render(); return; }
    const r=(await Hub.save([{op:"dashSet",ids:mark.ids}]))[0]; if(local!==mark) return; if(S.me&&S.me.id===mark.who){ if(r&&r.ok&&!S.practice){ S.me.dash=mark.ids; local=null; } else if(!(r&&r.ok)){ local=null; toast(r&&r.message||"That didn’t save. Try again."); render(); } }
  }
  addEventListener("pagehide",()=>{ if(timer) send(); });

  /* ---------- the page ---------- */
  function greet(){ const h=new Date().getHours(), shift=rotaFor(new Date()).find(x=>x.m.id===S.me.id);
    return el("div",{class:"hello dhello"},el("div",{class:"hi",text:(h<12?"Good morning, ":h<17?"Good afternoon, ":"Good evening, ")+S.me.name.split(" ")[0]}),el("div",{class:"muted",text:shift?"You’re on "+shift.s.s+" to "+shift.s.e+".":longDate(today())}),Quote.home(),Quote.daily()); }
  /* The one thing to do next. A director's answers come first, because somebody is waiting for them. */
  function next(){
    if(dir()){ const a=asks(), u=unclosed().length, k=today(); if(a) return {title:"Answer "+many(a,"request","requests"),sub:u?"Then there’s "+many(u,"day","days")+" to close":"Someone is waiting for you",go:()=>Areas.through(up,sect("d_you"))};
      if(u) return {title:"Close "+(u===1?keyDate(unclosed()[0]).toLocaleDateString("en-GB",{weekday:"long"}):many(u,"day","days")),sub:"From the last week",go:()=>Areas.through(up,sect("d_you"))};
      if(dayClosed(k)) return {done:true,title:"Today is closed",sub:"Closed by "+dayClosed(k).by+". Thank you."}; const st=!S.me.look&&Start.press(k); if(st) return {title:st.text,sub:"Opening checks, before the first customer",go:st.go}; }
    return Simple.now(); }
  const up={n:"Dashboard",fn:home};
  function nextBox(){ const n=next(), inside=[el("span",{class:"grow"},!n.done&&el("span",{class:"small",text:"Do this next"}),el("b",{text:n.title}),n.sub&&el("span",{class:"small",text:n.sub})),n.art&&Art.img(n.art),!n.done&&el("span",{class:"chev","aria-hidden":"true",text:"›"})];
    return n.done?el("div",{class:"dnext done"},inside):el("button",{class:"dnext",type:"button",onclick:n.go},inside); }
  const first=()=>[Cal.late(),Fridges.hint(),SignOff.half(),...More.unread(),Urgent.card()].filter(Boolean);
  function page(){
    if(S.cat&&S.cat!=="d_checks"||S.cat&&dir()) { const s=section1(S.cat); if(s) return s; }
    const L=ids(), edit=moving===S.me.id; if(!edit) moving=false; const extra=!dir()&&you()>0&&!edit?[item("d_you")]:[], all=extra.concat(L.map(item)).map(x=>Object.assign({},x,{go:(g=>()=>Areas.through(up,g))(x.go)}));
    const clock=CLOCK&&btnTo(clockedIn(S.me.id)?"Clock out":"Clock in",clockToggle);
    /* the button for jobs that stay until they are done (standing.js) */
    const jobs=dir()&&!edit?Stand.card():null;
    return [greet(),jobs,...first(),!edit&&typeof Teas!=="undefined"?Teas.nudge():null,showNext()?nextBox():null,!dir()&&!edit&&Simple.on()?Simple.pointer("now"):null,clock&&el("div",{class:"bar"},clock),edit?editor(L):hold(Kit.squares(all)),!edit&&!S.view&&el("button",{class:"btn ghost dchange lookok",type:"button",text:"Change my buttons",onclick:()=>start()})].filter(Boolean);
  }
  /* What is inside each of the dashboard's own buttons: what the dashboard used to show all at once */
  function section1(id){
    const b=B[id]; if(!b||b.can&&!b.can()) return null; const head=[el("button",{class:"btn quiet backbtn",type:"button",text:"‹ Dashboard",onclick:home}),el("h2",{text:b.n})], k=today();
    const IN={d_checks:()=>{ const x=Same.card(k), st=!dayClosed(k)&&!Look.on()&&Start.press(k); return [Day.bar(),st&&el("div",{class:"bar"},btnTo(st.text,st.go,true)),x.box,btnTo("Open the day’s checks",()=>openDay(k))]; },
      d_you:()=>dir()?[WeekSign.card(),unclosed().length>0&&el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:"Days not closed"}),el("span",{class:"count",text:String(unclosed().length)})),unclosed().map(d=>ckRow(dotOf(false,true),longDate(d),"Look it over, then close it",()=>openDay(d)))),Waits.card(),requestCard(),mondayCard(),el("h3",{text:"Reminders"}),alertRows(alerts())]:[WeekSign.card(),Simple.also().length>0&&el("div",{class:"sheet"},Simple.also().map(([c,t,fn])=>el("button",{class:"row",type:"button",onclick:fn},el("span",{class:"cdot "+c,"aria-hidden":"true"}),el("span",{class:"grow label",text:t}),el("span",{class:"chev","aria-hidden":"true",text:"›"}))))],
      d_sort:()=>[openActions().length?el("section",{class:"card"},actionRows()):el("div",{class:"sheet"},Art.row("art-ok","Nothing to fix.")),!S.me.look&&el("div",{class:"bar"},btnTo("Report a café problem",problemDlg))],
      d_sales:()=>[salesCard(),Day.sellers(),Week.card(),costCard()],d_in:()=>[homeOn(),StaffOn.card()],d_week:()=>[weekAhead()],d_mail:()=>[Mails.card()],d_new:()=>[Changes.card()]};
    return IN[id]?head.concat(IN[id]()).filter(Boolean):null;
  }

  /* ---------- changing them ----------
     Hold any button for half a second, or press Change my buttons. Then drag, or use the arrows, which also work from a keyboard. */
  let dragging=null, eat=null;
  const busy=()=>!!dragging;
  function start(){ moving=S.me.id; render(); const d=document.querySelector(".dtop .btn"); if(d) d.focus({preventScroll:true}); }
  function stop(){ moving=false; if(timer) send(); render(); }
  function hold(g){
    if(!g||S.view) return g; let t=null, at=null; const off=()=>clearTimeout(t);
    g.classList.add("dgrid"); g.addEventListener("pointerdown",e=>{ off(); if(e.button||!e.target.closest(".mfbig")) return; at=[e.clientX,e.clientY]; t=setTimeout(()=>{ swallow(); start(); },550); });
    g.addEventListener("pointermove",e=>{ if(at&&Math.hypot(e.clientX-at[0],e.clientY-at[1])>10) off(); }); ["pointerup","pointercancel","pointerleave"].forEach(x=>g.addEventListener(x,off)); g.addEventListener("contextmenu",e=>{ if(e.target.closest(".mfbig")) e.preventDefault(); });
    return g;
  }
  /* The finger that was holding lifts over a button that has just appeared. That one tap mustn't count. */
  function swallow(){ if(eat) eat(); const c=e=>{ e.stopPropagation(); e.preventDefault(); off(); }, off=()=>{ removeEventListener("click",c,true); removeEventListener("pointerdown",off,true); eat=null; }; addEventListener("click",c,true); addEventListener("pointerdown",off,true); eat=off; }
  function editor(L){
    const T=Kit.tints(L.map(item)), pool=every().filter(id=>!L.includes(id)), again=(M,k,n)=>{ put(M,n); render(); const b=k&&document.querySelector("#main "+k); if(b&&!b.disabled) b.focus({preventScroll:true}); };
    const shift=(id,by)=>{ const M=ids(), i=M.indexOf(id), j=i+by; if(j<0||j>=M.length) return; M.splice(j,0,M.splice(i,1)[0]); again(M,'[data-mv="'+id+(by<0?"<":">")+'"]'); };
    const g=el("div",{class:"mftwo kgrid dedit"},L.map((id,i)=>{ const x=item(id), a=(t,w,by,off)=>el("button",{class:"btn darrow",type:"button","data-mv":id+(by<0?"<":">"),"aria-label":"Move "+x.n+" "+w,text:t,disabled:off,onclick:()=>shift(id,by)});
      return el("div",{class:"mfbig "+T[i],"data-id":id},el("div",{class:"dface"},el("span",{class:"mfic","aria-hidden":"true"},el("span",{class:"ic","data-g":x.g||"none"})),fixed(id)?el("span",{class:"dfix",text:"Always here"}):el("button",{class:"doff",type:"button","aria-label":"Take off "+x.n,text:"×",onclick:()=>again(ids().filter(y=>y!==id),".dtop .btn")})),el("b",{text:x.n}),el("div",{class:"darrows"},a("‹","earlier",-1,i===0),a("›","later",1,i===L.length-1))); }));
    drag(g); const add=(id,n,fn)=>el("button",{class:"dadd",type:"button","data-add":id,"aria-label":"Add "+n,onclick:fn},el("span",{class:"dplus","aria-hidden":"true",text:"+"}),el("span",{text:n}));
    return el("div",{class:"dbox lookok"},el("div",{class:"dtop"},el("b",{text:"Drag to move, or tap the cross to take one off"}),btnTo("Done",stop,true)),
      !fixed("next")&&(showNext()?btnTo("Take off Do this next",()=>again(ids(),".dtop .btn",false)):null),g,
      (pool.length>0||!showNext())&&el("h3",{text:"Add a button"}),el("div",{class:"daddg"},!showNext()&&add("next","Do this next",()=>again(ids(),".dtop .btn",true)),pool.map(id=>add(id,item(id).n,()=>again(ids().concat(id),'[data-mv="'+id+'<"]')))),
      btnTo("Put it back to normal",()=>{ local={who:S.me.id,ids:null}; clearTimeout(timer); timer=setTimeout(send,900); render(); }));
  }
  function drag(g){
    let n=null, y=0, x=0, roll=null; const kids=()=>[...g.children];
    const over=()=>{ const t=kids().find(k=>{ const r=k.getBoundingClientRect(); return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom; }); if(!t||t===n) return; const a=kids(), i=a.indexOf(n), j=a.indexOf(t); i<j?t.after(n):t.before(n); };
    const end=()=>{ if(!n) return; clearInterval(roll); n.classList.remove("held"); n=null; dragging=null; const M=kids().map(k=>k.dataset.id); if(M.join()!==ids().join()) put(M); render(); };
    g.addEventListener("pointerdown",e=>{ if(e.button||e.target.closest("button")) return; const t=e.target.closest("[data-id]"); if(!t) return; e.preventDefault(); n=t; dragging=t; x=e.clientX; y=e.clientY; t.classList.add("held"); try{ g.setPointerCapture(e.pointerId); }catch(_){}
      roll=setInterval(()=>{ if(!g.isConnected) return end(); const low=innerHeight-90, d=y>low-40?12:y<130?-12:0; if(d){ scrollBy(0,d); over(); } },30); });
    g.addEventListener("pointermove",e=>{ if(!n) return; x=e.clientX; y=e.clientY; over(); }); ["pointerup","pointercancel"].forEach(k=>g.addEventListener(k,end));
  }
  function drawn(){ if(moving&&(!S.me||moving!==S.me.id||S.tab!=="home"||S.cat||Simple.on()&&Simple.where()!=="home")){ moving=false; if(timer) send(); } if(moving){ const d=document.querySelector(".dtop"), t=document.querySelector(".top"); if(d&&t) d.style.setProperty("--headh",t.offsetHeight+"px"); } }

  /* ---------- Settings, Fixed buttons: only the owner ---------- */
  function locks(){
    const all=["next","d_checks","allergens","d_sort",...new Set(Object.values(USUAL).flat())].filter((x,i,L)=>L.indexOf(x)===i), name=id=>id==="next"?"Do this next":B[id]?B[id].n:(Areas.one(id)||{}).n;
    const row=id=>{ const n=name(id), now=fixed(id); return n&&el("div",{class:"row"},el("span",{class:"grow"},el("span",{class:"label",text:n}),el("span",{class:"small muted",style:"display:block",text:now?"Fixed":"Not fixed"})),el("label",{class:"sw"},el("input",{type:"checkbox",role:"switch",checked:now,"aria-label":n+" is fixed",onchange:async e=>{ const v=e.target.checked; if(await save([{op:"keepSet",id,on:v}])) toast(n+(v?" is fixed":" can be taken off")); else render(); }}),el("span"))); };
    return [el("h2",{text:"Fixed buttons"}),el("p",{class:"muted",text:"Switch a button on and it stays on the dashboard of everyone who’s allowed to open it. They can still move it. Switch it off and they can choose. Only you can change these."}),el("div",{class:"sheet"},all.map(row).filter(Boolean))];
  }
  return {on,page,busy,drawn,locks,fixed,ids,item};
})();
