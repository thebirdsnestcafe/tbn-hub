/* ---------- kitchen deep clean: what's been done lately, and what to do next ----------
   Nothing new is written down for this. It reads the deep clean records people already make, picks the jobs out of their words,
   and works out when each one was last done. */
const Deep=(()=>{
  const RECENT=28, KEEP=35, SHOW=3; /* days in the list, days HQ already has on the device, rows before "Show more" */
  /* Jobs to start from, taken from the kitchen line of the cleaning checks. Anything else is learnt from what people write. */
  const START=["Extractors","Behind the fridges and appliances","Fridges","Ovens","Fryers","Griddle","Salamander grill","Microwave","Rice cooker"];
  /* Words that don't say which job it was */
  const FILL=new Set("a an the all our of to we i and also then just deep clean cleaned cleaning cleaned scrubbed washed wiped degreased did done do today again properly fully really full good proper thorough thoroughly inside outside interior exterior in everything everywhere kitchen it out etc job jobs yes ok".split(" "));
  const one=w=>w.length<4||/ss$/.test(w)?w:/[^aeiou]ies$/.test(w)?w.slice(0,-3)+"y":/shelves$/.test(w)?w.slice(0,-3)+"f":/(ch|sh|x|ss)es$/.test(w)?w.slice(0,-2):w.replace(/s$/,"");
  /* The same job in different words gets the same key: "Cleaned the ovens" and "oven" */
  const keyOf=t=>{ const k=t.toLowerCase().replace(/[’']/g,"").replace(/[^a-z0-9]+/g," ").trim().split(" ").filter(w=>w&&!FILL.has(w)).map(one).join(" ");
    return k.replace(/^extract(or|ion)( (fan|hood|unit|system))?$/,"extractor").replace(/^behind fridge$/,"behind fridge appliance").replace(/^salamander$/,"salamander grill"); };
  const HANG=/\b(in|out|inside|outside|behind|under|underneath|around|above|below|between|front|back|top|bottom|sides?|pulled|moved)$/i, LEAN=/^(clean(ed)?|wiped|washed|scrubbed|mopped|swept|sanitised|out|outside|under|underneath|around|above|below|between|back|behind|top|bottom|sides?|put)\b/i;
  /* "Ovens and fryers" is two jobs. "Behind and under the fridges" and "fridges pulled out and cleaned behind" are one. */
  function andSplit(t){ const m=t.split(/\s+(?:and|&|\+)\s+/i), out=[m[0]]; for(const p of m.slice(1)){ const was=out[out.length-1], lean=LEAN.test(p)&&!/^behind\s+\S/i.test(p); if(HANG.test(was)||lean||!keyOf(was)||!keyOf(p)) out[out.length-1]=was+" and "+p; else out.push(p); } return out; }
  const tidy=t=>{ const x=t.trim().replace(/^(made up:|(we|i|also|then|and|have|has|did|done|fully|deep|cleaned|clean|the|all|our)\s+)+/i,"").replace(/[\s.!]+$/,""); return x.charAt(0).toUpperCase()+x.slice(1); };
  const named=new Map(START.map(n=>[keyOf(n),n]));
  function jobsIn(text){ const out=new Map(); String(text||"").replace(/^made up:\s*/i,"").split(/[,;\n•]+|\.\s+|\s-\s/).forEach(part=>{ if(!part.trim()) return; (keyOf(part)&&named.has(keyOf(part))?[part]:andSplit(part)).forEach(p=>{ const k=keyOf(p); if(k&&!out.has(k)) out.set(k,named.get(k)||tidy(p)); }); }); return out; }

  /* ----- older records, asked for once ----- */
  let old=null, oldFor="", busy="", failed=0;
  const mark=()=>S.me?[S.me.id,S.practice?S.practiceMade||"p":"",S.as||"",today()].join("|"):"";
  const ready=()=>!!old&&oldFor===mark();
  async function load(then){ const m=mark(); if(!m||ready()||busy===m||Date.now()-failed<60000) return; busy=m; const r=await Hub.ask({do:"deeps"}); if(busy===m) busy=""; if(m!==mark()) return; if(r&&r.deeps){ old=r.deeps; oldFor=m; } else failed=Date.now(); then(); }

  function records(){ const from=addDays(today(),-KEEP), out=ready()?old.filter(e=>e.day<from):[];
    for(const k in S.days){ if(k<from||k>today()) continue; const en=enOf(k); for(const id in en){ const e=en[id]; if(e&&e.kind==="check"&&e.list==="deep"&&(e.status||"ok")==="ok") out.push({day:k,by:e.by,at:e.at,text:e.reason||""}); } }
    return out.sort((a,b)=>b.day.localeCompare(a.day)||b.at-a.at); }
  const ago=k=>Math.round((keyDate(today())-keyDate(k))/864e5);
  function jobs(){ const J=new Map(); records().forEach(r=>{ const L=jobsIn(r.text); if(!L.size&&r.text.trim()) L.set("?"+r.day+r.at,r.text.trim());
      L.forEach((name,k)=>{ let j=J.get(k); if(!j) J.set(k,j={key:k,name:name,last:r.day,by:r.by,days:new Set()}); j.days.add(r.day); }); }); return [...J.values()]; }
  const recent=J=>J.filter(j=>ago(j.last)<=RECENT);
  /* Longest wait first, then the starting jobs nobody has written down yet. A long sentence is a one-off, not a job to repeat. */
  function next(J){ const have=new Set(J.map(j=>j.key)); return J.filter(j=>ago(j.last)>RECENT&&j.key[0]!=="?"&&j.key.split(" ").length<=5).sort((a,b)=>a.last.localeCompare(b.last)).concat(START.filter(n=>!have.has(keyOf(n))).map(n=>({key:keyOf(n),name:n,last:""}))); }

  const weeks=k=>Math.floor(ago(k)/7), when=k=>k===today()?"today":ago(k)===1?"yesterday":shortDate(k);
  const line=(j,tag)=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{class:"label",text:j.name}),el("div",{class:"small muted",text:j.last?"Last done "+when(j.last)+(j.by?" by "+j.by:""):"Nobody has written this one down in HQ yet"})),tag);
  const fold=(rows,k)=>rows.length<=SHOW+1?rows:rows.slice(0,SHOW).concat(el("details",{class:"more ahead","data-k":k},el("summary",{text:"Show "+(rows.length-SHOW)+" more"}),el("div",null,rows.slice(SHOW))));
  function cards(){
    const J=jobs(), R=recent(J), N=ready()?next(J):[], times=j=>[...j.days].filter(d=>ago(d)<=RECENT).length;
    return [section("Done in the last 4 weeks",R.length,fold(R.map(j=>line(j,times(j)>1&&el("span",{class:"tag ok",text:times(j)+" times"}))),"deepdone"),"Nothing written down in the last 4 weeks."),
      section("Do these next",null,fold(N.map(j=>line(j,el("span",{class:"tag "+(j.last?"warn":"plain"),text:j.last?weeks(j.last)+" weeks ago":"Not yet"}))),"deepnext"),ready()?"Everything has been done in the last 4 weeks.":!S.me?"Pick your name to see what’s due.":failed?"Couldn’t look further back. Open this page again in a minute.":"Looking further back…")];
  }
  function top(){ const box=el("div",{class:"deeptop"}), fill=()=>box.replaceChildren(...cards()); load(()=>{ if(box.isConnected) fill(); }); fill(); return box; }
  /* Tap a job instead of typing it. What is saved is still just the words in the box. */
  function chips(ta){ const J=jobs(), L=next(J).slice(0,8).concat(recent(J).filter(j=>j.key[0]!=="?"&&j.key.split(" ").length<=5).slice(0,8)), box=el("div",{class:"chips deepchips",role:"group","aria-label":"Tap a job to add it"});
    const btns=L.map(j=>[j.key,el("button",{class:"chip",type:"button",text:"+ "+j.name,onclick:()=>{ const v=ta.value.trim().replace(/[,;.]+$/,""); ta.value=v?v+", "+j.name:j.name; ta.dispatchEvent(new Event("input")); }})]);
    const draw=()=>{ const on=jobsIn(ta.value); btns.forEach(([k,b])=>{ b.hidden=on.has(k); }); }; ta.addEventListener("input",draw); draw(); box.append(...btns.map(b=>b[1])); return btns.length?box:null; }
  return {top,chips,jobsIn,keyOf,jobs,next,recent};
})();
