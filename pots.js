"use strict";
/* ---- Money pots ----
   The café has one bank account. Most weeks a director shares it out into pots, on any day: VAT, PAYE, tips, the card, and things they're saving for. Directors only, and only while "Show figures" is on.
   HQ suggests an amount for each from last week. The director types what really went in or came out, and the balances follow. HQ only keeps count. It never moves money.
   Every amount here is whole pence. The sums are in PotSums so they can be tested on their own. Balances are always the log added up (see src/pots.js). */
const PotSums=(()=>{
  const day=k=>new Date(k+"T12:00:00Z"), add=(k,n)=>{ const d=day(k); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); }, monday=k=>add(k,-((day(k).getUTCDay()+6)%7)), p=n=>Math.round((n||0)*100), live=L=>L.filter(d=>d.kind==="log"&&!d.gone).sort((a,b)=>a.at-b.at);
  function balances(all){ const B={}; live(all).forEach(d=>(d.items||[]).forEach(i=>{ B[i.id]=(B[i.id]||0)+(i.n||0); })); return B; }
  /* What was owed the last time it was set, and what has been paid off it since */
  /* A payment comes off what's owed if it's dated after the day that was owed for. On the same day, only if it was saved with it or later */
  function base(all,id){ const L=[]; live(all).forEach(d=>(d.items||[]).forEach(i=>{ if(i.id===id) L.push({d,i}); })); let k=-1; L.forEach((x,j)=>{ if(x.i.due!==undefined&&x.i.due!==null) k=j; }); if(k<0) return null; const {due,asOf}=L[k].i;
    return {due,asOf,paid:L.reduce((t,{d,i},j)=>t+(i.paid&&(d.day>asOf||(d.day===asOf&&j>=k))?(i.out===undefined?-i.n:i.out):0),0)}; }
  /* Last week against the weeks before it, or null when HQ hasn't got enough whole weeks to say. c.shut(day): the café doesn't open */
  function pace(c){
    const wk=mon=>{ let g=0, open=0, miss=[]; for(let i=0;i<7;i++){ const k=add(mon,i), s=c.sales[k]; if(s){ g+=p(s.gross); open++; } else if(!c.shut(k)){ open++; miss.push(k); } } return {g,open,miss}; }, last=wk(add(c.mon,-7)), L=[]; for(let i=2;i<=9;i++){ const w=wk(add(c.mon,-7*i)); if(w.open&&!w.miss.length&&w.g>0) L.push(w.g); }
    const avg=L.length>=4?Math.round(L.reduce((t,v)=>t+v,0)/L.length):null; return Object.assign(last,{avg,rate:avg&&last.open&&!last.miss.length?last.g/avg:null});
  }
  /* The café claims the Employment Allowance: the first part of a tax year's employer's National Insurance isn't owed. Sage's report doesn't take it off, so HQ does, week by week from April until it's used up.
     It only starts with the tax year HQ has from the beginning. This year's was used up long before HQ had any weeks. ALLOW is checked each April on gov.uk. */
  const ALLOW=1050000, FIRST="2027-04-06";
  function allowance(W){ const used={}, off={}; W.forEach(w=>{ const s=w.tot.sage; if(!s||!s.date||s.date<FIRST) return; const y=s.date.slice(5)<"04-06"?+s.date.slice(0,4)-1:+s.date.slice(0,4), v=Math.min(p(s.ni),ALLOW-(used[y]||0)); used[y]=(used[y]||0)+v; off[w.from]=v; }); return off; }
  /* What's owed on a pot up to Sunday. parts: [words, pence, estimate] */
  function owed(pot,all,c){
    const b=base(all,pot.id), to=add(c.mon,-1); if(!b) return null; const parts=[["Owed on "+c.say(b.asOf),b.due]]; let miss=0, est=false; if(b.paid) parts.push(["Paid since",-b.paid]);
    if(pot.sort==="vat"){ let v=0, n=0; for(let k=add(b.asOf,1);k<=to;k=add(k,1)){ const s=c.sales[k]; if(s&&s.vat!==undefined&&s.vat!==null){ v+=p(s.vat); n++; } else if(s||!c.shut(k)) miss++; } if(n||miss) parts.push(["VAT on the till since, "+n+" day"+(n===1?"":"s"),v]); est=miss>0; }
    if(pot.sort==="tips"){ let v=0, n=0; c.tips.forEach(t=>{ if(t.kind==="in"&&t.day>b.asOf&&t.day<=to){ v+=p(t.amount); n++; } }); parts.push([n?"Tips added in HQ since":"No tips added in HQ since",v]); }
    if(pot.sort==="paye"){
      const W=c.weeks.filter(w=>w.tot&&w.busy!=="gone").sort((a,b)=>a.to.localeCompare(b.to)), off=allowance(W), tax=w=>w.tot.sage&&w.tot.sage.hmrc>0?p(w.tot.sage.hmrc)-(off[w.from]||0):null, known=W.filter(w=>tax(w)!==null), use=known.slice(-4), usual=use.length?Math.round(use.reduce((t,w)=>t+tax(w),0)/use.length):pot.amt||0; let real=0, n=0, guess=0, saved=0;
      for(let m=monday(add(b.asOf,1));add(m,6)<=to;m=add(m,7)){ const end=add(m,6), w=known.find(x=>x.to>=m&&x.to<=end); if(end<=b.asOf) continue; if(w){ real+=tax(w); saved+=off[w.from]||0; n++; } else guess++; }
      if(n) parts.push(["From Sage, "+n+" week"+(n===1?"":"s")+(saved?", with the Employment Allowance off":""),real]); if(guess){ parts.push([(use.length?"Your recent average":"Your usual amount")+" for "+(guess===1?"a week":guess+" weeks")+" with no Sage report yet",guess*usual,true]); est=true; }
    }
    return {n:Math.max(0,parts.reduce((t,x)=>t+x[1],0)),parts,est,miss,asOf:b.asOf};
  }
  const whole=v=>Math.ceil(v/100)*100, gbp=v=>(v<0?"−":"")+"£"+(Math.abs(v)/100).toLocaleString("en-GB",v%100?{minimumFractionDigits:2,maximumFractionDigits:2}:{maximumFractionDigits:0});
  /* What to put in this Monday, and why. card: the card's balance, if it has been typed */
  function suggest(pot,all,c,card){
    const has=balances(all)[pot.id]||0;
    if(pot.sort==="card"){ const typed=card!==undefined&&card!==null, b=base(all,pot.id), fresh=b&&b.asOf>=c.mon, due=typed?card:fresh?Math.max(0,b.due-b.paid):null; if(due===null) return {n:0,why:"Type what’s on the card now, and HQ works it out.",ask:true}; return {n:Math.max(0,due-has),why:due>has?gbp(due)+" on the card, "+gbp(has)+" in the pot.":"The pot already covers the card.",due}; }
    if(pot.sort==="interest") return {n:0,why:"Type it in when the bank pays it."};
    if(pot.sort!=="plain"){ const o=owed(pot,all,c); if(!o) return {n:pot.amt||0,why:"Your usual amount. Say what’s owed on the pot and HQ can work it out.",est:true}; return {n:Math.max(0,o.n-has),why:o.n>has?gbp(o.n)+" owed, "+gbp(has)+" in the pot.":"The pot covers all "+gbp(o.n)+" owed.",due:o.n,est:o.est,miss:o.miss}; }
    const go=pot.goal?pot.goal-has:null; if(go!==null&&go<=0) return {n:0,why:"You’ve reached the goal."}; const cap=v=>go===null?v:Math.min(v,go);
    if(pot.goal&&pot.until&&pot.until>=c.mon){ const wks=Math.floor((day(pot.until)-day(c.mon))/6048e5)+1; return {n:cap(whole(go/wks)),why:gbp(go)+" to go, and "+wks+" week"+(wks===1?"":"s")+" left."}; }
    const late=pot.goal&&pot.until?" The goal’s date has gone by.":""; if(!pot.amt) return {n:0,why:(pot.goal?gbp(go)+" to go. ":"")+"No usual amount set."+late};
    const P=c.pace||pace(c); if(!P.open) return {n:0,why:"You were closed last week."+late};
    if(P.rate!==null&&Math.abs(P.rate-1)>=.1){ const r=Math.min(1.5,Math.max(.5,P.rate)), step=pot.amt>=5000?500:100, n=Math.max(step,Math.round(pot.amt*r/step)*step); if(n!==pot.amt) return {n:cap(n),why:"Your usual "+gbp(pot.amt)+(r<1?", less because last week was quieter.":", more because last week was busier.")+late}; }
    return {n:cap(pot.amt),why:"Your usual amount."+(go!==null?" "+gbp(go)+" to go.":"")+late};
  }
  /* What went in and came out of a pot between two days. Starting balances aren't either */
  function moved(all,id,from,to){ const r={in:0,out:0}; live(all).forEach(d=>{ if(d.what==="start"||d.day<from||d.day>to) return; (d.items||[]).forEach(i=>{ if(i.id!==id) return; if(i.out!==undefined){ r.in+=i.in; r.out+=i.out; } else if(i.n>0) r.in+=i.n; else r.out-=i.n||0; }); }); return r; }
  /* Balances as they stood before a day. A starting balance counts from the week it was given in */
  const before=(all,day)=>balances(all.filter(d=>d.kind!=="log"||d.day<day||(d.what==="start"&&d.day<=add(day,6))));
  /* What is still to go in this week. Bills follow what's owed. For the rest it's the week's amount, less what has gone in since Monday, not counting a balance put right. set: this week was already in the starting balances */
  function still(pot,all,c,card,set){
    if(pot.sort==="interest"||(pot.sort!=="plain"&&(pot.sort==="card"||base(all,pot.id)))) return suggest(pot,all,c,card);
    if(set) return {n:0,why:"This week is already in your balance."};
    const s=suggest(pot,all.filter(d=>d.kind!=="log"||d.what==="start"||d.what==="fix"||d.day<c.mon||!(d.items||[]).some(i=>i.id===pot.id)),c), put=moved(all.filter(d=>d.what!=="fix"),pot.id,c.mon,add(c.mon,6)).in; if(!put) return s;
    const n=Math.max(0,Math.min(s.n-put,pot.goal?pot.goal-(balances(all)[pot.id]||0):Infinity)); return Object.assign({},s,{n,why:gbp(put)+" in so far this week."});
  }
  /* "42.50", "£1,200" in pence. null when it isn't an amount */
  const pence=t=>{ const v=String(t||"").trim().replace(/^£\s*/,""); return /^(\d{1,3}(,\d{3})+|\d+)?(\.\d{1,2})?$/.test(v)&&/\d/.test(v)?Math.round(Number(v.replace(/,/g,""))*100):null; };
  return {balances,base,pace,owed,suggest,moved,before,still,pence,gbp,monday,add};
})();
const Pots=(()=>{
  const {gbp,pence,add}=PotSums, is=(p,w)=>String((p||{}).what||"").split(" ").includes(w),
    /* A goal that’s switched off is kept (S.pots), but nothing here sees it */
    all=()=>Object.keys(S.pots||{}).map(id=>Object.assign({id},S.pots[id],S.pots[id].kind==="pot"&&is(S.pots[id],"nogoal")?{goal:0,until:""}:{})), pots=()=>all().filter(d=>d.kind==="pot"&&!d.off).sort((a,b)=>a.at-b.at), on=()=>pots().filter(p=>!is(p,"paused")), paused=()=>pots().filter(p=>is(p,"paused")), nameOf=id=>(S.pots[id]||{}).name||"A pot";
  let draft={} /* typed and not saved yet: pot id to words */, outs={}, kept={} /* pots where the money out didn’t pay the bill */, cards={}, memo="", when="", held="" /* what the pots were when typing started */, forMon="", busy=false, more=20;
  const owes=p=>!["plain","interest"].includes(p.sort);
  const mon=()=>PotSums.monday(today()), may=()=>!(typeof Look!=="undefined"&&Look.on())&&!S.view, plain=v=>v?(v/100).toFixed(v%100?2:0):"", many=(n,w)=>n+" "+w+(n===1?"":"s");
  function ctx(){ const c={mon:mon(),sales:S.sales||{},tips:Object.values(S.tips||{}),weeks:Object.values(S.payweeks||{}),shut:k=>!openOn(k),say:shortDate}; c.pace=PotSums.pace(c); return c; }
  /* The balances that went in with this page already had that week’s money in them */
  const early=m=>all().some(d=>d.what==="start"&&d.by==="Set-up"&&d.day>=m);
  const logs=()=>all().filter(d=>d.kind==="log").sort((a,b)=>b.at-a.at), inWeek=m=>logs().filter(d=>!d.gone&&d.what!=="start"&&d.day>=m&&d.day<=add(m,6)), total=d=>(d.items||[]).reduce((t,i)=>t+(i.n||0),0);
  const open=p=>go("biz","pots",p);
  const send=async(op,say)=>{ if(busy) return null; busy=true; try{ const r=await save([op]); if(r&&say) toast(say); return r?r[0].id||true:null; } finally{ busy=false; } };
  const log=(data,say)=>send({op:"potLog",data:Object.assign({day:today()},data)},say);
  const amount=(v,ph)=>el("input",{type:"text",inputmode:"decimal",autocomplete:"off",maxlength:"12",placeholder:ph||"0",value:v||""});
  /* An amount from a box, or undefined once it has said what's wrong. none: blank means nothing */
  const got=(n,what,none)=>{ const t=n.value.trim(); if(!t&&none) return 0; const v=pence(t); if(v===null||(!v&&!none)){ toast("Type "+what+" as a number, such as 42.50."); n.focus(); return undefined; } return v; };
  const note=()=>el("input",{type:"text",maxlength:"200",autocomplete:"off"}), sheet=L=>el("div",{class:"sheet"},L), line=(t,sub,v)=>el("div",{class:"row"},el("span",{class:"grow"},el("span",{class:"label",text:t}),sub&&el("div",{class:"small muted",text:sub})),el("span",{class:"num",text:v}));
  const est=()=>el("span",{class:"tag warn",text:"Estimate"});
  const down=()=>S.hrDown?el("p",{class:"banner",text:"The pots can’t be reached just now. "+S.hrDown}):null;
  const back=t=>el("button",{class:"btn ghost pback",type:"button",onclick:()=>open("")},el("span",{"aria-hidden":"true",text:"‹ "}),t||"Money pots");

  /* ---------- boxes ---------- */
  const SORT=[["plain","I choose, or it’s for a goal"],["vat","VAT, from the till"],["paye","PAYE, from Sage"],["tips","Tips owed to the team"],["card","Credit card, I type the balance"],["interest","Interest the bank pays in"]];
  function potDlg(d){
    if(d.id) d=Object.assign({id:d.id},S.pots[d.id]);
    const isNew=!d.id, n=el("input",{type:"text",maxlength:"60",autocomplete:"off",placeholder:"Christmas party",value:d.name||""}), so=el("select",null,SORT.map(([k,t])=>el("option",{value:k,text:t}))), g=amount(plain(d.goal)), u=el("input",{type:"date",value:d.until||""}), a=amount(plain(d.amt)), h=isNew?amount(""):null; so.value=d.sort||"plain";
    const fg=field("The goal, if there is one",g), fu=field("When you need it by, if you know",u), fa=field("What you usually put in each week",a), hint=el("p",{class:"small muted"}), draw=()=>{ const k=so.value; fu.hidden=k!=="plain"; fa.hidden=!["plain","paye"].includes(k); hint.textContent=k==="plain"?"With a goal and a date, HQ works out how much a week gets you there. Without a date, it suggests your usual amount.":k==="paye"?"HQ adds up what Sage says you owe HMRC. For a week with no report yet, it uses your recent average, or the amount below.":k==="vat"?"HQ adds up the VAT on the till. It doesn’t take off VAT you can claim back.":k==="tips"?"HQ adds up the tips put in on the Tips page.":k==="interest"?"You don’t put this money in, so HQ never suggests an amount. Type it in when the bank pays it.":"HQ can’t see the card. You type what’s on it each week."; }; so.addEventListener("change",draw); draw();
    const ok=async()=>{ const nm=n.value.trim(), P=so.value==="plain"; let gv; if(!nm){ toast("Give the pot a name."); n.focus(); return; } gv=got(g,"the goal",true); if(gv===undefined) return; const av=fa.hidden?0:got(a,"the weekly amount",true); if(av===undefined) return; if(P&&u.value&&!gv){ toast("Type the goal as well as the date."); g.focus(); return; } const x={name:nm,sort:so.value,goal:gv,until:P&&gv?u.value:"",amt:av}; if(gv!==(d.goal||0)) x.goalOff=false; if(h){ x.has=got(h,"what’s in it now",true); if(x.has===undefined) return; }
      const r=await send(Object.assign({op:"potSave",data:x},isNew?{}:{id:d.id,v:d.v||0}),"Saved"); if(r){ closeDlg(); if(isNew&&!P) open("p:"+r); } };
    openDlg(isNew?"Add a pot":"Change "+d.name,[field("What it’s for",n),h&&field("How much is in it now",h),field("How HQ works it out",so),hint,fg,fu,fa],[btnTo(isNew?"Add it":"Save",ok,true),!isNew&&btnTo("Remove this pot",()=>confirmDlg("Remove “"+d.name+"”?","It has to be empty first. What went in and out stays in the history.","Remove it",async()=>{ if(await send({op:"potDel",id:d.id,v:d.v||0},"Removed")) open(""); })),cancelBtn()]);
  }
  /* Everything about a pot goes with each save, so a switch sends what’s there and changes one thing */
  const put=(id,x,say)=>{ const d=S.pots[id]; return send({op:"potSave",id,v:d.v||0,data:Object.assign({name:d.name,sort:d.sort,goal:d.goal||0,until:d.until||"",amt:d.amt||0},x)},say); };
  const GOALS={interest:"HQ shows how far along it is.",plain:"With a date, HQ works out how much a week gets you there."};
  function goalDlg(id){ const d=S.pots[id], g=amount(plain(d.goal)), u=el("input",{type:"date",value:d.until||""}), P=d.sort==="plain";
    openDlg("Goal for "+d.name,[field("How much you want in it",g),P&&field("When you need it by, if you know",u),el("p",{class:"small muted",text:GOALS[d.sort]||"HQ shows how far along it is. It still suggests what’s owed."})],[btnTo("Save",async()=>{ const v=got(g,"the goal"); if(v!==undefined&&await put(id,{goal:v,until:P?u.value:"",goalOff:false},"Saved")){ closeDlg(); render(); } },true),cancelBtn()]); }
  function turn(id,yes){ const d=S.pots[id], has=PotSums.balances(all())[id]||0, go=async()=>{ await put(id,{paused:!yes},yes?"Switched on":"Switched off"); render(); };
    if(yes||!has) return go(); confirmDlg("Switch off "+d.name+"?","There’s still "+gbp(has)+" in it. That stays in your account total, and you can see it on the overview. The pot leaves the weekly sheet until you switch it back on.","Switch it off",go); }
  function inDlg(d){ const a=amount(""), n=note(); openDlg("Put in "+d.name,[field("How much",a),field("Note, if you want one",n)],[btnTo("Put it in",async()=>{ const v=got(a,"how much"); if(v!==undefined&&await log({what:"in",items:[{id:d.id,n:v}],note:n.value},"Saved")) closeDlg(); },true),cancelBtn()]); }
  function paidDlg(d){ const a=amount(""), k=el("input",{type:"date",value:today(),max:today()}); openDlg("Add interest",[el("p",{class:"muted",text:"Type what the bank paid in, from your statement."}),field("How much",a),field("The day it was paid",k)],[btnTo("Add it",async()=>{ const v=got(a,"how much"); if(v===undefined) return; if(!k.value){ toast("Pick the day."); return; } if(await log({what:"in",day:k.value,items:[{id:d.id,n:v}]},"Saved")) closeDlg(); },true),cancelBtn()]); }
  /* the last interest typed in, by the day the bank paid it */
  const lastPaid=id=>logs().filter(d=>!d.gone&&(d.what==="in"||d.what==="sheet")&&(d.items||[]).some(i=>i.id===id&&i.n>0)).sort((a,b)=>b.day.localeCompare(a.day))[0];
  const PAID={vat:"This paid the VAT",paye:"This paid HMRC",tips:"This went to the team",card:"This paid the card"};
  function outDlg(d){ const a=amount(""), n=note(), bill=owes(d)&&PotSums.base(all(),d.id)?el("input",{type:"checkbox",checked:true}):null; n.placeholder="What it was for";
    openDlg("Take out of "+d.name,[field("How much",a),bill&&el("label",{class:"c"},bill,PAID[d.sort]+", so take it off what’s owed"),field("Note",n)],[btnTo("Take it out",async()=>{ const v=got(a,"how much"); if(v!==undefined&&await log({what:"out",items:[Object.assign({id:d.id,n:-v},bill&&bill.checked?{paid:true}:{})],note:n.value},"Saved")) closeDlg(); },true),cancelBtn()]); }
  function moveDlg(d){ const a=amount(""), n=note(), to=el("select",null,on().filter(x=>x.id!==d.id).map(x=>el("option",{value:x.id,text:x.name}))); openDlg("Move from "+d.name,[field("How much",a),field("To",to),field("Note, if you want one",n)],[btnTo("Move it",async()=>{ const v=got(a,"how much"); if(v!==undefined&&await log({what:"move",items:[{id:d.id,n:-v},{id:to.value,n:v}],note:n.value},"Moved")) closeDlg(); },true),cancelBtn()]); }
  function fixDlg(d,has){ const a=amount(plain(has)), n=note(); openDlg("Put "+d.name+" right",[el("p",{class:"muted",text:"Use this if the pot says the wrong amount. It’s kept in the history."}),field("What should it say?",a),field("Why",n)],[btnTo("Save",async()=>{ const v=got(a,"the right amount",true); if(v===undefined) return; if(v===has){ closeDlg(); return; } if(await log({what:"fix",items:[{id:d.id,n:v-has}],note:n.value},"Saved")) closeDlg(); },true),cancelBtn()]); }
  function dueDlg(d){ const o=PotSums.base(all(),d.id), a=amount(""), k=el("input",{type:"date",value:add(mon(),-1),max:today()}), W={vat:"Put the VAT you owed on that day. HQ adds the till’s VAT from the day after.",paye:"Put what you owed HMRC on that day. HQ adds each week after that.",tips:"Put the tips you were holding for the team on that day. HQ adds any put on the Tips page after that.",card:"Put what was on the card that day."};
    openDlg("What’s owed: "+d.name,[el("p",{class:"muted",text:W[d.sort]}),field("How much was owed",a),field("On what day (at the end of it)",k),o&&el("p",{class:"small muted",text:"It was last set to "+gbp(o.due)+" on "+shortDate(o.asOf)+"."})],[btnTo("Save",async()=>{ const v=got(a,"what’s owed",true); if(v===undefined) return; if(!a.value.trim()){ toast("Type what’s owed. Type 0 if it’s nothing."); a.focus(); return; } if(!k.value){ toast("Pick the day."); return; } if(await log({what:"due",items:[{id:d.id,n:0,due:v,asOf:k.value}]},"Saved")) closeDlg(); },true),cancelBtn()]); }
  function bankDlg(){ const B=PotSums.balances(all()), sum=pots().reduce((t,p)=>t+(B[p.id]||0),0), a=amount(""), say=el("p",{"aria-live":"polite"}), to=el("select",null,pots().map(p=>el("option",{value:p.id,text:p.name}))), where=field("Put the difference in",to), fix=btnTo("Put it right",async()=>{ const v=pence(a.value), x=v-sum; if(v===null||!x) return; if(x<0&&(B[to.value]||0)+x<0){ toast("There isn’t that much in "+nameOf(to.value)+". Pick another pot."); return; } if(await log({what:"fix",items:[{id:to.value,n:x}],note:"Checked against the bank"},"Saved")) closeDlg(); }); where.hidden=fix.hidden=true;
    a.addEventListener("input",()=>{ const v=pence(a.value), x=v===null?0:v-sum; say.textContent=v===null?"":!x?"That matches. ✓":"The bank has "+gbp(Math.abs(x))+(x>0?" more":" less")+" than the pots."; where.hidden=fix.hidden=!x||!may(); }); openDlg("Check against the bank",[el("p",{text:"Your pots add up to "+gbp(sum)+"."}),field("What the bank says is in the account",a),say,where],[fix,el("button",{class:"btn ghost",type:"button",text:"Close",onclick:closeDlg})]); }
  const undoDlg=(d,then)=>confirmDlg("Undo this?",said(d)+". The balances go back to how they were before it.","Undo it",async()=>{ if(await send({op:"potUndo",id:d.id},"Undone")){ if(then) then(); render(); } });

  /* How far to the goal. Rounded down, so 100% only ever means it’s there */
  const far=(has,goal)=>Math.min(100,Math.max(0,Math.floor(has*100/goal)))+"% of the way";

  /* ---------- history ---------- */
  function said(d){ const L=d.items||[], i=L[0]||{}, sum=total(d); const a=L.filter(i=>i.in>0), o=L.filter(i=>i.out>0), names=(X)=>X.length===1?nameOf(X[0].id):many(X.length,"pot"); return d.what==="start"?"Starting balance":d.what==="sheet"?a.length&&o.length?"In "+gbp(a.reduce((t,i)=>t+i.in,0))+", out "+gbp(o.reduce((t,i)=>t+i.out,0)):a.length?"Put in "+names(a):o.length?(o.length===1&&o[0].paid?"Paid from ":"Taken out of ")+names(o):"Card balance typed":d.what==="in"?(d.week?"Monday’s pots":L.length===1&&(S.pots[i.id]||{}).sort==="interest"?"Interest paid in":"Put in"+(L.length===1?" "+nameOf(i.id):"")):d.what==="out"?(i.paid?"Paid from ":"Taken out of ")+nameOf(i.id):d.what==="move"?"Moved from "+nameOf(i.id)+" to "+nameOf((L[1]||{}).id):d.what==="fix"?nameOf(i.id)+" put right":"What’s owed on "+nameOf(i.id)+" set to "+gbp(i.due||0); }
  function entry(d,id){
    const mine=id?(d.items||[]).find(i=>i.id===id):null, v=mine?mine.n:d.what==="move"?d.items[1].n:total(d), words=mine&&d.what==="sheet"?mine.in&&mine.out?"In "+gbp(mine.in)+", out "+gbp(mine.out):mine.out?mine.paid?"Paid":"Taken out":!mine.in?"Card balance typed":(S.pots[id]||{}).sort==="interest"?"Interest paid in":"Put in":mine&&d.what==="in"?d.week?"Monday’s pots":(S.pots[id]||{}).sort==="interest"?"Interest paid in":"Put in":said(d), sub=[shortDate(d.day),d.by,d.note,d.gone&&"Undone by "+d.gone.by].filter(Boolean).join(" · "), sign=d.what==="due"||(mine&&!v)?"":d.what==="move"&&!mine?gbp(v):(v>0?"+":"")+gbp(v);
    const row=line(words,sub,sign); if(d.gone) row.classList.add("pgone"); if(!d.gone&&d.what!=="start"&&may()) row.append(el("button",{class:"btn quiet",type:"button",text:"Undo","aria-label":"Undo: "+words+", "+shortDate(d.day),onclick:()=>undoDlg(d,d.what==="sheet"?()=>refill(d):null)})); return row;
  }
  function history(L,id){ return L.length?[sheet(L.slice(0,more).map(d=>entry(d,id))),L.length>more&&el("div",{class:"bar"},btnTo("Show more",()=>{ more+=40; render(); }))]:el("p",{class:"muted",text:"Nothing yet."}); }

  /* ---------- pages ---------- */
  const bar=(v,of)=>of>0?el("span",{class:"pbar","aria-hidden":"true"},el("i",{style:"width:"+Math.min(100,Math.max(0,Math.round(v/of*100)))+"%"})):null;
  function state(p,has,c){ /* the short line on each pot */
    if(p.sort==="card"){ const b=PotSums.base(all(),p.id), n=b?Math.max(0,b.due-b.paid):0; return b?[gbp(n)+" on the card, "+shortDate(b.asOf),n]:["Type the card’s balance on the weekly sheet",0]; }
    if(p.sort==="interest"){ const d=lastPaid(p.id); return [d?"Last paid in "+shortDate(d.day)+(d.day.slice(0,7)<today().slice(0,7)?". None yet this month":""):"Add it when the bank pays it",0]; }
    if(p.sort!=="plain"){ const o=PotSums.owed(p,all(),c); if(!o) return ["Say what’s owed",0]; return [o.n>has?gbp(o.n-has)+" short of what’s owed":o.n?"Covers what’s owed":"Nothing owed",o.n]; }
    return p.goal?[has>=p.goal?"Goal of "+gbp(p.goal)+" reached":"Goal "+gbp(p.goal)+(p.until?" by "+niceDate(p.until):""),p.goal]:["",0];
  }
  function front(){
    const A=pots(), L=on(), O=paused().filter(p=>(PotSums.balances(all())[p.id]||0)!==0), B=PotSums.balances(all()), c=ctx(), sum=A.reduce((t,p)=>t+(B[p.id]||0),0), W=inWeek(c.mon), set=early(c.mon), io=L.map(p=>PotSums.moved(all(),p.id,c.mon,add(c.mon,6))), went=io.reduce((t,x)=>t+x.in,0), came=io.reduce((t,x)=>t+x.out,0), G=L.map(p=>PotSums.still(p,all(),c,null,set)), sug=G.reduce((t,g)=>t+g.n,0), ask=!W.length&&!set&&G.some(g=>g.ask), last=logs().find(d=>!d.gone&&d.what!=="start");
    if(!A.length) return [el("p",{text:"Add a pot for each thing you put money by for, and what’s in it now."}),may()&&el("div",{class:"bar"},btnTo("Add a pot",()=>potDlg({}),true))];
    return [el("section",{class:"ptotal"},el("span",{text:"In the account"}),el("b",{class:"pnum",text:gbp(sum)}),el("span",{class:"small",text:"Across "+many(L.length,"pot")+(last?". Last changed "+shortDate(last.day):"")+"."}),O.length&&el("span",{class:"small",text:"That counts "+O.map(p=>gbp(B[p.id])+" in "+p.name).join(", ")+(O.length>1?", which are":", which is")+" switched off."})),
      el("button",{class:"pweek"+(sug||ask?"":" done"),type:"button",onclick:()=>open("week")},el("span",{class:"grow"},el("b",{text:"This week’s pots"}),el("span",{text:(W.length?gbp(went)+" in and "+gbp(came)+" out so far. ":"")+(sug?"HQ suggests "+gbp(sug)+(W.length?" more":"")+(ask?", plus the credit card.":"."):ask?"Type what’s on the credit card.":"Nothing more to put in. Tap to put money in or take it out.")})),el("span",{class:"chev","aria-hidden":"true",text:"›"})),
      el("div",{class:"potgrid"},L.map((p,i)=>{ const has=B[p.id]||0, [t,of]=state(p,has,c); return el("button",{class:"ppot t"+(i%4+1),type:"button","data-pot":p.id,onclick:()=>{ more=20; open("p:"+p.id); }},el("b",{text:p.name}),el("span",{class:"pnum",text:gbp(has)}),bar(has,of),p.goal>0&&el("span",{class:"pfar",text:far(has,p.goal)+(p.sort==="plain"?"":" to "+gbp(p.goal))}),t&&el("span",{class:"small",text:t})); })),
      el("div",{class:"bar"},may()&&btnTo("Add a pot",()=>potDlg({})),btnTo("Check against the bank",bankDlg),btnTo("What went in and out",()=>{ more=20; open("log"); }))];
  }
  const tabs=w=>pots().length?el("div",{class:"ptabs",role:"group","aria-label":"Which page"},[["Overview","",!w],["Weekly sheet","week",w===true],["Settings","set",w==="set"]].map(([t,k,on])=>el("button",{type:"button","aria-pressed":String(on),text:t,onclick:()=>{ if(!on) open(k); }}))):null;
  const full=v=>(v<0?"−":"")+"£"+(Math.abs(v)/100).toLocaleString("en-GB",{minimumFractionDigits:2,maximumFractionDigits:2}), box=v=>(v/100).toFixed(2);
  /* Which list a pot goes in on the sheet. HQ knows what’s owed on some. The rest go by their name */
  const bill=p=>owes(p)||/\b(tax|taxes|accountant|bills?|rent|rates|insurance|loan)\b/i.test(p.name);
  const clear=()=>{ draft={}; outs={}; kept={}; cards={}; memo=""; when=""; held=""; };
  const typed=()=>[draft,outs,cards].some(x=>Object.values(x).some(v=>v.trim()));
  /* After undoing a save, its amounts go back in the boxes so they can be changed. Not if something else is being typed */
  function refill(d){ if(typed()) return; clear(); (d.items||[]).forEach(i=>{ if(i.in) draft[i.id]=box(i.in); if(i.out){ outs[i.id]=box(i.out); if(!i.paid) kept[i.id]=true; } if(i.due!==undefined) cards[i.id]=box(i.due); }); memo=d.note||""; when=d.day; }
  const seen=()=>{ const L=logs().filter(d=>!d.gone); return L.length+":"+L.reduce((t,d)=>Math.max(t,d.at||0),0); };
  /* The weekly sheet: for each pot, what’s in it, what HQ suggests, what went in, what came out, and the new amount. It can be saved on any day, as often as needed.
     m: the Monday of an earlier week to look back at, or nothing for this one */
  function week(m){
    const c=ctx(), cur=c.mon; if(!m||m>cur) m=cur; const old=m!==cur, set=early(cur), edit=!old&&may(), P=c.pace, end=add(m,6), mark=seen(); if(forMon!==cur){ clear(); forMon=cur; }
    if(edit){ const ok=new Set(on().map(p=>p.id)); [draft,outs,cards].forEach(D=>Object.keys(D).forEach(k=>{ if(!ok.has(k)) delete D[k]; })); } /* a pot switched off while it was being typed in */
    if(!typed()) held=""; else if(!held) held=mark; const stale=edit&&held&&held!==mark, hold=()=>{ held=held||mark; }; /* someone saved while this was being typed */
    const weeks=[...new Set(logs().filter(d=>!d.gone&&d.what!=="start").map(d=>PotSums.monday(d.day)))].sort(), prev=weeks.filter(w=>w<m).pop(), next=old?weeks.find(w=>w>m&&w<cur)||cur:"", was=old?PotSums.before(all(),m):PotSums.balances(all()), W=inWeek(m);
    const L=old?all().filter(p=>p.kind==="pot"&&(was[p.id]||W.some(d=>(d.items||[]).some(i=>i.id===p.id)))).sort((a,b)=>a.at-b.at):on(), rest=old?0:paused().reduce((t,p)=>t+(was[p.id]||0),0), span=shortDate(add(cur,-7))+" to "+shortDate(add(cur,-1)), cell=(t,k,...x)=>el("div",{class:"potc "+k},el("span",{class:"pl",text:t}),x.flat());
    const T=old?["At the start","HQ suggested","Went in","Came out","At the end"]:["In it now","HQ suggests","Put in","Take out","New amount"];
    const R=L.map(p=>{
      const has=was[p.id]||0, mv=old?PotSums.moved(all(),p.id,m,end):null, now=el("b"), pct=p.goal>0?el("span",{class:"small muted"}):null, line=p.goal>0?el("i"):null, why=p.goal>0&&!owes(p)?null:el("span",{class:"small muted"}), tag=est(), cardT=el("span"), card=edit&&p.sort==="card"?amount(cards[p.id],"0.00"):null, n=edit?amount(draft[p.id],"0.00"):null, o=edit?amount(outs[p.id],"0.00"):null, use=edit?el("button",{class:"puse",type:"button"}):null, none=el("span"), tick=edit&&owes(p)?el("input",{type:"checkbox",checked:!kept[p.id]}):null, paid=tick?el("label",{class:"ppaid small"},tick,PAID[p.sort]):null; let sg={n:0};
      const was1=old?W.slice().reverse().map(d=>(d.items||[]).find(i=>i.id===p.id&&i.sug!==undefined)).find(Boolean):null, amt=x=>x?pence(x.value)||0:0;
      const r={p,n,o,card,has,put:()=>mv?mv.in:amt(n),out:()=>mv?mv.out:amt(o),sug:()=>sg.ask?undefined:sg.n,left:()=>edit&&!sg.ask&&sg.n>0&&!n.value.trim(),paid:()=>!!tick&&tick.checked};
      r.calc=()=>{ const v=card&&card.value.trim()?pence(card.value):null; if(!old) sg=PotSums.still(p,all(),c,v,set); tag.hidden=old||!sg.est; if(why) why.textContent=old?"":sg.why; none.textContent=old?was1?full(was1.sug):"–":sg.ask||p.sort==="interest"?"–":full(sg.n); };
      r.draw=()=>{ const v=has+r.put()-r.out(), low=v<0; now.textContent=full(v); r.node.classList.toggle("plow",low); if(pct){ pct.textContent=far(v,p.goal)+" to "+gbp(p.goal); line.style.width=Math.min(100,Math.max(0,v*100/p.goal))+"%"; } if(paid) paid.hidden=!r.out(); if(card) cardT.textContent=r.out()&&r.paid()?"On the card before this payment":"On the card now";
        if(use){ const on=n.value.trim()&&pence(n.value)===sg.n, yes=!sg.ask&&sg.n>0; use.hidden=!yes; none.hidden=yes; use.textContent=(on?"✓ ":"")+full(sg.n); use.setAttribute("aria-pressed",String(!!on)); use.setAttribute("aria-label","Use HQ’s "+full(sg.n)+" for "+p.name); } };
      r.take=()=>{ n.value=draft[p.id]=box(sg.n); hold(); };
      if(edit){ [[n,draft,"Put in "],[o,outs,"Take out of "]].forEach(([b,D,t])=>{ b.setAttribute("aria-label",t+p.name); b.addEventListener("input",()=>{ D[p.id]=b.value; hold(); r.draw(); sums(); }); b.addEventListener("focus",()=>b.select()); }); use.onclick=()=>{ r.take(); r.draw(); sums(); }; if(tick) tick.addEventListener("change",()=>{ kept[p.id]=!tick.checked; r.draw(); }); }
      if(card) card.addEventListener("input",()=>{ const same=!sg.ask&&n.value.trim()&&pence(n.value)===sg.n; cards[p.id]=card.value; hold(); r.calc(); if(same) r.take(); r.draw(); sums(); });
      const big=(x,b)=>b||el(x?"b":"span",{text:x?full(x):"–"});
      r.node=el("div",{class:"prow","data-pot":p.id},el("div",{class:"pwhat"},el("span",{class:"potwho"},el("b",{text:p.name}),tag),pct&&[el("span",{class:"pbar","aria-hidden":"true"},line),pct],why,card&&el("label",{class:"potcard small"},cardT,el("span",null,"£",card)),paid),cell(T[0],"",full(has)),cell(T[1],"",use?[use,none]:[none]),cell(T[2],"",big(r.put(),n)),cell(T[3],"",big(r.out(),o)),cell(T[4],"",now));
      r.calc(); return r; });
    const sNow=el("b",{class:"pnum"}), sPut=el("b",{class:"pnum"}), sOut=el("b",{class:"pnum"}), sNew=el("b",{class:"pnum potbig"}), left=el("p",{"aria-live":"polite"}), sum=f=>R.reduce((t,r)=>t+f(r),0);
    function sums(){ const a=sum(r=>r.has)+rest, b=sum(r=>r.put()), o=sum(r=>r.out()), k=R.filter(r=>r.left()).length, low=R.filter(r=>r.has+r.put()-r.out()<0); sNow.textContent=full(a); sPut.textContent=full(b); sOut.textContent=full(o); sNew.textContent=full(a+b-o); left.textContent=!edit?"":low.length?"There isn’t that much in "+low.map(r=>r.p.name).join(" or ")+".":k?many(k,"suggestion")+" not used yet.":""; }
    const day=edit?el("input",{type:"date",value:when||today(),max:today()}):null, memoBox=edit?note():null; if(edit){ memoBox.value=memo; memoBox.placeholder="Moved to the other bank"; memoBox.addEventListener("input",()=>{ memo=memoBox.value; }); day.addEventListener("change",()=>{ when=day.value===today()?"":day.value; }); }
    async function ok(){
      const items=[]; for(const r of R){ const a=got(r.n,"what went into "+r.p.name,true); if(a===undefined) return; const o=got(r.o,"what came out of "+r.p.name,true); if(o===undefined) return; if(r.has+a-o<0){ toast("There isn’t that much in "+r.p.name+"."); r.o.focus(); return; } const it={id:r.p.id,in:a,out:o}; if(o&&r.paid()) it.paid=true; if(r.card&&r.card.value.trim()){ const d=got(r.card,"what’s on the card",true); if(d===undefined) return; it.due=d; it.asOf=day.value; } if(r.sug()!==undefined&&r.p.sort!=="interest") it.sug=r.sug(); if(a||o||it.due!==undefined) items.push(it); }
      if(!items.length){ toast("Type an amount first."); return; } if(!day.value){ toast("Pick the day."); day.focus(); return; }
      if(!await log({what:"sheet",day:day.value,items,note:memo,seen:held||mark},"Saved")){ await Hub.sync(); render(); return; } clear(); render(); window.scrollTo(0,0);
    }
    const list=(t,k,X)=>X.length?el("section",{class:"potlist "+k},el("h3",{text:t}),el("div",{class:"potsheet"},el("div",{class:"prow pothd","aria-hidden":"true"},["Pot"].concat(T).map(x=>el("span",{text:x}))),X.map(r=>r.node))):null, pair=(t,b)=>el("div",null,el("span",{text:t}),b);
    R.forEach(r=>r.draw()); sums();
    return [el("div",{class:"pwk"},el("div",null,el("h3",{text:"Week of "+keyDate(m).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"})}),el("p",{class:"muted",text:old?"How the week went.":(edit?"Put money in or take it out on any day, as often as you need. ":"")+(!P.open?"You were closed last week, "+span+".":P.g?"Last week, "+span+", you took "+gbp(P.g)+".":"There are no sales in HQ for last week, "+span+".")})),el("div",{class:"bar"},prev&&btnTo(old?"‹ Week before":"‹ Last week",()=>open("w:"+prev)),next&&btnTo(next===cur?"This week ›":"Week after ›",()=>open(next===cur?"week":"w:"+next)))),
      !old&&P.miss.length?el("p",{class:"banner"},"Sales are missing for "+P.miss.map(shortDate).join(", ")+", so the VAT may be too low. ",btnTo("Add sales",()=>go("biz","sales"))):null,
      el("div",{class:"pcon"},el("div",{class:"pcols"},el("div",{class:"potlists"},list("Bills to cover","bills",R.filter(r=>bill(r.p))),list("Saving up","saving",R.filter(r=>!bill(r.p)))),
        el("section",{class:"pside","aria-label":"Totals"},pair(old?"At the start":"In the account now",sNow),pair(old?"Went in":"Going in",sPut),pair(old?"Came out":"Coming out",sOut),pair(old?"At the end":"New total",sNew),rest?el("p",{class:"small",text:"The totals count "+full(rest)+" in pots that are switched off."}):null,edit&&field("The day it moved",day),edit&&field("Note, if you want one",memoBox),left,stale?[el("p",{role:"alert"},el("b",{text:"The pots changed while you were typing."})," Look at “So far this week” below, in case this is already in. Then check your amounts."),btnTo("I’ve checked them",()=>{ held=mark; render(); }),btnTo("Clear what I typed",()=>{ clear(); render(); })]:edit&&btnTo("Save",ok),edit&&!stale&&R.some(r=>r.sug()>0)&&btnTo("Use all suggestions",()=>{ R.forEach(r=>{ if(r.left()) r.take(); r.draw(); }); sums(); })))),
      W.length?[el("h3",{text:old?"What went in and out":"So far this week"}),sheet(W.map(d=>entry(d)))]:null];
  }
  /* Every pot with its two switches: the pot itself, and its goal */
  function settings(){
    const B=PotSums.balances(all()), can=may(), sw=(yes,label,fn)=>el("label",{class:"sw"},el("input",{type:"checkbox",role:"switch",checked:yes,disabled:!can,"aria-label":label,onchange:e=>{ e.target.checked=yes; fn(!yes); }}),el("span")); /* it moves once it’s saved */
    return [el("div",{class:"pwk"},el("div",null,el("h3",{text:"Money pots settings"}),el("p",{class:"muted",text:"Choose which pots you use and which have a goal. Switching one off keeps its amount and its history."})),can&&el("div",{class:"bar"},btnTo("Add a pot",()=>potDlg({}),true))),
      el("div",{class:"psetg"},pots().map(p=>{ const d=S.pots[p.id], yes=!is(d,"paused"), goal=d.goal>0, gOn=goal&&!is(d,"nogoal"), row=(t,sub,s)=>el("div",{class:"psetr"},el("span",{class:"grow"},el("b",{text:t}),el("span",{class:"small muted",text:sub})),s);
        return el("section",{class:"pset"+(yes?"":" psoff"),"data-pot":p.id,"aria-label":p.name},row(p.name,(yes?"":"Switched off. ")+gbp(B[p.id]||0)+" in it",sw(yes,p.name+" pot",v=>turn(p.id,v))),
          row("Goal",goal?gbp(d.goal)+(d.until?" by "+niceDate(d.until):"")+(gOn?"":", switched off"):"None set",sw(gOn,"Goal for "+p.name,v=>{ if(v&&!goal) goalDlg(p.id); else put(p.id,{goalOff:!v},v?"Goal switched on":"Goal switched off").then(render); })),
          el("p",{class:"small muted",text:(d.sort==="plain"?"You choose the amount":SORT.find(x=>x[0]===d.sort)[1])+(d.amt?". Usually "+gbp(d.amt)+" a week":"")+"."}),
          can&&el("div",{class:"bar"},btnTo(goal?"Change goal":"Set a goal",()=>goalDlg(p.id)),btnTo("Change pot",()=>potDlg(p)))); }))];
  }
  function pot(id){
    const p=pots().find(x=>x.id===id); if(!p) return [back(),el("p",{text:"That pot was removed."})]; const c=ctx(), has=PotSums.balances(all())[id]||0, o=owes(p)?PotSums.owed(p,all(),c):null, s=PotSums.still(p,all(),c,null,early(c.mon)), L=logs().filter(d=>(d.items||[]).some(i=>i.id===id&&(i.n||i.out||i.due!==undefined)));
    return [back(),el("section",{class:"ptotal"},el("span",{text:p.name}),el("b",{class:"pnum",text:gbp(has)}),p.goal>0&&[bar(has,p.goal),el("span",{class:"pfar",text:far(has,p.goal)})],p.goal>0&&el("span",{class:"small",text:"Goal "+gbp(p.goal)+(p.until?" by "+niceDate(p.until):"")+(has<p.goal?". "+gbp(p.goal-has)+" to go.":". Goal reached.")})),
      may()&&el("div",{class:"bar"},is(p,"paused")?btnTo("Switch it on",()=>turn(id,true),true):p.sort==="interest"?btnTo("Add interest",()=>paidDlg(p),true):btnTo("Put money in",()=>inDlg(p),true),has>0&&btnTo("Take money out",()=>outDlg(p)),has>0&&on().some(x=>x.id!==id)&&btnTo("Move to another pot",()=>moveDlg(p))),
      p.sort==="interest"&&el("p",{class:"muted",text:"The bank pays this in, so HQ never suggests an amount. Type it in when it arrives."}),
      owes(p)&&[el("h3",{text:"What’s owed"}),o?[sheet(o.parts.map(([t,v,e])=>{ const r=line(t,"",gbp(v)); if(e) r.querySelector(".label").after(" ",est()); return r; }).concat(line("Owed up to "+shortDate(add(c.mon,-1)),o.n>has?gbp(o.n-has)+" more needed":"The pot covers it",gbp(o.n)))),o.miss>0&&el("p",{class:"small muted",text:"Sales are missing for "+many(o.miss,"day")+", so this may be too low."})]:el("p",{class:"muted",text:"Say what you owe today, and HQ keeps count from there."}),may()&&el("div",{class:"bar"},btnTo(o?"Change what’s owed":"Say what’s owed",()=>dueDlg(p),!o))],
      is(p,"paused")?el("p",{class:"muted",text:"This pot is switched off, so it isn’t on the weekly sheet. Its money still counts in your account total."}):p.sort==="plain"&&el("p",{class:"muted",text:(s.n?"HQ suggests putting in "+gbp(s.n)+" this week. ":"Nothing more to put in this week. ")+s.why}),
      el("h3",{text:"In and out"}),history(L,id),may()&&el("div",{class:"bar"},btnTo("Change this pot",()=>potDlg(p)),btnTo("The amount is wrong",()=>fixDlg(p,has)))];
  }
  function view(){
    const at=S.cat||"", top=el("div",{class:"head"},el("h2",{text:"Money pots"})), say=el("p",{class:"muted",text:"One bank account, shared out. HQ keeps count but never moves any money. Only directors see it."}), wrap=(...k)=>el("div",{class:"pots"},k.flat(9));
    if(!figs()) return wrap(top,say,hiddenNote("The pots are hidden.")); if(S.hrDown) return wrap(top,say,down());
    return at==="week"||at.slice(0,2)==="w:"?wrap(top,tabs(true),week(at.slice(2))):at==="set"?wrap(top,tabs("set"),settings()):at==="log"?wrap(back(),el("h2",{text:"What went in and out"}),history(logs())):at.slice(0,2)==="p:"?wrap(pot(at.slice(2))):wrap(top,tabs(false),say,front());
  }
  const forget=()=>{ clear(); forMon=""; };
  return {view,forget};
})();
if(typeof module!=="undefined") module.exports=PotSums;
