"use strict";
/* ---- Kitchen deep clean: one job a night ----
   31 Dec 2026: Tuesday to Friday nights (DEEP_NIGHTS in gaps.js, which Google uses too). Whoever is in picks the job from a drop-down, longest wait first, or says "Not enough time" or "Couldn't be done today".
   What is saved is the same deep clean record as always: the jobs in words, or "Not applicable" with the reason. So deep.js still knows when each job was last done, and a night that was missed never counts as a clean. */
const Nightly=(()=>{
  const MISS=["Not enough time","Couldn’t be done today"], item=()=>ckItems("deep")[0], said=k=>{ const x=item(); return x&&enOf(k)["c_"+x.id]||null; };
  const split=t=>[...Deep.jobsIn(t).values()], ok=e=>!!e&&(e.status||e.s||"ok")==="ok";
  let F=null; /* {id, picks, other, open}: what this person has picked and not saved */
  function form(day){
    const x=item(), key=day+"/deep", info={day,list:"deep"}, e=said(day), locked=!canFill(day)||!!(S.me&&S.me.look), D=draftFor(key)[x.id], id=Dev.mode()+key+"/"+(S.me?S.me.id:"");
    if(locked) return el("div",{class:"q"},el("h3",{text:e?ok(e)?"What was deep cleaned":"No deep clean":"No deep clean written down"}),e&&el("p",{text:e.reason||(ok(e)?"Done":"No reason given")}),e&&el("p",{class:"small muted",text:stamp(e.by,e.at)}));
    if(!F||F.id!==id||(!D&&F.live)) F={id,picks:D&&ok(D)?split(D.d):[],other:"",open:false,miss:D&&D.s==="na"?D.d:"",live:!!D};
    const had=ok(e)?split(e.reason):[], now=()=>[...had.filter(j=>!F.picks.some(p=>Deep.keyOf(p)===Deep.keyOf(j))),...F.picks,...(F.other.trim()?[F.other.trim()]:[])];
    const put=redraw=>{ if(!who()) return needWho(()=>render()); const mine=F.picks.length>0||!!F.other.trim();
      if(!mine&&!F.miss){ if(S.draft&&S.draft.key===key){ S.draft=null; draftStore(); } F.live=false; if(redraw) render(); return; }
      F.live=true; answer(key,info,x.id,F.miss?{s:"na",d:F.miss,x:""}:{s:"ok",d:now().join(", "),x:""},redraw); };
    const J=Deep.jobs(), all=Deep.next(J).concat(Deep.recent(J).filter(j=>j.key[0]!=="?"&&j.key.split(" ").length<=5).sort((a,b)=>a.last.localeCompare(b.last))), used=new Set(now().map(Deep.keyOf)), free=all.filter(j=>!used.has(j.key));
    const opt=(v,t)=>el("option",{value:v,text:t}), sel=el("select",{onchange:ev=>{ const v=ev.target.value; ev.target.blur(); if(!v) return;
        if(v==="other"){ F.open=true; F.miss=""; put(true); render(); const n=document.querySelector("#main [data-other]"); if(n) n.focus(); return; }
        if(v[0]==="m"){ F.miss=MISS[+v[1]]; F.picks=[]; F.other=""; F.open=false; } else { F.miss=""; F.picks.push(free[+v.slice(1)].name); } put(true); }},
      opt("",F.picks.length||had.length?"Add another job":"Pick a job"),el("optgroup",{label:"Longest wait first"},free.map((j,i)=>opt("j"+i,j.name+(j.last?" · last done "+shortDate(j.last):" · not in HQ yet"))),opt("other","Something else")),!had.length&&el("optgroup",{label:"Not tonight"},MISS.map((t,i)=>opt("m"+i,t))));
    const chip=(t,fn)=>el("button",{class:"chip nchip",type:"button","aria-label":"Take off "+t,text:t+" ✕",onclick:fn}), other=el("input",{type:"text",maxlength:"200",value:F.other,"data-other":"",placeholder:"Such as: shelving",oninput:ev=>{ F.other=ev.target.value; F.miss=""; put(false); const b=$("nsave"); if(b) b.hidden=!S.draft; }});
    return el("div",{class:"q nightly"},el("h3",{text:DayGaps.deepDue(day)?"What was deep cleaned tonight?":"What was deep cleaned?"}),
      e&&el("p",{class:"banner"+(ok(e)?" good":""),text:(e.reason||"Done")+". "+stamp(e.by,e.at)}),
      field("Pick the job you did",sel),F.picks.length>0&&el("div",{class:"chips",role:"group","aria-label":"Picked"},F.picks.map((t,i)=>chip(t,()=>{ F.picks.splice(i,1); put(true); }))),
      F.miss&&el("div",{class:"chips"},chip(F.miss,()=>{ F.miss=""; put(true); })),F.miss&&el("p",{class:"small muted",text:"This goes on the record. It doesn’t count as a deep clean, and it won’t stop the day being closed."}),
      (F.open||F.other)&&field("What else did you clean?",other),el("p",{class:"small muted",text:"Did more than one? Pick them one after another, then press Save."})); }
  /* A deep clean that is also a once a week job ticks that job too, so nothing is done twice */
  const ALSO=[[/^fridge$/,/deep clean fridges/i],[/^behind fridge appliance$/,/behind and under equipment/i]];
  function also(day,text){ const a=dayKey(mondayOf(keyDate(day))), K=[...Deep.jobsIn(text).keys()]; return checkList().filter(c=>c.list==="week"&&!periodDone(c,a,addDays(a,6))&&ALSO.some(([k,t])=>t.test(c.text)&&K.some(j=>k.test(j)))); }
  return {form,said,also};
})();
