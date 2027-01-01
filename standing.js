"use strict";
/* ---- Jobs that stay until they're done ----
   The jobs that keep the café running: the weekly orders, the rota, the hours and payroll report. One "My jobs" button on the dashboard opens a page where each job is a button of its own (the owner picked this, 1 Jan 2027). One that has been opened stays first until it is done.
   HQ ticks off the ones it can see for itself (standlook.js). The server does the ticking and the emails (src/standing.js). */
const Stand=(()=>{
  const DAYS=["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
  /* rep: w every week on day at, m every month on date at, q every 3 months, y a date in the year, once. auto: HQ can see when it's done. off: not picked to start with */
  const KINDS=[
    {k:"orders",s:"Weekly orders",g:"sunday",p:"Orders",t:"Send the weekly orders",rep:"w",at:7,auto:1,say:"Coffee, bread and cakes",open:()=>go("stock","sunday")},
    {k:"rota",s:"Next week’s rota",g:"rota",p:"=Bring the rota in",t:"Put next week’s rota in",rep:"w",at:5,auto:1,say:"The RotaCloud PDF, with at least 3 people on it",open:()=>RotaIn.dlg()},
    {k:"hours",s:"Payroll report",g:"hours",p:"=Bring the files in",t:"Put last week’s hours and payroll report in",rep:"w",at:1,auto:1,say:"RotaCloud’s payroll file and the Sage report",open:()=>Hours.can()?Hours.dlg():go("team","hours")},
    {k:"banking",s:"Bank the cash",g:"cash",p:"Cash and banking",t:"Count and bank last week’s cash",rep:"w",at:1,auto:1,say:"If the café was shut and there’s no cash, tap the circle",open:()=>go("biz","cash")},
    {k:"report",s:"Last week’s report",g:"weekrep",p:"Week report",t:"Read last week’s report",rep:"w",at:1,say:"Sales, the till and the notes for each day",open:()=>{ S.repWk=addDays(dayKey(mondayOf(new Date())),-7); go("biz","weekrep"); }},
    {k:"bills",s:"Supplier bills",g:"bills",p:"",t:"Pay supplier bills",rep:"w",at:5,say:"Anything due before next Friday"},
    {k:"paye",s:"PAYE to HMRC",g:"insure",p:"",t:"Pay HMRC the PAYE and National Insurance",rep:"m",at:15,say:"It has to reach them by the 22nd"},
    {k:"tips",s:"Pay out tips",g:"tips",p:"Tips",t:"Pay out last month’s tips",rep:"m",at:20,say:"By law, by the end of the month after they were left",open:()=>go("biz","tips")},
    {k:"month",s:"Monthly food safety review",g:"checks",p:"The monthly review",t:"Sign off last month’s food safety review",rep:"m",at:3,auto:1,say:"The monthly review",open:t=>{ const m=info(t); S.ck={page:"review",kind:"month",start:m&&m.month||monthOf(addDays(monthOf(today()),-1))}; go("kitchen","today"); }},
    {k:"yearcount",s:"End of year stock count",g:"weekcount",p:"Stock counts",t:"Do the end of year stock count",rep:"y",at:"01-31",say:"For the year to 30 November",open:()=>go("stock","weekcount")},
    {k:"vat",s:"VAT return",g:"costs",p:"",t:"Send the VAT return and pay it",rep:"q",off:1,say:"Only if you’re the one who sends it. Put in the next deadline"}
  ];
  const kind=t=>KINDS.find(x=>x.k===StandLook.key(t)), is=t=>StandLook.is(t), owner=()=>!!(S.me&&S.me.hols), mine=()=>todos().filter(t=>is(t)&&t.who===S.me.id&&t.area!=="home"), on=()=>!!S.me&&lvl()>=2&&mine().length>0;
  const list=c=>Object.keys(S[c]||{}).map(id=>Object.assign({id},S[c][id]));
  const D={orders:()=>list("orders"),payweeks:()=>list("payweeks"),rota:w=>S.rota[w],banking:w=>(S.banking||{})[w],signed:id=>S.signoffs[id],weekly:()=>[...new Set(((S.settings.weekUse||{}).lines||[]).map(l=>l.sup).filter(Boolean))]};
  const info=t=>{ try{ return StandLook.look(t,today(),D); }catch(e){ console.error(e); return null; } };
  const isMonth=m=>keyDate(m).toLocaleDateString("en-GB",{month:"long",year:"numeric"}), day=t=>StandLook.day(t), late=t=>day(t)<today(), opened=t=>StandLook.opened(t), name=t=>(kind(t)||{}).s||t.text, can=()=>!S.me.look&&!S.view;
  const now=t=>!t.due||opened(t)||day(t)<=today(), order=(a,b)=>opened(b)-opened(a)||(day(a)<day(b)?-1:day(a)>day(b)?1:0), left=()=>mine().filter(t=>!t.done).sort(order), due=()=>left().filter(now);
  const when=t=>{ const n=daysApart(day(t),today()); return !t.due?["plain","Any day"]:n>0?["fail",n+(n===1?" day late":" days late")]:n===0?["warn","Today"]:n===-1?["plain","Tomorrow"]:n>-7?["plain","On "+keyDate(day(t)).toLocaleDateString("en-GB",{weekday:"long"})]:["plain",shortDate(day(t))]; }, tag=t=>el("span",{class:"tag "+when(t)[0],text:when(t)[1]});
  const lower=x=>/^[A-Z]{2}/.test(x)?x:x.replace(/^./,c=>c.toLowerCase());
  const list1=()=>go("home","home","d_jobs"), show=t=>go("home","home","d_job:"+t.id), here=()=>S.tab==="home"&&/^d_job(s$|:)/.test(S.cat||"")&&!!S.me&&lvl()>=2&&(on()||owner());
  /* ---------- the button on the dashboard ---------- */
  function card(){
    if(!S.me||lvl()<2||S.area==="home"||!on()&&!owner()) return null;
    const L=due(), n=L.length, lates=L.filter(late).length, o=L.find(opened), next=left()[0], say=!on()?"Orders, rota, payroll. Pick the ones you want":o?"Carry on with "+lower(name(o)):n?n+" to do"+(lates?", "+lates+" late":""):next?"All done. Next is "+lower(name(next)):"All done";
    return el("div",{class:"mftwo kgrid kwide standlead"},Kit.squares([{id:"d_jobs",n:"My jobs",say,g:"todos",badge:n,go:list1}]).firstChild);
  }
  /* ---------- the page: a button for each job ---------- */
  const tint=t=>["mfsand","mfrose","mflilac","mfwarm","mfsoft"][Math.max(0,KINDS.indexOf(kind(t)))%5];
  const big=t=>el("button",{class:"mfbig standjob "+tint(t),type:"button","data-k":t.id,onclick:()=>press(t)},Kit.face({g:(kind(t)||{}).g||"todos",n:name(t),say:opened(t)?"Opened, not finished":""}),tag(t));
  const grid=L=>el("div",{class:"mftwo kgrid standgrid"},L.map(big));
  function mark(t,o){ const cur=S.todos[t.id], was=cur&&cur.ext; if(!cur||!can()) return Promise.resolve(null); cur.ext=StandLook.plain(t)+(o.later?"@"+addDays(today(),1):o.later===false?(opened(t)?"!":""):"!"+(StandLook.later(t)?"@"+StandLook.later(t):"")); return save([Object.assign({op:"standMark",id:t.id},o)]).then(r=>{ if(!r&&S.todos[t.id]){ S.todos[t.id].ext=was; render(true); } return r; }); }
  function press(t){ if(!opened(t)) mark(t,{opened:true}); show(t); }
  const crumb=(n,fn)=>el("button",{class:"btn quiet backbtn",type:"button",text:"‹ "+n,onclick:fn});
  function page(){
    const m=/^d_job:(.+)$/.exec(S.cat||""), t=m&&mine().find(x=>x.id===m[1]); if(t) return one(t);
    const L=left(), a=L.filter(now), b=L.filter(x=>!now(x)), from=dayKey(mondayOf(new Date())), did=mine().filter(x=>(x.done?x.doneAt:x.lastDone)&&dayKey(new Date(x.done?x.doneAt:x.lastDone))>=from);
    if(!on()) return [crumb("Dashboard",()=>go("home","home")),el("h2",{text:"My jobs"}),el("p",{text:"The weekly orders, the rota, the payroll report and the rest. Each one stays here until it’s done, and HQ emails you if it’s late."}),btnTo("Pick my jobs",setup,true)];
    return [crumb("Dashboard",()=>go("home","home")),el("h2",{text:"My jobs"}),a.length?grid(a):el("div",{class:"sheet"},Art.row("art-ok","All done for now."+(b.length?" Next is "+lower(name(b[0]))+", "+lower(when(b[0])[1].replace(/^On (?=[A-Z])/,"on "))+".":""))),
      b.length>0&&el("h3",{class:"standh",text:"Later"}),b.length>0&&grid(b),did.length>0&&el("h3",{class:"standh",text:"Done this week"}),did.length>0&&el("div",{class:"sheet"},did.map(x=>isToday(x.done?x.doneAt:x.lastDone)?todoRow(x,true):el("div",{class:"row"},el("span",{class:"tag ok",text:"Done"}),el("span",{class:"grow",text:x.text})))),
      owner()&&el("button",{class:"btn ghost dchange",type:"button",text:"Change my jobs",onclick:setup})].filter(Boolean);
  }
  function one(t){
    const x=kind(t), r=info(t), fin=t.done||!now(t)&&!opened(t)&&isToday(t.lastDone), about=[r&&r.from?shortDate(r.from)+" to "+shortDate(r.to):r&&r.month?isMonth(r.month):"",r&&r.say||x&&x.say||"",t.notes].filter(Boolean), up={n:"My jobs",fn:list1};
    const back=async fn=>{ const ok=await fn(); if(ok!==null&&S.cat==="d_job:"+t.id) list1(); };
    return [crumb("My jobs",list1),el("section",{class:"card standone "+tint(t)},el("div",{class:"standtop"},el("span",{class:"mfic","aria-hidden":"true"},el("span",{class:"ic","data-g":(x||{}).g||"todos"})),fin?el("span",{class:"tag ok",text:"Done"}):tag(t)),el("h2",{text:t.text}),about.map(s=>el("p",{text:s}))),
      !fin&&el("div",{class:"standdo"},x&&x.open&&x.p&&el("button",{class:"btn",type:"button",text:x.p[0]==="="?x.p.slice(1):"Open "+lower(x.p),onclick:()=>{ if(!opened(t)) mark(t,{opened:true}); Areas.through(up,()=>x.open(t)); }}),
        can()&&el("button",{class:"btn ghost",type:"button",text:"I’ve done it",onclick:()=>back(async()=>{ await todoTick(t); toast("Done. Well done."); })}),
        can()&&(StandLook.later(t)>today()?btnTo("Bring it back to today",()=>mark(t,{later:false}).then(()=>render(true))):now(t)&&btnTo("Do it tomorrow",()=>back(async()=>{ const ok=await mark(t,{later:true}); if(ok) toast("Moved to tomorrow"); return ok; })))),
      !fin&&x&&x.auto&&el("p",{class:"muted",text:"HQ ticks this one off by itself once it’s in."}),!fin&&!x&&can()&&btnTo("Change this job",()=>todoDlg(t))].filter(Boolean);
  }
  /* ---------- picking them ---------- */
  const nextDay=n=>{ let k=today(); while(wday(k)!==n) k=addDays(k,1); return k; }, nextDate=n=>{ let k=today(); while(+k.slice(8)!==n) k=addDays(k,1); return k; }, nextYear=md=>{ const k=today().slice(0,5)+md; return k>=today()?k:(+today().slice(0,4)+1)+"-"+md; };
  function setup(){
    const have=mine().filter(t=>!t.done), fresh=!have.length, other=have.filter(t=>!kind(t));
    const R=KINDS.map(x=>{ const t=have.find(h=>kind(h)===x), cb=el("input",{type:"checkbox",checked:fresh?!x.off:!!t}), lab="When: "+x.t;
      const when=x.rep==="w"?el("select",{"aria-label":lab},DAYS.map((d,i)=>el("option",{value:String(i+1),text:d,selected:(t?wday(t.due):x.at)===i+1}))):x.rep==="m"?el("select",{"aria-label":lab},[...Array(28).keys()].map(i=>el("option",{value:String(i+1),text:"Day "+(i+1)+" of the month",selected:(t?Number(t.days||t.due.slice(8)):x.at)===i+1}))):el("input",{type:"date","aria-label":lab,min:today(),value:t?t.due:x.rep==="y"?nextYear(x.at):""});
      return {x,t,cb,when,was:when.value,node:el("div",{class:"row wrap"},el("label",{class:"chk grow"},cb,el("span",null,el("b",{text:x.t}),el("span",{class:"small muted",text:x.say+(x.auto?". HQ ticks this off itself":"")}))),when)}; });
    const was0=S.settings.jobsTo||"", mail=el("input",{type:"email",autocomplete:"email",value:was0||(S.people[S.me.id]||{}).email||"","aria-label":"Email my reminders to"});
    const save1=async()=>{ const ops=[], to=mail.value.trim(); if(owner()&&!to){ toast("Type the email address for your reminders."); mail.focus(); return; } if(owner()&&to!==was0) ops.push({op:"merge",col:"settings",id:"main",data:{jobsTo:to}}); for(const {x,t,cb,when,was} of R){
        if(!cb.checked){ if(t) ops.push({op:"del",col:"todos",id:t.id}); continue; } if(t&&when.value===was) continue; if(!when.value){ toast("Put in the date for “"+x.t+"”."); when.focus(); return; }
        const due=x.rep==="w"?nextDay(+when.value):x.rep==="m"?nextDate(+when.value):when.value;
        ops.push({op:"todo",id:t?t.id:undefined,data:Object.assign({},t?{notes:t.notes,steps:t.steps,time:t.time,remind:t.remind,list:t.list,section:t.section,priority:t.priority}:null,{text:t?t.text:x.t,who:S.me.id,due,repeat:{w:"week",m:"month",q:"quarter",y:""}[x.rep],ext:"stand:"+x.k})}); }
      if(!ops.length){ closeDlg(); return; } if(await save(ops)){ closeDlg(); toast("Saved"); } };
    openDlg("My jobs",[el("p",{class:"muted",text:"Tick the ones you want. Each stays on your dashboard until it’s done, then comes back next time. If one is late, HQ emails you each morning until it’s done."}),owner()&&field("Email my reminders to",mail),owner()&&el("p",{class:"small muted",text:"Only this address is sent them, not everyone on HQ’s alert list."}),el("div",{class:"sheet standpick"},R.map(r=>r.node)),
      other.length>0&&el("p",{class:"small muted",text:"You’ve also added: "+other.map(t=>t.text).join(", ")+". Tap one on the list to change it."}),btnTo("Add one of my own",()=>{ closeDlg(); todoDlg(null,{repeat:"week",due:today(),ext:"stand"}); })],[btnTo("Save",save1,true),cancelBtn()],true);
  }
  const bell=()=>on()?mine().filter(t=>!t.done&&t.due&&day(t)<=today()):[];
  return {card,page,here,setup,is,on,owner,bell,late};
})();
