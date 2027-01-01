"use strict";
/* ---- Signing off a day: what is still to do, the deliveries, the closing check and a note ---- */
const SignOff=(()=>{
  /* What has been filled in so far, so going off to finish a check doesn't lose it. Only kept while HQ is open, for one person and one day. */
  let D=null; const last={}; /* the notes on a day that has just been opened again */
  const draft=day=>{ const id=Dev.mode()+day+"|"+S.me.id; if(!D||D.id!==id){ const was=last[Dev.mode()+day]||{}; D={id:id,dl:"",dlD:"",safe:"",safeD:"",oddwhy:"",why:was.why||"",notes:was.notes||"",sig:null}; } return D; };
  const came=day=>Object.keys(S.deliveries).map(id=>Object.assign({id:id},S.deliveries[id])).filter(d=>dayKey(new Date(d.at))===day).sort((a,b)=>a.at-b.at);
  const ids=l=>ckItems(l).map(x=>x.id);
  /* Records still held on this device, because whoever made them has to sign in again, aren't in HQ yet. Google can't see them, so they don't count here either. */
  const inHQ=day=>{ const en=Object.assign({},enOf(day)); Hub.held().forEach(q=>{ if(q.op.op==="entry"&&(q.op.day||dayKey(new Date(q.op.at)))===day) delete en[q.op.key]; }); return en; };
  /* A bad reading that somebody took off is still asked about when the day is closed */
  const withGone=day=>{ const en=inHQ(day), G=(S.days[day]||{}).gone||{}; for(const k in G) if(G[k]&&G[k].status==="fail") en["gone_"+k]=Object.assign({},G[k],{label:G[k].label+" (removed)"}); return en; };
  const facts=day=>({en:inHQ(day),lists:{open:ids("open"),close:ids("close"),clean:ids("clean"),deep:ids("deep")},units:S.units,deepOff:!DayGaps.deepDue(day),deliveries:came(day)}), left=day=>DayGaps.left(facts(day));
  const box=(label,k,g,max,hint)=>{ const t=el("textarea",{maxlength:String(max||800),placeholder:hint||null,oninput:e=>{g[k]=e.target.value;}}); t.value=g[k]; const f=field(label,t); f.dataset.need=k; return f; };
  const pick=(title,k,g,opts)=>el("div",{class:"yn",role:"group","aria-label":title},opts.map(([v,t,c])=>el("button",{type:"button",class:c,"aria-pressed":String(g[k]===v),text:t,onclick:()=>{g[k]=v; render();}})));
  const open=(l,day)=>l.k==="delivery"?ck({page:"delivery",id:l.id}):l.k==="fix"?toast("Say what was done in the box below."):openList(day,l.k);

  function form(day,q){
    if(S.me.look){ const L=left(day); return [L.length?section("Not finished yet",L.length,L.map(l=>ckRow(el("span",{class:"cdot warn",role:"img","aria-label":"Not finished"}),l.t,l.say,()=>open(l,day)))):null,el("p",{class:"muted",text:"Not signed off yet. Your sign-in is view-only, so someone else needs to sign the day off."})].filter(Boolean); }
    const g=draft(day), L=left(day), now=day===today(), dl=came(day), acts=openActions().filter(a=>a.day===day), id="day-"+day, odd=DayGaps.odd(withGone(day));
    if(g.sig&&!S.sig) S.sig=g.sig; if(g.dl===(dl.length?"na":"yes")) g.dl=""; /* a delivery has been signed in or taken off since */
    /* ordered in the last week and nobody has marked it as arrived. A fact from the orders page, not a guess at who was due. */
    const free=noDelivery(), due=Object.values(S.orders).filter(o=>!o.received&&!free.has(slug(o.supplier))&&o.date<=day&&o.date>=addDays(day,-7)).map(o=>o.supplier+" (ordered "+shortDate(o.date)+")");
    const Q1=now?"Have all of today’s deliveries that need a food check been signed in?":"Were all of that day’s deliveries that need a food check signed in?", Q2="Ovens and appliances off, fridges shut, doors locked?";
    const todo=L.length?el("section",{class:"card signgap"},el("div",{class:"cardh"},el("h3",{text:"Not finished yet"}),el("span",{class:"count",text:String(L.length)})),
        L.map(l=>ckRow(el("span",{class:"cdot "+(l.k==="cool"||l.k==="fix"?"fail":"warn"),role:"img","aria-label":"Not finished"}),l.t,l.say,()=>open(l,day))),
        el("div",{class:"in"},el("p",{class:"muted",text:"Tap one to finish it. If it really can’t be done, say why. Please don’t tick anything that wasn’t done."}),box("Why can’t it be finished?","why",g)))
      :g.ask?el("section",{class:"card signgap"},el("div",{class:"cardh"},el("h3",{text:"If HQ says something isn’t finished"})),el("div",{class:"in"},el("p",{class:"muted",text:"Finish it if you can. If you can’t, say why here and sign again."}),box("Why can’t it be finished?","why",g)))
      :el("p",{class:"banner good",text:"Every check is done, nothing is still cooling, and every problem has a fix written down."});
    const f=signForm(q,"day",day,L.length,{check:()=>L.length&&!DayGaps.says(g.why)?["Say why the checks can’t be finished, in a few words.","why"]:!g.dl?["Answer the deliveries question.","dl"]:g.dl==="no"&&!DayGaps.says(g.dlD)?["Say which delivery wasn’t signed in, and why.","dlD"]:!g.safe?["Answer the question about ovens, fridges and doors.","safe"]:g.safe==="no"&&!DayGaps.says(g.safeD)?["Say what isn’t off, shut or locked.","safeD"]:odd&&S.sig&&S.sig.ans&&S.sig.ans!=="yes"&&!DayGaps.says(g.oddwhy)?["Answer Yes and say what was done, or say why what was written down isn’t a problem.","oddwhy"]:"",
      answers:()=>[{id:"why",d:g.why.trim()},{id:"dl",a:g.dl,d:g.dlD.trim()},{id:"safe",a:g.safe,d:g.safeD.trim()},{id:"oddwhy",d:g.oddwhy.trim()},{id:"notes",d:g.notes.trim()}],done:()=>{D=null; delete last[Dev.mode()+day];},failed:()=>{g.ask=true; render();},extra:()=>odd||g.ask?[odd&&el("p",{class:"banner"},el("b",{text:"HQ has this written down for the day: "}),odd+"."),box("Why isn’t what was written down a problem? If it is, answer Yes instead","oddwhy",g)].filter(Boolean):[]});
    g.sig=S.sig&&S.sig.id===id?S.sig:null;
    return [todo,
      acts.length>0&&section("Problems from the day, still to sort",acts.length,acts.map(a=>el("div",{class:"row",style:"flex-wrap:wrap"},el("div",{class:"grow"},el("div",{text:a.e.label}),el("div",{class:"small",text:"Needs doing: "+(a.e.action||"not said")})),el("button",{class:"btn ghost",type:"button",text:"Mark as sorted",onclick:()=>markSorted(a)}))),""),
      el("div",{class:"q","data-need":"dl"},el("h3",{text:Q1}),
        el("p",{class:"small muted",text:dl.length?"Signed in: "+dl.map(d=>d.supplier+" at "+time(d.at)).join(", ")+".":"No deliveries have been signed in. Things like tea, coffee and packaging don’t need it."}),due.length>0&&el("p",{class:"small",text:"Not marked as arrived on the orders page: "+due.join(", ")+"."}),
        pick(Q1,"dl",g,dl.length?[["yes","Yes","a-ok"],["no","No","a-fail"]]:[["na","None to sign in","a-ok"],["no","One was missed","a-fail"]]),
        g.dl==="no"&&box("Which one, and why not?","dlD",g),el("div",{class:"addone"},btnTo("Sign in a delivery",deliveryDlg))),
      el("div",{class:"q","data-need":"safe"},el("h3",{text:Q2}),pick(Q2,"safe",g,[["yes","Yes","a-ok"],["no","No","a-fail"]]),g.safe==="no"&&box("What isn’t, and why?","safeD",g)),
      f[0],el("div",{class:"q"},box("Notes about the day, if you have any","notes",g,1000,"Such as: ran out of oat milk, one supplier short on eggs"),el("p",{class:"small muted",text:"Chefs, managers and directors can read this."})),...f.slice(1)].filter(Boolean);
  }
  const said=(so,id)=>(so&&Array.isArray(so.answers)?so.answers:[]).find(a=>a&&a.id===id), note=so=>(said(so,"notes")||{}).d||"";
  /* for the report in words. The notes stay out, as they do in the PDF. */
  const words=so=>(so&&Array.isArray(so.answers)?so.answers:[]).filter(a=>a.id!=="notes").map(a=>"\n"+a.t+" "+[a.a&&ANS[a.a]+".",a.d].filter(Boolean).join(" ")).join("");
  function card(q,so){ last[Dev.mode()+so.day]={notes:note(so),why:(said(so,"why")||{}).d||""}; return signedCard(q,"day",said(so,"gaps")?Object.assign({},so,{missed:0}):so); }

  /* ---------- the bar at the top ----------
     Chefs, managers and directors all see the same one, on every page: the whole team's checks for today. When nothing is left it becomes the way in to signing off. */
  const maySign=()=>lvl()>=1&&!S.me.look, sign=()=>ck({page:"day",day:today(),close:true});
  function bar(){
    const box=$("dayProg"), k=today(), show=!!S.me&&!S.gate&&lvl()>=1&&!(S.group==="kitchen"&&S.tab==="today"&&S.ck.page==="day"&&S.ck.close&&S.ck.day===k), so=show&&dayClosed(k), P=show&&!so&&DayGaps.progress(facts(k)), off=show&&!so&&(!openOn(k)||(Array.isArray(S.settings.shutDays)&&S.settings.shutDays.includes(k)))&&!P.done;
    box.hidden=!show||off; if(box.hidden){ box.replaceChildren(); return; }
    const b=(cls,fn,...kids)=>{ const had=box.contains(document.activeElement); box.replaceChildren(el("button",{class:cls,type:"button",onclick:fn},kids)); if(had) box.firstChild.focus(); }, chev=el("span",{"aria-hidden":"true",text:"›"});
    if(so) return b("ok",sign,el("span",{class:"grow",text:"✓ Today is signed off, by "+(so.by||"someone").split(" ")[0]+" at "+time(so.at)}),chev);
    if(P.pct===100) return b("go",maySign()?sign:see,el("span",{class:"grow",text:maySign()?"Every check is done. Sign off the day":"Every check is done. Not signed off yet"}),chev);
    const f=el("span",{class:"fill","aria-hidden":"true"}); f.style.width=P.pct+"%"; b("",see,f,el("span",{class:"grow"},"Today’s checks: "+P.pct+"% ",el("span",{class:"small",text:"· see what’s left"})),chev);
  }
  /* Everyone's checks: what is left, and whose it is */
  function see(){
    const k=today(), P=DayGaps.progress(facts(k)), gap=l=>P.left.find(x=>x.k===l), go=fn=>()=>{ closeDlg(); fn(); };
    const list=l=>{ const s=ckState(l,k), g=gap(l), x=l==="deep"&&Nightly.said(k); return ckRow(dotOf(!g,s.any),CK[l],[x?x.reason||"Finished":g?s.done+" of "+s.total+" done":s.week?deepSay(s.week):"Finished",s.last&&"last by "+(s.last.by||"someone").split(" ")[0]+" at "+time(s.last.at)].filter(Boolean).join(" · "),go(()=>openList(k,l))); };
    const L=["open","temps","clean","deep","close"].filter(l=>ckItems(l).length), other=P.left.filter(x=>["cool","fix","delivery"].includes(x.k)), todo=L.filter(gap), done=L.filter(l=>!gap(l));
    openDlg("Today’s checks: "+P.pct+"%",[el("p",{class:"muted",text:"This is everyone’s checks, and it looks the same for each chef, manager and director."}),
      todo.length+other.length>0&&section("Still to do",todo.length+other.length,todo.map(list).concat(other.map(x=>ckRow(el("span",{class:"cdot fail",role:"img","aria-label":"Not finished"}),x.t,x.say,go(()=>x.k==="fix"?sign():open(x,k)))))),
      done.length>0&&section("Finished",done.length,done.map(list))],
      [maySign()&&(P.left.length?btnTo("Can’t finish something? Sign off with a reason",go(sign)):btnTo("Sign off the day",go(sign),true)),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})],true);
  }
  /* Deliveries saved with questions still to answer, for the last week. Days already signed off are left out: the sign-off says why. */
  const halves=()=>{ const Q=ckItems("delivery"), from=addDays(today(),-7); return Object.keys(S.deliveries).map(id=>Object.assign({id:id},S.deliveries[id])).filter(d=>!d.done&&d.at>0&&d.at<4e12).map(d=>Object.assign(d,{day:dayKey(new Date(d.at))})).filter(d=>d.day>=from&&!dayClosed(d.day)).sort((a,b)=>b.at-a.at)
    .map(d=>{ const n=Q.filter(q=>!(Array.isArray(d.answers)?d.answers:[]).some(a=>a&&a.id===q.id)).length; return Object.assign(d,{n,say:n===Q.length?"no questions answered yet":n===1?"1 question left":n+" questions left"}); }).filter(d=>d.n); };
  function half(){ const L=S.me?halves():[]; return L.length?section(L.length===1?"Delivery check not finished":"Delivery checks not finished",L.length,L.map(d=>ckRow(el("span",{class:"cdot warn",role:"img","aria-label":"Not finished"}),d.supplier,(d.day===today()?"Today":shortDate(d.day))+" · "+d.say,()=>ck({page:"delivery",id:d.id}))),""):null; }
  return {form,card,left,note,said,words,bar,half,halves};
})();
