"use strict";
/* ---- The notification bell ----
   Only things somebody needs to do something about, or an answer they are waiting for. Pressing one opens the page it is about. Nothing is approved from here.
   The list is made from what the server has already sent this person, so it can't show anything their own pages don't.
   Things to deal with stay until they are done. The number is only what has arrived since the bell was last opened. */
const Bell=(()=>{
  const DAY=864e5, KEEP=14*DAY, FEW=3, first=n=>String(n||"Someone").split(" ")[0], cut=(t,n)=>{ t=String(t||""); return t.length>n?t.slice(0,n-1).trimEnd()+"…":t; };
  const start=k=>{ const [y,m,d]=k.split("-").map(Number); return new Date(y,m-1,d).getTime(); }, at8=k=>start(k)+8*36e5, looks=()=>!!S.me.look;
  const mondayBefore=n=>addDays(dayKey(mondayOf(new Date())),-7*n);
  const newest=L=>Math.max(...L.map(x=>x.at||0));
  let local={id:"",at:0}; const key=()=>(S.practice?"p|"+(S.as||""):Dev.mode())+S.me.id, seen=()=>Math.max(S.me.bell||0,local.id===key()?local.at:0);

  function items(){
    if(!S.me||S.gate) return []; const out=[], now=Date.now(), boss2=lvl()>=2, has=p=>NAV.some(g=>g[2].some(t=>t[0]===p&&mayOpen(t)));
    const put=(need,ats,text,sub,open,dated)=>out.push({need:need,at:Math.max(...ats),ats:ats,text:text,sub:sub||"",open:open,dated:!!dated}); /* dated: its own date is already in the words */
    /* a few are listed one by one, more than that become one line */
    const each=(need,all,one,many,open,dated)=>{ const L=all.filter(x=>(x.at||0)<=now); if(!L.length) return; if(L.length>FEW) put(need,L.map(x=>x.at||0),many(L.length),"",open,dated); else L.forEach(x=>{ const [t,s,f]=one(x); put(need,[x.at||0],t,s,f||open,dated); }); };
    const page=(g,t)=>()=>go(g,t);

    /* ---------- waiting for an answer ---------- */
    if(boss2){
      if(Waits.mayAnswer()) each(1,Waits.waiting(),x=>[first(x.by)+" has sent a change to approve",cut(Waits.kind(x)+": "+x.name,90),()=>Waits.open(x)],n=>n+" changes need your approval",()=>Waits.list());
      each(0,Waits.news().map(x=>Object.assign({},x,{at:x.decidedAt})),x=>["Your change was "+(x.status==="yes"?"approved":"turned down"),cut(x.name,90),()=>Waits.open(x)],n=>n+" of your changes have an answer",page("home","home"));
      each(1,openReqs().map(r=>{ const at=newest((r.replies||[]).concat({at:r.at})); return Object.assign(r,{again:at>r.at,at:at}); }),r=>[first(r.by)+(r.again?" has replied about a request":" has asked for something"),(r.urgent?"Urgent. ":"")+cut(r.text,90)],n=>n+" requests need an answer",page("home","requests"));
      if(typeof Ideas!=="undefined"&&(S.me.hols||looks())) each(1,Object.values(S.ideas||{}).filter(i=>i.status==="new"),i=>[first(i.by)+" has suggested an idea",cut(i.text,90)],n=>n+" ideas need an answer",page("home","ideas"));
      if(S.me.hols||looks()) each(1,Object.values(S.glitches||{}).filter(g=>g.status==="new"),g=>[first(g.by)+(g.again?" says a glitch is still happening":" has reported a glitch"),(g.stop?"They’re stuck. ":"")+cut(g.text,90)],n=>n+" glitches to look at",page("home","glitches"));
      if(typeof Reviews!=="undefined") each(1,Reviews.waiting(),d=>[Reviews.ill(d)?"A review mentions an allergy, diet or illness":d.stars?d.src==="Our card"?"Private feedback: "+Reviews.nStars(d.stars):"New review: "+Reviews.nStars(d.stars)+" on "+d.src:"New review on "+d.src,cut(d.text,90),()=>{ go("home","reviews"); Reviews.open(d.id); }],n=>n+" reviews to answer"+(Reviews.waiting().some(Reviews.ill)?", and one mentions an allergy, diet or illness":""),page("home","reviews"));
      if(typeof Tweak!=="undefined"&&(Tweak.mayAnswer()||looks())) each(1,Tweak.waiting(),x=>{ const r=x.item&&recById(x.item); return [first(x.by)+(x.kind==="new"?" has sent a new dish":" has suggested a dish change"),cut(x.name,90),r?()=>{ go("menu","recipes"); RecipePage.read(r); }:null]; },n=>n+" dish changes need an answer",page("menu","recipes"));
    }
    if(TIMEOFF&&boss()) each(1,askedLeave(),l=>[first(l.name)+" has asked for time off",shortDate(l.from)+(l.to!==l.from?" to "+shortDate(l.to):"")],n=>n+" time off requests need an answer",page("team","leave"));
    if(lvl()>=1) each(1,boss2&&looks()?Alg.waiting():Alg.mine(),w=>["An allergen change needs signing off",cut(w.name,90)],n=>n+" allergen changes need signing off",()=>go("kitchen","allergens","signoffs"));
    if(typeof Fam!=="undefined"&&Fam.asked) each(1,Fam.asked().map(o=>({at:o.ask.at})),()=>["You’ve been asked to do something on the home rota",""],n=>"You’ve been asked to do "+n+" things on the home rota",page("home","family")); /* no details: the bell can be opened on a shared tablet */

    if(typeof Counts!=="undefined"&&!boss2) each(1,Counts.asked().map(l=>({at:l.ask.at,l:l})),x=>[first(x.l.ask.by)+" has asked for a stock count",x.l.name,()=>Counts.open(x.l.id)],n=>n+" stock counts have been asked for",page("stock","weekcount"));

    if(boss2) each(1,Stand.bell().map(t=>({at:at8(t.due),t:t})),({t})=>[cut(t.text,90),Stand.late(t)?"Late, was due "+niceDate(t.due):"Due today"],n=>n+" jobs to do",()=>go("home","home","d_jobs"),true);

    /* ---------- days not signed off ---------- */
    if(boss()){
      const s=S.settings, shut=Array.isArray(s.shutDays)?s.shutDays:[], open=k=>openOn(k)&&!shut.includes(k)&&(!s.alertsFrom||k>=s.alertsFrom)&&!dayClosed(k), from=dayKey(daysAgo(7)), y=dayKey(daysAgo(1)), week=[1,2,3,4,5,6,7].map(n=>dayKey(daysAgo(n)));
      /* once alerts have a start date this matches the urgent email, so a day with nothing written down counts too. Without one, only days HQ was used. */
      const L=(s.alertsFrom?week:daysBetween(from,y)).filter(open).map(k=>({k:k,at:at8(addDays(k,1))}));
      if(open(today())){ const at=start(today())+((s.closeBy||18)+1)*36e5; if(at<=now) L.push({k:today(),at:at}); }
      each(1,L,x=>[x.k===today()?"Today hasn’t been signed off":keyDate(x.k).toLocaleDateString("en-GB",{weekday:"long"})+" wasn’t signed off",niceDate(x.k),()=>ck({page:"day",day:x.k,close:true})],n=>n+" days haven’t been signed off",()=>Simple.on()?Simple.week(""):go("kitchen","today"),true);

      if(WeekSign.late()) put(1,[at8(mondayBefore(0))],"Last week hasn’t been signed off",revName("week",mondayBefore(1)),()=>go("kitchen","weekdone",mondayBefore(1)),true);

      /* ---------- certificates and documents ---------- */
      const ends=(name,date,every)=>{ const c=certState(date); if(c!=="fail"&&c!=="warn") return null; return {at:c==="fail"?start(date):start(addDays(date,-60)),bad:c==="fail",t:name+(every?(c==="fail"?" was due":" is due"):(c==="fail"?" has run out":" runs out soon")),s:niceDate(date)}; };
      const D=fileList().filter(f=>!f.missing).map(f=>{ const x=ends(cut(f.name,70),f.expires,f.every); if(x){ x.at=Math.max(x.at,f.at||0); x.go=page(...Docs.at(f)); } return x; }); /* one added late is new when it was saved */ 
      if(has("files")){ each(1,D.filter(x=>x&&x.bad),x=>[x.t,x.s,x.go],n=>n+" documents have run out or are overdue",page("biz","files"),true); each(1,D.filter(x=>x&&!x.bad),x=>[x.t,x.s,x.go],n=>n+" documents run out in the next 60 days",page("biz","files"),true); }
      if(boss2){ const C=S.team.flatMap(m=>[["foodHygiene","food hygiene certificate"],["allergen","allergen training"]].map(([f,t])=>ends(first(m.name)+"’s "+t,(S.staff[m.id]||{})[f],false))).filter(Boolean); each(1,C,x=>[x.t,x.s],n=>n+" staff certificates have run out or will soon",page("hr","people"),true);
        each(1,Away.due().map(d=>({at:start(d.from),d:d})),x=>[x.d.k==="right to work"?"Someone’s right to work "+(x.d.bad?"has run out":"runs out soon"):x.d.k==="school"?"Someone’s two weeks off in the school holidays need setting":x.d.k==="probation"?"A probation period "+(x.d.day<today()?"has ended":"ends soon"):"A staff review is due",niceDate(x.d.day)],n=>n+" staff dates are coming up or overdue",page("hr","people"),true); }
    }

    if(boss()&&typeof Hr!=="undefined") each(1,Hr.topics().map(x=>({t:x.t,P:x.P.filter(p=>p.st==="due"&&(!boss2||p.m.role==="Manager"))})).filter(x=>x.P.length).map(x=>({x:x,at:Math.max(...x.P.map(p=>at8(p.c.on)))})),({x})=>["Time to go over “"+cut(x.t.name,60)+"” again",x.P.length>3?x.P.length+" people":x.P.map(p=>first(p.m.name)).join(", "),()=>{ go("hr","training"); Hr.topic(x.t.id); }],n=>n+" training topics need going over again",page("hr","training"));

    /* ---------- for you ---------- */
    if(typeof Learn!=="undefined"){ const o=Learn.own(); each(0,Learn.testsLeft().map(t=>Object.assign({},t,{at:Math.max(t.at,o.at||0)})),t=>["A menu test to do",cut(t.name,90)],n=>n+" menu tests to do",()=>Learn.start("")); if(Learn.lessonsLeft()) each(0,[{at:o.at||0}],()=>[Learn.own().lessons?"Hygiene lessons to read":"The allergen lesson to read",Learn.lessonsLeft()+" to go"],()=>"",()=>Learn.start("")); }
    each(0,todos().filter(t=>!t.done&&t.byId!==S.me.id&&t.area!=="home"&&mineToo(t)&&t.at>now-KEEP&&!(t.lastDone>=t.at)),t=>["New job: "+cut(t.text,90),t.due?"For "+niceDate(t.due):""],n=>n+" new jobs for you",()=>{ S.tv="lists"; S.area=""; go("home","todos"); }); /* the view that shows every job, whatever day it is for */
    if(boss2) each(0,Away.news(),x=>[first(x.by)+" has added "+x.t,"Open Staff profiles to read it"],n=>n+" new notes and forms on staff files",page("hr","people")); /* never says who it is about: the bell can be opened on a shared tablet */
    each(0,Object.values(S.posts||{}).filter(p=>(!p.until||p.until>=today())&&!(p.seen||{})[S.me.id]&&(!looks()||p.at>now-KEEP)),p=>["New notice: "+cut(p.title,90),"From "+first(p.by)],n=>n+" notices to read",page("home","board"));
    if(boss2) each(0,Object.values(S.signoffs).filter(s=>s.kind==="week"&&s.byId!==S.me.id&&s.at>now-KEEP),s=>[first(s.by)+" has signed off the week",revName("week",s.day),()=>go("kitchen","weekdone",s.day)],n=>n+" weeks have been signed off",page("kitchen","weekdone"));
    if(boss2&&typeof Counts!=="undefined") each(0,Counts.sent().filter(c=>c.byId!==S.me.id&&c.at>now-KEEP),c=>[first(c.by)+" has sent a stock count",c.name,()=>Counts.see(c.id)],n=>n+" stock counts have been sent",page("stock","weekcount"));
    if(!boss2){
      each(0,reqs().filter(r=>r.byId===S.me.id&&["yes","no","done","back"].includes(r.status)).map(r=>Object.assign(r,{asked:r.at,at:r.decidedAt||newest((r.replies||[]).concat({at:r.at}))})),r=>[r.status==="back"?"A question about your request":"Your request has an answer",cut(r.text,90)],n=>n+" of your requests have an answer",page("home","requests"));
      if(typeof Tweak!=="undefined") each(0,Tweak.news().map(x=>Object.assign({},x,{at:x.decidedAt})),x=>["Your dish change has an answer",cut(x.name,90),()=>{ const r=x.item&&recById(x.item); r&&x.kind!=="new"?recipeCard(r):Tweak.openNews(); }],n=>n+" of your dish changes have an answer",()=>Tweak.openNews());
    }
    each(0,Glitch.news().map(g=>Object.assign({},g,{at:g.decidedAt})),g=>["Your glitch report has an answer",cut(g.text,90)],n=>n+" of your glitch reports have an answer",page("home","glitches"));
    if(typeof Ideas!=="undefined") each(0,Ideas.news().map(i=>Object.assign({},i,{at:i.decidedAt})),i=>["Your idea has an answer",cut(i.text,90)],n=>n+" of your ideas have an answer",page("home","ideas"));
    if(TIMEOFF) each(0,Object.values(S.leave).filter(l=>l.whoId===S.me.id&&(l.status==="ok"||l.status==="no")&&l.to>=today()&&l.decidedAt>now-KEEP).map(l=>Object.assign({},l,{at:l.decidedAt})),l=>["Your time off was "+(l.status==="ok"?"approved":"turned down"),shortDate(l.from)+(l.to!==l.from?" to "+shortDate(l.to):"")],n=>n+" answers about your time off",page("team","leave"));
    return out.sort((a,b)=>b.at-a.at);
  }

  const when=at=>{ const k=dayKey(new Date(at)); return k===today()?time(at):k===dayKey(daysAgo(1))?"Yesterday":shortDate(k); };
  function open(){
    const L=items(), was=seen(), row=x=>el("button",{class:"row",type:"button",onclick:()=>{ closeDlg(); x.open(); }},el("span",{class:"belldot"+(x.at>was?" on":""),"aria-hidden":"true"}),el("span",{class:"grow"},el("span",{class:"label",text:x.text}),el("div",{class:"small muted",text:[x.sub,!x.dated&&when(x.at)].filter(Boolean).join(" · ")}),x.at>was&&el("span",{class:"bellnew",text:"New"})),el("span",{class:"chev","aria-hidden":"true",text:"›"}));
    const need=L.filter(x=>x.need), rest=L.filter(x=>!x.need), part=(t,P)=>P.length>0&&el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:t})),P.map(row));
    openDlg("Notifications",[el("div",{class:"belllist"},part(looks()?"Needs sorting":"Needs you",need),part("For you",rest),!L.length&&el("div",{class:"sheet"},Art.row("art-mug","You’re up to date.")))],[el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})]);
    if(!L.length) return; const top=newest(L); if(top<=was) return; local={id:key(),at:top}; draw();
    if(!S.practice&&!S.view&&!S.offline) Hub.save([{op:"bellSeen",at:top}]);
  }
  function draw(){
    const b=$("bellBtn"); b.hidden=!S.me||!!S.gate; if(b.hidden) return; const was=seen(), n=items().reduce((k,x)=>k+x.ats.filter(at=>at>was).length,0), c=b.lastElementChild;
    c.hidden=!n; c.textContent=n>9?"9+":String(n); b.setAttribute("aria-label",n?"Notifications, "+n+" new":"Notifications"); b.title="Notifications";
  }
  $("bellBtn").addEventListener("click",()=>guard(open));
  /* for the lock after a few quiet minutes, so a list left open doesn't keep someone signed in */
  const shut=()=>{ if(!$("dlg").open||!document.querySelector("#dlg .belllist")) return false; closeDlg(); return true; };
  return {draw:()=>{ try{ draw(); }catch(e){ console.error(e); } },open,items,shut};
})();
