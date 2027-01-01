"use strict";
/* ---- Plan the week's teas ----
   A page inside the home rota, for the same two people. It suggests teas from recipes-home.js, shows how to cook them and puts what they need on the shopping list.
   Ideas stay on this screen until "Use these dinners". Days that already have a tea are left alone. */
const Teas=(()=>{
  const H=HomeTeas, F=()=>Fam.parts; let at=null, ideas={}, passed=[];
  const doc=k=>S.family["tea-"+k]||{}, rec=k=>{ H.own(meals()); return H.one((doc(k).ex||{}).r); }, set=()=>{ const t=((S.family.main||{}).ex||{}).tea||{}; return {n:t.n||4,no:t.no||[]}; };
  /* Their own dishes, and the recipes with a heart. Both are for the two of them. */
  const meals=()=>Object.keys(S.family).filter(i=>S.family[i].kind==="meal").map(id=>{ const d=S.family[id], x=d.ex||{}, lines=x.ing||[], tags=H.tags(d.text+" "+lines.join(" ")); return {id,own:true,n:d.text,m:x.m||30,say:"One of yours",feeds:x.feeds||4,lines,steps:x.steps||[],tags,ing:{},sort:H.guess(d.text+" "+lines.join(" "))}; }).sort((a,b)=>a.n.localeCompare(b.n));
  const hearts=()=>((S.family.main||{}).ex||{}).fav||[], loved=r=>r.own||hearts().includes(r.id), favs=()=>meals().concat(H.R.filter(r=>hearts().includes(r.id)));
  const monday=()=>at||dayKey(mondayOf(new Date())), week=()=>{ const m=monday(); return [...Array(7)].map((_,i)=>addDays(m,i)); }, name=k=>k===today()?"Today":longDate(k).split(" ")[0];
  const open=mon=>{ at=mon||null; go("home","family","teas"); };

  /* ideas belong to their day, so going to another week or page and back keeps them. hand: the ones somebody tapped, which "different ones" leaves alone. */
  let hand={}, last=null, saving=false; const idea=k=>ideas[k]?H.one(ideas[k]):null, drop=k=>{ delete ideas[k]; delete hand[k]; };
  let day=null, filt={}, more=false; const page=c=>go("home","family",c), nextMon=()=>addDays(dayKey(mondayOf(new Date())),7);
  /* On a Sunday, until most of next week is planned */
  const sunday=()=>!!(S.me&&S.me.fam)&&wday(today())===7&&[...Array(7)].filter((_,i)=>!doc(addDays(nextMon(),i)).text).length>3, sunBtn=()=>{ const b=btnTo("Pick next week’s dinners",()=>{ at=nextMon(); choosing(); },true); return b; };
  const nudge=()=>sunday()?el("div",{class:"fnews tnudge"},el("div",{class:"grow"},el("b",{text:"It’s Sunday. What’s for dinner next week?"}),el("div",{class:"small",text:"Tap a dish for each night, and HQ writes the shopping list."})),sunBtn()):null;
  function choosing(){ day=last=null; filt={}; more=false; page("teapick"); }

  /* Most of the dishes are in recipes-more.js. It is fetched the first time it's needed, so it never slows HQ's opening. */
  let getting=null, missed=false; const load=()=>H.full?Promise.resolve(true):getting||(getting=new Promise(ok=>{ const s=el("script",{src:"recipes-more.js"}), end=()=>{ getting=null; missed=!H.full; if(missed) s.remove(); ok(H.full); }; s.onload=s.onerror=end; document.head.append(s); }));
  const SORRY="HQ couldn’t fetch all the dishes. Check the connection and try again.", lost=k=>!H.full&&!!(doc(k).ex||{}).r&&!rec(k);
  const wait=()=>H.full?null:el("p",{class:"small muted",role:"status"},missed?["HQ couldn’t fetch all the dishes. ",btnTo("Try again",()=>{ missed=false; render(); })]:"Fetching the rest of the dishes…");

  /* Cuisine, kind and a search. f is changed in place, and draw shows what now fits. */
  function filters(f,draw,own){
    const C=el("select",null,el("option",{value:"",text:"All cuisines"}),H.cuisines().sort().concat(own?["Our own"]:[]).map(c=>el("option",{value:c,text:c}))), K=el("select",null,el("option",{value:"",text:"Any kind"}),H.KINDS.map(([v,x])=>el("option",{value:v,text:x}))), q=el("input",{type:"search",maxlength:"40",placeholder:"Salmon, curry, rice",autocomplete:"off",enterkeyhint:"search"}); C.value=f.c||""; K.value=f.k||""; q.value=f.q||"";
    C.onchange=()=>{ f.c=C.value; draw(); }; K.onchange=()=>{ f.k=K.value; draw(); }; q.oninput=()=>{ f.q=q.value; draw(); }; return el("div",{class:"tfind"},field("Cuisine",C),field("Kind",K),field("Search",q));
  }
  /* The no mushrooms rule, for anything typed: a dinner that has them, or is usually made with them */
  const mush=(t,r)=>{ const all=t+" "+(r&&r.own?r.lines.concat(r.steps).join(" "):""); return H.bans(all)?"This has mushrooms in. Pick something else.":H.often(all)?"This is often made with mushrooms. Check before you cook it.":""; }, NOPE="That has mushrooms in, and the planner keeps them out.";

  /* Where the top of HQ ends, so the seven nights can stay just under it */
  const topBar=document.querySelector(".top"), topEnd=()=>document.documentElement.style.setProperty("--ttop",(parseFloat(getComputedStyle(topBar).top)||0)+topBar.offsetHeight+"px");
  if(window.ResizeObserver&&topBar) new ResizeObserver(topEnd).observe(topBar);

  /* Why a day wants something quick: something on at teatime, or one of them at the café late */
  function busy(k){
    const o=F().dayOf(k).find(o=>o.d.time&&!o.done&&(o.d.time>="15:30"||(o.d.end||"")>"15:30")&&o.d.time<="18:30"); if(o) return o.d.text+" at "+o.d.time;
    const w=F().two().map(id=>[id,F().shift(id,k)]).find(x=>x[1]&&x[1].e>="17:00"); return w?(w[0]===S.me.id?"You’re":F().first(w[0])+" is")+" at the café until "+w[1].e:"";
  }
  const most=(k,i)=>busy(k)?30:i<5?60:i===5?90:999;
  const recent=()=>Object.values(S.family).filter(d=>d.kind==="tea"&&d.day>=addDays(monday(),-14)&&d.day<addDays(monday(),14)).map(d=>(d.ex||{}).r).filter(Boolean);
  const empty=k=>k>=today()&&!doc(k).text;
  function think(only){
    const D=week(), keep=k=>only?k!==only:!!hand[k]&&!!idea(k), days=D.map((k,i)=>({k,wd:i+1,most:most(k,i),has:doc(k).text?(doc(k).ex||{}).r||true:k<today()?true:keep(k)?ideas[k]||true:false,sort:H.guess(doc(k).text||"")})), typed=D.filter(k=>doc(k).text&&!rec(k)).flatMap(k=>H.like(doc(k).text));
    const now=D.map(k=>ideas[k]).filter(Boolean), got=H.suggest(days,set().no,recent().concat(typed,passed,now),null,hearts()); if(only){ if(got[only]){ ideas[only]=got[only]; delete hand[only]; } } else D.forEach(k=>{ if(!keep(k)){ drop(k); if(got[k]) ideas[k]=got[k]; } }); passed=passed.concat(now).slice(-10);
  }
  const fresh=()=>week().filter(k=>empty(k)&&idea(k)); /* an idea is dropped if the day has been filled since */

  async function use(){ /* true once they're saved */
    const L=fresh().map(k=>({day:k,r:ideas[k],text:H.one(ideas[k]).n})); if(!L.length||saving) return false; saving=true; try{ if(!await F().op({op:"famTeas",teas:L})) return false; } finally{ saving=false; }
    const not=L.filter(x=>(doc(x.day).ex||{}).r!==x.r); L.forEach(x=>{ if(ideas[x.day]===x.r) drop(x.day); }); toast(not.length?not.map(x=>name(x.day)).join(" and ")+" already had a dinner, so that one stays":"Dinners saved"); render(); return true;
  }

  /* ---------- the page ---------- */
  function card(k,i){
    const saved=!!doc(k).text, r=saved?rec(k):empty(k)?idea(k):null, thought=!saved&&!!r, past=k<today(), why=!past&&busy(k), t=saved?doc(k).text:r?r.n:past?"Nothing planned":"Nothing yet";
    const bad=saved&&!past&&mush(t,r), body=[el("span",{class:"tday"},el("b",{text:name(k)}),thought&&el("span",{class:"tag plain",text:hand[k]?"Picked":"Idea"})),el("span",{class:"tname"+(saved||r?"":" none"),text:t}),r&&el("span",{class:"small",text:r.m+" minutes. "+r.say}),why&&el("span",{class:"small twhy",text:(r&&r.m<=30?"A quick one: ":"Busy day: ")+why}),bad&&el("span",{class:"small tbad",text:bad})];
    return el("div",{class:"tcard"+(thought?" idea":"")+(past?" past":"")+(k===today()?" now":""),"data-day":k},r?el("button",{type:"button",class:"tmain","aria-label":name(k)+": "+t+". See the recipe",onclick:()=>recipe(r.id,k)},body,el("span",{class:"tsee",text:"See the recipe"})):el("div",{class:"tmain"},body),
      !past&&el("div",{class:"tacts"},thought&&el("button",{class:"btn ghost",type:"button",text:"Swap","aria-label":"Swap "+name(k)+"’s idea",onclick:()=>{ const was=ideas[k]; think(k); if(ideas[k]===was) toast("That’s the only one that fits. Tap “Choose”."); render(); const b=document.querySelector('.tcard[data-day="'+k+'"] .tacts .btn'); if(b) b.focus({preventScroll:true}); }}),el("button",{class:"btn ghost",type:"button",text:saved?"Change":"Choose","aria-label":(saved?"Change ":"Choose ")+name(k)+"’s dinner",onclick:()=>pick(k)})));
  }
  function plan(){
    const D=week(), now=dayKey(mondayOf(new Date())), step=n=>{ at=addDays(monday(),n*7); if(at===now) at=null; render(); }, s=set(), ideaDays=fresh(), gaps=D.filter(empty), cook=D.filter(k=>k>=today()&&rec(k)), onList=Object.values(S.family).some(d=>d.kind==="shop"&&!d.done&&d.day===monday());
    const past=D[6]<today(), shopBtn=main=>btnTo(onList?"Update the shopping list":"Make the shopping list",list,main);
    return [el("button",{class:"btn quiet backbtn",type:"button",text:"‹ Home rota",onclick:()=>go("home","family")}),
      el("div",{class:"fhead"},el("h2",{text:"Dinner planner"}),el("div",{class:"fnav"},el("button",{class:"fstep",type:"button",text:"‹","aria-label":"The week before",onclick:()=>step(-1)}),el("b",{"aria-live":"polite",text:F().span(D[0],D[6])}),el("button",{class:"fstep",type:"button",text:"›","aria-label":"The week after",onclick:()=>step(1)}),at&&btnTo("This week",()=>{ at=null; render(); }))),
      F().down(),el("p",{class:"tsayso",text:"Pick a dish for each night and HQ writes the shopping list. Or let HQ pick for you: busy days get quick ones. None of HQ’s recipes use mushrooms."}),wait(),
      el("div",{class:"tset"},el("span",{class:"grow"},el("b",{text:"For "+s.n}),s.no.length?". Leaving out "+s.no.map(x=>(H.NO.find(n=>n[0]===x)||["",x])[1].toLowerCase()).join(", "):". Nothing left out"),el("button",{class:"btn ghost",type:"button",text:"Change","aria-label":"Change who’s eating and what to leave out",onclick:choose})),
      !past&&el("div",{class:"bar tbar"},ideaDays.length?[btnTo(ideaDays.length===1?"Use this dinner":"Use these dinners",use,true),ideaDays.length<gaps.length&&btnTo("Carry on picking",choosing),ideaDays.some(k=>!hand[k])&&btnTo("Show me different ones",()=>{ think(); render(); })]:[gaps.length>0&&btnTo("Pick your dinners",choosing,true),gaps.length>0&&btnTo("Let HQ pick",()=>{ think(); render(); if(!fresh().length) toast("Nothing fits what you’ve left out. Tap “Change” at the top."); }),cook.length>0?shopBtn(!gaps.length):onList&&H.full&&btnTo("Take this week’s dinner shopping off the list",()=>F().op({op:"famTeaShop",day:monday(),clear:true},"Taken off the list"))]),
      el("div",{class:"tgrid"},D.map(card)),el("button",{class:"row plain tfavgo",type:"button",onclick:()=>page("teafav")},el("span",{class:"grow"},el("span",{class:"label",text:"Our favourites"+(favs().length?" ("+favs().length+")":"")}),el("span",{class:"small muted",text:"Dishes you love, and your own recipes"})),el("span",{"aria-hidden":"true",text:"›"})),el("div",{class:"fbot"},F().shop())];
  }

  /* ---------- lots of dishes, and one tap for each night ---------- */
  const mix=(id,w)=>{ let h=7; for(const c of w+id) h=(h*31+c.charCodeAt(0))>>>0; return h%9973; }; /* a new order each week, the same for both of them */
  const heart=r=>r.own?null:el("button",{class:"theart",type:"button","aria-pressed":String(loved(r)),"aria-label":(loved(r)?"Take out of our favourites: ":"Add to our favourites: ")+r.n,text:loved(r)?"♥":"♡",onclick:()=>F().op({op:"famFav",id:r.id,on:!loved(r)},loved(r)?"Taken out of favourites":"In your favourites")});
  function dish(r,cur,D){
    const on=D.filter(k=>ideas[k]===r.id), slow=cur&&busy(cur)&&r.m>30;
    return el("div",{class:"tcard tdish"+(on.length?" idea":""),"data-dish":r.id},el("button",{type:"button",class:"tmain","aria-label":r.n+(on.length?", picked for "+on.map(name).join(" and "):"")+(on.length&&!day?". Take it off":cur?". Pick it for "+name(cur):""),onclick:()=>take(r.id)},on.length>0&&el("span",{class:"tag ok",text:on.map(name).join(", ")}),el("span",{class:"tname",text:r.n}),el("span",{class:"small",text:r.m+" minutes. "+r.say}),el("span",{class:"small muted",text:r.own?"Our own":r.c}),slow&&el("span",{class:"small twhy",text:"Long for "+name(cur)+": "+busy(cur)})),
      el("div",{class:"tacts"},el("button",{class:"btn quiet",type:"button",text:"See the recipe","aria-label":"See the recipe: "+r.n,onclick:()=>recipe(r.id)}),heart(r)));
  }
  /* A tap gives the dish to the night being picked, then moves to the next empty one. Tapping it again takes it off, unless a night was tapped first: then it can be had twice. Nothing is swapped once every night is full, until a night is tapped. */
  function take(id){
    const D=week().filter(empty), cur=now1(D), on=D.filter(k=>ideas[k]===id).pop(), off=day&&D.includes(day)?ideas[day]===id&&day:on; if(off){ drop(off); if(!day) last=null; } else if(!cur) return toast("Every night has a dinner. Tap a day at the top to change it."); else { ideas[cur]=id; hand[cur]=1; last=cur; day=null; }
    const b=document.activeElement&&document.activeElement.closest&&document.activeElement.closest("[data-dish]"), was=b&&b.dataset.dish; render(); const c=was&&document.querySelector('[data-dish="'+was+'"] .tmain'); if(c) c.focus({preventScroll:true});
  }
  const now1=D=>{ if(D.includes(day)) return day; const i=D.indexOf(last)+1; return D.slice(i).concat(D.slice(0,i)).find(k=>!idea(k))||null; };
  function picking(){
    if(topBar) topEnd(); const all=week(), D=all.filter(empty), cur=now1(D), n=fresh().length, had=recent(), s=set(), res=el("div");
    const draw=()=>{ const fv=favs().filter(r=>H.fits(r,filt)), ids=fv.map(r=>r.id), L=H.allowed(s.no).filter(r=>!r.own&&!ids.includes(r.id)&&H.fits(r,filt)).sort((a,b)=>had.includes(a.id)-had.includes(b.id)||mix(a.id,monday())-mix(b.id,monday())), show=L.slice(0,more||12), any=filt.c||filt.k||(filt.q||"").trim();
      res.replaceChildren(...[(fv.length>0||!any)&&el("h3",{text:"Our favourites"}),fv.length?el("div",{class:"tgrid"},fv.map(r=>dish(r,cur,D))):!any&&el("p",{class:"muted",text:"None yet. Tap ♡ on a dish you like, or add your own."}),!any&&el("div",{class:"bar"},btnTo("Add one of our own",()=>meal())),
        el("h3",{"aria-live":"polite",text:any?(fv.length?L.length+" more":L.length)+(L.length===1?" dish":" dishes"):"This week’s ideas"}),show.length?el("div",{class:"tgrid"},show.map(r=>dish(r,cur,D))):el("p",{class:"muted",text:"Nothing else fits that."}),L.length>show.length&&el("div",{class:"bar"},btnTo("Show "+Math.min(24,L.length-show.length)+" more",()=>{ more=(more||12)+24; draw(); }))].filter(Boolean)); }; draw();
    const done=async()=>{ if(await use()&&S.tab==="family"&&S.cat==="teapick"&&!document.querySelector("dialog[open]")){ page("teas"); list(); } };
    return [el("button",{class:"btn quiet backbtn",type:"button",text:"‹ Dinner planner",onclick:()=>page("teas")}),el("div",{class:"fhead"},el("h2",{text:"Pick your dinners"}),el("b",{text:F().span(all[0],all[6])})),F().down(),
      D.length?el("section",{class:"tpick"},el("div",{class:"tnights",role:"group","aria-label":"Which night"},all.map(k=>{ const e=empty(k), r=e?idea(k):null, t=e?r?r.n:"":doc(k).text; return el("button",{type:"button",class:"tnight"+(t?" has":""),disabled:!e,"aria-pressed":String(k===cur),"aria-label":longDate(k)+": "+(t||(e?"nothing yet":"gone")),onclick:()=>{ day=k; render(); }},el("b",{text:DAYN[wday(k)-1]}),el("span",{text:t||(e?"?":"–")})); })),
        el("div",{class:"tnow"},el("p",{"aria-live":"polite"},n===D.length&&!cur?[el("b",{text:"That’s every night sorted."})," Tap a day to change it"]:["Tap a dish for ",el("b",{text:cur?name(cur):""})],cur&&busy(cur)&&". "+busy(cur)+", so a quick one is best"),n>0&&btnTo("Save "+n+(n===1?" dinner":" dinners")+" and make the list",done,true)))
        :el("p",{class:"banner",text:"Every night that’s left this week has a dinner. Go back to change one, or pick another week."}),
      wait(),filters(filt,()=>{ more=false; draw(); },true),res];
  }

  /* ---------- favourites, and dishes of their own ---------- */
  function favPage(){
    const M=meals(), L=H.R.filter(r=>hearts().includes(r.id)), row=r=>el("div",{class:"row"},el("button",{class:"grow plain",type:"button",onclick:()=>recipe(r.id)},el("span",{class:"label",text:r.n}),el("span",{class:"small muted",text:r.m+" minutes"+(r.own&&!r.lines.length?". Nothing on its shopping list yet":"")}),mush(r.n,r)&&el("span",{class:"small tbad",text:mush(r.n,r)})),r.own?el("button",{class:"btn ghost",type:"button",text:"Change","aria-label":"Change "+r.n,onclick:()=>meal(r.id)}):heart(r));
    return [el("button",{class:"btn quiet backbtn",type:"button",text:"‹ Dinner planner",onclick:()=>page("teas")}),el("div",{class:"fhead tfav"},el("h2",{text:"Our favourites"})),F().down(),el("p",{class:"tsayso",text:"These come first when you pick your dinners. Put your own dishes in too, and what they need goes on the shopping list."}),el("div",{class:"bar"},btnTo("Add one of our own",()=>meal(),true)),
      el("h3",{text:"Our own dishes"}),M.length?el("div",{class:"tcard"},M.map(row)):el("p",{class:"muted",text:"None yet."}),el("h3",{text:"From HQ’s recipes"}),L.length?el("div",{class:"tcard"},L.map(row)):el("p",{class:"muted",text:"None yet. Tap ♡ on any recipe."})];
  }
  function meal(id){
    const d=id?S.family[id]:null; if(id&&!d) return toast("That was removed."); const x=(d&&d.ex)||{}, v=d?d.v||0:undefined, nm=el("input",{type:"text",maxlength:"120",value:d?d.text:"",autocomplete:"off"}), m=el("input",{type:"number",min:"5",max:"600",inputmode:"numeric",value:String(x.m||30)}), n=el("input",{type:"number",min:"1",max:"12",inputmode:"numeric",value:String(x.feeds||set().n)}), ing=el("textarea",{rows:"6",placeholder:"500g minced beef\n2 onions\n1 tin chopped tomatoes\nSalt"}), st=el("textarea",{rows:"5"}); ing.value=(x.ing||[]).join("\n"); st.value=(x.steps||[]).join("\n"); let going=false;
    const cut=t=>t.value.split("\n").map(l=>l.trim()).filter(Boolean), send=async()=>{ if(!nm.value.trim()){ toast("Type what it’s called."); return nm.focus(); } const I=cut(ing), T=cut(st); if(H.bans([nm.value,...I,...T].join("\n"))) return toast(NOPE); if(I.length>40||T.length>25||I.some(l=>l.length>100)||T.some(l=>l.length>500)) return toast("That’s too long to keep. Up to 40 things, 25 steps, and shorter lines."); if(going) return; going=true; try{ if(await F().op({op:"famMeal",id,v,data:{text:nm.value.trim(),m:+m.value,feeds:+n.value,ing:I,steps:T}},d?"Saved":"In your favourites")) closeDlg(); } finally{ going=false; } };
    F().dlg(d?"Change your dish":"Add one of our own",[field("What’s it called?",nm),el("div",{class:"ttwo"},field("Minutes to make",m),field("How many it feeds",n)),field("What goes in it, one thing on each line",ing),field("How to make it, one step on each line (optional)",st),el("p",{class:"small muted",text:"Put the amount first, like 500g or 2, and HQ works it out for however many are eating."})],
      [btnTo("Save",send,true),d&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>F().sure("Remove "+d.text+"?","It goes from your favourites for both of you. Days it’s already on keep its name.","Remove",()=>F().op({op:"famDel",id},"Removed"))}),cancelBtn()]);
  }
  /* Draws the page again once the dishes are in: after an open box is shut, and without losing the place in the search */
  function again(){ if(S.tab!=="family"||!/^tea/.test(S.cat)) return; const d=document.querySelector("dialog[open]"); if(d) return d.addEventListener("close",again,{once:true}); const q=document.activeElement, at=q&&q.matches(".tfind input")?q.selectionStart:null; render(); if(at!==null){ const n=document.querySelector(".tfind input"); if(n){ n.focus({preventScroll:true}); n.setSelectionRange(at,at); } } }
  const view=()=>{ if(!H.full&&!missed) load().then(again); H.own(meals()); const gone=Object.keys(ideas).filter(k=>!idea(k)); gone.forEach(drop); if(gone.length) setTimeout(()=>toast("A dish you picked for "+gone.map(name).join(" and ")+" has been removed. Pick something else."),0); return S.cat==="teapick"?picking():S.cat==="teafav"?favPage():plan(); };

  /* ---------- one recipe ---------- */
  function recipe(id,k,n0){
    H.own(meals()); const r=H.one(id); if(!r) return; const lab=H.labels(r), bad=mush(r.n,r); let n=n0||set().n; const ul=el("ul",{class:"ting"}), b=el("b",{"aria-live":"polite"}), draw=()=>{ b.textContent="For "+n; ul.replaceChildren(...H.needs(r,n).map(x=>el("li",{text:x}))); }, step=(t,d,say)=>el("button",{class:"fstep",type:"button",text:t,"aria-label":say,onclick:()=>{ n=Math.min(12,Math.max(1,n+d)); draw(); }}); draw();
    F().dlg(r.n,[el("p",{class:"muted",text:(k?name(k)+". ":"")+(r.c?r.c+". ":"")+r.m+" minutes, start to finish"}),bad&&el("p",{class:"banner",text:bad}),el("div",{class:"trec"},el("section",null,el("div",{class:"tfor"},el("h3",{text:"What you need"}),el("span",{class:"fnav"},step("−",-1,"One fewer"),b,step("+",1,"One more"))),ul,(lab.length>0||r.own)&&el("p",{class:"small tlab",text:"Read the label for mushrooms on "+(lab.length?lab.join(", ").replace(/, ([^,]*)$/," and $1"):"anything ready-made")+"."})),
      el("section",null,el("h3",{text:"What to do"}),r.steps.length?el("ol",{class:"tdo"},r.steps.map(s=>el("li",{text:s}))):el("p",{class:"muted",text:"Nothing written down yet."}))),el("p",{class:"small",text:(H.raw(r)?"Wash your hands, knife and board after touching raw meat or fish. ":"")+(r.ing.ricep?"Don’t keep leftovers of this one. The rice has been cooked once already.":"Leftovers: into the fridge within 2 hours, eat within 2 days, and if you heat them up, do it once, until steaming hot in the middle."+(r.ing.rice||r.ing.risrice||r.own&&/\b(rice|risotto|arborio|paella)\b/i.test(r.n+" "+r.lines.join(" "))?" Rice is different: into the fridge within 1 hour, and eat it within 1 day.":""))}),el("p",{class:"small muted",text:"HQ doesn’t check these recipes for allergies. If anyone has one, read every packet. Cooking a lot more or less than 4? The times may change, so go by how it looks."}),!!r.ing.honey&&el("p",{class:"small",text:"Leave the honey out for a baby under 1."})],
      [k&&k>=today()&&btnTo(doc(k).text?"Change this dinner":"Choose something else",()=>pick(k)),r.own?btnTo("Change the recipe",()=>meal(r.id)):btnTo(loved(r)?"♥ In our favourites":"♡ Add to our favourites",async e=>{ const b=e.currentTarget, on=!loved(r); if(await F().op({op:"famFav",id:r.id,on})) b.textContent=on?"♥ In our favourites":"♡ Add to our favourites"; }),el("button",{class:"btn",type:"button",text:"Close",onclick:closeDlg})],true);
  }

  /* ---------- choosing one yourself ---------- */
  function pick(k){
    const was=doc(k), t=el("input",{type:"text",maxlength:"120",value:was.text||"",enterkeyhint:"done",autocomplete:"off"}); const f={}; let going=false;
    const put=async(text,r)=>{ if(H.bans(text)) return toast(NOPE); if(going) return; going=true; try{ if(await F().op({op:"famTea",day:k,text,r:r||"",was:was.text||""})){ drop(k); closeDlg(); render(); } } finally{ going=false; } }, own=()=>{ const v=t.value.trim(); if(!v) return t.focus(); put(v,v===was.text?(was.ex||{}).r:""); }; t.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); own(); } });
    const L=el("div",{class:"tlist"}), lim=most(k,wday(k)-1);
    const draw=()=>{ const A=H.allowed(set().no).filter(r=>H.fits(r,f)).sort((a,b)=>loved(b)-loved(a)||(a.m>lim)-(b.m>lim)||a.n.localeCompare(b.n)); L.replaceChildren(...(A.length?A.map(r=>el("button",{class:"row plain",type:"button",onclick:()=>put(r.n,r.id)},el("span",{class:"grow"},el("span",{class:"label",text:(loved(r)?"♥ ":"")+r.n}),el("span",{class:"small muted",text:r.say})),el("span",{class:"small",text:r.m+" min"}))):[el("p",{class:"muted",text:"Nothing fits that."})])); }; draw(); if(!H.full) load().then(()=>{ if(L.isConnected) draw(); });
    F().dlg("What’s for dinner?",[el("p",{class:"muted",text:k===today()?"Today":longDate(k)}),field("Dinner",t),el("div",{class:"chips"},["Takeaway","Leftovers","Eating out"].map(x=>el("button",{class:"chip",type:"button",text:x,onclick:()=>put(x)}))),el("h3",{text:"Or pick one with a recipe"}),filters(f,draw,true),L],
      [btnTo("Save",own,true),was.text&&btnTo("Leave it empty",()=>put("")),cancelBtn()]);
  }
  /* A tea tapped on the calendar: the recipe if there is one, or the box to choose */
  const tap=async k=>{ if(lost(k)){ const was=S.me, tab=S.tab; await load(); if(S.me!==was||S.tab!==tab||document.querySelector("dialog[open]")) return; if(lost(k)) return toast(SORRY); } const r=rec(k); return r?recipe(r.id,k):pick(k); };

  /* ---------- who's eating, and what to leave out ---------- */
  function choose(){
    const s=set(); let n=s.n, no=s.no.slice(); const b=el("b",{"aria-live":"polite",text:String(n)}), step=(t,d,say)=>el("button",{class:"fstep",type:"button",text:t,"aria-label":say,onclick:()=>{ n=Math.min(12,Math.max(1,n+d)); b.textContent=String(n); }});
    const c=el("div",{class:"chips",role:"group","aria-label":"Leave out"},H.NO.map(([v,x])=>{ const p=el("button",{class:"chip",type:"button","aria-pressed":String(no.includes(v)),text:x,onclick:()=>{ no=no.includes(v)?no.filter(y=>y!==v):no.concat(v); p.setAttribute("aria-pressed",String(no.includes(v))); }}); return p; }));
    F().dlg("Who’s eating, and what to leave out",[el("p",{class:"f",text:"How many are eating?"}),el("div",{class:"fnav"},step("−",-1,"One fewer"),b,step("+",1,"One more")),el("p",{class:"f",text:"Leave these out of the ideas"}),c,el("p",{class:"small muted",text:"This is for things you don’t like. Don’t use it for an allergy: it only hides recipes by their main ingredients, and it doesn’t change dinners you’ve already planned."})],
      [btnTo("Save",async()=>{ if(await F().op({op:"famTeaSet",n,no},"Saved")){ closeDlg(); if(no.slice().sort().join()!==s.no.slice().sort().join()){ if(fresh().some(k=>!hand[k])) think(); } render(); } },true),cancelBtn()]);
  }

  /* ---------- the shopping list ---------- */
  async function list(){
    if(!H.full){ const was=S.me, cat=S.cat; await load(); if(S.me!==was||S.cat!==cat||document.querySelector("dialog[open]")) return; if(week().some(k=>k>=today()&&lost(k))) return toast(SORRY); }
    const D=week().filter(k=>k>=today()&&rec(k)), none=week().filter(k=>k>=today()&&(doc(k).ex||{}).r&&!(rec(k)&&(!rec(k).own||rec(k).lines.length))).map(k=>doc(k).text), n=set().n, G=H.shop(D.map(k=>rec(k).id),n), all=G.flatMap(g=>g.items), mon=monday(), have=new Set(G.filter(g=>g.s==="have").flatMap(g=>g.items));
    /* unticked to begin with: what is usually in, what was bought for this week if it was enough, what was typed by hand, and what they said last time they had. Anything still waiting to be bought for this week stays ticked. */
    const SH=Object.values(S.family).filter(d=>d.kind==="shop"), got=((S.family.main||{}).ex||{}).got||{}, why={}, off=new Set(), left=SH.filter(d=>d.day===mon&&!d.done);
    all.forEach(x=>{ const k=H.key(x), same=SH.filter(d=>H.key(d.text)===k), wait=same.some(d=>d.day===mon&&!d.done), B=same.filter(d=>d.day===mon&&d.done), sum=B.reduce((a,d)=>a+H.much(d.text),0), typed=same.find(d=>d.day!==mon&&!d.done);
      if(B.length) why[x]="Bought: "+B.map(d=>d.text).join(", ")+(sum&&sum<H.much(x)?". You need more now":""); else if(typed) why[x]="On the list already: "+typed.text; else if(got.day===mon&&!have.has(x)&&(got.l||[]).includes(k)) why[x]="You said you had this";
      if(!wait&&(B.length?!(sum&&sum<H.much(x)):typed||why[x]||have.has(x))) off.add(x); });
    /* With nothing ticked, what this week put on before can still be taken off */
    const go1=btnTo("",async()=>{ const L=all.filter(x=>!off.has(x)); if(await F().op({op:"famTeaShop",day:mon,items:L,clear:!L.length,got:all.filter(x=>off.has(x)&&!have.has(x)&&!/^(Bought|On the)/.test(why[x]||"")).map(H.key)},L.length?"On the shopping list":"Taken off the list")) closeDlg(); },true), count=()=>{ const c=all.length-off.size; go1.textContent=c?"Add "+c+(c===1?" thing":" things"):left.length?"Take the rest off the list":"Nothing ticked"; go1.disabled=!c&&!left.length; }; count();
    const one=x=>{ const t=el("button",{class:"tick",type:"button"}), row=el("button",{class:"grow plain label",type:"button",tabindex:"-1","aria-hidden":"true",onclick:()=>t.click()},x,H.ready(x)&&el("span",{class:"small muted twhy1",text:"Read the label for mushrooms"}),why[x]&&el("span",{class:"small muted twhy1",text:why[x]})), draw=()=>{ const on=!off.has(x); t.setAttribute("aria-pressed",String(on)); t.setAttribute("aria-label",(on?"Leave off: ":"Add: ")+x); t.textContent=on?"✓":""; }; t.onclick=()=>{ off.has(x)?off.delete(x):off.add(x); draw(); count(); }; draw(); return el("div",{class:"row"},t,row); };
    F().dlg("What you need to buy",[el("p",{class:"muted",text:D.length+(D.length===1?" dinner":" dinners")+" for "+n+": "+D.map(k=>doc(k).text).join(", ")+"."}),none.length>0&&el("p",{class:"banner",text:"HQ doesn’t know what goes in "+none.join(" or ")+", so add what you need for it yourself."}),el("p",{text:"Untick anything you’ve already got."}),el("div",{class:"tshop"},G.map(g=>el("section",null,el("h3",{text:g.name}),g.s==="have"&&el("p",{class:"small muted",text:"Tick any you’ve run out of."}),g.items.map(one)))),el("p",{class:"small muted",text:"If you change the dinners, do this again. It swaps what it added for this week, and leaves anything you typed or ticked."})],[go1,cancelBtn()],true);
  }

  /* ---------- the shopping list, in the order of the shop ---------- */
  const ord=()=>((S.family.main||{}).ex||{}).ord, walk=L=>H.walk(L,ord(),d=>d.text), note=t=>H.ready(t)?"Read the label for mushrooms":"";
  const left=()=>Object.values(S.family).filter(d=>d.kind==="shop"&&!d.done).sort((a,b)=>a.at-b.at);
  const words=()=>walk(left()).map(g=>g.name.toUpperCase()+"\n"+g.items.map(d=>"- "+d.text+(note(d.text)?" (read the label for mushrooms)":"")).join("\n")).join("\n\n");
  function pdf(){ const G=walk(left()); return Paper.pdf(el("div",{class:"dlg tlistp"},el("h2",{text:"Shopping list"}),el("p",{class:"muted",text:niceDate(today())}),el("div",{class:"tcols"},G.map(g=>el("section",null,el("h3",{text:g.name}),g.items.map(d=>el("div",{class:"tline"},el("span",{class:"tbox"}),el("span",{text:d.text+(note(d.text)?" (read the label for mushrooms)":"")}))))))),{h:"Shopping list",can:"It’s ready. Press “Share” to send it, print it or keep it in Files.",no:"It’s ready. Save it, then open it to print or send.",share:"Share",bad:"HQ couldn’t make the PDF. Use “Copy the list” instead."}); }
  function sections(){
    let L=H.order(ord()).map(a=>a[0]); const nm=s=>H.AISLES.find(a=>a[0]===s)[1], box=el("div",{class:"tsecs"}); let going=false;
    const draw=at=>{ box.replaceChildren(...L.map((s,i)=>{ const p=el("select",{"aria-label":"Place of "+nm(s)},L.map((_,j)=>el("option",{value:String(j),text:String(j+1)}))); p.value=String(i); p.onchange=()=>{ L.splice(i,1); L.splice(+p.value,0,s); draw(s); }; return el("div",{class:"row","data-s":s},p,el("span",{class:"grow label",text:nm(s)})); })); if(at){ const x=box.querySelector('[data-s="'+at+'"]'); x.querySelector("select").focus({preventScroll:true}); x.scrollIntoView({block:"nearest"}); } }; draw();
    const send=async l=>{ if(going) return; going=true; try{ if(await F().op({op:"famOrder",l},"Saved for both of you")) closeDlg(); } finally{ going=false; } };
    F().dlg("The order you walk round the shop",[el("p",{text:"Change a number to move that section. Number 1 is the first one you come to."}),el("p",{class:"small muted",text:"HQ started with a usual supermarket order. It hasn’t got a plan of your shop."}),box],[btnTo("Save",()=>send(L),true),ord()&&btnTo("Back to the usual order",()=>send([])),cancelBtn()]);
  }
  const tools=()=>el("div",{class:"bar tlistb"},btnTo("Copy the list",()=>copyText(words(),"Copied. Paste it anywhere")),btnTo("Save as PDF",pdf),btnTo("Change the shop order",sections));
  return {walk,note,tools,view,go:open,tap,nudge,reset:()=>{ at=null; ideas={}; hand={}; passed=[]; day=last=null; filt={}; more=false; H.own([]); }};
})();
