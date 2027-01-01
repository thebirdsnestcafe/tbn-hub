"use strict";
/* ---- The same checks page for everyone ----
   31 Dec 2026: one list, the same groups in the same order, whoever is looking. No names on the groups. Who did a check, and when, shows on the check.
   Nobody is stopped from doing any of it, except "Everyone well enough to work", which start.js looks after.
   Also here: the once a week jobs on their own page, ticked on any day. They are the same ticks as "Finish the week". */
const Same=(()=>{
  const LATER=14, cook=()=>!!S.me&&["C","K"].includes(role()), who1=e=>(e.by||"someone").split(" ")[0], by=e=>e?" · last by "+who1(e)+" at "+time(e.at):"";
  const late=k=>k===today()&&new Date().getHours()<LATER; /* a job for the end of the day, before it is due */
  const plain=l=>Simple.nameOf(l);

  /* ---------- the rows ---------- */
  function list(l,k){ const s=ckState(l,k), end=l!=="open"; return {need:true,full:s.full,row:ckRow(dotOf(s.full,s.any,end&&late(k)),CK[l],s.full?"Finished"+by(s.last):s.any?s.done+" of "+s.total+" done"+by(s.last):end&&late(k)?"Later today":"Not started",()=>openList(k,l))}; }
  /* The first and second time round are two rows, because they are two jobs at two times of day */
  function temps(k,n){ const U=DayGaps.inUse(ckItems("temps"),enOf(k)), got=U.filter(x=>ckDone("temps",x,k)>=n).length, full=got===U.length, s=ckState("temps",k), before=n===2&&U.some(x=>ckDone("temps",x,k)<1);
    const optional=cook()&&!full?" · you don’t have to do these":"", grey=!!optional||n===2&&late(k);
    return {need:true,full,row:ckRow(dotOf(full,got>0,grey),n===1?"Fridges and freezers, first time":"Fridges and freezers, second time",(full?"Finished"+(n===2||!ckState("temps",k).full?by(s.last):""):got?got+" of "+U.length+" done"+by(s.last):n===2&&(before||late(k))?"Later today":"Not started")+optional,()=>openList(k,"temps"))}; }
  function food(l,k){ const s=ckState(l,k); return {need:s.any,full:s.full,row:ckRow(foodDot(s),plain(l),foodSay(s)+by(s.last),()=>openList(k,l))}; }
  function deliveries(k){ const D=Object.keys(S.deliveries).map(id=>Object.assign({id},S.deliveries[id])).filter(d=>dayKey(new Date(d.at))===k), half=D.find(d=>!d.done), so=dayClosed(k);
    return {need:D.length>0,full:!half,row:ckRow(D.length?dotOf(!half,true):el("span",{class:"cdot later",role:"img","aria-label":"Only when needed"}),"Deliveries",half?half.supplier+": questions not finished":D.length?D.length+" signed in: "+D.map(d=>d.supplier).join(", "):"None signed in yet today",()=>half?ck({page:"delivery",id:half.id}):so||D.length?openWeek():deliveryDlg())}; }
  function deep(l,k){ const e=Nightly.said(k), due=DayGaps.deepDue(k), did=e&&(e.status||"ok")==="ok"; return {need:due||!!e,full:!!e||!due,row:ckRow(dotOf(!!did,!!e,!due||late(k)),CK.deep,e?(e.reason||(did?"Done":"Not done"))+by(e):due?"One job tonight. You pick which":"Planned for Tuesday to Friday nights",()=>openList(k,"deep"))}; }
  const jobs=()=>checkList().filter(c=>c.list==="week"), monday=k=>dayKey(mondayOf(keyDate(k)));
  function weekly(k){ const W=jobs(), a=monday(k), n=W.filter(c=>periodDone(c,a,addDays(a,6))).length; return {need:false,full:n===W.length,row:ckRow(n?dotOf(n===W.length,true):el("span",{class:"cdot later",role:"img","aria-label":"Any day this week"}),"Once a week jobs",n+" of "+W.length+" done this week. Any day will do",()=>ck({page:"weekly"}))}; }
  function close(k){ const so=dayClosed(k); return {need:false,row:ckRow(dotOf(!!so,false,true),so?"Day closed":"Close the day",so?"By "+so.by+" at "+time(so.at):"The last thing, once everything is done",()=>ck({page:"day",day:k,close:true}))}; }

  /* ---------- the list ---------- */
  function groups(k){
    const has=l=>ckItems(l).length>0, some=(l,f)=>has(l)?[f(l,k)]:[], T=n=>has("temps")?[temps(k,n)]:[];
    return [["Start of the day",[...some("open",list),...T(1)]],["During the day",[...EXTRA.flatMap(l=>some(l,food)),deliveries(k)]],["End of the day",[...T(2),...some("clean",list),...some("deep",deep),...some("close",list),close(k)]],["This week",jobs().length?[weekly(k)]:[]]].filter(g=>g[1].length);
  }
  function card(k){ const G=groups(k), need=G.flatMap(g=>g[1]).filter(r=>r.need), n=need.filter(r=>r.full).length;
    return {n,all:need.length,box:el("section",{class:"card today5"},el("div",{class:"cardh"},el("h3",{text:"Today’s checks"}),el("span",{class:"count",text:n+" of "+need.length})),G.flatMap(([t,R])=>[el("h4",{class:"ckgroup",text:t}),...R.map(r=>r.row)]))}; }

  /* ---------- the once a week jobs ---------- */
  function page(){ const k=today(), a=monday(k), W=jobs(), hit=W.map(c=>periodDone(c,a,addDays(a,6))), look=!!(S.me&&S.me.look);
    return [crumb("Once a week jobs",revName("week",a),()=>Simple.on()?Simple.checks():goHome()),el("p",{class:"muted",text:"Do one whenever there’s time. A tick on any day counts for the whole week, and it shows in the end of week check too."}),
      section("This week",hit.filter(Boolean).length+" of "+W.length,W.map((x,i)=>{ const d=hit[i]; return el("button",{class:"row"+(d?" done":""),type:"button","aria-pressed":String(!!d),disabled:look,onclick:()=>togglePeriodic(x,d)},el("span",{class:"tick","aria-hidden":"true",text:d?"✓":""}),el("span",{class:"grow"},el("span",{class:"label",text:x.text}),d&&el("div",{class:"small muted",text:(d.by||"Someone")+", "+shortDate(d.day)}))); }),"No once a week jobs.")]; }
  return {card,page};
})();
