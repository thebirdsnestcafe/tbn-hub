"use strict";
/* ---- The home rota ----
   Family life for two people: who's doing what, the children, tea and the shopping. The server only sends it to those two sign-ins (S.me.fam).
   What it holds is never searched, never emailed and never kept on the device. All words go in as plain text. */
const Fam=(()=>{
  const on=()=>!!(S.me&&S.me.fam), all=()=>Object.keys(S.family||{}).map(id=>Object.assign({id:id},S.family[id])), main=()=>(S.family||{}).main||{}, kids=()=>main().kids||[], hols=()=>main().hols||[];
  const mate=()=>on()?S.me.fam.withId:"", first=id=>{ const m=S.team.find(x=>x.id===id); return m?m.name.split(" ")[0]:"Someone"; }, two=()=>[S.me.id,mate()].filter(Boolean);
  const nameOf=w=>w==="both"?"Both of you":!w?"Needs someone":w===S.me.id?"You":first(w), colour=w=>w==="both"?"both":!w?"none":w===S.me.id?S.me.fam.first?"b":"a":S.me.fam.first?"a":"b"; /* each person keeps the same colour on both sign-ins */
  const things=()=>all().filter(d=>d.kind==="job"||d.kind==="event"), op=(o,say)=>save([o]).then(r=>{ if(r&&say) toast(say); return !!r; });
  let filter="", at=null, addTo="";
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
    return el("div",{class:"fnews"},el("div",{class:"grow"},el("b",{text:"New from "+first(mate())}),L.slice(0,4).map(d=>el("button",{class:"plain fnew",type:"button",onclick:()=>open(d.id,d.day)},(DID[d.what]||"Changed")+": "+d.text)),L.length>4&&el("div",{class:"small muted",text:"and "+(L.length-4)+" more"})),btnTo("Got it",()=>op({op:"famSeen",at:top}))); }

  /* ---------- a day, sorted into who does what ---------- */
  function groups(L,opt){ const G=[[S.me.id,"For you"],[mate(),mate()?"For "+first(mate()):""],["both","Both of you"],["","Needs someone"]].filter(g=>g[1]); return G.map(([w,n])=>{ const X=L.filter(o=>o.who===w); return X.length?[el("h4",{class:"part fpart f-"+colour(w),text:n}),X.sort((a,b)=>a.done-b.done||order(a,b)).map(o=>row(o,L,Object.assign({who:false},opt)))]:null; }).concat([(X=>X.length?X.map(o=>row(o,L,opt)):null)(L.filter(o=>o.who&&o.who!=="both"&&!two().includes(o.who)))]); } /* the last part is anything still with someone who used to share this */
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

  /* ---------- the card on the home page ---------- */
  const down=()=>S.hrDown?el("p",{class:"banner",text:"The home rota can’t be reached just now, so this may be out of date. "+S.hrDown}):null;
  function card(){
    if(!on()) return null; const k=today(), L=dayOf(k), A=asked(), O=late(), U=undated(), left=L.concat(O).filter(o=>o.d.kind==="job"&&!o.done&&has(o,S.me.id)).length, gaps=[]; for(let i=1;i<7;i++) dayOf(addDays(k,i)).forEach(o=>{ if(!o.who&&!o.done) gaps.push(o); });
    const days=[]; for(let i=1;i<7;i++){ const n=addDays(k,i), D=dayOf(n); days.push(el("details",{class:"ahead","data-k":"fam"+n},el("summary",null,el("b",{text:i===1?"Tomorrow":shortDate(n)}),el("span",{class:"fsum"},D.length?D.slice(0,4).map(o=>el("span",{class:"fbit f-"+colour(o.who),text:(o.d.time?o.d.time+" ":"")+o.d.text})):el("span",{class:"small muted",text:"Nothing on"}),D.length>4&&el("span",{class:"small muted",text:"+"+(D.length-4)+" more"}))),groups(D),el("div",{class:"cardf"},teaBtn(n),btnTo("Add",()=>quick(n))))); }
    return el("section",{class:"card fam"},el("div",{class:"cardh"},el("h3",{text:"Home rota"}),left>0&&el("span",{class:"count",text:left+" for you"}),btnTo("Add",()=>quick(),true)),down(),share(),
      news(),A.length>0&&A.map(askRow),
      O.length>0&&[el("h4",{class:"part late",text:"Late"}),O.map(o=>row(o,O,{day:true}))],
      L.length?groups(L):emptyRow("Nothing on at home today."),el("div",{class:"ftea"},teaBtn(k)),
      U.length>0&&[el("h4",{class:"part",text:"Any day"}),U.map(o=>row(o,U))],
      gaps.length>0&&[el("h4",{class:"part fpart f-none",text:"Coming up, and nobody’s doing it"}),gaps.slice(0,4).map(o=>el("div",{class:"row"},el("span",{class:"grow"},el("span",{class:"label",text:o.d.text}),el("span",{class:"small muted",text:when(o)})),el("button",{class:"btn ghost",type:"button",text:"I’ll do it","aria-label":"I’ll do it: "+o.d.text+", "+when(o),onclick:()=>give(o,S.me.id)})))],
      el("div",{class:"fdays"},days),shop(),el("div",{class:"cardf"},btnTo("See the whole week",()=>go("home","family"))));
  }

  /* ---------- who shares it ---------- */
  function share(){ if(mate()||!on()) return null; const D=S.team.filter(m=>m.role==="Director"&&m.id!==S.me.id);
    if(!S.me.fam.picks) return null; return el("div",{class:"fnews"},el("div",{class:"grow"},el("b",{text:"Only you can see this so far"}),el("div",{class:"small",text:D.length?"Pick who shares it with you. They’ll see everything on it, and it goes at the top of their home page.":"Add the other person as a director under HR, Staff profiles. Then pick them here."})),D.length?D.map(m=>btnTo("Share with "+m.name.split(" ")[0],()=>famSure("Share the home rota with "+m.name+"?","They’ll see and change everything on it. Nobody else can see it.","Share it",()=>op({op:"famWith",id:m.id},"Shared")))):btnTo("Staff profiles",()=>go("hr","people"))); }

  /* ---------- the whole week ---------- */
  function view(){
    const mon=at||dayKey(mondayOf(new Date())), now=dayKey(mondayOf(new Date())), days=[...Array(7)].map((_,i)=>addDays(mon,i)), W=days.map(dayOf), step=n=>{ at=addDays(mon,n*7); render(); }, tot=id=>W.flat().filter(o=>o.d.kind==="job"&&has(o,id)).length;
    const chips=[["","Everyone"],[S.me.id,"You ("+tot(S.me.id)+")"],mate()&&[mate(),first(mate())+" ("+tot(mate())+")"],...kids().map(n=>["kid:"+n,n])].filter(Boolean); if(filter&&!chips.some(c=>c[0]===filter)) filter="";
    const cell=(L,w,D)=>{ const id=w===null?"":w, work=id&&id!=="both"&&shift(id,D.k); return el("div",{class:"fcell f-"+colour(id)},el("div",{class:"fname"},el("span",{class:"fwho f-"+colour(id),text:id===S.me.id?"You":nameOf(id)}),work&&el("span",{class:"small muted",text:"Café "+work.s+" to "+work.e})),L.length?L.map(o=>row(o,D.L,{who:false})):el("p",{class:"small muted fnone",text:"Nothing"})); };
    const show1=o=>filter.startsWith("kid:")?(o.d.kids||[]).includes(filter.slice(4)):!filter||has(o,filter)||!o.who;
    const hol=k=>hols().some(h=>k>=h.from&&k<=h.to), skipped=k=>things().filter(d=>d.repeat&&((d.ex||{})[k]||{}).skip);
    return [el("div",{class:"head"},el("h2",{text:"Home rota"}),el("div",{class:"bar"},btnTo("Children and school holidays",kidsDlg),btnTo("Add",()=>quick(),true))),down(),share(),asked().length>0&&el("section",{class:"card"},asked().map(askRow)),
      el("div",{class:"bar calbar"},el("button",{class:"btn ghost",type:"button",text:"‹","aria-label":"The week before",onclick:()=>step(-1)}),el("b",{class:"grow",text:shortDate(mon)+" to "+shortDate(days[6])}),el("button",{class:"btn ghost",type:"button",text:"›","aria-label":"The week after",onclick:()=>step(1)}),mon!==now&&btnTo("This week",()=>{at=null; render();})),
      el("div",{class:"chips",role:"group","aria-label":"Show"},chips.map(([k,n])=>el("button",{class:"chip pick",type:"button","aria-pressed":String(filter===k),text:n,onclick:()=>{filter=k; render();}}))),
      days.map((k,i)=>{ const L=W[i].filter(show1), D={k:k,L:W[i]}, pair=two().filter(id=>!filter||filter.startsWith("kid:")||filter===id), rest=L.filter(o=>!two().includes(o.who)), sk=skipped(k);
        return el("section",{class:"card fday"+(k===today()?" now":"")+(k<today()?" past":"")},el("div",{class:"cardh"},el("h3",{text:longDate(k)}),k===today()&&el("span",{class:"tag ok",text:"Today"}),hol(k)&&el("span",{class:"tag plain",text:"School holidays"}),el("button",{class:"btn ghost",type:"button",text:"Add","aria-label":"Add to "+longDate(k),onclick:()=>quick(k)})),
          el("div",{class:"fpair"},pair.map(id=>cell(L.filter(o=>o.who===id),id,D))),rest.length>0&&el("div",{class:"frest"},rest.map(o=>row(o,D.L))),el("div",{class:"ftea"},teaBtn(k)),
          sk.length>0&&el("div",{class:"small muted fskip"},sk.map(d=>el("div",null,"Not on this day: "+d.text+" ",el("button",{class:"btn quiet",type:"button",text:"Put it back","aria-label":"Put back "+d.text+" on "+longDate(k),onclick:()=>op({op:"famSkip",id:d.id,day:k,skip:false},"Put back")}))))); }),
      undated().length>0&&el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:"Any day"})),undated().map(o=>row(o,[]))),
      el("section",{class:"card"},shop(true)),
      el("p",{class:"small muted"},mate()?"Only you and "+first(mate())+" can see this page. ":"",S.me.fam.picks&&mate()&&el("button",{class:"btn quiet",type:"button",text:"Stop sharing",onclick:()=>famSure("Stop sharing with "+first(mate())+"?","They won’t see the home rota any more. Nothing on it is removed.","Stop sharing",()=>op({op:"famWith",id:""},"Not shared any more"))}))];
  }

  /* ---------- one thing, opened ---------- */
  function open(id,k){
    const d=S.family[id]; if(!d) return toast("That was removed."); const D=Object.assign({id:id},d); k=d.repeat?(k&&famFalls(D,k,hols())?k:nextOn(D)):d.day||""; const o=on1(D,k), live=!d.repeat||!!k, them=mate(), line=(a,b)=>b&&el("p",null,el("span",{class:"small muted",text:a+" "}),el("span",{text:b}));
    const act=(f,say)=>async()=>{ if(await op(f,say)) closeDlg(); }, one=d.repeat?" this time":"", msg=el("input",{type:"text",maxlength:"300",placeholder:"Message "+(them?first(them):""),"aria-label":"Message"});
    const say=async()=>{ if(!msg.value.trim()) return msg.focus(); if(await op({op:"famSay",id:id,text:msg.value.trim()})) open(id,k); }; msg.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); say(); } });
    famDlg(d.text,[el("p",null,pill(o.who)," ",el("b",{text:[k?k===today()?"Today":longDate(k):d.repeat?"Finished":"Any day",d.time&&d.time+(d.end?" to "+d.end:"")].filter(Boolean).join(", ")})),
      line("For",(d.kids||[]).join(" and ")),line("Repeats",d.repeat&&repeats(D)+(d.term?", not in the school holidays":"")+(d.until?", until "+shortDate(d.until):"")),line("Note",d.notes),line("Added by",d.by===S.me.id?"you":first(d.by)),
      live&&!o.done&&el("div",{class:"bar"},o.who!==S.me.id&&btnTo("I’ll do it"+one,act({op:"famGive",id:id,day:k,who:S.me.id},"It’s yours")),
        them&&o.who!==them&&(o.ask&&o.ask.by===S.me.id&&!o.ask.no?btnTo("Stop asking "+first(them),act({op:"famAsk",id:id,day:k,undo:true})):btnTo("Ask "+first(them)+" to do it"+one,act({op:"famAsk",id:id,day:k},"Asked "+first(them)))),
        them&&o.who!==them&&btnTo("Give it to "+first(them)+one,act({op:"famGive",id:id,day:k,who:them},"Now with "+first(them))),
        d.repeat&&k&&btnTo("Not on this day",act({op:"famSkip",id:id,day:k},"Taken off "+shortDate(k)))),
      them&&[el("h3",{text:"Messages"}),(d.talk||[]).map(t=>el("p",{class:"ftalk"+(t.by===S.me.id?" me":"")},el("span",{class:"small muted",text:(t.by===S.me.id?"You":first(t.by))+", "+shortDate(dayKey(new Date(t.at)))+" "+time(t.at)}),el("span",{text:t.t}))),el("div",{class:"faddl"},msg,btnTo("Send",say))]],
      [btnTo(d.repeat?"Change every one":"Change it",()=>edit(id),true),el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>famSure("Remove this?",d.text+(d.repeat?" goes from every day. To miss one day, use “Not on this day” instead.":" goes for both of you."),"Remove",()=>op({op:"famDel",id:id},"Removed"))}),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})]);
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
  function quick(day){
    if(!on()) return; let w=null; const eg=mate()?first(mate()):"I", tx=el("input",{type:"text",maxlength:"240",autocomplete:"off",enterkeyhint:"done",placeholder:eg+(mate()?" picks":" pick")+" up the kids Friday 3.15pm"}), out=el("p",{class:"reads","aria-live":"polite"});
    const get=()=>{ const o=read(tx.value,day); o.who=w!==null?w:o.who!==null?o.who:""; return o; }, seg=chipRow("Who’s doing it?",whoList(),k=>get().who===k,k=>{w=k; draw();}), words=o=>[o.day&&(o.day===today()?"Today":o.day===addDays(today(),1)?"Tomorrow":shortDate(o.day)),o.time,repeats(o),o.term&&"not in the school holidays",o.kids.join(" and ")].filter(Boolean).join(" · ");
    const draw=()=>{ const o=get(); seg.draw(); out.replaceChildren(...(o.text?[el("b",{text:o.text}),el("span",{text:words(o)||"Any day"})]:[el("span",{class:"muted",text:"Say who, what and when. Put a name first and it goes under that person."})])); };
    const add=async()=>{ const o=get(); if(!o.text){ toast("Type what it is."); return; } if(await op({op:"famSave",data:o},"Added"+(o.who?" for "+(o.who===S.me.id?"you":o.who==="both"?"both of you":first(o.who)):""))) closeDlg(); };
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
  function kidsDlg(){
    const names=el("input",{type:"text",maxlength:"200",value:kids().join(", "),placeholder:"First names, with a comma between"}); let H=hols().map(h=>({from:h.from,to:h.to})); const box=el("div"), draw=()=>box.replaceChildren(...H.map((h,i)=>el("div",{class:"fhol"},...["from","to"].map(f=>{ const n=el("input",{type:"date",value:h[f]||""}); n.addEventListener("change",()=>{h[f]=n.value;}); return field(f==="from"?"First day off":"Last day off",n); }),el("button",{class:"btn quiet",type:"button",text:"Remove","aria-label":"Remove these dates",onclick:()=>{ H.splice(i,1); draw(); }})))); draw();
    famDlg("Children and school holidays",[field("The children’s names",names),el("h3",{text:"School holidays"}),el("p",{class:"muted",text:"School runs and clubs marked “not in the school holidays” stop on these days by themselves."}),box,btnTo("Add dates",()=>{ H.push({from:"",to:""}); draw(); })],
      [btnTo("Save",async()=>{ const L=H.filter(h=>h.from||h.to); if(L.some(h=>!h.from||!h.to||h.to<h.from)){ toast("Check the school holiday dates."); return; } if(await op({op:"famKids",kids:names.value.split(",").map(x=>x.trim()).filter(Boolean),hols:L},"Saved")) closeDlg(); },true),cancelBtn()]);
  }

  /* ---------- reminders, while HQ is open on this device ---------- */
  const told=new Set();
  function remind(){ if(!on()) return; const now=time(Date.now()), from=time(Date.now()-6e5), k=today(); dayOf(k).forEach(o=>{ const key=o.d.id+k+o.d.time; if(!o.d.remind||o.done||!has(o,S.me.id)||o.d.time>now||(from<now&&o.d.time<from)||told.has(key)) return; told.add(key); toast("Reminder: "+o.d.text);
    try{ if("Notification" in window&&Notification.permission==="granted"&&navigator.serviceWorker) navigator.serviceWorker.ready.then(r=>r.showNotification("Home rota",{body:"Something at "+o.d.time,icon:"icon-180.png",tag:key})); }catch(e){} }); } /* the pop-up can show on a locked screen, so it doesn't say what */
  setInterval(remind,3e4);
  return {hush:hush,card:card,view:view,quick:quick,on:on,asked:()=>on()?asked():[],first:()=>on()&&!!S.me.fam.first,read:read,remind:remind,reset:()=>{ filter=""; at=null; addTo=""; }};
})();
