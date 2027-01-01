"use strict";
/* ---- The rota on a phone ----
   One day at a time, or the whole week squeezed to fit, so nothing needs sliding sideways. Anything wider keeps the full table in app.js.
   It draws what viewRota hands it, so who sees and changes what is decided there. */
const RotaPh=(()=>{
  const size=matchMedia("(max-width:43.74rem)"), KEY="tbn-rotaview";
  let mode="day", idx=null, seen="", came=0;
  try{ if(localStorage.getItem(KEY)==="week") mode="week"; }catch(e){}
  size.addEventListener("change",()=>{ if(S.me&&S.tab==="rota") render("bg"); });
  const on=()=>size.matches;
  const show=m=>{ mode=m; try{ localStorage.setItem(KEY,m); }catch(e){} render(); back(".rphsw"); };
  const pick=i=>{ idx=i; if(mode==="day") render(); else { came=performance.now(); show("day"); } back(".rphdays"); };
  /* the page was drawn again, so a keyboard goes back to the button it was on */
  const back=q=>{ const b=document.querySelector(q+" [aria-pressed=true]"); if(b) b.focus({preventScroll:true}); };
  /* the second half of a double tap in the week lands on whoever is now under the finger */
  const open=(o,m)=>{ if(performance.now()-came>500) o.open(m,idx); };
  const split=s=>!!(s&&s.parts)&&s.parts.some((p,i,L)=>i>0&&p.s>L[i-1].e);
  /* First names, with an initial or the whole name where two would look the same */
  function short(team){
    const first=m=>m.name.trim().split(/\s+/)[0], init=m=>{ const w=m.name.trim().split(/\s+/); return w.length>1?w[0]+" "+w[w.length-1][0]:w[0]; }, many=(f,m)=>team.filter(x=>f(x).toLowerCase()===f(m).toLowerCase()).length>1;
    return m=>!many(first,m)?first(m):!many(init,m)?init(m):m.name;
  }
  const hm=t=>t.replace(/^0/,"");
  /* o: wk, team, cell(m,i) → {s,txt,ar}, ed, dir, open(m,i) */
  function view(o){
    if(seen!==today()){ seen=today(); idx=(new Date().getDay()+6)%7; } /* a new day opens on itself */
    return el("div",{class:"rph"},el("div",{class:"fsw rphsw",role:"group","aria-label":"How to show the rota"},[["day","Day by day"],["week","Whole week"]].map(([v,t])=>el("button",{type:"button","aria-pressed":String(mode===v),text:t,onclick:()=>show(v)}))),mode==="day"?day(o):week(o));
  }
  function day(o){
    const k=addDays(o.wk,idx), all=o.team.map(m=>({m,c:o.cell(m,idx)})), works=x=>!!(x.c.s&&x.c.s.s);
    const work=all.filter(works).sort((a,b)=>a.c.s.s.localeCompare(b.c.s.s)||a.c.s.e.localeCompare(b.c.s.e)), hol=all.filter(x=>!works(x)&&x.c.txt==="Holiday"), off=all.filter(x=>!works(x)&&x.c.txt!=="Holiday");
    const hours=work.reduce((n,x)=>n+shiftHours(x.c.s),0), count=i=>o.team.filter(m=>{ const s=o.cell(m,i).s; return s&&s.s; }).length;
    const row=x=>{ const s=x.c.s, P=(s.parts||[]).filter(p=>p.a), body=[el("span",{class:"rphn",text:x.m.name}),el("span",{class:"rpht",text:hm(s.s)+" to "+hm(s.e)}),P.length>0&&el("span",{class:"rpha"},s.parts.map(p=>el("span",{class:"rphp"+roleCls(p.a)},s.parts.length>1&&el("b",{text:hm(p.s)+"–"+hm(p.e)+" "}),p.a||"Shift")))];
      return o.ed?el("button",{type:"button",class:"rphrow","aria-label":x.m.name+" "+DAYS[idx]+" "+x.c.txt+(x.c.ar?" "+x.c.ar:""),onclick:()=>open(o,x.m)},body):el("div",{class:"rphrow"},body); };
    const rest=(t,L)=>L.length>0&&el("div",{class:"rphoff"},el("h4",{text:t}),o.ed?el("div",{class:"chips"},L.map(x=>el("button",{type:"button",class:"chip","aria-label":x.m.name+" "+DAYS[idx]+" "+x.c.txt,text:x.m.name,onclick:()=>open(o,x.m)}))):el("p",{text:L.map(x=>x.m.name).join(", ")}));
    return [el("div",{class:"rphdays",role:"group","aria-label":"Which day"},DAYS.map((d,i)=>{ const j=addDays(o.wk,i), n=count(i); return el("button",{type:"button",class:j===today()?"now":null,"aria-pressed":String(i===idx),"aria-label":longDate(j)+", "+(n?n+" working":"nobody working"),onclick:()=>pick(i)},el("span",{text:d}),el("b",{text:String(+j.slice(8))}),el("span",{class:"rphc",text:n?n+" on":"–"})); })),
      el("h3",{class:"rphh",text:longDate(k)+(k===today()?", today":"")}),
      el("p",{class:"muted rphsum",text:work.length?work.length+(work.length===1?" person":" people")+" working"+(o.dir?", "+r2(hours)+" hours after breaks":"")+".":"Nobody is on the rota."}),
      work.length>0&&el("div",{class:"sheet rphlist"},work.map(row)),rest("On holiday",hol),rest("Off",off),
      o.ed&&el("p",{class:"small muted",text:"Tap a name to change that day."})];
  }
  function week(o){
    const name=short(o.team);
    return [el("table",{class:"rphwk"},el("thead",null,el("tr",null,el("th",{text:"Name"}),DAYS.map((d,i)=>{ const k=addDays(o.wk,i); return el("th",{class:k===today()?"now":null,"aria-label":longDate(k)},d,el("b",{text:String(+k.slice(8))})); }))),
      el("tbody",null,o.team.map(m=>{ const C=DAYS.map((_,i)=>o.cell(m,i)), h=C.reduce((n,c)=>n+shiftHours(c.s),0);
        return el("tr",null,el("th",{scope:"row","aria-label":m.name+(o.dir?", "+r2(h)+" hours":"")},name(m),o.dir&&el("span",{class:"rphhr",text:r2(h)+" h"})),C.map((c,i)=>{ const s=c.s, w=!!(s&&s.s), P=w&&s.parts?s.parts:[{a:""}];
          return el("td",null,el("button",{type:"button",class:w?"w":"","aria-label":m.name+" "+DAYS[i]+" "+c.txt+(c.ar?" "+c.ar:"")+(split(s)?", with a gap":"")+". See this day",onclick:()=>pick(i)},w?[el("span",{class:"rphbar","aria-hidden":"true"},P.map(p=>el("i",{class:roleCls(p.a).trim()||null}))),el("span",{text:hm(s.s)}),el("span",{text:hm(s.e)}),split(s)&&el("span",{class:"rphgap",text:"split"})]:c.txt==="Holiday"?el("span",{class:"rphhol",text:"Hol"}):el("span",{class:"muted",text:"–"}))); })); }))),
      el("p",{class:"small muted",text:"Tap any shift to open that day, with everyone’s jobs."})];
  }
  return {on,view};
})();
