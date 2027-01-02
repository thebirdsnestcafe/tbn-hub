"use strict";
/* ---- Checks calendar, and the list of problems ----
   Both only read what is already written down: checks, temperatures, deliveries, the log book, probe checks and sign-offs. Nothing is typed twice. */
const Cal=(()=>{
  const plural=(n,one,many)=>n+" "+(n===1?one:many||one+"s"), look=()=>!!(S.me&&S.me.look), may=()=>boss()&&!look(), at=k=>dayKey(new Date(k)), first35=()=>dayKey(daysAgo(34)), FAR=395; /* sign-offs are only sent for the last 400 days */
  const shut=k=>(Array.isArray(S.settings.shutDays)?S.settings.shutDays:[]).includes(k), DAYK=["check","temp","probe","cool","off"], list=o=>Object.keys(o||{}).map(id=>Object.assign({id:id},o[id]));

  /* ---------- the first day HQ was used, and old problems still open ---------- */
  let facts=null, asking=false, failed=0, user="", lost=""; /* failed: when HQ last couldn't be asked. lost: the older days that couldn't be fetched */
  const whose=()=>(S.practice?"p":"")+(S.me?S.me.id:"");
  const mine=()=>facts&&old()&&facts.id===whose()?facts:null;
  /* The next person on this device starts afresh */
  function me(){ if(user===whose()) return; user=whose(); facts=null; failed=0; lost=""; back=35; month=""; lowest=""; }
  const old=()=>lvl()>=1||sees("eho")||sees("weekdone"); /* who may be sent older days */
  function need(){ me(); if(!old()||asking||Date.now()-failed<60000||(mine()&&mine().src===S.days)) return; asking=true; const id=whose(), src=S.days;
    Hub.ask({do:"safety"}).then(r=>{ asking=false; if(id!==whose()) return; if(r){ failed=0; facts={id:id,src:src,first:r.first,old:r.old||{}}; if(src===S.days&&stale()) return fresh(); } else failed=Date.now(); if(["calendar","log"].includes(S.tab)) render("bg"); }); }
  /* Older days are only fetched once, so when an old problem has been sorted since, they are fetched again. */
  let lowest="";
  const held=()=>dayKey(daysAgo(35)); /* the oldest day every device is sent */
  const stale=()=>Object.keys(S.days).some(k=>k<held()&&Object.entries(enOf(k)).some(([key,e])=>e&&e.resolved===false&&!(((mine().old[k]||{}).entries||{})[key])));
  async function fresh(){ const from=[lowest,Object.keys(S.days).filter(k=>k<held()).sort()[0]].filter(Boolean).sort()[0]; if(await Hub.history(from,held())&&facts) facts.src=S.days; render("bg"); }
  const used=k=>Object.values(enOf(k)).some(e=>e&&DAYK.includes(e.kind)&&!isPeriodic(e.list));
  function firstDay(){ const f=mine()&&mine().first, here=Object.keys(S.days).filter(used).concat(Object.values(S.signoffs).filter(s=>s.kind==="day").map(s=>s.day)).sort()[0]; return [f,here].filter(Boolean).sort()[0]||today(); }

  /* ---------- one day ---------- */
  const said=(so,id)=>(Array.isArray(so.answers)?so.answers:[]).find(a=>a&&a.id===id)||{};
  /* done, part, none (missed), now (today, still going), shut, before (HQ wasn't in use) or next (still to come).
     A signed day is judged by what was missing when it was signed, so a fridge added later never turns old days orange. */
  function state(k,first){
    const so=dayClosed(k), any=!!so||used(k), t=today();
    if(!any) return shut(k)||(!openOn(k)&&k!==t)?"shut":k>t?"next":k<first?"before":k===t?(openOn(k)?"now":"shut"):"none";
    if(so) return so.missed||said(so,"dl").a==="no"?"part":"done";
    if(!SignOff.left(k).length) return "done";
    return k===t?"now":!openOn(k)?"shut":"part";
  }
  const WORD={done:"All done",part:"Part done",none:"Missed",now:"Today",shut:"Closed",before:"Before HQ",next:""}, MARK={done:"✓",part:"½",none:"✕",now:"•",shut:"",before:"",next:""}, CLS={done:"ok",part:"warn",none:"fail"};

  /* ---------- problems ---------- */
  const split=a=>{ a=String(a||""); const m=/(^|\s)Sorted: /.exec(a); return m?[a.slice(0,m.index).trim(),a.slice(m.index+m[0].length).trim()]:[a.trim(),""]; };
  const TROUBLE=["maintenance","pest","complaint","action","delivery","cooling"];
  function fromDays(days,out){
    const runs={};
    Object.keys(days).sort().forEach(k=>{ const en=(days[k]||{}).entries||{}; for(const key in en){ const e=en[key]; if(!e) continue; const [did,sorted]=split(e.action), p={day:k,key:key,e:e,by:e.by,at:e.at,title:e.label||"",wrong:e.reason||"",did:did,sorted:sorted,days:[k]};
      if(e.kind==="temp"){ (runs[e.unit]=runs[e.unit]||[]).push(p); continue; }
      if(e.kind==="off"&&e.list==="temps"){ (runs[e.unit]=runs[e.unit]||[]).push(Object.assign(p,{off:true})); continue; }
      const bad=e.status==="fail", follow=e.kind==="check"||e.kind==="log"||(e.kind==="problem"&&e.resolved!==undefined); if(!(follow?bad||e.resolved===false||(e.kind==="log"&&TROUBLE.includes(e.type))||Recall.counts(e):bad&&["problem","probe","cool"].includes(e.kind))) continue;
      p.same=e.kind==="check"?"c"+key:e.kind==="problem"||(e.kind==="log"&&e.type!=="delivery")?"":e.kind+e.type+e.label;
      if(e.kind==="check") p.title=(CK[e.list]||(e.list==="week"?"Weekly job":e.list==="month"?"Monthly job":"Check"))+": "+e.label;
      if(e.kind==="probe"||e.kind==="cool") p.title=e.label+" "+(e.kind==="cool"?"cooled to":(PROBE_TYPES[e.type]||"").toLowerCase()+" at")+" "+deg(e.value)+(e.kind==="cool"&&e.qty?" in "+e.qty:"");
      if(follow&&e.resolved===false) p.open=true; else if(e.resolvedAt){ p.fixedBy=e.resolvedBy; p.fixedAt=e.resolvedAt; } else p.atOnce=true;
      out.push(p); }
      /* a bad reading that was taken off is still something that happened */
      const off=(days[k]||{}).gone||{}; for(const key in off){ const e=off[key]; if(e.status==="fail") out.push({day:k,key:key,e:e,by:e.by,at:e.at,title:e.label+" at "+deg(e.value),wrong:"",did:e.action||"",sorted:"",days:[k],fixedAt:e.offAt||0,fixedBy:e.offBy,back:"Reading removed",gone:true}); } });
    /* A fridge that reads too warm stays on the list until it reads right again, or isn't in use. Readings in a row are one problem. */
    for(const u in runs){ let run=null; const unit=S.units.find(x=>x.id===u);
      runs[u].sort((a,b)=>a.at-b.at).forEach(p=>{
        if(!p.off&&p.e.status==="fail"){ if(run){ run.more.push(p); if(!run.days.includes(p.day)) run.days.push(p.day); if(p.did&&!run.did.includes(p.did)) run.did=[run.did,p.did].filter(Boolean).join(" "); } else { run=Object.assign(p,{title:p.title+" at "+deg(p.e.value),more:[],same:"t"+u,unit:u}); out.push(run); } return; }
        if(run){ run.fixedAt=p.at; run.fixedBy=p.by; run.back=p.off?"Marked as not in use":"Back to "+deg(p.e.value); run=null; } });
      if(run){ if(unit) run.open=run.wait=true; else run.back="Not on the list of fridges any more"; } }
  }
  function all(){
    const out=[], old=mine()?mine().old:{}, days=Object.assign({},old); /* a whole day always beats a copy with only its open problems */
    for(const k in S.days) days[k]=S.days[k]; fromDays(days,out);
    list(S.gear).forEach(g=>{ if(g.kind!=="probe") return; let run=null; (g.log||[]).filter(e=>e.kind==="probe").sort((a,b)=>a.day.localeCompare(b.day)||a.at-b.at).forEach(e=>{
      if(!e.ok){ if(!run){ run={day:e.day,by:e.by,at:e.at,title:g.name+" isn’t reading right",wrong:deg(e.ice)+" in iced water"+(e.boil!=null?", "+deg(e.boil)+" in boiling water":""),did:e.text||"",sorted:"",days:[e.day],same:"g"+g.id,gear:g.id}; out.push(run); } }
      else if(run){ run.fixedAt=e.at; run.fixedBy=e.by; run.back="Checked again and accurate"; run=null; } }); if(run){ if(g.off) run.back="Taken out of use"; else run.open=true; } });
    /* Something only the sign-off mentions. Nobody has said whether it was put right, so it's never called fixed. */
    const had=new Set(out.flatMap(p=>p.days)); Object.values(S.signoffs).forEach(so=>{ if(so.kind!=="day") return; const safe=said(so,"safe"), add=(title,wrong)=>out.push({day:so.day,by:so.by,at:so.at,title:title,wrong:wrong||"",did:"",sorted:"",days:[so.day],note:true});
      if(safe.a==="no") add("Not everything was off, shut or locked at closing",safe.d); if(so.answer==="yes"&&(so.details||!had.has(so.day))&&!out.some(p=>p.e&&p.days.includes(so.day))) add("Something went wrong that day",so.details); });
    return out.sort((a,b)=>b.at-a.at);
  }
  const took=p=>{ const n=daysApart(p.day,at(p.fixedAt)); return n<=0?"the same day":n===1?"the next day":"after "+n+" days"; };
  function row(p,plain){
    const say=(t,v)=>v&&el("div",{class:"small"},el("b",{text:t+": "}),v), fixed=p.open||p.note?"":p.fixedAt?(p.back?p.back+", ":"Fixed ")+took(p)+", "+stamp(p.fixedBy,p.fixedAt):p.back||"Dealt with when it was logged";
    const more=p.more&&p.more.length?"Read again: "+p.more.map(x=>deg(x.e.value)+", "+shortDate(x.day)+" at "+time(x.at)).join("; "):"";
    const act=!p.open||look()?null:p.wait?btnTo("Take its temperature",()=>openList(today(),"temps")):p.gear?lvl()>=1&&btnTo("Open the equipment log",()=>go("kitchen","gear")):btnTo("Mark as sorted",()=>markSorted({day:p.day,id:p.key,e:p.e}));
    return el("div",{class:"row prob"+(p.open?" open":""),style:"flex-wrap:wrap"},el("div",{class:"grow"},el("div",{class:"label",text:p.title}),p.e?lvTag(p.e):null,
      say("What was wrong",p.wrong),say(p.open&&!p.wait?"Needs doing":p.sorted?"What needed doing":"What was done",p.did),say("What was done",p.sorted),more&&el("div",{class:"small",text:more}),
      el("div",{class:"small muted",text:"Logged by "+stamp(p.by,p.at)}),fixed&&el("div",{class:"small "+(p.gone?"muted":"fixed")},!p.gone&&el("span",{"aria-hidden":"true",text:"✓ "}),fixed)),
      el("span",{class:"tag "+(p.open?"fail":p.note||p.gone?"warn":"ok"),text:p.note?"Noted at sign-off":p.open?p.wait?"Not back in range yet":"Still to fix":p.gone?"Removed":"Fixed"}),act,!plain&&lvl()>=1&&p.day>=firstDay()&&(p.day>=first35()||Hub.covers(p.day))&&el("button",{class:"btn quiet",type:"button",text:"See that day",onclick:()=>go("kitchen","calendar",p.day)}));
  }
  /* The Food Standards Agency's 4-weekly review asks for a note when the same thing goes wrong three times or more */
  function often(P){ const from=dayKey(daysAgo(27)), M={}; P.forEach(p=>{ if(!p.same) return; const n=p.unit?p.days.filter(d=>d>=from).length:p.day>=from?1:0; if(n){ const m=M[p.same]=M[p.same]||{n:0,p:p}; m.n+=n; } });
    return Object.values(M).filter(m=>m.n>=3).sort((a,b)=>b.n-a.n).map(m=>[m.p.unit?m.p.e.label+" out of range":m.p.title,m.n]); }

  let back=35, waiting="";
  async function load(from){ if(from>=first35()||Hub.covers(from)||lvl()<1) return true; if(waiting||lost===from) return false; waiting=from; const ok=await Hub.history(from); waiting=""; lost=ok?"":from; if(ok&&(!lowest||from<lowest)) lowest=from; render(); return ok; }
  /* Shown instead of older days that couldn't be fetched. It only tries again when asked. */
  const missing=()=>el("p",{class:"banner"},"HQ couldn’t get those days. Check the connection. ",btnTo("Try again",()=>{ lost=""; render(); }));
  function problems(){
    need(); if(back>35&&!waiting&&!Hub.covers(dayKey(daysAgo(back-1)))) back=35; const from=dayKey(daysAgo(back-1)), P=all(), open=P.filter(p=>p.open), notes=P.filter(p=>p.note&&p.day>=from), fixed=P.filter(p=>!p.open&&!p.note&&(p.day>=from||(p.fixedAt&&at(p.fixedAt)>=from))), rep=often(P);
    const other=[], clear=[]; Object.keys(S.days).filter(k=>k>=from).forEach(k=>entriesOf(k).forEach(e=>{ if(e.kind==="log"&&e.resolved!==false&&e.status!=="fail"&&!TROUBLE.includes(e.type)&&!Recall.counts(e)) (Recall.is(e)?clear:other).push(e); })); [other,clear].forEach(L=>L.sort((a,b)=>b.at-a.at));
    const sel=lvl()>=1&&el("select",{"aria-label":"How far back",disabled:!!waiting,onchange:async e=>{ const n=Number(e.target.value); e.target.blur(); lost=""; if(await load(dayKey(daysAgo(n-1)))){ back=n; render(); } }},[[35,"Last 5 weeks"],[90,"Last 3 months"],[365,"Last 12 months"]].map(([v,t])=>el("option",{value:String(v),text:t,selected:v===back})));
    return [el("div",{class:"head"},el("h2",{text:"Problems"}),!look()&&el("div",{class:"bar"},btnTo("Report a café problem",logDlg,true),btnTo("Log a food recall",Recall.add),lvl()>=1&&btnTo("Checks calendar",()=>go("kitchen","calendar")))),
      el("p",{class:"muted",text:"Everything that went wrong, what was done about it and when it was fixed. Failed checks, temperatures and deliveries come here by themselves."}),
      failed>0&&lvl()>=1&&el("p",{class:"banner",text:"HQ couldn’t look for older problems. This shows the last 5 weeks."}),
      rep.length>0&&el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:"Keeps happening"})),rep.map(([t,n])=>el("div",{class:"row"},el("span",{class:"grow label",text:t}),el("span",{class:"tag warn",text:n+" times in 4 weeks"}))),el("p",{class:"small muted in",text:"When the same thing goes wrong three times or more in 4 weeks, the Food Standards Agency says to find out why and write down what you did."})),
      section("Still to fix",open.length,open.map(p=>row(p)),"Nothing waiting to be fixed."),
      el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:"Fixed"}),el("span",{class:"count",text:String(fixed.length)}),sel),fixed.length?fixed.map(p=>row(p)):emptyRow("Nothing has gone wrong in this time.")),
      notes.length>0&&section("Noted when a day was signed off",notes.length,notes.map(p=>row(p)),""),
      clear.length>0&&section("Food recalls that didn’t affect us",clear.length,clear.map(Recall.clear),""),
      other.length>0&&el("details",{class:"donebox","data-k":"otherlog"},el("summary",{text:"Training and other notes ("+other.length+")"}),el("div",{class:"sheet"},other.map(e=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:e.label}),e.action&&el("div",{class:"small",text:e.action}),el("div",{class:"small muted",text:stamp(e.by,e.at)}))))))].filter(Boolean);
  }

  /* ---------- the month ---------- */
  let month="";
  const monthName=m=>keyDate(m).toLocaleDateString("en-GB",{month:"long",year:"numeric"}), endOf=m=>addDays(monthOf(addDays(m,31)),-1);
  const byDay=P=>{ const M={}; P.forEach(p=>p.days.forEach(k=>(M[k]=M[k]||[]).push(p))); return M; };
  function gapsOf(k){ const so=dayClosed(k); return so?[said(so,"gaps").d||(so.missed?plural(so.missed,"list")+" not finished when it was signed":""),said(so,"dl").a==="no"&&"A delivery wasn’t signed in"].filter(Boolean).join(". "):SignOff.left(k).map(l=>l.t).join(", "); }
  function view(){
    if(/^\d{4}-\d\d-\d\d$/.test(S.cat)) return dayView(S.cat);
    need(); const first=firstDay(), now=monthOf(today()); if(!month) month=now;
    const m=month, end=endOf(m), low=[monthOf(first),monthOf(dayKey(daysAgo(FAR)))].sort()[1], from=addDays(m,-7), ready=from>=first35()||Hub.covers(from)||end<first; if(!ready&&!waiting) load(from);
    const move=n=>{ month=n<0?monthOf(addDays(m,-1)):monthOf(addDays(m,31)); render(); }, step=(t,label,off,fn)=>el("button",{class:"step",type:"button","aria-label":label,text:t,disabled:off,onclick:fn});
    const bar=el("div",{class:"daybar"},step("‹","The month before",m<=low||!!waiting,()=>move(-1)),el("div",{class:"grow","aria-live":"polite"},el("b",{text:monthName(m)})),step("›","The month after",m>=monthOf(addDays(now,367)),()=>move(1)),m!==now&&el("button",{class:"btn",type:"button",text:"This month",onclick:()=>{month=now; render();}}));
    const top=[el("div",{class:"head"},el("h2",{text:"Checks calendar"}),el("div",{class:"bar"},btnTo("Problems",()=>go("kitchen","log")))),bar];
    if(!ready) return top.concat(lost===from?missing():el("p",{class:"muted",role:"status",text:"Getting "+monthName(m)+"…"}));
    const P=byDay(all()), days=[], n={done:0,part:0,none:0}, bad=new Set(), todo=[]; for(let k=m;k<=end;k=addDays(k,1)) days.push(k);
    const cells=days.map(k=>{ const s=state(k,first), L=P[k]||[], open=L.filter(p=>p.open).length, note=L.some(p=>p.note), wrong=L.length; if(n[s]!==undefined) n[s]++; L.forEach(p=>bad.add(p)); if(s==="part"||s==="none") todo.push([k,s]);
      const dead=s==="before"||(s==="next"&&!may()), words=[longDate(k),k===today()&&s!=="now"?"today":"",(s==="shut"&&used(k)?"closed, some checks done":WORD[s])||"still to come",wrong?plural(wrong,"problem")+(open?", "+open+" still to fix":note?", noted at sign-off":""):""].filter(Boolean).join(", ");
      return el("button",{class:"kc k-"+s+(k===today()?" k-now":""),type:"button",disabled:dead,"aria-label":words,"data-day":k,onclick:()=>go("kitchen","calendar",k)},el("span",{class:"kn",text:String(+k.slice(8))}),el("span",{class:"km","aria-hidden":"true",text:s==="shut"&&used(k)?"½":MARK[s]}),el("span",{class:"kw","aria-hidden":"true",text:s==="shut"&&used(k)?"Closed, some checks":WORD[s]}),wrong>0&&el("span",{class:"kp"+(open?" open":note?" note":""),"aria-hidden":"true"},"!",el("span",{class:"kpn",text:wrong+(wrong===1?" problem":" problems")}))); });
    const pad0=wday(m)-1, open=[...bad].filter(p=>p.open).length, tot=n.done+n.part+n.none;
    return top.concat([tot>0&&el("p",{class:"ksum"},el("b",{text:n.done+" of "+plural(tot,"open day")+" fully done"}),[n.part&&n.part+" part done",n.none&&n.none+" missed",bad.size?plural(bad.size,"problem")+(open?", "+open+" still to fix":[...bad].some(p=>p.note)?"":", all fixed"):"no problems"].filter(Boolean).map(t=>" · "+t).join("")),
      el("div",{class:"kgrid"},DAYN.map(d=>el("div",{class:"calh",text:d})),Array.from({length:pad0},()=>el("span")),cells),
      el("div",{class:"klegend small","aria-hidden":"true"},[["done","✓","All done"],["part","½","Part done"],["none","✕","Missed"],["shut","","Closed"]].map(([c,t,w])=>el("span",null,el("i",{class:"kc k-"+c,text:t}),w)),el("span",null,el("i",{class:"kp open",text:"!"}),"Problem to fix"),el("span",null,el("i",{class:"kp",text:"!"}),"Problem, fixed"),el("span",null,el("i",{class:"kp note",text:"!"}),"Noted at sign-off")),
      late(),
      todo.length>0&&section("Days with something missing",todo.length,todo.reverse().map(([k,s])=>ckRow(el("span",{class:"cdot "+CLS[s],role:"img","aria-label":WORD[s]}),longDate(k),s==="none"?"Nothing was written down"+(may()?". Closed that day? Open it to say so":""):"Not finished: "+(gapsOf(k)||"see the day"),()=>go("kitchen","calendar",k))),""),
      el("p",{class:"small muted",text:"Tap a day to see everything that was written down. HQ’s first day of checks was "+niceDate(first)+"."})]).filter(Boolean);
  }

  /* ---------- one day, all on one page ---------- */
  const YN={ok:["ok","Yes"],fail:["fail","No"],na:["plain","Not applicable"]};
  function dayView(k){
    need(); const first=firstDay(), from=addDays(k,-7), ready=from>=first35()||Hub.covers(from)||k<first; if(!ready&&!waiting) load(from);
    const to=d=>()=>{ const n=addDays(k,d); month=monthOf(n); go("kitchen","calendar",n); }, step=(t,label,off,fn)=>el("button",{class:"step",type:"button","aria-label":label,text:t,disabled:off,onclick:fn}); month=monthOf(k);
    const top=[el("button",{class:"btn ghost backbtn",type:"button",text:"‹ Back to the calendar",onclick:()=>go("kitchen","calendar")}),el("div",{class:"daybar"},step("‹","The day before",k<=first,to(-1)),el("div",{class:"grow"},el("b",{text:longDate(k)}),el("span",{class:"muted",text:k.slice(0,4)})),step("›","The day after",k>=today()&&!may(),to(1)))];
    if(!ready) return top.concat(lost===from?missing():el("p",{class:"muted",role:"status",text:"Getting this day…"}));
    const s=state(k,first), so=dayClosed(k), en=entriesOf(k), P=all().filter(p=>p.days.includes(k)), any=!!so||used(k), byList=l=>en.filter(e=>EXTRA.includes(l)&&e.kind==="off"&&e.list===l&&!!DishChecks.off(l,e.unit,k)||(l==="temps"?e.kind==="temp"||(e.kind==="off"&&e.list==="temps"):l==="cook"?e.kind==="probe"&&["cook","reheat"].includes(e.type):l==="hothold"?e.kind==="probe"&&e.type==="hot":l==="cool"?e.kind==="cool":e.kind==="check"&&e.list===l));
    const mark=on=>save([{op:"shutDay",day:k,on:on}]).then(r=>{ if(r) toast(on?"Marked as closed":"Marked as open"); }), left=so&&!so.missed?[]:SignOff.left(k);
    const tell={done:["good","Every check was done."],part:["","Some checks weren’t finished: "+gapsOf(k)+"."],none:["","Nothing was written down on this day."],now:["","Today isn’t finished yet."],shut:["quiet",any?"HQ has this as a closed day, but some checks were done. If you were open, some may be missing.":"We were closed on this day."],before:["quiet","This is before HQ was in use."],next:["quiet","This day hasn’t come yet."]}[s];
    if(s==="shut"&&k>today()) tell[1]="We’re closed on this day.";
    const check=l=>{ const E=byList(l), ids=E.map(e=>e.key), miss=so&&!so.missed?[]:QLISTS.includes(l)?ckItems(l).filter(x=>!ids.includes("c_"+x.id)):[]; const G=goneOf(k).filter(e=>l==="temps"?e.kind==="temp":l==="cook"?e.kind==="probe"&&["cook","reheat"].includes(e.type):l==="hothold"?e.kind==="probe"&&e.type==="hot":l==="cool"&&e.kind==="cool"); if(!E.length&&!G.length&&!(any&&(!so||so.missed)&&DAILY.includes(l)&&ckItems(l).length)) return null;
      const wk=l==="deep"&&!E.length&&!DayGaps.deepDue(k)?"no":"", gap=left.find(x=>x.k===l), bad=E.filter(e=>e.status==="fail").length, names=[...new Set(E.map(e=>e.by).filter(Boolean))].join(", ");
      const line=e=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:e.label+(e.kind==="probe"?", "+(PROBE_TYPES[e.type]||"").toLowerCase():e.kind==="cool"?e.type==="finish"?", cooled"+(e.qty?" in "+e.qty:""):", started cooling":"")}),e.reason&&el("div",{class:"small",text:e.reason}),e.action&&el("div",{class:"small",text:(e.kind==="check"?"Needs doing: ":"What was done: ")+e.action}),el("div",{class:"small muted",text:stamp(e.by,e.at)+addedLate(e,k)})),e.kind==="off"?null:e.value!=null?el("span",{class:"tag "+(e.status||"ok"),text:deg(e.value)}):el("span",{class:"tag "+YN[e.status||"ok"][0],text:YN[e.status||"ok"][1]}));
      return el("details",{class:"card kday","data-k":"cal"+k+l},el("summary",null,dotOf(!gap&&(E.length>0||!!wk),E.length>0),el("span",{class:"grow"},el("span",{class:"label",text:CK[l]}),el("div",{class:"small muted",text:[wk?deepSay(wk):gap?gap.say:E.length?"Finished":"Nothing written down",names].filter(Boolean).join(" · ")})),bad>0&&el("span",{class:"tag fail",text:plural(bad,"problem")})),
        E.map(line),G.map(e=>el("div",{class:"row"},goneRow(e,e.label))),miss.length>0&&!wk&&el("div",{class:"row"},el("div",{class:"grow"},el("div",{class:"small muted",text:"Not answered"}),el("ul",{class:"kmiss"},miss.map(x=>el("li",{text:x.text})))))); };
    const per=en.filter(e=>e.kind==="check"&&isPeriodic(e.list)), came=list(S.deliveries).filter(d=>at(d.at)===k).sort((a,b)=>a.at-b.at);
    return top.concat([el("p",{class:"banner "+tell[0]},el("b",{text:(WORD[s]||"Still to come")+". "}),tell[1],
        so?" Signed off by "+stamp(so.by,so.at)+".":any&&k<today()?" It was never signed off.":""),
      !look()&&el("div",{class:"bar"},canFill(k)&&(s!=="shut"||any)&&left.length>0&&btnTo(k===today()?"Go to today’s checks":"Fill in what was missed",()=>openDay(k),true),may()&&(shut(k)?btnTo("We’re open this day",()=>mark(false)):!any&&!["before","shut"].includes(s)&&btnTo(k>today()?"We’ll be closed this day":"We were closed this day",()=>mark(true)))),
      k===today()&&late(),
      P.length>0&&section("What went wrong",P.length,P.map(p=>row(p,true)),""),
      ["open","temps","cook","cool","hothold","clean","deep","close"].map(check),
      per.length>0&&section("Weekly and monthly jobs",per.length,per.map(e=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:e.label}),el("div",{class:"small muted",text:stamp(e.by,e.at)})))),""),
      came.length>0&&section("Deliveries",came.length,came.map(d=>ckRow(dotOf(d.done,true),d.supplier,deliveryReads(d).map(r=>r.what+" "+deg(r.v)+(r.out?", too warm":"")+" · ").join("")+stamp(d.by,d.at)+(d.done?"":" · questions not finished"),()=>ck({page:"delivery",id:d.id}))),""),
      so&&el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:"Signing off"})),el("div",{class:"in"},el("p",null,DAYQ+" ",el("b",{text:ANS[so.answer]||""}),so.details?" "+so.details:""),(Array.isArray(so.answers)?so.answers:[]).filter(a=>a&&(a.a||a.d)).map(a=>el("p",null,a.t+" ",a.a&&el("b",{text:ANS[a.a]+" "}),a.d||""))))].flat()).filter(Boolean);
  }

  /* ---------- running late ----------
     Uses the two times under Set-up, Email alerts, so this and the emails always agree. */
  function lateLists(){ const k=today(), h=new Date().getHours(), s=S.settings; if(!S.me||!openOn(k)||dayClosed(k)) return []; const L=SignOff.left(k), has=l=>L.some(x=>x.k===l), by=s.openBy||10, end=s.closeBy||18, cold=DayGaps.inUse(ckItems("temps"),enOf(k)).some(u=>u.type!=="hot"&&!readings("temps",u.id,k).length);
    return [h>=by&&has("open")&&["open",by],h>=by&&cold&&["temps",by],h>=end&&has("close")&&["close",end]].filter(Boolean); }
  function late(){ const L=lateLists(); return L.length?el("section",{class:"card klate","aria-label":"Running late"},el("div",{class:"cardh"},el("h3",{text:"Running late"})),L.map(([l,h])=>ckRow(el("span",{class:"cdot fail","aria-hidden":"true"}),CK[l],"Due by "+pad(h)+":00",()=>openList(today(),l)))):null; }

  /* The weekdays we were open on a given day. Set-up keeps the old ones when they change, so past weeks stay as they were. */
  const openDays=k=>{ const w=(Array.isArray(S.settings.openWas)?S.settings.openWas:[]).find(x=>k<x.to), L=w?w.days:S.settings.openDays; return (L||[]).length?L:[2,3,4,5,6]; };

  return {openDays,view,problems,late,state,all,often,shut,firstDay};
})();
