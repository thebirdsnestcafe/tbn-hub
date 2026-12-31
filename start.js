"use strict";
/* ---- Start the day ----
   31 Dec 2026: press "Start the day" and one opening check fills the screen. Answer it and the next one comes up.
   It is the same opening checks list as always: each answer goes down as it is given, through answer() and saveDraft() like the list page, so the whole list, the records and the inspection pack see no difference.
   One list for the whole café: everyone gets every check nobody has done yet. The kitchen's come up first for kitchen people and last for everyone else. "Everyone well enough to work" is only for a manager or a director to answer: nobody else is asked it, and on the checklist they can see it but not answer it.
   The cleaning and closing checks go the same way, by area: pick the kitchen, the coffee bar or another area and go through that one. The areas and their order are the same for everyone. An area comes from the start of a check's own words ("Coffee bar: ..."), and a check with no area is under "Whole café". */
const Start=(()=>{
  const KITCHEN=/\b(equipment|worktops?|boards|probe)\b/i, FLOOR=/\ballergen|\bfridges?\b|hot-holding/i, FRIDGES=/\bfridges?\b/i, WELL=/\bwell enough to work\b/i, L="open";
  const AREAS=["Whole café","Kitchen","Prep room","Coffee bar","Pot wash","Floor"], NAME={clean:"Cleaning",close:"Closing"}, cut=x=>/^(Kitchen|Prep room|Coffee bar|Pot ?wash|Floor)( deep clean)?:\s*/i.exec(x.text||"");
  const areaOf=x=>{ const m=cut(x); return !m?AREAS[0]:/^pot/i.test(m[1])?"Pot wash":m[1].charAt(0).toUpperCase()+m[1].slice(1).toLowerCase(); };
  /* "Kitchen: Do this. Do that." is one check with several things in it, so they show as a list */
  const bits=x=>{ const m=cut(x); return m?x.text.slice(m[0].length).split(/\.\s+/).map(t=>t.replace(/\.$/,"").trim()).filter(Boolean):[]; };
  const notYours=x=>(x.id==="nopen4"||WELL.test(x.text||""))&&!["M","D"].includes(role());
  let run=null; /* {who,day,list,area,ids,i}: the questions this person is going through, fixed when they start so nothing moves under their finger */
  const cook=()=>["C","K"].includes(role()), notMine=x=>cook()?FLOOR.test(x.text)&&!KITCHEN.test(x.text):KITCHEN.test(x.text)&&!FLOOR.test(x.text);
  const said=(x,k)=>enOf(k)["c_"+x.id], left=(k,l=L,a)=>{ const X=ckItems(l).filter(x=>(!said(x,k)||half(x,k,l))&&(l!==L||!notYours(x))&&(!a||areaOf(x)===a)); return l!==L?X:[...X.filter(x=>!notMine(x)),...X.filter(notMine)]; }, first=e=>(e.by||"Someone").split(" ")[0];
  /* A "No" begun and not finished, or anything else typed and not saved, is still to do, even over an earlier answer */
  const half=(x,k,l=L)=>!!(draftOn(k,l)&&S.draft.a[x.id]);
  const can=(k,l=L)=>!!S.me&&!S.me.look&&k===today()&&canFill(k)&&ckItems(l).length>0, draftOn=(k,l=L)=>S.draft&&S.draft.key===k+"/"+l&&!othersDraft();
  const count=n=>n+(n===1?" quick check":" quick checks");
  function begin(l,a){ if(!NAME[l]) l=L; const k=today(), t=l!==L&&!a&&draftOn(k,l)?ckItems(l).find(x=>S.draft.a[x.id]):null, A=t?areaOf(t):a||"", X=left(k,l,A); if(!X.length&&l===L) return Simple.on()?Simple.home():goHome();
    if(l!==L&&!A){ run={who:S.me.id,day:k,list:l,area:"",ids:[],i:0,t:performance.now()}; return ck({page:"start",day:k,list:l}); }
    run={who:S.me.id,day:k,list:l,area:A,ids:X.map(x=>x.id),i:0};
    const d=draftOn(k,l)?X.findIndex(x=>S.draft.a[x.id]):-1; if(d>0) run.i=d; run.t=performance.now(); /* half-typed "No" from before: back to that one */
    ck({page:"start",day:k,list:l}); }
  /* The box in the banner. Food that is cooling still comes first, and a closed or shut day has nothing to start. */
  function next(k,n){
    if(NAME[n.list]&&can(k,n.list)){ const l=n.list, c=left(k,l).length; return c?Object.assign({},n,{sub:c+" to do, one at a time",go:()=>begin(l)}):n; }
    if(!can(k)||n.art==="art-bowl"||n.art==="art-bench") return n; const X=left(k), did=ckItems(L).some(x=>(said(x,k)||{}).byId===S.me.id);
    if(X.length&&(n.done||n.list===L||X.some(x=>half(x,k)))) return {title:did?"Carry on starting the day":"Start the day",sub:did?X.length+" still to do":count(X.length)+", one at a time",go:()=>begin()};
    if(n.done&&n.title==="Nothing to do yet"&&did) return Object.assign({},n,{title:"All done for now"});
    return n; }

  /* ---------- one question ---------- */
  /* The buttons stay in the same place, so a double tap would answer the next question before anyone has read it. Taps in the first half second don't count. */
  const HOLD=500, early=()=>performance.now()-(run.t||0)<HOLD, tap=f=>()=>{ if(!early()) f(); };
  const move=i=>{ run.i=i; run.t=performance.now(); render(); window.scrollTo(0,0); const h=document.querySelector("#main .sdq h3"); if(h) h.focus({preventScroll:true}); };
  const drop=x=>{ if(!S.draft||!S.draft.a[x.id]) return; delete S.draft.a[x.id]; if(!Object.keys(S.draft.a).length) S.draft=null; draftStore(); };
  async function give(x,v){
    const k=run.day, l=run.list, me=run, at=run.i, key=k+"/"+l, info={day:k,list:l}, was=said(x,k);
    if(was&&was.byId!==S.me.id&&v.s!=="fail"){ drop(x); return render(); } /* it came in from someone else's screen a moment ago, so show theirs. A "No" can still go over it */
    if(was&&!(S.draft&&S.draft.a[x.id])&&(was.status||"ok")===v.s&&v.s!=="fail") return move(at+1); /* same answer again */
    answer(key,info,x.id,v,false); if(!draftOn(k,l)||!S.draft.a[x.id]) return; /* HQ is asking about answers left on another list */
    if(v.s==="fail"&&!v.sure) return render();
    const bad=badAnswer(S.draft,x.id,S.draft.a[x.id]); if(bad) return toast(bad);
    const p=saveDraft(true); move(at+1);
    if(!await p&&run===me&&S.ck.page==="start") move(at); /* it was refused, so back to the question, with what was typed */
  }
  function question(x){
    const k=run.day, l=run.list, L1=bits(x), many=L1.length>1, m=cut(x), e=said(x,k), typed=draftOn(k,l)&&S.draft.a[x.id], a=typed||(e?{s:e.status||"ok",d:e.reason||"",x:e.action||""}:null), no=!!a&&a.s==="fail", theirs=e&&e.byId!==S.me.id&&!typed;
    const h=el("h3",{tabindex:"-1",text:many?areaOf(x)+(m[2]||"").toLowerCase()+": is all of this done?":L1[0]||x.text}), what=many&&el("ul",{class:"sdlist"},L1.map(t=>el("li",{text:t}))), big=(s,t)=>el("button",{type:"button",class:"a-"+s,"aria-pressed":String(!!a&&a.s===s),text:t,onclick:tap(()=>give(x,{s:s,d:s==="fail"&&no?a.d:"",x:s==="fail"&&no?a.x:""}))});
    if(theirs) return el("div",{class:"sdq"},h,what,el("p",{class:"banner"+(e.status==="fail"?"":" good"),text:(e.status==="fail"?"Answered by ":"Done by ")+stamp(e.by,e.at)+"."}),e.status==="fail"&&el("div",{class:"sdno"},el("p",null,el("b",{text:"They said No: "}),e.reason||""),e.action&&el("p",null,el("b",{text:"Needs doing: "}),e.action)),el("button",{class:"btn",type:"button",text:"Next",onclick:tap(()=>move(run.i+1))}));
    const box=(f,label,ph)=>field(label,el("input",{type:"text",maxlength:"400",value:a[f]||"",placeholder:ph,oninput:ev=>{ a[f]=ev.target.value; answer(k+"/"+l,{day:k,list:l},x.id,{s:"fail",d:a.d||"",x:a.x||""},false); }}));
    return el("div",{class:"sdq"},h,what,el("div",{class:"yn sdyn"+(a?"":" new"),role:"group","aria-label":x.text},big("ok",many?"All done":"Yes"),big("fail",many?"Not all of it":"No"),big("na","Not applicable")),
      no&&el("div",{class:"sdno"},box("d",many?"What isn’t done?":"What’s wrong?",l===L?"Such as: probe battery has run out":"Such as: extractors not cleaned, ran out of time"),box("x","What needs doing?",l===L?"Such as: replace the batteries":"Such as: do them first thing tomorrow"),el("p",{class:"small muted",text:"This goes on the Actions list when you save."}),el("button",{class:"btn",type:"button",text:"Save and carry on",onclick:()=>give(x,{s:"fail",d:a.d||"",x:a.x||"",sure:true})})),
      l===L&&FRIDGES.test(x.text)&&!no&&!ckState("temps",k).any&&el("button",{class:"btn quiet",type:"button",text:"Take the temperatures first",onclick:()=>openList(k,"temps")}),
      !e&&el("button",{class:"btn quiet",type:"button",text:"Come back to this one later",onclick:tap(()=>{ drop(x); move(run.i+1); })})); }

  /* ---------- the end ---------- */
  function end(){
    const k=run.day, skipped=left(k).length, well=ckItems(L).some(x=>notYours(x)&&!said(x,k)), bad=ckItems(L).filter(x=>(said(x,k)||{}).status==="fail").length;
    return el("section",{class:"card sdend"},Art.img("art-ok"),el("h3",{text:skipped?skipped+" still to do":well?"Your part is done":"The opening checks are done"}),
      el("p",{text:skipped?"What you’ve answered is saved. You can finish the rest later, or someone else can.":"Saved, and it shows as done for everyone."+(bad?" "+(bad===1?"One problem is":bad+" problems are")+" on the Actions list.":"")}),
      well&&el("p",{class:"muted",text:"A manager or director still has to say everyone’s well enough to work."}),
      skipped>0&&el("button",{class:"btn",type:"button",text:"Finish what’s left",onclick:()=>begin()}),
      el("button",{class:"btn"+(skipped?" quiet":""),type:"button",text:"Go to my dashboard",onclick:Simple.on()?Simple.home:goHome})); }
  /* ---------- cleaning and closing: pick an area ---------- */
  function areas(k,l){
    const X=ckItems(l), n=left(k,l).length, bad=X.filter(x=>(said(x,k)||{}).status==="fail").length, whole=()=>openList(k,l);
    const row=a=>{ const Y=X.filter(x=>areaOf(x)===a), todo=left(k,l,a).length, by=[...new Set(Y.map(x=>said(x,k)).filter(Boolean).map(first))], did=Y.length-todo, no=Y.filter(x=>(said(x,k)||{}).status==="fail").length; return ckRow(dotOf(!todo,did>0),a==="Floor"&&l==="close"?"Floor and lock-up":a,!todo?"Finished by "+by.join(", ").replace(/, ([^,]*)$/," and $1")+(no?" · "+no+(no===1?" problem":" problems"):""):did?did+" of "+Y.length+" done":Y.length===1?"1 check":Y.length+" checks",()=>todo?begin(l,a):whole()); };
    const A=AREAS.filter(a=>X.some(x=>areaOf(x)===a));
    return [!n&&el("section",{class:"card sdend"},Art.img("art-ok"),el("h3",{text:"The "+NAME[l].toLowerCase()+" checks are done"}),el("p",{text:"Saved, and it shows as done for everyone."+(bad?" "+(bad===1?"One problem is":bad+" problems are")+" on the Actions list.":"")}),el("button",{class:"btn",type:"button",text:"Go to my dashboard",onclick:Simple.on()?Simple.home:goHome})),
      n>0&&el("h3",{class:"sdpick",text:n===X.length?"Where are you starting?":"Where next?"}),el("section",{class:"card"},A.map(row)),el("button",{class:"btn quiet",type:"button",text:"See the whole list",onclick:whole})]; }
  /* On the list page itself, the way into going one at a time */
  const door=(k,l)=>(l===L||NAME[l])&&can(k,l)&&left(k,l).length>0&&el("button",{class:"btn sddoor",type:"button",text:"Go through them one at a time",onclick:()=>guard(()=>begin(l))});
  function page(c){
    const l=NAME[c.list]?c.list:L, T=l===L?"Start the day":NAME[l]+" checks";
    if(!S.me||c.day!==today()||!canFill(c.day)){ run=null; return [crumb(T,longDate(c.day),()=>openDay(c.day)),el("p",{class:"banner",text:l===L?"There’s nothing to start on this day.":"There’s nothing to do on this day."})]; }
    if(!run||run.who!==S.me.id||run.day!==c.day||run.list!==l) run={who:S.me.id,day:c.day,list:l,area:"",ids:l===L?left(c.day).map(x=>x.id):[],i:0,t:performance.now()};
    const X=run.ids.map(id=>ckItems(l).find(x=>x.id===id)).filter(Boolean), i=run.i, x=X[i], home=Simple.on()?Simple.home:goHome;
    const top=crumb(x&&l!==L?NAME[l]+": "+(run.area===AREAS[0]?"whole café":run.area.toLowerCase()):T,x?(i+1)+" of "+X.length:longDate(c.day),()=>x&&i>0||l===L&&i>0?guard(()=>move(i-1)):x&&l!==L?guard(()=>begin2(l)):home());
    if(!x) return l===L?[top,end(),temps(c.day)]:[top,...areas(c.day,l)];
    return [top,el("div",{class:"sdbar",role:"progressbar","aria-label":"How far through","aria-valuemin":"0","aria-valuemax":String(X.length),"aria-valuenow":String(i)},el("i",{style:"width:"+Math.round(i/X.length*100)+"%"})),question(x)]; }
  const begin2=l=>{ run={who:S.me.id,day:today(),list:l,area:"",ids:[],i:0,t:performance.now()}; render(); window.scrollTo(0,0); }; /* back to the areas */
  /* The fridges and freezers, for the kitchen: there to see and to do, but the manager’s job, so never due or late here. */
  function temps(k){
    if(!cook()||k!==today()||!canFill(k)) return null; const U=DayGaps.inUse(ckItems("temps"),enOf(k)); if(!U.length||ckState("temps",k).full) return null;
    const n=U.filter(x=>readings("temps",x.id,k).length).length; if(n===U.length) return null; /* the first round is in, so the usual row says who did it */
    return el("section",{class:"card sdtemps"},el("h3",{text:"Fridge and freezer temperatures"}),el("p",{text:(n?n+" of "+U.length+" done. ":"")+"You don’t have to do these. Any you do are done for everyone."}),el("button",{class:"btn quiet",type:"button",text:"Fill them in",onclick:()=>openList(k,"temps")})); }
  /* A director's banner button, while there are opening checks left today */
  const press=k=>{ const n=can(k)?left(k).length:0; return n&&openOn(k)?{text:ckItems(L).some(x=>said(x,k))?"Carry on starting the day":"Start the day",go:()=>begin()}:null; };
  return {next,page,temps,begin,door,notYours,press};
})();
