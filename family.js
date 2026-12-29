"use strict";
/* ---- The home rota ----
   Family life for two people: who's doing what, the children, tea and the shopping. The server only sends it to those two sign-ins (S.me.fam).
   What it holds is never searched, never emailed and never kept on the device. All words go in as plain text. */
const Fam=(()=>{
  const on=()=>!!(S.me&&S.me.fam), all=()=>Object.keys(S.family||{}).map(id=>Object.assign({id:id},S.family[id])), main=()=>(S.family||{}).main||{}, kids=()=>main().kids||[], hols=()=>main().hols||[];
  const mate=()=>on()?S.me.fam.withId:"", first=id=>{ const m=S.team.find(x=>x.id===id); return m?m.name.split(" ")[0]:"Someone"; }, two=()=>[S.me.id,mate()].filter(Boolean);
  const nameOf=w=>w==="both"?"Both of you":!w?"Needs someone":w===S.me.id?"You":first(w), colour=w=>w==="both"?"both":!w?"none":w===S.me.id?S.me.fam.first?"b":"a":S.me.fam.first?"a":"b"; /* each person keeps the same colour on both sign-ins */
  const things=()=>all().filter(d=>d.kind==="job"||d.kind==="event"), op=(o,say)=>save([o]).then(r=>{ if(r&&say) toast(say); return !!r; });
  let filter="", at=null, addTo="", sel=null, draft="", draftWho=null;
  /* Notes about the site are kept in the main Sheet, where other directors can read them, so a note about anything here never copies the family's words */
  const famDlg=(...a)=>{ openDlg(...a); $("dlg").dataset.home="1"; }, famSure=(...a)=>{ confirmDlg(...a); $("dlg").dataset.home="1"; };
  const hush=n=>$("dlg").open?!!$("dlg").dataset.home:S.tab==="family"||!!(n&&n.closest&&n.closest(".fam"))||!!(n&&n.querySelector&&n.querySelector(".fam"));

  /* ---------- one thing on one day ---------- */
  const keyOf=(d,k)=>d.repeat?k:"once";
  function on1(d,k){ const x=(d.ex||{})[keyOf(d,k)]||{}; return {d:d,k:k,x:x,who:"who" in x?x.who:d.who||"",done:!!x.done,ask:x.ask||null}; }
  const mins=t=>{ const [h,m]=t.split(":").map(Number); return h*60+m; }, has=(o,id)=>o.who===id||o.who==="both";
  const order=(a,b)=>(a.d.time||"99").localeCompare(b.d.time||"99")||a.d.at-b.d.at;
  function dayOf(k){ return things().filter(d=>famFalls(d,k,hols())).map(d=>on1(d,k)).sort(order); }
  const late=()=>things().filter(d=>d.kind==="job"&&!d.repeat&&d.day&&d.day<today()).map(d=>on1(d,d.day)).filter(o=>!o.done).sort((a,b)=>a.k.localeCompare(b.k)||order(a,b));
  const undated=()=>things().filter(d=>!d.day).map(d=>on1(d,"")).filter(o=>!o.done||isToday(o.x.done.at)).sort(order);
  /* café shifts that day, so a pick-up isn't given to someone who is working */
  const shift=(id,k)=>{ const r=rotaFor(keyDate(k)).find(x=>x.m.id===id); return r&&r.s&&r.s.s&&r.s.e?r.s:null; };
  /* Two timed things for one person at once. With no finish time, half an hour is assumed. */
  function clash(o,L){
    if(!o.d.time||o.done) return ""; const s=mins(o.d.time), e=o.d.end?mins(o.d.end):s+30, over=(a,b)=>s<b&&a<e;
    for(const id of two()){ if(!has(o,id)) continue; const other=L.find(p=>p!==o&&!p.done&&p.d.time&&has(p,id)&&over(mins(p.d.time),p.d.end?mins(p.d.end):mins(p.d.time)+30)); if(other) return "Same time as “"+other.d.text+"”";
      const w=shift(id,o.k); if(w&&over(mins(w.s),mins(w.e))) return (id===S.me.id?"You’re":first(id)+" is")+" at the café "+w.s+" to "+w.e; }
    return "";
  }
  const repeats=d=>!d.repeat?"":d.repeat==="year"?"every year":d.repeat==="days"&&d.days==="12345"?"every weekday":repeatWord(Object.assign({due:d.day},d));

  /* ---------- rows ---------- */
  const pill=w=>el("span",{class:"fwho f-"+colour(w),text:nameOf(w)}), wants=o=>o.ask&&!o.ask.no&&o.ask.by!==S.me.id;
  const tick=o=>{ const x=S.family[o.d.id]; if(!x) return; const k=keyOf(o.d,o.k), was=x.ex, now=!o.done; x.ex=Object.assign({},x.ex); x.ex[k]=Object.assign({},x.ex[k]); if(now) x.ex[k].done={by:S.me.id,at:Date.now()}; else delete x.ex[k].done; render(true);
    op({op:"famTick",id:o.d.id,day:o.k,done:now}).then(ok=>{ if(!ok&&S.family[o.d.id]){ S.family[o.d.id].ex=was; render(true); } }); };
  const give=(o,w,say)=>op({op:"famGive",id:o.d.id,day:o.k,who:w},say||(w===S.me.id?"It’s yours":w==="both"?"It’s for both of you":w?"Now with "+first(w):"Needs someone"));
  function row(o,L,opt){
    opt=opt||{}; const d=o.d, c=clash(o,L||[]), lateNow=!d.repeat&&d.kind==="job"&&d.day&&d.day<today()&&!o.done, talk=(d.talk||[]).length;
    const sub=[opt.day&&d.day&&(d.day<today()?"Was "+shortDate(d.day):shortDate(d.day)),(d.kids||[]).join(" and "),repeats(d),d.notes&&"has a note",talk&&talk+(talk===1?" message":" messages"),o.done&&"done by "+(o.x.done.by===S.me.id?"you":first(o.x.done.by))].filter(Boolean).join(" · ");
    return el("div",{class:"row frow f-"+colour(o.who)+(o.done?" done":"")},
      d.kind==="job"?el("button",{class:"tick",type:"button","aria-pressed":String(o.done),"aria-label":(o.done?"Not done yet: ":"Done: ")+d.text,text:o.done?"✓":"",onclick:()=>tick(o)}):el("span",{class:"fdot","aria-hidden":"true"}),
      el("button",{class:"grow plain",type:"button",onclick:()=>open(d.id,o.k)},d.time&&el("b",{class:"ftime",text:d.time+(d.end?" to "+d.end:"")+" "}),el("span",{class:"label",text:d.text}),sub&&el("span",{class:"small muted",text:sub})),
      lateNow&&el("span",{class:"tag fail",text:"Late"}),c&&el("span",{class:"tag warn",text:c}),o.ask&&o.ask.by===S.me.id&&!o.done&&el("span",{class:"tag "+(o.ask.no?"fail":"plain"),text:o.ask.no?first(mate())+" can’t do it":"Asked "+first(mate())}),
      !o.who&&!o.done?el("button",{class:"btn ghost",type:"button",text:"I’ll do it","aria-label":"I’ll do it: "+d.text,onclick:()=>give(o,S.me.id)}):opt.who!==false&&pill(o.who));
  }
  /* Things waiting for this person's answer, on any day from today */
  function asked(){ const out=[]; things().forEach(d=>Object.keys(d.ex||{}).forEach(k=>{ const day=k==="once"?d.day||"":k; if(k!=="once"&&(k<today()||!famFalls(d,k,hols()))) return; const o=on1(d,day); if(wants(o)&&!o.done) out.push(o); })); return out.sort((a,b)=>(a.k||"9").localeCompare(b.k||"9")||order(a,b)); }
  const when=o=>o.k?(o.k===today()?"Today":o.k===addDays(today(),1)?"Tomorrow":shortDate(o.k))+(o.d.time?" at "+o.d.time:""):"Any day";
  const askRow=o=>el("div",{class:"row req"},el("div",{class:"grow"},el("div",{class:"small muted",text:first(mate())+" asks: can you do this one?"}),el("div",{class:"label",text:o.d.text}),el("div",{class:"small",text:when(o)})),
    el("div",{class:"acts"},el("button",{class:"btn",type:"button",text:"Yes, I’ll do it","aria-label":"Yes, I’ll do it: "+o.d.text,onclick:()=>op({op:"famReply",id:o.d.id,day:o.k,yes:true},"It’s yours")}),el("button",{class:"btn ghost",type:"button",text:"I can’t","aria-label":"I can’t: "+o.d.text,onclick:()=>op({op:"famReply",id:o.d.id,day:o.k,yes:false},first(mate())+" will see that you can’t")})));
  /* What the other one added or changed since "Got it" was last tapped */
  const DID={added:"Added",changed:"Changed",said:"Message on",asked:"Asked about",who:"Swapped who does",yes:"Said yes to",no:"Can’t do",skip:"Took one day off"};
  const fresh=()=>{ const seen=(main().seen||{})[S.me.id]||0; return things().filter(d=>d.edit>seen&&d.editBy&&d.editBy!==S.me.id).sort((a,b)=>b.edit-a.edit); };
  function news(){ const L=fresh(); if(!L.length) return null; const top=Math.max(...L.map(d=>d.edit));
    return el("div",{class:"fnews"},el("details",{class:"grow","data-k":"famnews"},el("summary",{text:"New from "+first(mate())+" ("+L.length+")"}),L.slice(0,8).map(d=>el("button",{class:"plain fnew",type:"button",onclick:()=>open(d.id,d.day)},(DID[d.what]||"Changed")+": "+d.text)),L.length>8&&el("div",{class:"small muted",text:"and "+(L.length-8)+" more"})),btnTo("Got it",()=>op({op:"famSeen",at:top}))); }

  /* ---------- tea ---------- */
  const tea=k=>(S.family["tea-"+k]||{}).text||"";
  const teaBtn=k=>el("button",{class:"fteab"+(tea(k)?"":" none"),type:"button","aria-label":"Tea on "+longDate(k)+": "+(tea(k)||"nothing planned"),onclick:()=>teaDlg(k)},el("span",{class:"small muted",text:"Tea"}),el("span",{text:tea(k)||"Add"}));
  function teaDlg(k){ const t=el("input",{type:"text",maxlength:"120",value:tea(k)}); const go1=async()=>{ if(await op({op:"famTea",day:k,text:t.value.trim()})) closeDlg(); }; t.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); go1(); } }); famDlg("What’s for tea?",[el("p",{class:"muted",text:k===today()?"Today":longDate(k)}),field("Tea",t)],[btnTo("Save",go1,true),cancelBtn()]); t.focus(); }

  /* ---------- shopping ---------- */
  function shop(open1){
    const L=all().filter(d=>d.kind==="shop").sort((a,b)=>!!a.done-!!b.done||a.at-b.at), n=L.filter(d=>!d.done).length, box=el("input",{type:"text",maxlength:"600",placeholder:"Milk, bread, bin bags","aria-label":"Add to the shopping list",enterkeyhint:"done",autocomplete:"off"}); box.value=addTo; box.addEventListener("input",()=>{addTo=box.value;});
    const add=async()=>{ const t=box.value.trim(); if(!t) return box.focus(); if(await op({op:"famShop",text:t})){ addTo=""; box.value=""; render(); const b=document.querySelector(".fshop input"); if(b) b.focus({preventScroll:true}); } }; box.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); add(); } });
    const got=d=>{ S.family[d.id].done=!d.done; S.family[d.id].doneAt=Date.now(); render(true); op({op:"famGot",id:d.id,done:!d.done}).then(ok=>{ if(!ok&&S.family[d.id]){ S.family[d.id].done=d.done; render(true); } }); };
    return el("details",{class:"fshop","data-k":"famshop",open:!!open1},el("summary",{text:"Shopping list"+(n?" ("+n+")":"")}),el("div",{class:"faddl"},box,btnTo("Add",add)),
      L.length?L.map(d=>el("div",{class:"row"+(d.done?" done":"")},el("button",{class:"tick",type:"button","aria-pressed":String(!!d.done),"aria-label":(d.done?"Not got: ":"Got: ")+d.text,text:d.done?"✓":"",onclick:()=>got(d)}),el("span",{class:"grow label",text:d.text}))):el("p",{class:"small muted",text:"Nothing to buy. Put a comma between things to add several."}));
  }

  /* ---------- the week, as a calendar ----------
     Seven days, Monday to Sunday, then the day that was tapped. The same thing shows on the dashboard and on the page of its own. The boxes go into one row of seven where there's room, and four then three where there isn't (family.css). */
  const down=()=>S.hrDown?el("p",{class:"banner",text:"The home rota can’t be reached just now, so this may be out of date. "+S.hrDown}):null;
  /* A little picture of each person if there is one, or their initial */
  const pics=()=>{ const P={}; all().forEach(d=>{ if(d.kind==="pic") P[d.who]=d.notes; }); return P; }, face1=(w,n)=>{ const src=pics()[w]; return src?el("img",{class:"fface pic",src:src,alt:""}):el("span",{class:"fface","aria-hidden":"true",text:n.charAt(0)}); };
  const face=w=>w==="both"?el("span",{class:"fduo"},two().map(id=>face1(id,first(id)))):!w?face1("","?"):w.startsWith("kid:")?face1(w,w.slice(4)):face1(w,first(w));
  const isLate=o=>o.d.kind==="job"&&!o.d.repeat&&!!o.d.day&&o.d.day<today()&&!o.done;
  function block(o,L){
    const d=o.d, c=clash(o,L), flag=isLate(o)?"Late":c?"Clash":o.ask&&!o.done?o.ask.no&&o.ask.by===S.me.id?"Can’t":"Asked":"";
    return el("button",{class:"fblk f-"+colour(o.who)+(o.done?" done":""),type:"button","aria-label":[d.text,d.time,nameOf(o.who),o.done&&"done",isLate(o)&&"late",c].filter(Boolean).join(", "),onclick:e=>{ e.stopPropagation(); open(d.id,o.k); }},
      el("span",{class:"ft"},el("span",{text:d.time||(o.done?"✓":"")}),face(o.who)),el("span",{class:"fx",text:d.text}),flag&&el("span",{class:"fflag"+(flag==="Late"||flag==="Can’t"?" bad":""),text:flag}));
  }
  function pick(k,type){ sel=k; draft=""; draftWho=null; render(); const p=document.querySelector(".fpanel"); if(p) p.scrollIntoView({block:"nearest"}); const b=document.querySelector(type?".fpanel .faddl input":".fday.on .fdh"); if(b) b.focus({preventScroll:true}); }
  const hol=k=>hols().some(h=>k>=h.from&&k<=h.to), MOST=4;
  function box(k,i,L,all,on,art){
    const more=L.length>MOST?L.length-MOST+1:0;
    return el("div",{class:"fday"+(k===today()?" now":"")+(on?" on":"")+(k<today()?" past":""),onclick:()=>pick(k)},
      el("button",{class:"fdh",type:"button","aria-pressed":String(on),"aria-label":longDate(k)+(k===today()?", today":"")+", "+(L.length?L.length+(L.length===1?" thing":" things")+" on":"nothing on"),onclick:e=>{ e.stopPropagation(); pick(k); }},el("b",{text:DAYN[i]}),el("i",{text:String(+k.slice(8))})),
      hol(k)&&el("span",{class:"fhols",text:"School hols"}),(more?L.slice(0,MOST-1):L).map(o=>block(o,all)),more>0&&el("button",{class:"fmore",type:"button","aria-label":more+" more on "+longDate(k),text:"+"+more+" more",onclick:e=>{ e.stopPropagation(); pick(k); }}),
      art&&Art.img("art-bowl"),!L.length&&el("span",{class:"fnil",text:"Nothing on"}),
      el("button",{class:"fplus",type:"button","aria-label":"Add to "+longDate(k),text:"+",onclick:e=>{ e.stopPropagation(); pick(k,true); }}),
      el("div",{class:"fteat"},el("span",{class:"small muted",text:"Tea"}),el("button",{type:"button",class:"fteax"+(tea(k)?"":" none"),"aria-label":"Tea on "+longDate(k)+": "+(tea(k)||"nothing planned"),text:tea(k)||"Add",onclick:e=>{ e.stopPropagation(); teaDlg(k); }})));
  }
  /* The day that was tapped: tick things off, and add to it by typing one line */
  function panel(k,L,all){
    const sk=things().filter(d=>d.repeat&&((d.ex||{})[k]||{}).skip), ids=two().filter(id=>!filter||filter.startsWith("kid:")||filter===id), rest=L.filter(o=>!two().includes(o.who)), any=L.length>0;
    const work=id=>{ const w=shift(id,k); return w?"Café "+w.s+" to "+w.e:""; };
    return el("div",{class:"fpanel"},el("div",{class:"fph"},el("h3",{text:longDate(k)}),k===today()&&el("span",{class:"tag ok",text:"Today"}),hol(k)&&el("span",{class:"tag plain",text:"School holidays"}),teaBtn(k)),
      any||ids.some(work)?el("div",{class:"fcols"},ids.map(id=>{ const X=L.filter(o=>o.who===id); return el("div",{class:"fcol"},el("h4",{class:"fname"},face(id),el("span",{text:id===S.me.id?"You":first(id)}),work(id)&&el("span",{class:"small muted",text:work(id)})),X.length?X.map(o=>row(o,all,{who:false})):el("p",{class:"small muted fnone",text:"Nothing"})); })):el("p",{class:"muted fnone",text:"Nothing on."}),
      rest.length>0&&el("div",{class:"frest"},rest.map(o=>row(o,all))),addLine(k),
      sk.map(d=>el("div",{class:"small muted fskip"},"Not on this day: "+d.text+" ",el("button",{class:"btn quiet",type:"button",text:"Put it back","aria-label":"Put back "+d.text+" on "+longDate(k),onclick:()=>op({op:"famSkip",id:d.id,day:k,skip:false},"Put back")}))));
  }
  function addLine(k){
    const tx=el("input",{type:"text",maxlength:"240",autocomplete:"off",enterkeyhint:"done","aria-label":"Add to "+longDate(k),placeholder:(mate()?first(mate())+": d":"D")+"entist 4pm"}), out=el("div",{class:"fread","aria-live":"polite"}); tx.value=draft;
    const get=()=>{ const o=read(tx.value,k); o.who=draftWho!==null?draftWho:o.who!==null?o.who:""; return o; }, seg=chipRow("Who’s doing it?",whoList(),x=>get().who===x,x=>{ draftWho=x; draw(); }), say=el("p",{class:"reads"});
    const draw=()=>{ const o=get(); seg.draw(); out.hidden=!o.text; say.replaceChildren(el("b",{text:o.text}),el("span",{text:readsAs(o)||"Any day"})); };
    const add=async()=>{ const o=get(); if(!o.text) return tx.focus(); if(await op({op:"famSave",data:o},addedFor(o))){ draft=""; draftWho=null; tx.blur(); render(); } }; /* the box is left empty and not selected, because a selected box holds back changes from the other person */
    tx.addEventListener("input",()=>{ draft=tx.value; if(!draft) draftWho=null; draw(); }); tx.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); go1.click(); } }); const go1=btnTo("Add",add,true); out.append(say,seg,el("button",{class:"btn quiet",type:"button",text:"More choices",onclick:()=>edit(null,get())})); draw();
    return el("div",null,el("div",{class:"faddl"},tx,go1),out);
  }
  /* Above the week: only what needs an answer or is overdue. Everything else that shouldn't be missed is folded into one line each under it. */
  function first1(){ const O=late(); return [down(),share(),asked().map(askRow),O.length>0&&el("details",{class:"fstrip bad","data-k":"famlate"},el("summary",{text:"Late ("+O.length+")"}),O.map(o=>row(o,O,{day:true})))]; }
  function gapsRow(){
    const gaps=[]; for(let i=1;i<7;i++) dayOf(addDays(today(),i)).forEach(o=>{ if(!o.who&&!o.done) gaps.push(o); });
    return gaps.length>0&&el("details",{class:"fstrip f-none","data-k":"famgaps"},el("summary",{text:"Coming up, and nobody’s doing it ("+gaps.length+")"}),gaps.slice(0,8).map(o=>el("div",{class:"row"},el("span",{class:"grow"},el("span",{class:"label",text:o.d.text}),el("span",{class:"small muted",text:when(o)})),el("button",{class:"btn ghost",type:"button",text:"I’ll do it","aria-label":"I’ll do it: "+o.d.text+", "+when(o),onclick:()=>give(o,S.me.id)}))));
  }
  function week(){
    const now=dayKey(mondayOf(new Date())), mon=at||now, days=[...Array(7)].map((_,i)=>addDays(mon,i)), W=days.map(dayOf), step=n=>{ at=addDays(mon,n*7); sel=null; draft=""; draftWho=null; render(); };
    const jobs=id=>W.flat().filter(o=>o.d.kind==="job"&&has(o,id)), sum=id=>{ const J=jobs(id); return J.length?J.filter(o=>o.done).length+" of "+J.length:""; }, none=W.flat().filter(o=>!o.who&&!o.done).length;
    const pills=[...two().map(id=>[id,id===S.me.id?"You":first(id),sum(id),id]),mate()&&W.flat().some(o=>o.who==="both")&&["both","Both of you","","both"],(none>0||filter==="none")&&["none","Nobody yet",none?String(none):"",""],...kids().map(n=>["kid:"+n,n,"",null])].filter(Boolean); if(filter&&!pills.some(c=>c[0]===filter)) filter="";
    const show1=o=>!filter||(filter==="none"?!o.who:filter==="both"?o.who==="both":filter.startsWith("kid:")?(o.d.kids||[]).includes(filter.slice(4)):has(o,filter)||!o.who), V=W.map(L=>L.filter(show1));
    const cur=days.includes(sel)?sel:days.includes(today())?today():mon, ci=days.indexOf(cur), draw=!filter&&(V[6].length<3?6:V.map(L=>L.length).lastIndexOf(0)); /* the bird has the quietest end of the week */
    const U=undated(), left=dayOf(today()).concat(late()).filter(o=>o.d.kind==="job"&&!o.done&&has(o,S.me.id)).length, buy=all().filter(d=>d.kind==="shop"&&!d.done).length, jump=k=>()=>{ const d=document.querySelector('.fam details[data-k="'+k+'"]'); if(d){ d.open=true; d.scrollIntoView({block:"center"}); d.querySelector("summary").focus({preventScroll:true}); } };
    return [el("div",{class:"fhead"},el("h2",{text:"Home rota"}),left>0&&el("span",{class:"count",text:left+" for you today"}),el("div",{class:"fnav"},el("button",{class:"fstep",type:"button",text:"‹","aria-label":"The week before",onclick:()=>step(-1)}),el("b",{text:span(mon,days[6])}),el("button",{class:"fstep",type:"button",text:"›","aria-label":"The week after",onclick:()=>step(1)}),mon!==now&&btnTo("This week",()=>{ at=null; sel=null; render(); }))),
      first1(),
      el("div",{class:"fpills",role:"group","aria-label":"Show only"},pills.map(([k,n,x,w])=>el("button",{class:"fpill"+(w===null?"":" f-"+colour(w)),type:"button","aria-pressed":String(filter===k),onclick:()=>{ filter=filter===k?"":k; render(); }},(w!==null||pics()[k])&&face(w===null?k:w),el("b",{text:n}),x&&el("span",{class:"small"},x,x.includes("of")&&el("span",{class:"fsumd",text:" done"}))))),
      el("div",{class:"fweek"},days.map((k,i)=>box(k,i,V[i],W[i],k===cur,i===draw)),el("div",{class:"fday side"},el("button",{type:"button",onclick:jump("famshop")},el("b",{text:"Shopping"}),el("span",{class:"small muted",text:buy?buy+" to get":"Nothing to buy"})),el("button",{type:"button",onclick:jump("famany")},el("b",{text:"Any day"}),el("span",{class:"small muted",text:U.length+(U.length===1?" job":" jobs")})))),
      panel(cur,V[ci],W[ci]),el("div",{class:"funder"},news(),gapsRow()),
      el("div",{class:"fbot"},shop(),el("details",{class:"fany","data-k":"famany"},el("summary",{text:"Any day"+(U.length?" ("+U.length+")":"")}),U.length?U.map(o=>row(o,U)):el("p",{class:"small muted",text:"Jobs with no day go here. Tap one to give it a day."})))];
  }
  /* "11 to 17 January", or "28 Dec to 3 Jan" */
  const span=(a,b)=>a.slice(0,7)===b.slice(0,7)?+a.slice(8)+" to "+longDate(b).split(" ").slice(1,3).join(" "):shortDate(a).split(" ").slice(1,3).join(" ")+" to "+shortDate(b).split(" ").slice(1,3).join(" ");
  const card=()=>on()?el("section",{class:"fam"},week(),el("div",{class:"bar ffoot"},btnTo("Children, holidays and pictures",kidsDlg),btnTo("Open the page",()=>go("home","family")))):null;

  /* ---------- who shares it ---------- */
  function share(){ if(mate()||!on()) return null; const D=S.team.filter(m=>m.role==="Director"&&m.id!==S.me.id);
    if(!S.me.fam.picks) return null; return el("div",{class:"fnews"},el("div",{class:"grow"},el("b",{text:"Only you can see this so far"}),el("div",{class:"small",text:D.length?"Pick who shares it with you. They’ll see everything on it, and it goes at the top of their home page.":"Add the other person as a director under HR, Staff profiles. Then pick them here."})),D.length?D.map(m=>btnTo("Share with "+m.name.split(" ")[0],()=>famSure("Share the home rota with "+m.name+"?","They’ll see and change everything on it. Nobody else can see it.","Share it",()=>op({op:"famWith",id:m.id},"Shared")))):btnTo("Staff profiles",()=>go("hr","people"))); }

  /* ---------- the page of its own ---------- */
  const view=()=>el("section",{class:"fam"},week(),el("div",{class:"bar ffoot"},btnTo("Children, holidays and pictures",kidsDlg)),
    el("p",{class:"small muted"},mate()?"Only you and "+first(mate())+" can see this page. ":"",S.me.fam.picks&&mate()&&el("button",{class:"btn quiet",type:"button",text:"Stop sharing",onclick:()=>famSure("Stop sharing with "+first(mate())+"?","They won’t see the home rota any more. Nothing on it is removed.","Stop sharing",()=>op({op:"famWith",id:""},"Not shared any more"))})));

  /* ---------- one thing, opened ---------- */
  /* Moving one day of something that repeats takes it off that day and puts a copy on the other one. The copy goes on first, so nothing can be lost in between. */
  async function move(o,k){
    const d=o.d, copy={kind:d.kind,text:d.text,who:o.who,kids:d.kids||[],day:k,time:d.time||"",end:d.end||"",repeat:"",days:"",until:"",term:false,notes:d.notes||"",remind:!!d.remind};
    if(!d.repeat) return op({op:"famSave",id:d.id,v:(S.family[d.id]||{}).v||0,data:copy},"Moved to "+shortDate(k)); return await op({op:"famSave",data:copy})&&await op({op:"famSkip",id:d.id,day:o.k},"Moved to "+shortDate(k)+", just this once");
  }
  function open(id,k){
    const d=S.family[id]; if(!d) return toast("That was removed."); const D=Object.assign({id:id},d); k=d.repeat?(k&&famFalls(D,k,hols())?k:nextOn(D)):d.day||""; const o=on1(D,k), live=!d.repeat||!!k, them=mate(), line=(a,b)=>b&&el("p",null,el("span",{class:"small muted",text:a+" "}),el("span",{text:b}));
    const act=(f,say)=>async()=>{ if(await op(f,say)) closeDlg(); }, msg=el("input",{type:"text",maxlength:"300",placeholder:"Message "+(them?first(them):""),"aria-label":"Message"}), talk=d.talk||[];
    const say=async()=>{ if(!msg.value.trim()) return msg.focus(); if(await op({op:"famSay",id:id,text:msg.value.trim()})) open(id,k); }; msg.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); say(); } });
    const busy=w=>{ const s=k&&w&&w!=="both"&&shift(w,k); return s?"café "+s.s+" to "+s.e:""; }, wk=dayKey(mondayOf(k?keyDate(k):new Date())), days=[...Array(7)].map((_,i)=>addDays(wk,i)), asking=o.ask&&o.ask.by===S.me.id&&!o.ask.no;
    const opt=(cls,on,text,sub,f,x)=>el("button",Object.assign({class:"fopt "+cls,type:"button","aria-pressed":String(on),onclick:f},x),el("b",{text:text}),sub&&el("span",{class:"small",text:sub}));
    famDlg(d.text,[el("p",{class:"muted",text:[k?k===today()?"Today":longDate(k):d.repeat?"Finished":"Any day",d.time&&d.time+(d.end?" to "+d.end:""),(d.kids||[]).join(" and "),d.repeat&&repeats(D)+(d.term?", not in the school holidays":"")].filter(Boolean).join(" · ")}),
      live&&!o.done&&[el("p",{class:"f",text:"Who’s doing it?"}),el("div",{class:"fopts",role:"group","aria-label":"Who’s doing it?"},[[S.me.id,"You"],them&&[them,first(them)],them&&["both","Both"],["","Nobody yet"]].filter(Boolean).map(([w,n])=>opt("f-"+colour(w),o.who===w,n,busy(w),async()=>{ if(o.who===w) return closeDlg(); if(await give(o,w)) closeDlg(); }))),
        el("p",{class:"f",text:"Move it to"}),el("div",{class:"fopts seven",role:"group","aria-label":"Move it to"},days.map((x,i)=>opt("",x===k,DAYN[i],String(+x.slice(8)),async()=>{ if(x===k) return closeDlg(); if(await move(o,x)) closeDlg(); },{"aria-label":"Move to "+longDate(x),disabled:x<today()&&x!==k}))),d.repeat&&el("p",{class:"small muted",text:"This only changes this one day."})],
      line("Note",d.notes),
      el("details",{class:"fextra",open:talk.length>0},el("summary",{text:them?"Messages and more"+(talk.length?" ("+talk.length+")":""):"More"}),line("Added by",d.by===S.me.id?"you":first(d.by)),line("Stops",d.repeat&&d.until&&shortDate(d.until)),
        them&&[talk.map(t=>el("p",{class:"ftalk"+(t.by===S.me.id?" me":"")},el("span",{class:"small muted",text:(t.by===S.me.id?"You":first(t.by))+", "+shortDate(dayKey(new Date(t.at)))+" "+time(t.at)}),el("span",{text:t.t}))),el("div",{class:"faddl"},msg,btnTo("Send",say))],
        el("div",{class:"bar"},live&&!o.done&&d.repeat&&k&&btnTo("Not on this day",act({op:"famSkip",id:id,day:k},"Taken off "+shortDate(k))),el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>famSure("Remove this?",d.text+(d.repeat?" goes from every day. To miss one day, use “Not on this day” instead.":" goes for both of you."),"Remove",()=>op({op:"famDel",id:id},"Removed"))})))],
      [live&&d.kind==="job"&&btnTo(o.done?"Not done yet":"✓ Done",()=>{ closeDlg(); tick(o); },true),
        live&&!o.done&&them&&o.who!==them&&(asking?btnTo("Stop asking "+first(them),act({op:"famAsk",id:id,day:k,undo:true})):btnTo("Ask "+first(them),act({op:"famAsk",id:id,day:k},"Asked "+first(them)))),
        btnTo(d.repeat?"Change every one":"Change it",()=>edit(id)),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})]);
  }
  function nextOn(d){ for(let i=0,k=today()>d.day?today():d.day;i<400;i++,k=addDays(k,1)) if(famFalls(d,k,hols())) return k; return ""; }

  /* ---------- adding, in one line ---------- */
  const plain=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase(), esc=s=>plain(s).replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  /* "Sam picks up the kids every weekday 3.15pm": the name at the front, "@Sam" anywhere, or "for Sam" at the end says who. */
  function read(line,day){
    let s=String(line||"").trim().replace(/\s+/g," "), who=null; const P=two().map(id=>[id,esc(first(id))]).concat([[S.me.id,"me|i|i’ll|i'll"],["both","both of us|both|we"]]);
    const cut=(re,fn)=>{ const m=re.exec(plain(s)); if(m&&plain(s).length===s.length) s=fn(m); return !!m; }; if(plain(s).length!==s.length) s=s.normalize("NFC").replace(/[^\u0000-\u024f’‘“”£–—]/g,"");
    for(const [id,n] of P){ if(cut(new RegExp("(^| )@("+n+")(?= |$)"),m=>(s.slice(0,m.index)+s.slice(m.index+m[0].length)).trim())){ who=id; break; } }
    if(who===null) for(const [id,n] of P){ if(cut(new RegExp("^("+n+")[,:]? (?:(?:to|needs to|has to|have to|need to|is going to|will|can|is) )?(?=\\S)"),m=>s.slice(m[0].length))){ who=id; break; } }
    if(who===null) for(const [id,n] of P.filter(x=>x[0]!=="both").slice(0,two().length)){ if(new RegExp("^"+n+"[’']?s ").test(plain(s))||new RegExp(" for "+n+"(?= |$)").test(plain(s))){ who=id; break; } }
    let year=false; if(/ (every year|yearly)(?= |$)/i.test(" "+s)){ year=true; s=(" "+s).replace(/ (every year|yearly)(?= |$)/i,"").trim(); }
    const j=readJob(s,today()), t=" "+plain(s)+" ", K=kids().filter(n=>new RegExp("[^a-z]"+esc(n)+"(?:[’']?s)?[^a-z]").test(t)), rep=year?"year":j.repeat==="quarter"?"":j.repeat; if(!K.length&&/ (kids|children|boys|girls)[^a-z]/.test(t)) K.push(...kids());
    const school=/\b(school|nursery|preschool)\b/.test(t)||/\b(pick(s|ing)? up|drops? off|dropping off|pick-up|drop-off)\b/.test(t)&&K.length>0;
    return {text:j.text,who:who,kids:K,day:day&&(!j.due||j.due===today()&&!/\b(today|tonight|this (morning|afternoon|evening))\b/i.test(s))?day:j.due||(year?today():""),time:j.time,repeat:rep,days:rep==="days"?j.days:"",term:!!rep&&school,kind:"job"};
  }
  const PRESET=[["School drop-off",{time:"08:30",repeat:"days",days:"12345",term:true,all:true}],["School pick-up",{time:"15:15",repeat:"days",days:"12345",term:true,all:true}],["Club or lesson",{repeat:"week",term:true,kind:"event"}],["Appointment",{kind:"event"}],["Party",{kind:"event"}],["Bins",{repeat:"week"}],["Birthday",{repeat:"year",kind:"event"}]];
  const chipRow=(label,L,get,set)=>{ const b=el("div",{class:"chips",role:"group","aria-label":label}), d=()=>b.replaceChildren(...L.map(([k,n])=>el("button",{class:"chip",type:"button","aria-pressed":String(!!get(k)),text:n,onclick:()=>{ set(k); d(); }}))); d(); b.draw=d; return b; };
  const whoList=()=>[[S.me.id,"Me"],mate()&&[mate(),first(mate())],["both","Both of us"],["","Not sure yet"]].filter(Boolean);
  const readsAs=o=>[o.day&&(o.day===today()?"Today":o.day===addDays(today(),1)?"Tomorrow":shortDate(o.day)),o.time,repeats(o),o.term&&"not in the school holidays",o.kids.join(" and ")].filter(Boolean).join(" · ");
  const addedFor=o=>"Added"+(o.who?" for "+(o.who===S.me.id?"you":o.who==="both"?"both of you":first(o.who)):"");
  function quick(day){
    if(!on()) return; let w=null; const eg=mate()?first(mate()):"I", tx=el("input",{type:"text",maxlength:"240",autocomplete:"off",enterkeyhint:"done",placeholder:eg+(mate()?" picks":" pick")+" up the kids Friday 3.15pm"}), out=el("p",{class:"reads","aria-live":"polite"});
    const get=()=>{ const o=read(tx.value,day); o.who=w!==null?w:o.who!==null?o.who:""; return o; }, seg=chipRow("Who’s doing it?",whoList(),k=>get().who===k,k=>{w=k; draw();});
    const draw=()=>{ const o=get(); seg.draw(); out.replaceChildren(...(o.text?[el("b",{text:o.text}),el("span",{text:readsAs(o)||"Any day"})]:[el("span",{class:"muted",text:"Say who, what and when. Put a name first and it goes under that person."})])); };
    const add=async()=>{ const o=get(); if(!o.text){ toast("Type what it is."); return; } if(await op({op:"famSave",data:o},addedFor(o))) closeDlg(); };
    const go1=btnTo("Add it",add,true); tx.addEventListener("input",draw); tx.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); go1.click(); } }); draw();
    famDlg(day?"Add to "+longDate(day):"Add to the home rota",[field("What’s happening?",tx),out,el("p",{class:"f",text:"Who’s doing it?"}),seg,el("p",{class:"f",text:"Or start from one of these"}),el("div",{class:"chips"},PRESET.map(([n,x])=>el("button",{class:"chip",type:"button",text:n,onclick:()=>edit(null,Object.assign({text:n==="Club or lesson"||n==="Birthday"?"":n,who:w||"",kids:x.all?kids():[],day:day||today()},x))})))],[go1,btnTo("More details",()=>edit(null,get())),cancelBtn()]); tx.focus();
  }

  /* ---------- the full form ---------- */
  function edit(id,pre){
    const old=id?S.family[id]:null, v=old||pre||{}; if(id&&!old) return toast("That was removed."); let w=v.who||"", K=(v.kids||[]).slice(), days=v.repeat==="days"?v.days:"", kind=v.kind==="event"?"event":"job";
    const inp=(type,val,x)=>el("input",Object.assign({type:type,value:val||""},x)), tx=inp("text",v.text,{maxlength:"160"}), day=inp("date",v.day), tm=inp("time",v.time), end=inp("time",v.end), until=inp("date",v.until), notes=el("textarea",{maxlength:"1000"}), term=el("input",{type:"checkbox",checked:!!v.term}), rem=el("input",{type:"checkbox",checked:!!v.remind}); notes.value=v.notes||"";
    const rep=el("select",null,[["","Just once"],["days","Certain days"],["week","Every week"],["2week","Every 2 weeks"],["month","Every month"],["year","Every year"]].map(([k,x])=>el("option",{value:k,text:x,selected:k===(v.repeat||"")})));
    const dw=chipRow("Which days",DAYN.map((n,i)=>[i+1,n]),i=>days.includes(i),i=>{ days=days.includes(i)?days.replace(String(i),""):days+i; }), more=el("div",null,el("label",{class:"chk"},term," Not in the school holidays"),field("Stop after (optional)",until)), sync=()=>{ if(rep.value==="days"&&!days) days="12345"; dw.hidden=rep.value!=="days"; more.hidden=!rep.value; dw.draw(); }; rep.addEventListener("change",sync); sync();
    const send=async()=>{ if(!tx.value.trim()){ toast("Type what it is."); return; } if(rem.checked&&!tm.value){ toast("Put in a time for the reminder."); return; } if(rem.checked) askNotify();
      if(await op({op:"famSave",id:id||undefined,v:old?old.v||0:undefined,data:{kind:kind,text:tx.value.trim(),who:w,kids:K,day:day.value,time:tm.value,end:end.value,repeat:rep.value,days:days,until:until.value,term:term.checked,notes:notes.value.trim(),remind:rem.checked}},old?"Saved":"Added")) closeDlg(); };
    famDlg(old?old.repeat?"Change every one":"Change this":"Add to the home rota",[field("What’s happening?",tx),el("p",{class:"f",text:"Who’s doing it?"}),chipRow("Who’s doing it?",whoList(),k=>w===k,k=>{w=k;}),
      kids().length?[el("p",{class:"f",text:"Which children?"}),chipRow("Which children?",kids().map(n=>[n,n]),k=>K.includes(k),k=>{ K=K.includes(k)?K.filter(x=>x!==k):K.concat(k); })]:null,
      el("div",{class:"two"},field("Day",day),field("Time (optional)",tm)),field("Finish time (optional)",end),field("How often?",rep),dw,more,el("p",{class:"f",text:"What kind?"}),chipRow("What kind?",[["job","A job to tick off"],["event","Just something that’s on"]],k=>kind===k,k=>{kind=k;}),field("Note (optional)",notes),el("label",{class:"chk"},rem," Remind whoever’s doing it at that time, if HQ is open")],[btnTo(old?"Save":"Add it",send,true),cancelBtn()]); if(!old&&!v.text) tx.focus();
  }
  /* One file holds everyone: {"pictures":[{"name":"First name","svg":"<svg…>"}]}. Each goes to whoever has that name. */
  async function readPics(f){
    let L=null; try{ L=JSON.parse(await f.text()).pictures; }catch(e){} if(!Array.isArray(L)||!L.length||L.some(p=>!p||typeof p.name!=="string"||typeof p.svg!=="string")){ toast("That isn’t a pictures file."); return; }
    const out=[], miss=[]; L.forEach(p=>{ const n=plain(p.name).trim(), id=two().find(x=>plain(first(x))===n), k=kids().find(x=>plain(x)===n), w=id||(k&&"kid:"+k); if(!w) miss.push(p.name.slice(0,30)); else out.push({who:w,img:"data:image/svg+xml;base64,"+btoa(String.fromCharCode(...new TextEncoder().encode(p.svg)))}); });
    if(miss.length){ toast("Add "+miss.join(" and ")+" to the names first, spelled the same way."); return; } if(await op({op:"famPics",pics:out},"Pictures added")) closeDlg();
  }
  function kidsDlg(){
    const pf=el("input",{type:"file",accept:".json,application/json"}); pf.addEventListener("change",()=>{ if(pf.files[0]) readPics(pf.files[0]); pf.value=""; });
    /* The file can be dropped anywhere on this box too, for a browser whose file button does nothing. A near miss never opens the file instead. */
    const zone=el("div",{class:"fdrop"},el("p",{class:"small muted",text:"Drag the file onto this box, or pick it below."}),field("Pictures file",pf)); const over=e=>{ if(!zone.isConnected){ ["dragover","dragleave","drop"].forEach(n=>document.removeEventListener(n,over)); return; } if(!e.dataTransfer||![...e.dataTransfer.types].includes("Files")) return; e.preventDefault(); zone.classList.toggle("over",e.type==="dragover"); if(e.type==="drop"){ const f=e.dataTransfer.files[0]; if(f) readPics(f); } };
    const names=el("input",{type:"text",maxlength:"200",value:kids().join(", "),placeholder:"First names, with a comma between"}); let H=hols().map(h=>({from:h.from,to:h.to})); const box=el("div"), draw=()=>box.replaceChildren(...H.map((h,i)=>el("div",{class:"fhol"},...["from","to"].map(f=>{ const n=el("input",{type:"date",value:h[f]||""}); n.addEventListener("change",()=>{h[f]=n.value;}); return field(f==="from"?"First day off":"Last day off",n); }),el("button",{class:"btn quiet",type:"button",text:"Remove","aria-label":"Remove these dates",onclick:()=>{ H.splice(i,1); draw(); }})))); draw();
    famDlg("Children, holidays and pictures",[field("The children’s names",names),el("h3",{text:"School holidays"}),el("p",{class:"muted",text:"School runs and clubs marked “not in the school holidays” stop on these days by themselves."}),box,btnTo("Add dates",()=>{ H.push({from:"",to:""}); draw(); }),
      el("h3",{text:"Pictures"}),el("p",{class:"muted",text:Object.keys(pics()).length?"Everyone with a picture shows it instead of their initial. Picking a new file swaps them.":"If you have a file of family pictures, pick it here. Until then everyone shows as their initial. Only the two of you can see them."}),zone,Object.keys(pics()).length>0&&el("button",{class:"btn quiet",type:"button",text:"Take the pictures off",onclick:()=>famSure("Take the pictures off?","Everyone goes back to their initial.","Take them off",()=>op({op:"famPics",clear:true},"Pictures taken off"))})],
      [btnTo("Save",async()=>{ const L=H.filter(h=>h.from||h.to); if(L.some(h=>!h.from||!h.to||h.to<h.from)){ toast("Check the school holiday dates."); return; } if(await op({op:"famKids",kids:names.value.split(",").map(x=>x.trim()).filter(Boolean),hols:L},"Saved")) closeDlg(); },true),cancelBtn()]);
    ["dragover","dragleave","drop"].forEach(n=>document.addEventListener(n,over));
  }

  /* ---------- reminders, while HQ is open on this device ---------- */
  const told=new Set();
  function remind(){ if(!on()) return; const now=time(Date.now()), from=time(Date.now()-6e5), k=today(); dayOf(k).forEach(o=>{ const key=o.d.id+k+o.d.time; if(!o.d.remind||o.done||!has(o,S.me.id)||o.d.time>now||(from<now&&o.d.time<from)||told.has(key)) return; told.add(key); toast("Reminder: "+o.d.text);
    try{ if("Notification" in window&&Notification.permission==="granted"&&navigator.serviceWorker) navigator.serviceWorker.ready.then(r=>r.showNotification("Home rota",{body:"Something at "+o.d.time,icon:"icon-180.png",tag:key})); }catch(e){} }); } /* the pop-up can show on a locked screen, so it doesn't say what */
  setInterval(remind,3e4);
  return {hush:hush,card:card,view:view,quick:quick,on:on,asked:()=>on()?asked():[],first:()=>on()&&!!S.me.fam.first,read:read,remind:remind,reset:()=>{ filter=""; at=null; addTo=""; sel=null; draft=""; draftWho=null; }};
})();
