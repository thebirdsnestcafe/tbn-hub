"use strict";
/* ---- Finish the week ----
   One page for managers and directors: every check for the week, the Saturday stock count and what is still to fix, then a signature.
   It is the weekly review HQ always had, so what is signed here is what inspection packs show. What counts as finished is worked out in weekgaps.js, which Google uses too.
   S.cat is the Monday of the week on show, or "" for the one that needs doing. */
const WeekSign=(()=>{
  const PRIVATE=["notes","stock"]; /* for managers and directors, so never in a report */
  const Q="Has everything that went wrong this week been put right?", monday=()=>dayKey(mondayOf(new Date())), signed=s=>S.signoffs["week-"+s]||null, list=o=>Object.keys(o||{}).map(id=>Object.assign({id},o[id])), dayAt=at=>dayKey(new Date(at)), first=n=>String(n||"someone").split(" ")[0];
  const real=k=>Object.values(enOf(k)).some(e=>e&&(isDaily(e)||["temp","probe","cool","off"].includes(e.kind)));

  /* the same facts Google looks at, from what this device has been sent */
  function facts(start){
    const end=addDays(start,6), days={}, W=WeekGaps.days(start), t=today(); W.forEach(k=>{ const any=real(k), so=dayClosed(k); days[k]={any,so,left:any&&!so&&k<=t?SignOff.left(k):[]}; });
    let since=S.settings.alertsFrom||""; if(!since) for(let k=addDays(start,-28);k<=end&&!since;k=addDays(k,1)) if(real(k)) since=k;
    let deep=""; for(let k=end<t?end:t;k>=addDays(start,-7)&&!deep;k=addDays(k,-1)) if(ckItems("deep").some(x=>{ const e=enOf(k)["c_"+x.id]; return e&&(e.status||"ok")==="ok"; })) deep=k;
    const C=list(S.counts), sat=WeekGaps.satList(C.filter(c=>c.kind==="list")), hit=sat&&WeekGaps.counted(start,sat.id,C.filter(c=>c.kind==="count").map(c=>Object.assign(c,{day:dayAt(c.at)})));
    const on=l=>ckItems(l).length>0;
    return {sat,hit,L:WeekGaps.look({start,today:t,opens:openOn,since,days,deepSaid:W.flatMap(k=>{ const e=Nightly.said(k); return e&&e.status==="na"&&e.reason?[{day:k,say:e.reason}]:[]; }),has:{open:on("open"),close:on("close"),clean:on("clean"),deep:on("deep"),temps:S.units.length>0},deep,
      weekly:checkList().filter(c=>c.list==="week").map(c=>({t:c.text,done:!!periodDone(c,start,end)})),
      halves:list(S.deliveries).filter(d=>!d.done&&d.at>0&&d.at<4e12).map(d=>({day:dayAt(d.at),supplier:d.supplier,id:d.id})).filter(d=>d.day>=start&&d.day<=end),
      fix:fixes(start).map(a=>a.e.label),sat,count:hit?{by:first(hit.by),when:WeekGaps.short(hit.day)+" "+keyDate(hit.day).toLocaleDateString("en-GB",{day:"numeric",month:"long"}),left:(hit.items||[]).filter(r=>r.q==null).length}:null})};
  }
  const fixes=start=>openActions().filter(a=>a.day>=start&&a.day<=addDays(start,6)), ready=start=>today()>=WeekGaps.from(start,openOn);
  const lateOne=()=>{ const s=addDays(monday(),-7); return !signed(s)&&facts(s).L.used?s:""; };
  /* Last week, until it has been signed. Otherwise this one. */
  const which=()=>lateOne()||monday();

  /* ---------- what has been typed so far. Only kept while HQ is open, for one person and one week ---------- */
  let D=null; const last={};
  const draft=start=>{ const id=Dev.mode()+start+"|"+S.me.id; if(!D||D.id!==id){ const was=last[Dev.mode()+start]||{}; D={id,why:was.why||"",stock:was.stock||"",notes:was.notes||"",sig:null,ask:false}; } return D; };
  const box=(label,k,g,hint)=>{ const t=el("textarea",{maxlength:"800",placeholder:hint||null,oninput:e=>{ g[k]=e.target.value; }}); t.value=g[k]; const f=field(label,t); f.dataset.need=k; return f; };

  /* ---------- the page ---------- */
  function open(r,F,start){
    if(r.id==="stock"&&!sees("counts")) return toast("The stock count isn’t switched on for you, so ask whoever does it."); if(r.id==="stock") return F.hit?Counts.see(F.hit.id):Counts.open(F.sat.id);
    if(r.id==="weekly"||r.id==="fix"){ const n=$("wk-"+r.id); if(n) n.scrollIntoView({block:"start",behavior:"smooth"}); return; }
    if(r.id==="delivery"){ const h=SignOff.halves().find(d=>d.day>=start&&d.day<=addDays(start,6)); return h?ck({page:"delivery",id:h.id}):openDay(list(S.deliveries).filter(d=>!d.done).map(d=>dayAt(d.at)).find(k=>k>=start&&k<=addDays(start,6))||start); }
    if(r.id==="deep"){ const now=start===monday(); return now&&canFill(today())?openList(today(),"deep"):openWeek(); }
    if(r.id==="days"||!r.day||!canFill(r.day)) return r.day?openDay(r.day):openWeek();
    openList(r.day,r.id);
  }
  const dot=r=>el("span",{class:"cdot "+(r.ok?"ok":r.told?"warn":"fail"),role:"img","aria-label":r.ok?"Done":r.told?"Not finished, with a reason given":"Not finished"});
  const rowOf=(r,F,start)=>r.id==="days"&&r.ok||["open","temps","clean","close"].includes(r.id)&&r.ok||r.id==="deep"&&r.ok?el("div",{class:"row"},dot(r),el("span",{class:"grow"},el("span",{class:"label",text:r.t}),el("div",{class:"small muted",text:r.say}))):ckRow(dot(r),r.t,r.say,()=>open(r,F,start));
  function move(start,n){ const s=addDays(start,7*n), a=addDays(s,-28); (async()=>{ if(s<dayKey(daysAgo(34))&&!Hub.covers(a)&&!await Hub.history(a)) return; go("kitchen","weekdone",s); window.scrollTo(0,0); })(); }
  function view(at){
    const start=/^\d{4}-\d\d-\d\d$/.test(at||S.cat||"")?dayKey(mondayOf(keyDate(at||S.cat))):which(), so=signed(start), now=start===monday(), F=facts(start), L=F.L, g=draft(start), P=fixes(start), W=checkList().filter(c=>c.list==="week"), hits=W.map(c=>periodDone(c,start,addDays(start,6)));
    const stop=L.open.length>0, left=L.why.length+(L.stock?1:0), title=so?"This week is signed off":!L.used?"Nothing written down yet":stop?(L.open.length===1?"1 day still to close":L.open.length+" days still to close"):L.fix||left?"Nearly there":"Everything is done";
    const sub=so?"By "+so.by+", "+shortDate(dayAt(so.at))+" at "+time(so.at):L.used?L.done+" of "+L.total+" finished"+(!ready(start)?". You can sign it off from "+(WeekGaps.short(WeekGaps.from(start,openOn))==="Sun"?"Sunday":"Saturday"):""):"The checks show here as they’re done";
    const top=[el("h2",{text:"Finish the week"}),el("div",{class:"daybar wkbar"},el("button",{class:"step",type:"button","aria-label":"The week before",text:"‹",onclick:()=>move(start,-1)}),el("div",{class:"grow","aria-live":"polite"},el("b",{text:now?"This week":start===addDays(monday(),-7)?"Last week":"Week"}),el("span",{class:"muted",text:revName("week",start)})),el("button",{class:"step",type:"button","aria-label":"The week after",text:"›",disabled:now,onclick:()=>move(start,1)})),
      el("div",{class:"wkhead"+(so||(L.used&&!stop&&!left&&!L.fix)?" ok":"")},el("b",{text:(so?"✓ ":"")+title}),el("span",{text:sub}))];
    const checks=el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:"The week’s checks"}),el("span",{class:"count",text:L.done+" of "+L.total})),L.rows.map(r=>rowOf(r,F,start)));
    if(so){ last[Dev.mode()+start]={notes:text(so,"notes"),why:text(so,"wwhy"),stock:said(so,"stock").a==="no"?text(so,"stock"):""}; return top.concat(signedCard(Q,"week",said(so,"wgaps").id?Object.assign({},so,{missed:0}):so)); }
    const out=top.concat(checks), look=S.me.look;
    if(L.open.length) out.push(section("Days still to close",L.open.length,L.open.map(dayRow),""));
    if(P.length){ const n=section("Problems still to fix",P.length,P.map(a=>el("div",{class:"row",style:"flex-wrap:wrap"},el("div",{class:"grow"},el("div",{class:"label",text:a.e.label}),el("div",{class:"small",text:"Needs doing: "+(a.e.action||"not said")}),el("div",{class:"small muted",text:stamp(a.e.by,a.e.at)})),el("button",{class:"btn ghost",type:"button",text:"Mark as sorted",onclick:()=>markSorted(a)}))),""); n.id="wk-fix"; out.push(n); }
    if(W.length){ const n=section("Once a week jobs",hits.filter(Boolean).length+" of "+W.length,W.map((x,i)=>{ const d=hits[i]; return el("button",{class:"row"+(d?" done":""),type:"button","aria-pressed":String(!!d),disabled:!now||!!look,onclick:()=>togglePeriodic(x,d)},el("span",{class:"tick","aria-hidden":"true",text:d?"✓":""}),el("span",{class:"grow"},el("span",{class:"label",text:x.text}),d&&el("div",{class:"small muted",text:(d.by||"Someone")+", "+shortDate(d.day)}))); }),""); n.id="wk-weekly"; out.push(n); }
    if(look) return out.concat(el("p",{class:"muted",text:"Not signed off yet. Your sign-in is view-only, so someone else needs to sign the week off."}));
    if(!L.used||!ready(start)) return out;
    if(stop) return out.concat(el("p",{class:"banner",text:"Close every day before you sign off the week. Still open: "+L.open.map(shortDate).join(", ")+"."}));
    if(g.sig&&!S.sig) S.sig=g.sig; const needWhy=L.why.length>0||g.ask, f=signForm(Q,"week",start,0,{
      check:()=>L.why.length&&!DayGaps.says(g.why)?["Say why it can’t be finished, in a few words.","why"]:L.stock&&!DayGaps.says(g.stock)?["Send the Saturday stock count, or say why it wasn’t done.","stock"]:L.fix&&S.sig&&S.sig.ans&&S.sig.ans!=="no"?["There’s still something to fix. Mark it as sorted, or answer No and say what’s being done.","ans"]:"",
      answers:()=>[{id:"wwhy",d:g.why.trim()},{id:"stock",d:g.stock.trim()},{id:"notes",d:g.notes.trim()}],done:()=>{ D=null; delete last[Dev.mode()+start]; },failed:()=>{ g.ask=true; render(); }}); g.sig=S.sig&&S.sig.id==="week-"+start?S.sig:null;
    return out.concat(el("h2",{text:"Sign off the week"}),
      needWhy?el("div",{class:"q"},el("h3",{text:"Not finished: "+(L.why.map(r=>r.t.toLowerCase()).join(", ")||"see the message from HQ")}),el("p",{class:"small muted",text:"Tap it in the list above to finish it. If it really can’t be done, say why."}),box("Why can’t it be finished?","why",g)):[],
      L.stock?el("div",{class:"q"},el("h3",{text:"The Saturday stock count hasn’t been sent"}),sees("counts")&&el("div",{class:"bar"},btnTo("Do the count now",()=>Counts.open(F.sat.id))),box("Or say why it wasn’t done","stock",g)):[],
      f[0],el("div",{class:"q"},box("Notes about the week, if you have any","notes",g,"Such as: quiet Tuesday, nearly out of takeaway cups"),el("p",{class:"small muted",text:"Only managers and directors can read this."})),f.slice(1)).flat().filter(Boolean);
  }
  const said=(so,id)=>(Array.isArray(so.answers)?so.answers:[]).find(a=>a&&a.id===id)||{}, text=(so,id)=>said(so,id).d||"";

  /* ---------- on the home page: from Saturday until the week is signed, and for a director a line to say it was ---------- */
  const late=()=>sees("weekdone")&&!!lateOne();
  function card(){
    if(!S.me||!sees("weekdone")) return null; const old=lateOne(), s=old||monday(), so=signed(s), w=wday(today());
    if(so) return lvl()>=2&&w>=6?el("section",{class:"card"},ckRow(dotOf(true,true),"This week is signed off","By "+first(so.by)+", "+shortDate(dayAt(so.at))+" at "+time(so.at),()=>go("kitchen","weekdone",s))):null;
    if(!old&&!ready(s)) return null; const L=facts(s).L; if(!L.used) return null;
    return el("section",{class:"card"},ckRow(dotOf(false,true),old?"Last week isn’t signed off yet":"Finish the week",L.done+" of "+L.total+" finished. Tap to see what’s left and sign it off",()=>go("kitchen","weekdone",s)));
  }
  return {view,card,late,PRIVATE};
})();
