"use strict";
/* ---- The simple hub for the team ----
   Everyone except directors gets this: sign in, land on today's checks, do the big green box, and find the rest under "More".
   It only changes what is shown first. Who may open what is still decided by mayOpen() and by the server. */
const Simple=(()=>{
  const store={get(k){ try{ return JSON.parse(Dev.getItem(k)||"[]"); }catch(e){ return []; } },set(k,v){ try{ Dev.setItem(k,JSON.stringify(v)); }catch(e){} }};
  let at="", last=null, costing=false, newDish=false, day=null, weekFrom=""; /* newDish: the Menu page is showing "Trying a new dish" */ /* day: the day the first page is showing, or null for today */ /* costing: the Menu page is showing Costing instead of the dish cards */ /* at: "" is Home, "checks" is Checks and temps, "more" is Everything else, "week" is looking back over the week, opened from weekFrom */
  const on=()=>!window.TBN_FULL&&!S.gate&&lvl()<2;
  const pages=()=>NAV.flatMap(g=>g[2].filter(mayOpen).map(t=>({group:g[0],tab:t[0],name:t[1]})));
  const find=tab=>pages().find(p=>p.tab===tab);

  /* ---------- where people are ---------- */
  const home=()=>guard(()=>{ at=""; day=null; go2("home","home"); }), checks=()=>guard(()=>{ at="checks"; day=null; go2("home","home"); }), more=()=>guard(()=>{ at="more"; go2("home","home"); }), menu=()=>guard(()=>{ costing=newDish=false; go2("menu","recipes"); }), trying=()=>guard(()=>{ costing=false; newDish=true; go2("menu","recipes"); });
  function week(from){ guard(()=>{ at="week"; weekFrom=from==="checks"?from:""; S.ck={page:"week"}; go2("kitchen","today"); }); }
  const open=p=>p.tab==="today"?week(""):p.tab==="recipes"?menu():go(p.group,p.tab);
  /* Runs before every draw. Today's checks live on Home and on Checks and temps, so the day page only opens for closing the day. */
  function route(){
    if(!on()) return; const id=S.me?S.me.id:null; if(S.tab!=="recipes") newDish=false;
    if(day&&day>=today()) day=null; if(id!==last){ last=id; at=""; day=null; if(id&&S.tab==="today"&&!S.draft){ S.group="home"; S.tab="home"; } }
    if(!id||S.tab!=="today") return; const c=S.ck;
    if((c.page==="day"&&!c.close&&(c.day===today()||at!=="week"))||(c.page==="week"&&at!=="week")){ if(c.page==="day") day=c.day<today()?c.day:null; if(at!=="checks") at=""; S.group="home"; S.tab="home"; } /* finishing with another day's list goes back to that day, and a list opened from Checks and temps goes back there */
  }
  /* Pages opened from another page: Costing from the Menu page, and the rest from the HR page. The menu itself is in menu.js. */
  const EHO="EHO inspection", COSTING=["onmenu","subs","ingredients","calc","tocheck","menugp","prices","bills"], HRTABS=["training","learn","starters","absence","sheets","hrdocs"];
  const under=t=>HRTABS.includes(t)&&find("hrhome")?"hrhome":COSTING.includes(t)&&find("recipes")?"recipes":t;
  /* Which of the first pages is showing, or "" for any other page */
  const where=()=>!S.me?S.tab==="allergens"?"":"home":S.tab==="home"?at==="checks"?"checks":at==="more"?"more":"home":S.tab==="today"?at!=="week"||weekFrom?"checks":"more":"";

  /* ---------- short pointers ---------- */
  /* The first time each person meets a page on this device, the steps from how-words.js show in full. After that they are behind the "How to" button. */
  function pointer(k){
    if(k==="temps"&&Fridges.on()) k="fridges";
    const seen=store.get("tbn-shown"), id=(S.me?S.me.id:"-")+":"+k, j=How.jobs(k)[0]; if(!j||seen.includes(id)) return null;
    return el("section",{class:"howcard"},el("h3",{text:j.name||How.title(k)}),How.list(j.steps),btnTo("Got it",()=>{ store.set("tbn-shown",store.get("tbn-shown").concat(id).slice(-300)); render(); },true));
  }

  /* ---------- nobody signed in ---------- */
  function door(){
    if(!S.team.length) return null;
    return [el("div",{class:"hello"},el("div",{class:"hi",text:"Who’s here?"}),el("div",{class:"muted",text:"Tap your name to start."})),AlgPdf.button(),
      ...Who.names(StaffOn.inHQ(),"door",m=>el("button",{class:"btn ghost",type:"button",onclick:()=>Who.tap(m)},el("span",{class:"av","aria-hidden":"true",text:m.name.split(/\s+/).map(p=>p[0]).slice(0,2).join("")}),el("span",{class:"nm",text:m.name})))];
  }

  /* ---------- whose job is it ----------
     Until a director changes it, it goes by role: managers and directors open up, take the fridge and freezer temperatures, look after the front and the pot wash and close the day, and chefs do everything in the kitchen. Kitchen assistants share the kitchen lines of the cleaning and closing checks.
     Changes are kept in the main settings as jobs: {check id or list name: [person ids]}. A check's own entry beats its list's, and an empty list means anyone.
     If nobody it belongs to is on today's rota it becomes everyone's, so a check is never missed. This only changes what is shown first: anyone can still do any check. */
  const jobs=()=>S.settings.jobs||{}, nameOf=id=>{ const m=S.team.find(x=>x.id===id); return m?m.name.split(" ")[0]:""; };
  const FRONT=["open","temps","day"], KITCHEN=["deep","cook","cool","hothold"], COOKS=["Chef","Kitchen assistant"];
  const usual=(l,x)=>{ const t=x&&(l==="clean"||l==="close")?x.text||"":"", R=FRONT.includes(l)||/^(Coffee bar|Floor|Pot ?wash)\b/i.test(t)?["Manager","Director"]:KITCHEN.includes(l)?["Chef"]:/^(Kitchen|Prep room)\b/i.test(t)?COOKS:[]; return S.team.filter(m=>R.includes(m.role)).map(m=>m.id); };
  const given=(l,x)=>{ const j=jobs(); return ((x&&j[x.id])||j[l]||usual(l,x)).filter(nameOf); }, owners=(l,x)=>given(l,x).filter(id=>!StaffOn.isOff(id)); /* a check never waits for someone who can’t sign in yet */
  const inToday=id=>{ const r=rotaFor(new Date()); return !r.length||r.some(x=>x.m.id===id); };
  const mine=(l,x)=>{ if(l==="open"&&Start.notYours(x)) return false; const o=owners(l,x); return !o.length||o.includes(S.me.id)||!o.some(inToday); };
  /* Of the people it belongs to, the ones to name today: whoever is on the rota. With no rota, directors are only named if nobody else has the job. */
  const here=ids=>{ const n=ids.filter(inToday), a=n.length?n:ids, b=a.filter(id=>S.team.find(m=>m.id===id).role!=="Director"); return !rotaFor(new Date()).length&&b.length?b:a; };
  const names=ids=>[...new Set(ids)].map(nameOf).join(", ").replace(/, ([^,]*)$/," and $1"), whose=t=>t+(/s$/.test(t)?"’":"’s");
  /* The kitchen's part of the cleaning and closing checks is headed "Kitchen (names)", with everyone it belongs to, in or not. Anyone else's part is just their names, or "" when it's anyone's. */
  const heading=(l,X)=>{ const o=[...new Set(X.flatMap(x=>owners(l,x)))], rank=id=>COOKS.indexOf(S.team.find(m=>m.id===id).role); return ["clean","close"].includes(l)&&o.length&&o.every(id=>rank(id)>=0)?"Kitchen ("+[...new Set(o.sort((a,b)=>rank(a)-rank(b)).map(nameOf))].join(", ")+")":names(here(o)); }, partOf=t=>/^Kitchen \(/.test(t)?t:whose(t)+" part";
  const items=(l,k)=>l==="temps"?DayGaps.inUse(ckItems(l),enOf(k)):ckItems(l).filter(x=>QLISTS.includes(l)||!enOf(k)["n_"+x.id]), did=(l,x,k,n)=>QLISTS.includes(l)?!!enOf(k)["c_"+x.id]:ckDone(l,x,k)>=(n||ckNeed(l));
  /* How far along one person's part of a list is. mineToo false gives the part that belongs to other people. */
  function part(l,k,me){ const X=items(l,k).filter(x=>mine(l,x)===me), n=X.filter(x=>did(l,x,k)).length, any=n>0||X.some(x=>did(l,x,k,1)); const week=l==="deep"?ckState(l,k).week:""; let last=null;
    X.forEach(x=>(QLISTS.includes(l)?[enOf(k)["c_"+x.id]]:readings(l,x.id,k)).forEach(e=>{ if(e&&(!last||e.at>last.at)) last=e; })); return {n,total:X.length,full:!!week||n===X.length,any,week,last,who:heading(l,X)}; }

  /* ---------- today ---------- */
  const DO={open:["Do the opening checks","Before the first customer"],temps:["Take the fridge and freezer temperatures",""],clean:["Do the cleaning checks","Once the cleaning is done"],deep:["Fill in the kitchen deep clean","Due once a week. Say what was deep cleaned"],close:["Do the closing checks","Before you lock up"]};
  const ORDER=["open","temps","clean","deep","close"]; /* the order the day happens in */
  const LATER=14; /* from 2pm the end-of-day jobs come up */
  /* Food still cooling, the one that has been going longest first. It has 90 minutes, so with half an hour left it comes before every other job. */
  const COOLFOR=90, SOON=30;
  function cooling(k){ const C=ckItems("cool").flatMap(x=>readings("cool",x.id,k).filter(e=>!e.fin)).sort((a,b)=>a.at-b.at); if(!C.length||!mineFood("cool")) return null; const left=COOLFOR-Math.floor((Date.now()-C[0].at)/60000);
    return {left,box:{title:"Add the finish temperature",sub:C[0].label+": "+(left>0?left+" minute"+(left===1?"":"s")+" left":"should have finished cooling by now")+(C.length>1?". "+foods(C.length)+" still cooling":""),go:()=>openList(k,"cool")}}; }
  function next(k,L){
    const has=l=>L.includes(l)&&part(l,k,true).total>0, full=l=>!has(l)||part(l,k,true).full, units=items("temps",k).filter(x=>mine("temps",x)), none=units.filter(x=>!did("temps",x,k,1)).length, box=(l,sub)=>({title:DO[l][0],sub:sub||DO[l][1],list:l,go:()=>openList(k,l)});
    if(dayClosed(k)) return {done:true,art:"art-bowl",title:"Today is closed",sub:"Closed by "+dayClosed(k).by+". Thank you."};
    const hot=cooling(k); if(hot&&hot.left<=SOON) return hot.box;
    if(!full("open")) return box("open");
    if(has("temps")&&none) return box("temps",none===units.length?"First time today":none+" still to do");
    const end=["temps","clean","deep","close"].find(l=>!full(l));
    if(hot&&(!end||new Date().getHours()<LATER)) return hot.box;
    if(end&&new Date().getHours()<LATER) return {done:true,title:L.some(l=>part(l,k,true).any)?"All done for now":"Nothing to do yet",sub:"Next: "+(end==="temps"?"the second fridge and freezer temperatures":CK[end].toLowerCase())+", later today."};
    if(end) return box(end,end==="temps"?"Second time today":"");
    const left=L.filter(l=>!EXTRA.includes(l)&&!part(l,k,false).full);
    if(left.length) return {done:true,art:"art-ok",title:"Your jobs are done",sub:left.map(l=>part(l,k,false).who).filter((n,i,a)=>n&&a.indexOf(n)===i).join(", ")+" still to finish: "+left.map(l=>CK[l].toLowerCase()).join(", ")+"."};
    const half=SignOff.halves().find(d=>d.day===k); if(half) return {title:"Finish the delivery check",sub:half.supplier+": "+half.say,go:()=>ck({page:"delivery",id:half.id})};
    return lvl()>=1&&mine("day")?{title:"Close the day",sub:"Every check is done. Sign to finish.",go:()=>ck({page:"day",day:k,close:true})}:{done:true,art:"thumb",title:"All checks done",sub:(names(here(owners("day")))||"A manager or chef")+" closes the day."};
  }
  /* Each fridge needs two readings, so say which time round it is */
  function rounds(k,me){ const U=items("temps",k).filter(x=>mine("temps",x)===me), n=t=>U.filter(x=>did("temps",x,k,t)).length; return n(1)<U.length?"First time: "+n(1)+" of "+U.length+" done":n(2)?"Second time: "+n(2)+" of "+U.length+" done":"First time done, second time later"; }
  function myRow(l,k){ const p=part(l,k,true), o=part(l,k,false), by=p.last?" by "+p.last.by.split(" ")[0]:"";
    return ckRow(dotOf(p.full,p.any,later(l,k)),plain(l),[p.week?deepSay(p.week):p.full?"Finished"+by:!p.any?later(l,k)?"Later today":"Not started":l==="temps"?rounds(k,true):p.n+" of "+p.total+" done",o.total>0&&partOf(o.who)+": "+(o.full?"finished":o.n+" of "+o.total)].filter(Boolean).join(" · "),()=>openList(k,l)); }
  /* Food probe, cooling and hot holding checks happen whenever food is made. They sit in the day's list, but they are grey and don't count until something is written down, and only a cooling with no finish is ever "next".
     Whoever they belong to gets them in a box near the top as well. */
  const plain=l=>FOOD[l]?FOOD[l][0]:CK[l];
  const FOOD={cook:["Cooked or reheated food","Probe it and write down the temperature"],cool:["Cooling food down","Write down when it started and finished"],hothold:["Keeping food hot","Check it’s still hot enough"]};
  const mineFood=l=>mine(l)||ckItems(l).some(x=>mine(l,x));
  const foodRow=(l,k)=>{ const s=ckState(l,k); return ckRow(foodDot(s),plain(l),foodSay(s),()=>openList(k,l)); };
  const theirFood=(l,k)=>{ const s=ckState(l,k); return ckRow(foodDot(s),plain(l),names(here([...new Set(owners(l).concat(ckItems(l).flatMap(x=>owners(l,x))))]))+" · "+(s.any?foodSay(s):"none yet today"),()=>openList(k,l)); };
  /* Who really did it, when that isn’t whose job it is */
  const lastBy=o=>{ const n=o.last?(o.last.by||"").split(" ")[0]:""; return n&&!o.who.split(/[ ,()]+/).includes(n)?" by "+n:""; }, low=t=>t.charAt(0).toLowerCase()+t.slice(1);
  const theirRow=(l,k)=>{ const o=part(l,k,false); return ckRow(dotOf(o.full,o.any,later(l,k)),plain(l),o.who+" · "+(o.week?"done for the week, "+shortDate(o.week):o.full?"finished"+lastBy(o):o.any?l==="temps"?low(rounds(k,false)):o.n+" of "+o.total+" done":later(l,k)?"later today":"not started"),()=>openList(k,l)); };
  /* The end-of-day jobs, before they are due */
  const later=(l,k)=>["clean","deep","close"].includes(l)&&k===today()&&new Date().getHours()<LATER;
  /* The cards both pages share: the food box, your checks and everyone else's */
  function checkCards(k){
    const L=dayLists(k), so=dayClosed(k), h=new Date().getHours(), F=EXTRA.filter(l=>ckItems(l).length&&(!so||ckState(l,k).any)), myF=F.filter(mineFood), box=so?[]:F.filter(l=>role()==="C"||owners(l).includes(S.me.id));
    const my=ORDER.filter(l=>L.includes(l)&&part(l,k,true).total), theirs=ORDER.filter(l=>L.includes(l)&&!part(l,k,true).total&&!(l==="temps"&&Start.temps(k))), theirF=F.filter(l=>!myF.includes(l)), need=my.map(l=>part(l,k,true).full).concat(myF.map(l=>ckState(l,k)).filter(s=>s.any).map(s=>s.full));
    const rows=my.map(l=>myRow(l,k)), at1=my.filter(l=>["open","temps"].includes(l)).length; rows.splice(at1,0,...myF.map(l=>foodRow(l,k))); /* in the order the day happens */
    return [box.length>0&&el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:"Every time you cook, reheat or cool food"})),box.map(l=>ckRow(null,FOOD[l][0],FOOD[l][1],()=>openList(k,l)))),
      el("section",{class:"card today5"},el("div",{class:"cardh"},el("h3",{text:theirs.length||L.some(l=>part(l,k,false).total)?"Your checks today":"Today’s checks"}),need.length>0&&el("span",{class:"count",text:need.filter(Boolean).length+" of "+need.length})),
        rows.length?rows:emptyRow("None of today’s checks are down to you."),
        lvl()>=1&&(mine("day")||!!so)&&ckRow(dotOf(!!so,false,h<LATER),so?"Day closed":"Close the day",so?"By "+so.by+" at "+time(so.at):"The last thing, once everything is green",()=>ck({page:"day",day:k,close:true}))),
      theirs.length+theirF.length>0&&el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:"Other people’s checks"})),theirs.map(l=>theirRow(l,k)),theirF.map(l=>theirFood(l,k)))];
  }
  const dayLists=k=>ORDER.filter(l=>listsFor(k).includes(l));
  /* Checks and temps: only the checks, for getting straight to them from anywhere */
  function checksPage(){ const k=today(); return [el("h2",{text:"Checks and temps"}),el("p",{class:"muted",text:longDate(k)}),Start.temps(k),...checkCards(k),
    find("today")&&el("div",{class:"sheet"},ckRow(null,WHAT.today[0],about(find("today"))[1],()=>week("checks")))].filter(Boolean); }
  function nowPage(){
    const k=today(), L=dayLists(k), off0=!openOn(k)&&!dayClosed(k)&&!L.concat(EXTRA).some(l=>ckState(l,k).any), n=off0?{done:true,art:"art-bench",title:"We’re not open today",sub:"If you’re in, you can still do any check below."}:Start.next(k,next(k,L)), h=new Date().getHours(), shift=rotaFor(new Date()).find(x=>x.m.id===S.me.id), acts=openActions(), chef=role()==="C";
    const inside=[el("span",{class:"grow"},el("span",{class:"small",text:n.done?"":"Do this next"}),el("span",{class:"big",text:n.title}),el("span",{text:n.sub})),n.art&&Art.img(n.art),!n.done&&el("span",{class:"chev","aria-hidden":"true",text:"›"})];
    const past=lvl()>=1?daysBetween(dayKey(daysAgo(7)),dayKey(daysAgo(1))).filter(d=>!dayClosed(d)).length:0, off=TIMEOFF&&lvl()>=1&&boss()?askedLeave().length:0, told=find("requests")?reqs().filter(r=>["yes","no","done","back"].includes(r.status)).length:0, heard=Ideas.news().length, mended=Glitch.news().length, jobs=todos().filter(t=>mineToo(t)&&!t.done&&t.due&&t.due<=k).length;
    const also=[...Learn.todo(),past&&["warn",past===1?"One day in the last week isn’t closed":past+" days in the last week aren’t closed",week],Tweak.news().length>0&&["warn",(S.me.priceNames||"A director")+" has answered your dish change",Tweak.openNews],told&&["warn",told===1?"You have an answer to a request":"You have answers to "+told+" requests",()=>go("home","requests")],heard&&["warn",heard===1?"You have an answer to an idea":"You have answers to "+heard+" ideas",()=>go("home","ideas")],mended&&["warn",mended===1?"You have an answer to a glitch you reported":"You have answers to "+mended+" glitches you reported",()=>go("home","glitches")],off&&["warn",off===1?"Someone has asked for time off":off+" people have asked for time off",()=>go("team","leave")],...Counts.asked().map(l=>["warn",l.ask.by.split(" ")[0]+" has asked for the "+l.name,()=>Counts.open(l.id)]),jobs&&["warn",jobs===1?"You have 1 job today":"You have "+jobs+" jobs today",()=>go("home","todos")]].filter(Boolean);
    return [el("div",{class:"hello"},el("div",{class:"hi",text:(h<12?"Good morning, ":h<17?"Good afternoon, ":"Good evening, ")+S.me.name.split(" ")[0]}),shift&&el("div",{class:"muted",text:"You’re on "+shift.s.s+" to "+shift.s.e+"."}),Quote.home()),Quote.daily(),
      dayBar(k),Cal.late(),Fridges.hint(),SignOff.half(),pointer("now"),...More.unread(),
      n.done?el("div",{class:"nextup done"},inside):el("button",{class:"nextup",type:"button",onclick:n.go},inside),
      WeekSign.card(),Start.temps(k),...checkCards(k),Urgent.card(),
      acts.length>0&&section("Needs sorting",acts.length,actionRows(),""),
      also.length>0&&el("div",{class:"sheet"},also.map(([c,t,fn])=>el("button",{class:"row",type:"button",onclick:fn},el("span",{class:"cdot "+c,"aria-hidden":"true"}),el("span",{class:"grow label",text:t}),el("span",{class:"chev","aria-hidden":"true",text:"›"})))),
      !chef&&el("h2",{text:"When you need them"}),
      !chef&&el("div",{class:"big2"},btnTo("A delivery has come",deliveryDlg),btnTo("Something’s wrong",problemDlg),find("weekdone")&&btnTo("Finish the week",()=>go("kitchen","weekdone")),find("weekcount")&&btnTo("End of week stock count",()=>go("stock","weekcount")),
        CLOCK&&btnTo(clockedIn(S.me.id)?"Clock out":"Clock in",clockToggle))].filter(Boolean);
  }

  /* ---------- another day ----------
     The arrows on the first page look back over other days. Nothing here changes the rules: a day can still only be filled in for a week, and never once it is closed. */
  const FAR=395; /* sign-offs are only sent for the last 400 days */
  async function show(k){
    const now=today(), first=dayKey(daysAgo(FAR)); if(k>now) k=now; if(k<first){ toast("That’s as far back as HQ goes here."); return; }
    if(k<dayKey(daysAgo(34))&&!Hub.covers(k)&&!await Hub.history(addDays(k,-31)>first?addDays(k,-31):first)) return; /* a month at a time, so stepping back doesn't wait on every tap */
    guard(()=>{ day=k===now?null:k; at=""; go2("home","home"); });
  }
  const dayName=k=>k===today()?"Today":k===addDays(today(),-1)?"Yesterday":"";
  /* The directors’ home page uses the same bar and the same list of checks, with its own way of moving. */
  function dayBar(k,move,reset){ const n=dayName(k), past=k<today(), step=(d,t,label)=>el("button",{class:"step",type:"button","aria-label":label,text:t,disabled:d>0&&!past,onclick:()=>(move||show)(addDays(k,d))}), year=k.slice(0,4)!==today().slice(0,4)?" "+k.slice(0,4):"";
    return el("div",{class:"daybar"+(past?" past":"")},step(-1,"‹","The day before"),el("div",{class:"grow","aria-live":"polite"},n&&el("b",{text:n}),el("span",{class:n?"muted":"only",text:longDate(k)+year})),step(1,"›","The day after"),past&&el("button",{class:"btn",type:"button",text:"Back to today",onclick:reset||home})); }
  function pastPage(k){
    const so=dayClosed(k), open=canFill(k), L=listsFor(k), en=entriesOf(k), any=!!so||daysBetween(k,k).length>0, more=EXTRA.filter(l=>!L.includes(l)&&ckItems(l).length), n=L.filter(l=>ckState(l,k).full).length;
    const line=l=>{ const s=ckState(l,k); if(EXTRA.includes(l)) return ckRow(foodDot(s),plain(l),foodSay(s,true)+(s.last?" · last by "+stamp(s.last.by,s.last.at)+addedLate(s.last,k):""),()=>openList(k,l)); return ckRow(dotOf(s.full,s.any),plain(l),(s.week?deepSay(s.week):s.full?"Finished":s.any?s.done+" of "+s.total+" done":open?"Not started":"Not filled in")+(s.last?" · last by "+stamp(s.last.by,s.last.at)+addedLate(s.last,k):""),()=>openList(k,l)); };
    const wrong=en.filter(e=>e.kind==="problem"||e.kind==="log"||(e.status==="fail"&&["check","temp","probe","cool"].includes(e.kind))), came=Object.keys(S.deliveries).map(id=>Object.assign({id:id},S.deliveries[id])).filter(d=>dayKey(new Date(d.at))===k).sort((a,b)=>a.at-b.at);
    return [dayBar(k),
      el("p",{class:"banner"},el("b",{text:so?"This day is closed. ":open?"This day isn’t closed yet. ":any?"This day was never closed. ":"Nothing was written down for this day. "}),so?"Closed by "+stamp(so.by,so.at)+". You can look, but not change it.":open?"You can still fill in what was missed. HQ keeps the date and time you really add it.":any?"It’s more than a week ago, so you can look but not change it.":""),
      (any||open)&&el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:"Checks"}),el("span",{class:"count",text:n+" of "+L.length+" finished"})),L.map(line),
        open&&lvl()>=1&&ckRow(dotOf(false,false),"Close this day","Once everything that can be filled in is done",()=>ck({page:"day",day:k,close:true})),
        so&&lvl()>=1&&ckRow(dotOf(true,true),"How the day was closed","By "+so.by+(SignOff.note(so)?" · left a note":""),()=>ck({page:"day",day:k,close:true})),
        open&&more.length>0&&el("div",{class:"cardf"},more.map(l=>btnTo("Add: "+plain(l).toLowerCase(),()=>openList(k,l))))),
      goneOf(k).length>0&&section("Readings that were removed",goneOf(k).length,goneOf(k).map(e=>goneRow(e,e.label))),
      wrong.length>0&&section("What went wrong",wrong.length,wrong.map(e=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{class:"label",text:e.label+(e.value!=null?", "+deg(e.value):"")}),e.reason&&el("div",{class:"small",text:"What was wrong: "+e.reason}),e.action&&el("div",{class:"small",text:"What was done or needs doing: "+e.action}),el("div",{class:"small muted",text:stamp(e.by,e.at)+(e.resolvedBy?" · sorted by "+e.resolvedBy:"")}))))),
      came.length>0&&section("Deliveries",came.length,came.map(d=>ckRow(dotOf(d.done,true),d.supplier,stamp(d.by,d.at),()=>ck({page:"delivery",id:d.id}))))].filter(Boolean);
  }

  /* ---------- everything else ---------- */
  const WHAT={today:["This week’s checks","Look back, finish a missed day, and weekly reviews"],prep:["Prep","Today’s prep sheet, on screen or printed"],allergens:["Allergens","What’s in each dish"],log:["Problems","What went wrong and how it was fixed"],weekdone:["Finish the week","See what’s left, then sign it off"],calendar:["Checks calendar","Which days’ checks were done"],gear:["Equipment log","Repairs and services"],plan:["Food safety plan","How we keep food safe"],count:["Count stock","How much we have left"],weekcount:["End of week stock count","Cakes, coffee, Costco and anything else asked for"],waste:["Waste","Write down what was thrown away"],sunday:["Weekly order","Make the order for each supplier"],orders:["Low stock","What’s running out"],suppliers:["Suppliers","Phone numbers and order days"],
    onmenu:["On the menu","Which dishes we’re selling"],recipes:["Recipes","How to make each dish"],subs:["Sub-recipes","Sauces, mixes and bases"],ingredients:["Ingredients","Packs and allergen labels"],tocheck:["To check","Gaps in the recipes"],menugp:["Menu profit","What each dish makes"],calc:["Cost calculator","What something would cost, and what to charge"],prices:["Prices","What ingredients cost"],rota:["Rota","Who’s working when"],roles:["Roles and tasks","Who does what"],leave:["Time off","Ask for a holiday"],times:["Timesheets","Hours worked"],
    todos:["To-do list","Jobs for you"],requests:["Requests","Ask for something and see the answer"],ideas:["Suggest an idea","What would make HQ better"],glitches:["Report a glitch","Tell us when HQ isn’t working"],board:["Noticeboard","Messages for the team"],cash:["Cash up","Count the till"],records:[EHO,"Everything an inspector asks for"],files:["Documents","Certificates and policies"],hrdocs:["HR documents","Forms and policies"],training:["Training","Who’s done what"],learn:["Your training","Menu tests and short lessons"],sheets:["Check sheets","Sheets to print"],starters:["New starters","A checklist for each new person"],absence:["Lateness and absence","Notes and return to work forms"],hrhome:["HR","Training, new starters, lateness and cleaning"]};
  const PARTS=[["Food safety",["today","weekdone","calendar","allergens","log","plan","gear","records","files"]],["Kitchen",["prep","count","weekcount","waste"]],["Ordering",["sunday","orders","suppliers"]],["Team",["rota","leave","times","roles","board","learn","todos","requests","ideas","glitches"]],["Money",["cash"]]];
  const KEEP=["today","calendar","log","plan","prep","count","waste"]; /* what stays in plain sight under More. The rest is folded away underneath. */
  const about=p=>p.tab==="today"&&role()==="C"?[WHAT.today[0],"Look back, check a delivery in, or report a problem"]:WHAT[p.tab]||[p.name,""];
  function morePage(){
    const inMenu=Menu.listed(), left=pages().filter(p=>p.tab!=="home"&&!inMenu.includes(p.tab)&&under(p.tab)===p.tab), small=Menu.offBar(), known=PARTS.flatMap(x=>x[1]), al=lvl()>=1?alerts():[];
    const row=p=>{ const w=about(p); return el("button",{class:"row",type:"button",onclick:()=>open(p)},el("span",{class:"grow"},el("span",{class:"label",text:w[0]}),w[1]&&el("div",{class:"small muted",text:w[1]})),el("span",{class:"chev","aria-hidden":"true",text:"›"})); };
    const cards=L=>PARTS.map(([n,t])=>[n,t.map(x=>L.find(p=>p.tab===x)).filter(Boolean)]).concat([["Other",L.filter(p=>!known.includes(p.tab))]]).filter(x=>x[1].length).map(([n,ps])=>el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:n})),ps.map(row))), rest=left.filter(p=>!KEEP.includes(p.tab));
    return [el("h2",{text:"More"}),el("p",{class:"muted",text:"Tap one to open it. “Dashboard” always takes you back to the start."}),
      ...small.map(([n,ids])=>el("section",{class:"card onsmall"},el("div",{class:"cardh"},el("h3",{text:n})),ids.map(find).filter(Boolean).map(row))),
      ...cards(left.filter(p=>KEEP.includes(p.tab))),rest.length>0&&el("details",{class:"donebox","data-k":"rest"},el("summary",{text:"Other pages ("+rest.length+")"}),cards(rest)),
      al.length>0&&el("details",{class:"donebox","data-k":"later"},el("summary",{text:"Reminders ("+al.length+")"}),alertRows(al))].filter(Boolean);
  }

  /* The parts of the Menu, along the top of each of them */
  const TABWORD={onmenu:"On the menu",subs:"Sub-recipes",menugp:"Menu profit"};
  /* Trying a new dish and the cost calculator sit together as Menu development, with their own row. Someone without the calculator just has Trying a new dish. */
  function menuTabs(cur){ const dev=lvl()>=1&&!!find("calc"), inDev=dev&&(cur==="new"||cur==="calc"), row=(cls,label,...k)=>el("div",{class:"chips "+cls,role:"group","aria-label":label},k), b=(key,t,fn)=>el("button",{class:"chip pick",type:"button","aria-pressed":String(cur===key),text:t,onclick:fn}); return el("div",{class:"menutop"},row("menutabs","Parts of the menu",b("dishes","Dishes",menu),dev?el("button",{class:"chip pick",type:"button","aria-pressed":String(inDev),text:"Menu development",onclick:trying}):lvl()>=1&&b("new","Trying a new dish",trying),COSTING.filter(t=>!dev||t!=="calc").map(find).filter(Boolean).map(p=>b(p.tab,TABWORD[p.tab]||about(p)[0],()=>open(p)))),
    inDev&&row("menudev","Menu development",b("new","Trying a new dish",trying),b("calc","Cost calculator",()=>open(find("calc"))))); }

  /* ---------- the menu: how to make each dish, and what it costs ---------- */
  function menuPage(){
    const dishes=S.recipes.filter(r=>r.type==="dish"), subs=find("subs")?S.recipes.filter(r=>r.type==="prep"):[], live=dishes.filter(onMenu), by=(a,b)=>a.name.localeCompare(b.name), tab=(on,t,fn)=>el("button",{class:"chip pick",type:"button","aria-pressed":String(on),text:t,onclick:fn}), swap=v=>()=>guard(()=>{ costing=v; S.q=""; render(); });
    if(!mayBuild()) costing=false; const top=[el("h2",{text:"Menu"}),mayBuild()&&el("div",{class:"chips"},tab(!costing,"Dish cards",swap(false)),tab(costing,"Costing",swap(true)))], box=el("div"); if(newDish&&lvl()>=1&&!mayBuild()) return [...top,menuTabs("new"),...Tweak.trying()]; if(!mayBuild()) top.push(menuTabs("dishes"));
    const rows=(L,small,fn)=>el("div",{class:"sheet"},L.map(r=>el("button",{class:"row",type:"button",onclick:()=>fn(r)},el("span",{class:"grow"},el("span",{class:"label",text:r.name}),el("div",{class:"small muted",text:small(r)})),Tweak.tagFor(r),(costing||!mayBuild())&&costs()&&r.type==="dish"&&gpTag(gpOf(r),r),el("span",{class:"chev","aria-hidden":"true",text:"›"}))));
    const word=r=>[r.section,r.method?"":"no method written yet",algReady(recipeCalc(r))?"":"allergens not checked"].filter(Boolean).join(" · "), cost=r=>{ const c=recipeCalc(r), n=(r.lines||[]).length; return [r.section,!costs()?n+" ingredient"+(n===1?"":"s"):r.type==="prep"?"costs "+money(c.cost)+" a batch":"costs "+money(costW(r))+" with wastage"+(r.price?", sells at "+money(r.price):""),costs()&&gapIn(c)?"check costing":""].filter(Boolean).join(" · "); };
    const fill=()=>{ const f=L=>L.filter(r=>matchQ(r.name)).sort(by), fn=costing?r=>recipeDlg(r):r=>recipeCard(r), small=costing?cost:mayBuild()||!costs()?word:r=>[cost(r),r.method?"":"no method written yet"].filter(Boolean).join(" · "), A=f(live), B=f(dishes.filter(r=>!onMenu(r))), C=f(subs), Z=f(Arch.list()), q=!!S.q.trim(), part=(t,L,k)=>!L.length?null:el("details",{class:"donebox","data-k":k,open:q||(k==="mOff"&&!live.length)},el("summary",{text:t+" ("+L.length+")"}),rows(L,small,fn));
      box.replaceChildren(...[A.length>0&&el("h3",{text:"On the menu now"}),A.length>0&&rows(A,small,fn),part("Not on the menu",B,"mOff"),part("Sauces, mixes and bases",C,"mSub"),part("Archived",Z,"mArch"),A.length+B.length+C.length+Z.length===0&&el("div",{class:"sheet"},emptyRow(q?"Nothing matches.":"No recipes yet."))].filter(Boolean)); };
    fill();
    return [...top,el("p",{class:"muted",text:costing?"Make a new recipe, or open one to change it.":"Tap a dish to see what goes in it, "+(costs()?"what it costs ":"")+"and how to make each part."}),
      costing&&el("div",{class:"bar"},btnTo("Make a new recipe",()=>recipeDlg(null,"dish"),true),find("subs")&&btnTo("New sauce or mix",()=>recipeDlg(null,"prep"))),el("div",{class:"bar"},searchBox("Search dishes",fill)),box].filter(Boolean);
  }

  /* ---------- for directors: who does what ---------- */
  async function setJobs(j){ const was=S.settings.jobs; S.settings.jobs=j; render(); if(!await saveDoc("settings","main",{jobs:j})){ S.settings.jobs=was; render(); } }
  /* One section for the Roles and tasks page. Only directors get it. */
  function jobsPage(){
    if(lvl()<2) return null;
    const j=jobs(), people=S.team, owners=given;
    const chips=(label,ids,fn)=>el("div",{class:"chips",role:"group","aria-label":label},el("button",{class:"chip",type:"button","aria-pressed":String(!ids.length),text:"Anyone",onclick:()=>fn([])}),people.map(m=>el("button",{class:"chip",type:"button","aria-pressed":String(ids.includes(m.id)),text:m.name.split(" ")[0],onclick:()=>fn(ids.includes(m.id)?ids.filter(x=>x!==m.id):ids.concat(m.id))})));
    const card=(l,title,X)=>{ const cut=new Set(X.map(x=>owners(l,x).join())).size>1, base=X.length?owners(l,X[0]):owners(l), all=[...new Set(X.flatMap(x=>owners(l,x)))], whole=ids=>{ const go=()=>{ const n=Object.assign({},j,{[l]:ids}); X.forEach(x=>{ delete n[x.id]; }); return setJobs(n); }; cut?confirmDlg("Clear the split?","The whole list goes back to anyone. You can then give it to one person or split it again.","Clear it",go):go(); };
      return el("section",{class:"card pad1 jobs"},el("div",{class:"cardh"},el("h3",{text:title}),el("span",{class:"small muted",text:cut?"Split up"+(all.length?": "+names(all):""):names(base)||"Anyone"})),el("div",{class:"in"},!cut&&chips(title,base,whole),cut&&el("div",{class:"bar"},btnTo("Clear the split",()=>whole([]))),
        X.length>1&&el("details",{"data-k":"jobs"+l},el("summary",{text:cut?"See the split":"Split it up"}),X.map(x=>el("div",{class:"jobq"},el("p",{text:x.name||x.text}),chips(x.name||x.text,owners(l,x),ids=>setJobs(Object.assign({},j,{[x.id]:ids})))))))); };
    return el("section",null,el("h2",{text:"Who does which checks"}),el("p",{class:"muted",text:"Each person sees their own checks first, and can see what everyone else has finished. If nobody named is on the rota that day, everyone sees it, so nothing gets missed."}),
      ...DAILY.concat(EXTRA).filter(l=>ckItems(l).length).map(l=>card(l,CK[l],ckItems(l))),card("day","Close the day",[]));
  }

  /* ---------- putting it on the screen ---------- */
  function view(){
    if(!on()) return null;
    if(!S.me) return S.tab==="allergens"?withHelp("allergens"):door();
    if(S.tab==="home") return at==="more"?morePage():day?pastPage(day):at==="checks"?checksPage():nowPage();
    if(S.tab==="allergens") return withHelp("allergens");
    const c=S.ck, v=()=>VIEWS[S.tab]();
    if(S.tab==="today"){
      if(c.page==="week") return [crumb("This week’s checks",null,weekFrom?checks:more),...v()];
      if(c.page==="review"||c.page==="start") return v();
      const out=v(), locked=c.page==="delivery"?!S.deliveries[c.id]||S.deliveries[c.id].done:!canFill(c.day), k=c.page==="delivery"?"delivery":c.page==="day"?"close":QLISTS.includes(c.list)?"q":c.list==="temps"?"temps":"food";
      if(c.page==="day"){ if(c.close) out.splice(0,dayClosed(c.day)||lvl()<1?2:3,Law.under(crumb(c.day===today()?"Close the day":dayClosed(c.day)?"How the day was closed":"Close this day",longDate(c.day),()=>show(c.day),!!dayClosed(c.day)),"day")); if(locked||lvl()<1||c.day!==today()) return out; }
      if(c.page==="list"&&!locked) split(c,out);
      if(!locked) out.splice(1,0,el("div",{class:"howrow"},pointer(k),c.page==="list"&&k==="q"&&progress(c)));
      return out;
    }
    if(S.tab==="recipes"&&find("recipes")) return menuPage();
    if(Menu.listed().includes(S.tab)) return v();
    const p=find(S.tab), w=p&&about(p), side=COSTING.includes(S.tab); if(HRTABS.includes(S.tab)&&find("hrhome")) return [el("button",{class:"btn quiet backbtn",type:"button",text:"‹ HR",onclick:()=>go("hr","hrhome")}),...v()]; if(side&&!mayBuild()) return [el("h2",{text:"Menu"}),menuTabs(S.tab),...v()]; return [el("button",{class:"btn quiet backbtn",type:"button",text:side?"‹ Costing":"‹ More",onclick:side?()=>guard(()=>{ costing=true; go2("menu","recipes"); }):more}),...v()].filter(()=>w);
  }
  /* Your own questions stay on top. Other people's are folded away underneath, still there if you need to help. */
  function split(c,out){
    const box=out.find(n=>n&&n.classList&&(n.classList.contains("qs")||n.classList.contains("frgrid"))), all=ckItems(c.list), kids=[...box.children], g={}; if(c.day!==today()||kids.length!==all.length) return;
    if(!all.some(x=>mine(c.list,x))){ out.splice(out.indexOf(box),0,el("p",{class:"banner",text:"This is usually "+whose(names(here(all.flatMap(x=>owners(c.list,x)))))+" job. You can still help."})); return; }
    if(box.classList.contains("frgrid")) return; /* every fridge stays on the one page, whoever’s it is */
    all.forEach((x,i)=>{ if(!mine(c.list,x)){ const n=heading(c.list,[x]); (g[n]=g[n]||[]).push([x,kids[i]]); } });
    if(!Object.keys(g).length) return; const all1=out.findIndex(n=>n&&n.classList&&n.classList.contains("allin")); if(all1>=0) out.splice(all1,1); /* one switch for every fridge would turn off other people's too */
    out.splice(out.indexOf(box)+1,0,...Object.keys(g).map(n=>el("details",{class:"donebox theirs","data-k":"part"+c.list+n},el("summary",{text:partOf(n)+": "+g[n].filter(y=>did(c.list,y[0],c.day)).length+" of "+g[n].length+" done"}),el("div",{class:"qs"},g[n].map(y=>y[1])))));
  }
  const withHelp=k=>[pointer(k),...VIEWS[k]()];
  function progress(c){ const s=ckItems(c.list).filter(x=>c.day!==today()||mine(c.list,x)||!ckItems(c.list).some(y=>mine(c.list,y))), en=enOf(c.day), draft=draftFor(c.day+"/"+c.list), n=s.filter(q=>draft[q.id]||en["c_"+q.id]).length; return el("span",{class:"tag "+(n===s.length?"ok":"plain"),"aria-live":"polite",text:n+" of "+s.length+" answered"}); }
  /* One list, split by whose it is, for the bar everyone sees */
  const shares=(l,k)=>{ const m=new Map(); items(l,k).forEach(x=>{ const w=heading(l,[x])||"Anyone", o=m.get(w)||{who:w,n:0,total:0}; o.total++; if(did(l,x,k)) o.n++; m.set(w,o); }); return [...m.values()]; };
  /* for the Back button: which of these pages is showing, and going back to one */
  const place=()=>[at,day,costing,newDish,weekFrom], goPlace=p=>{ [at,day,costing,newDish,weekFrom]=p; };
  return {place,goPlace,on,trying,shares,nameOf:plain,route,where,under,view,home,checks,more,week,open:id=>{ const p=find(id); if(p) open(p); },jobsPage,dayBar,checksOn:k=>pastPage(k).slice(1)};
})();
