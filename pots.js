"use strict";
/* ---- Money pots ----
   The café has one bank account. Every Monday a director shares it out into pots: VAT, PAYE, tips, the card, and things they're saving for. Directors only, and only while "Show figures" is on.
   HQ suggests an amount for each from last week. The director types what really went in, and the balances follow. HQ only keeps count. It never moves money.
   Every amount here is whole pence. The sums are in PotSums so they can be tested on their own. Balances are always the log added up (see src/pots.js). */
const PotSums=(()=>{
  const day=k=>new Date(k+"T12:00:00Z"), add=(k,n)=>{ const d=day(k); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); }, monday=k=>add(k,-((day(k).getUTCDay()+6)%7)), p=n=>Math.round((n||0)*100), live=L=>L.filter(d=>d.kind==="log"&&!d.gone).sort((a,b)=>a.at-b.at);
  function balances(all){ const B={}; live(all).forEach(d=>(d.items||[]).forEach(i=>{ B[i.id]=(B[i.id]||0)+(i.n||0); })); return B; }
  /* What was owed the last time it was set, and what has been paid off it since */
  function base(all,id){ let b=null; live(all).forEach(d=>(d.items||[]).forEach(i=>{ if(i.id!==id) return; if(i.due!==undefined&&i.due!==null) b={due:i.due,asOf:i.asOf,paid:0}; else if(i.paid&&b) b.paid-=i.n; })); return b; }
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
    if(pot.sort==="interest") return {n:0,why:"The bank pays this in."};
    if(pot.sort!=="plain"){ const o=owed(pot,all,c); if(!o) return {n:pot.amt||0,why:"Your usual amount. Say what’s owed on the pot and HQ can work it out.",est:true}; return {n:Math.max(0,o.n-has),why:o.n>has?gbp(o.n)+" owed, "+gbp(has)+" in the pot.":"The pot covers all "+gbp(o.n)+" owed.",due:o.n,est:o.est,miss:o.miss}; }
    const go=pot.goal?pot.goal-has:null; if(go!==null&&go<=0) return {n:0,why:"You’ve reached the goal."}; const cap=v=>go===null?v:Math.min(v,go);
    if(pot.goal&&pot.until&&pot.until>=c.mon){ const wks=Math.floor((day(pot.until)-day(c.mon))/6048e5)+1; return {n:cap(whole(go/wks)),why:gbp(go)+" to go, and "+wks+" Monday"+(wks===1?"":"s")+" left."}; }
    const late=pot.goal&&pot.until?" The goal’s date has gone by.":""; if(!pot.amt) return {n:0,why:(pot.goal?gbp(go)+" to go. ":"")+"No usual amount set."+late};
    const P=c.pace||pace(c); if(!P.open) return {n:0,why:"You were closed last week."+late};
    if(P.rate!==null&&Math.abs(P.rate-1)>=.1){ const r=Math.min(1.5,Math.max(.5,P.rate)), step=pot.amt>=5000?500:100, n=Math.max(step,Math.round(pot.amt*r/step)*step); if(n!==pot.amt) return {n:cap(n),why:"Your usual "+gbp(pot.amt)+(r<1?", less because last week was quieter.":", more because last week was busier.")+late}; }
    return {n:cap(pot.amt),why:"Your usual amount."+(go!==null?" "+gbp(go)+" to go.":"")+late};
  }
  /* "42.50", "£1,200" in pence. null when it isn't an amount */
  const pence=t=>{ const v=String(t||"").trim().replace(/^£\s*/,""); return /^(\d{1,3}(,\d{3})+|\d+)?(\.\d{1,2})?$/.test(v)&&/\d/.test(v)?Math.round(Number(v.replace(/,/g,""))*100):null; };
  return {balances,base,pace,owed,suggest,pence,gbp,monday,add};
})();
const Pots=(()=>{
  const {gbp,pence,add}=PotSums, all=()=>Object.keys(S.pots||{}).map(id=>Object.assign({id},S.pots[id])), pots=()=>all().filter(d=>d.kind==="pot"&&!d.off).sort((a,b)=>a.at-b.at), nameOf=id=>(S.pots[id]||{}).name||"A pot";
  let draft={} /* what's been typed for this Monday: pot id to words */, cards={}, forMon="", busy=false, more=20;
  const owes=p=>!["plain","interest"].includes(p.sort), weekly=()=>pots().filter(p=>p.sort!=="interest"); /* weekly: the ones a Monday fills */
  const mon=()=>PotSums.monday(today()), may=()=>!(typeof Look!=="undefined"&&Look.on())&&!S.view, plain=v=>v?(v/100).toFixed(v%100?2:0):"", many=(n,w)=>n+" "+w+(n===1?"":"s");
  function ctx(){ const c={mon:mon(),sales:S.sales||{},tips:Object.values(S.tips||{}),weeks:Object.values(S.payweeks||{}),shut:k=>!openOn(k),say:shortDate}; c.pace=PotSums.pace(c); return c; }
  /* The balances that went in with this page already had that week’s Monday in them */
  const early=m=>all().some(d=>d.what==="start"&&d.by==="Set-up"&&d.day>=m);
  const logs=()=>all().filter(d=>d.kind==="log").sort((a,b)=>b.at-a.at), doneFor=m=>logs().find(d=>!d.gone&&d.week===m), total=d=>(d.items||[]).reduce((t,i)=>t+(i.n||0),0);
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
    const isNew=!d.id, n=el("input",{type:"text",maxlength:"60",autocomplete:"off",placeholder:"Christmas party",value:d.name||""}), so=el("select",null,SORT.map(([k,t])=>el("option",{value:k,text:t}))), g=amount(plain(d.goal)), u=el("input",{type:"date",value:d.until||""}), a=amount(plain(d.amt)), h=isNew?amount(""):null; so.value=d.sort||"plain";
    const fg=field("The goal, if there is one",g), fu=field("When you need it by, if you know",u), fa=field("What you usually put in each week",a), hint=el("p",{class:"small muted"}), draw=()=>{ const k=so.value; fg.hidden=fu.hidden=k!=="plain"; fa.hidden=!["plain","paye"].includes(k); hint.textContent=k==="plain"?"With a goal and a date, HQ works out how much a week gets you there. Without a date, it suggests your usual amount.":k==="paye"?"HQ adds up what Sage says you owe HMRC. For a week with no report yet, it uses your recent average, or the amount below.":k==="vat"?"HQ adds up the VAT on the till. It doesn’t take off VAT you can claim back.":k==="tips"?"HQ adds up the tips put in on the Tips page.":k==="interest"?"You don’t put this money in, so Mondays leave it alone. When the bank pays interest, open the pot and type it.":"HQ can’t see the card. You type what’s on it each Monday."; }; so.addEventListener("change",draw); draw();
    const ok=async()=>{ const nm=n.value.trim(), P=so.value==="plain"; if(!nm){ toast("Give the pot a name."); n.focus(); return; } const gv=P?got(g,"the goal",true):0; if(gv===undefined) return; const av=fa.hidden?0:got(a,"the weekly amount",true); if(av===undefined) return; if(P&&u.value&&!gv){ toast("Type the goal as well as the date."); g.focus(); return; } const x={name:nm,sort:so.value,goal:gv,until:P&&gv?u.value:"",amt:av}; if(h){ x.has=got(h,"what’s in it now",true); if(x.has===undefined) return; }
      const r=await send(Object.assign({op:"potSave",data:x},isNew?{}:{id:d.id,v:d.v||0}),"Saved"); if(r){ closeDlg(); if(isNew&&!P) open("p:"+r); } };
    openDlg(isNew?"Add a pot":"Change "+d.name,[field("What it’s for",n),h&&field("How much is in it now",h),field("How HQ works it out",so),hint,fg,fu,fa],[btnTo(isNew?"Add it":"Save",ok,true),!isNew&&btnTo("Remove this pot",()=>confirmDlg("Remove “"+d.name+"”?","It has to be empty first. What went in and out stays in the history.","Remove it",async()=>{ if(await send({op:"potDel",id:d.id,v:d.v||0},"Removed")) open(""); })),cancelBtn()]);
  }
  function inDlg(d){ const a=amount(""), n=note(); openDlg("Put in "+d.name,[field("How much",a),field("Note, if you want one",n)],[btnTo("Put it in",async()=>{ const v=got(a,"how much"); if(v!==undefined&&await log({what:"in",items:[{id:d.id,n:v}],note:n.value},"Saved")) closeDlg(); },true),cancelBtn()]); }
  function paidDlg(d){ const a=amount(""), k=el("input",{type:"date",value:today(),max:today()}); openDlg("Add interest",[el("p",{class:"muted",text:"Type what the bank paid in, from your statement."}),field("How much",a),field("The day it was paid",k)],[btnTo("Add it",async()=>{ const v=got(a,"how much"); if(v===undefined) return; if(!k.value){ toast("Pick the day."); return; } if(await log({what:"in",day:k.value,items:[{id:d.id,n:v}]},"Saved")) closeDlg(); },true),cancelBtn()]); }
  /* the last interest typed in, by the day the bank paid it */
  const lastPaid=id=>logs().filter(d=>!d.gone&&d.what==="in"&&(d.items||[]).some(i=>i.id===id)).sort((a,b)=>b.day.localeCompare(a.day))[0];
  function outDlg(d){ const a=amount(""), n=note(), bill=owes(d)&&PotSums.base(all(),d.id)?el("input",{type:"checkbox",checked:true}):null, W={vat:"This paid the VAT",paye:"This paid HMRC",tips:"This went to the team",card:"This paid the card"}; n.placeholder="What it was for";
    openDlg("Take out of "+d.name,[field("How much",a),bill&&el("label",{class:"c"},bill,W[d.sort]+", so take it off what’s owed"),field("Note",n)],[btnTo("Take it out",async()=>{ const v=got(a,"how much"); if(v!==undefined&&await log({what:"out",items:[Object.assign({id:d.id,n:-v},bill&&bill.checked?{paid:true}:{})],note:n.value},"Saved")) closeDlg(); },true),cancelBtn()]); }
  function moveDlg(d){ const a=amount(""), n=note(), to=el("select",null,pots().filter(x=>x.id!==d.id).map(x=>el("option",{value:x.id,text:x.name}))); openDlg("Move from "+d.name,[field("How much",a),field("To",to),field("Note, if you want one",n)],[btnTo("Move it",async()=>{ const v=got(a,"how much"); if(v!==undefined&&await log({what:"move",items:[{id:d.id,n:-v},{id:to.value,n:v}],note:n.value},"Moved")) closeDlg(); },true),cancelBtn()]); }
  function fixDlg(d,has){ const a=amount(plain(has)), n=note(); openDlg("Put "+d.name+" right",[el("p",{class:"muted",text:"Use this if the pot says the wrong amount. It’s kept in the history."}),field("What should it say?",a),field("Why",n)],[btnTo("Save",async()=>{ const v=got(a,"the right amount",true); if(v===undefined) return; if(v===has){ closeDlg(); return; } if(await log({what:"fix",items:[{id:d.id,n:v-has}],note:n.value},"Saved")) closeDlg(); },true),cancelBtn()]); }
  function dueDlg(d){ const o=PotSums.base(all(),d.id), a=amount(""), k=el("input",{type:"date",value:add(mon(),-1),max:today()}), W={vat:"Put the VAT you owed on that day. HQ adds the till’s VAT from the day after.",paye:"Put what you owed HMRC on that day. HQ adds each week after that.",tips:"Put the tips you were holding for the team on that day. HQ adds any put on the Tips page after that.",card:"Put what was on the card that day."};
    openDlg("What’s owed: "+d.name,[el("p",{class:"muted",text:W[d.sort]}),field("How much was owed",a),field("On what day (at the end of it)",k),o&&el("p",{class:"small muted",text:"It was last set to "+gbp(o.due)+" on "+shortDate(o.asOf)+"."})],[btnTo("Save",async()=>{ const v=got(a,"what’s owed",true); if(v===undefined) return; if(!a.value.trim()){ toast("Type what’s owed. Type 0 if it’s nothing."); a.focus(); return; } if(!k.value){ toast("Pick the day."); return; } if(await log({what:"due",items:[{id:d.id,n:0,due:v,asOf:k.value}]},"Saved")) closeDlg(); },true),cancelBtn()]); }
  function bankDlg(){ const B=PotSums.balances(all()), sum=pots().reduce((t,p)=>t+(B[p.id]||0),0), a=amount(""), say=el("p",{"aria-live":"polite"}), to=el("select",null,pots().map(p=>el("option",{value:p.id,text:p.name}))), where=field("Put the difference in",to), fix=btnTo("Put it right",async()=>{ const v=pence(a.value), x=v-sum; if(v===null||!x) return; if(x<0&&(B[to.value]||0)+x<0){ toast("There isn’t that much in "+nameOf(to.value)+". Pick another pot."); return; } if(await log({what:"fix",items:[{id:to.value,n:x}],note:"Checked against the bank"},"Saved")) closeDlg(); }); where.hidden=fix.hidden=true;
    a.addEventListener("input",()=>{ const v=pence(a.value), x=v===null?0:v-sum; say.textContent=v===null?"":!x?"That matches. ✓":"The bank has "+gbp(Math.abs(x))+(x>0?" more":" less")+" than the pots."; where.hidden=fix.hidden=!x||!may(); }); openDlg("Check against the bank",[el("p",{text:"Your pots add up to "+gbp(sum)+"."}),field("What the bank says is in the account",a),say,where],[fix,el("button",{class:"btn ghost",type:"button",text:"Close",onclick:closeDlg})]); }
  const undoDlg=(d,then)=>confirmDlg("Undo this?",said(d)+". The balances go back to how they were before it.","Undo it",async()=>{ if(await send({op:"potUndo",id:d.id},"Undone")){ if(then) then(); render(); } });

  /* How far to the goal. Rounded down, so 100% only ever means it’s there */
  const far=(has,goal)=>Math.min(100,Math.max(0,Math.floor(has*100/goal)))+"% of the way";

  /* ---------- history ---------- */
  function said(d){ const L=d.items||[], i=L[0]||{}, sum=total(d); return d.what==="start"?"Starting balance":d.what==="in"?(d.week?"Monday’s pots":L.length===1&&(S.pots[i.id]||{}).sort==="interest"?"Interest paid in":"Put in"+(L.length===1?" "+nameOf(i.id):"")):d.what==="out"?(i.paid?"Paid from ":"Taken out of ")+nameOf(i.id):d.what==="move"?"Moved from "+nameOf(i.id)+" to "+nameOf((L[1]||{}).id):d.what==="fix"?nameOf(i.id)+" put right":"What’s owed on "+nameOf(i.id)+" set to "+gbp(i.due||0); }
  function entry(d,id){
    const mine=id?(d.items||[]).find(i=>i.id===id):null, v=mine?mine.n:d.what==="move"?d.items[1].n:total(d), words=mine&&d.what==="in"?d.week?"Monday’s pots":(S.pots[id]||{}).sort==="interest"?"Interest paid in":"Put in":said(d), sub=[shortDate(d.day),d.by,d.note,d.gone&&"Undone by "+d.gone.by].filter(Boolean).join(" · "), sign=d.what==="due"||(mine&&!v)?"":d.what==="move"&&!mine?gbp(v):(v>0?"+":"")+gbp(v);
    const row=line(words,sub,sign); if(d.gone) row.classList.add("pgone"); if(!d.gone&&d.what!=="start"&&may()) row.append(el("button",{class:"btn quiet",type:"button",text:"Undo","aria-label":"Undo: "+words+", "+shortDate(d.day),onclick:()=>undoDlg(d)})); return row;
  }
  function history(L,id){ return L.length?[sheet(L.slice(0,more).map(d=>entry(d,id))),L.length>more&&el("div",{class:"bar"},btnTo("Show more",()=>{ more+=40; render(); }))]:el("p",{class:"muted",text:"Nothing yet."}); }

  /* ---------- pages ---------- */
  const bar=(v,of)=>of>0?el("span",{class:"pbar","aria-hidden":"true"},el("i",{style:"width:"+Math.min(100,Math.max(0,Math.round(v/of*100)))+"%"})):null;
  function state(p,has,c){ /* the short line on each pot */
    if(p.sort==="card"){ const b=PotSums.base(all(),p.id), n=b?Math.max(0,b.due-b.paid):0; return b?[gbp(n)+" on the card, "+shortDate(b.asOf),n]:["Type the card’s balance on Monday",0]; }
    if(p.sort==="interest"){ const d=lastPaid(p.id); return [d?"Last paid in "+shortDate(d.day)+(d.day.slice(0,7)<today().slice(0,7)?". None yet this month":""):"Add it when the bank pays it",0]; }
    if(p.sort!=="plain"){ const o=PotSums.owed(p,all(),c); if(!o) return ["Say what’s owed",0]; return [o.n>has?gbp(o.n-has)+" short of what’s owed":o.n?"Covers what’s owed":"Nothing owed",o.n]; }
    return p.goal?[has>=p.goal?"Goal of "+gbp(p.goal)+" reached":"Goal "+gbp(p.goal)+(p.until?" by "+niceDate(p.until):""),p.goal]:["",0];
  }
  function front(){
    const L=pots(), B=PotSums.balances(all()), c=ctx(), sum=L.reduce((t,p)=>t+(B[p.id]||0),0), done=doneFor(c.mon), ins=logs().find(d=>!d.gone&&d.week), sug=weekly().reduce((t,p)=>t+PotSums.suggest(p,all(),c).n,0), ask=L.some(p=>PotSums.suggest(p,all(),c).ask);
    if(!L.length) return [el("p",{text:"Add a pot for each thing you put money by for, and what’s in it now."}),may()&&el("div",{class:"bar"},btnTo("Add a pot",()=>potDlg({}),true))];
    return [el("section",{class:"ptotal"},el("span",{text:"In the account"}),el("b",{class:"pnum",text:gbp(sum)}),el("span",{class:"small",text:"Across "+many(L.length,"pot")+(ins?". Last done for "+shortDate(ins.week):"")+"."})),
      !done&&early(c.mon)?el("div",{class:"pweek done"},el("span",{class:"grow"},el("b",{text:"Next one: "+shortDate(add(c.mon,7))}),el("span",{text:"Your balances already have this week’s Monday in them."}))):el("button",{class:"pweek"+(done?" done":""),type:"button",onclick:()=>open("week")},el("span",{class:"grow"},el("b",{text:done?"This Monday is done":"Do Monday’s pots"}),el("span",{text:done?gbp(total(done))+" went in. Tap to see it.":"HQ suggests "+gbp(sug)+" from last week"+(ask?", plus the credit card.":".")})),el("span",{class:"chev","aria-hidden":"true",text:"›"})),
      el("div",{class:"potgrid"},L.map((p,i)=>{ const has=B[p.id]||0, [t,of]=state(p,has,c); return el("button",{class:"ppot t"+(i%4+1),type:"button","data-pot":p.id,onclick:()=>{ more=20; open("p:"+p.id); }},el("b",{text:p.name}),el("span",{class:"pnum",text:gbp(has)}),bar(has,of),p.sort==="plain"&&p.goal>0&&el("span",{class:"pfar",text:far(has,p.goal)}),t&&el("span",{class:"small",text:t})); })),
      el("div",{class:"bar"},may()&&btnTo("Add a pot",()=>potDlg({})),btnTo("Check against the bank",bankDlg),btnTo("What went in and out",()=>{ more=20; open("log"); }))];
  }
  const tabs=w=>pots().length?el("div",{class:"ptabs",role:"group","aria-label":"Which page"},[["Overview","",!w],["Weekly sheet","week",w]].map(([t,k,on])=>el("button",{type:"button","aria-pressed":String(on),text:t,onclick:()=>{ if(!on) open(k); }}))):null;
  const full=v=>(v<0?"−":"")+"£"+(Math.abs(v)/100).toLocaleString("en-GB",{minimumFractionDigits:2,maximumFractionDigits:2}), box=v=>(v/100).toFixed(2);
  /* Which list a pot goes in on the sheet. HQ knows what’s owed on some. The rest go by their name */
  const bill=p=>owes(p)||/\b(tax|taxes|accountant|bills?|rent|rates|insurance|loan)\b/i.test(p.name);
  /* The weekly sheet: for each pot, what’s in it, what HQ suggests, what really went in, and the new amount.
     m: an earlier Monday to look back at, or nothing for this one */
  function week(m){
    const c=ctx(), cur=c.mon; if(!m||m>cur) m=cur; const done=doneFor(m), old=m!==cur, soon=!done&&!old&&early(cur), edit=!done&&!old&&!soon&&may(), P=c.pace; if(forMon!==cur){ draft={}; cards={}; forMon=cur; }
    if(old&&!done) return [el("p",{text:"Nothing was saved for "+shortDate(m)+"."}),el("div",{class:"bar"},btnTo("This week",()=>open("week")))];
    const saved=[...new Set(logs().filter(d=>!d.gone&&d.week).map(d=>d.week))].sort(), prev=saved.filter(w=>w<m).pop(), next=old?saved.find(w=>w>m&&w<cur)||cur:"", was=PotSums.balances(done?all().filter(d=>d.kind!=="log"||d.at<done.at):all()), item=id=>done&&(done.items||[]).find(i=>i.id===id);
    const had=done?"In it before":"In it now", L=done?all().filter(p=>p.kind==="pot"&&(item(p.id)||(p.at<=done.at&&(!p.off||was[p.id])))).sort((a,b)=>a.at-b.at):pots(), span=shortDate(add(cur,-7))+" to "+shortDate(add(cur,-1)), cell=(t,k,...x)=>el("div",{class:"potc "+k},el("span",{class:"pl",text:t}),x.flat());
    const R=L.map(p=>{
      const has=was[p.id]||0, it=item(p.id), mine=edit&&p.sort!=="interest", now=el("b"), pct=p.goal>0?el("span",{class:"small muted"}):null, line=p.goal>0?el("i"):null, why=p.goal>0?null:el("span",{class:"small muted"}), tag=est(), card=mine&&p.sort==="card"?amount(cards[p.id],"0.00"):null, n=mine?amount(draft[p.id],"0.00"):null, use=mine?el("button",{class:"puse",type:"button"}):null, none=el("span",{text:"–"}); let sg={n:0};
      const r={p,n,card,has,put:()=>n?pence(n.value)||0:it?it.n:0,blank:()=>!!n&&!n.value.trim(),sug:()=>sg.ask?undefined:sg.n};
      r.calc=()=>{ const v=card&&card.value.trim()?pence(card.value):null; if(!done&&!soon) sg=PotSums.suggest(p,all(),c,v); tag.hidden=done||!sg.est; if(why) why.textContent=p.sort==="interest"?"The bank pays this in, so Mondays leave it alone.":done||soon?"":sg.why; };
      r.draw=()=>{ const v=has+r.put(); now.textContent=full(v); if(pct){ pct.textContent=far(v,p.goal)+" to "+gbp(p.goal); line.style.width=Math.min(100,Math.max(0,v*100/p.goal))+"%"; }
        if(use){ const on=!r.blank()&&pence(n.value)===sg.n&&!sg.ask; use.hidden=!!sg.ask; none.hidden=!sg.ask; use.textContent=(on?"✓ ":"")+full(sg.n); use.setAttribute("aria-pressed",String(on)); use.setAttribute("aria-label","Use HQ’s "+full(sg.n)+" for "+p.name); } };
      r.take=()=>{ if(!sg.ask){ n.value=draft[p.id]=box(sg.n); } };
      if(n){ n.setAttribute("aria-label","You put in "+p.name); n.addEventListener("input",()=>{ draft[p.id]=n.value; r.draw(); sums(); }); n.addEventListener("focus",()=>n.select()); use.onclick=()=>{ r.take(); r.draw(); sums(); }; }
      if(card) card.addEventListener("input",()=>{ const same=!r.blank()&&!sg.ask&&pence(n.value)===sg.n; cards[p.id]=card.value; r.calc(); if(same) r.take(); r.draw(); sums(); });
      r.node=el("div",{class:"prow","data-pot":p.id},el("div",{class:"pwhat"},el("span",{class:"potwho"},el("b",{text:p.name}),tag),pct&&[el("span",{class:"pbar","aria-hidden":"true"},line),pct],why,card&&el("label",{class:"potcard small"},"On the card now",el("span",null,"£",card))),cell(had,"",full(has)),cell("HQ suggests","",mine?[use,none]:p.sort!=="interest"&&(done?it&&it.sug!==undefined:!soon&&!PotSums.suggest(p,all(),c).ask)?full(done?it.sug:PotSums.suggest(p,all(),c).n):"–"),cell("You put in","",n?el("span",{class:"pamt"},el("span",{"aria-hidden":"true",text:"£"}),n):done&&p.sort!=="interest"?el("b",{text:full(it?it.n:0)}):"–"),cell("New amount","",now));
      r.calc(); return r; });
    const sNow=el("b",{class:"pnum"}), sPut=el("b",{class:"pnum"}), sNew=el("b",{class:"pnum potbig"}), left=el("p",{"aria-live":"polite"}), sum=f=>R.reduce((t,r)=>t+f(r),0);
    function sums(){ const a=sum(r=>r.has), b=sum(r=>r.put()), k=R.filter(r=>r.blank()).length; sNow.textContent=full(a); sPut.textContent=full(b); sNew.textContent=full(a+b); left.textContent=done?"Saved by "+done.by+".":soon?"Next one: "+shortDate(add(cur,7))+".":!edit?"":k?many(k,"pot")+" still to do.":"Every pot is done."; }
    async function put(){ const items=[]; for(const r of R){ if(!r.n) continue; const v=got(r.n,"the amount for "+r.p.name,true); if(v===undefined) return; const it={id:r.p.id,n:v}; if(r.sug()!==undefined) it.sug=r.sug(); if(r.card&&r.card.value.trim()){ const d=got(r.card,"what’s on the card",true); if(d===undefined) return; it.due=d; it.asOf=today(); } items.push(it); }
      if(!await log({what:"in",week:cur,items},"Saved")) return; draft={}; cards={}; if(dlgOpen()) closeDlg(); render(); window.scrollTo(0,0); }
    const dlgOpen=()=>document.querySelector("#dlg").open;
    async function ok(){ for(const r of R) if(r.n&&got(r.n,"the amount for "+r.p.name,true)===undefined) return; const E=R.filter(r=>r.blank()); if(E.length===R.filter(r=>r.n).length){ toast("Type an amount first."); return; } if(!E.length) return put();
      openDlg(many(E.length,"pot")+" still empty",el("p",{text:E.map(r=>r.p.name).join(", ")+". If you save now, nothing goes into "+(E.length===1?"it":"them")+" this week."}),[btnTo("Save anyway",put,true),cancelBtn()]); }
    const again=()=>undoDlg(Object.assign({},done),()=>{ draft={}; cards={}; (done.items||[]).forEach(i=>{ draft[i.id]=box(i.n); if(i.due!==undefined) cards[i.id]=box(i.due); }); });
    const list=(t,k,X)=>X.length?el("section",{class:"potlist "+k},el("h3",{text:t}),el("div",{class:"potsheet"},el("div",{class:"prow pothd","aria-hidden":"true"},["Pot",had,"HQ suggests","You put in","New amount"].map(x=>el("span",{text:x}))),X.map(r=>r.node))):null, pair=(t,b)=>el("div",null,el("span",{text:t}),b);
    R.forEach(r=>r.draw()); sums();
    return [el("div",{class:"pwk"},el("div",null,el("h3",{text:keyDate(m).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"})}),el("p",{class:"muted",text:old?"This is how it was saved.":soon?"Your balances already have this week’s Monday in them.":(!P.open?"You were closed last week, "+span+".":P.g?"Last week, "+span+", you took "+gbp(P.g)+".":"There are no sales in HQ for last week, "+span+".")+(edit?" Tap a suggestion to use it, or type your own amount.":"")})),el("div",{class:"bar"},prev&&btnTo(old?"‹ Week before":"‹ Last week",()=>open("w:"+prev)),next&&btnTo(next===cur?"This week ›":"Week after ›",()=>open(next===cur?"week":"w:"+next)))),
      !old&&!done&&!soon&&P.miss.length?el("p",{class:"banner"},"Sales are missing for "+P.miss.map(shortDate).join(", ")+", so the VAT may be too low. ",btnTo("Add sales",()=>go("biz","sales"))):null,
      el("div",{class:"pcon"},el("div",{class:"pcols"},el("div",{class:"plists"},list("Bills to cover","bills",R.filter(r=>bill(r.p))),list("Saving up","saving",R.filter(r=>!bill(r.p)))),
        el("section",{class:"pside","aria-label":"Totals"},pair(done?"In the account before":"In the account now",sNow),pair(done?"Went in":"Going in",sPut),pair("New total",sNew),left,edit&&btnTo("Save this week",ok),edit&&btnTo("Use all suggestions",()=>{ R.forEach(r=>{ if(r.blank()) r.take(); r.draw(); }); sums(); }),done&&!old&&may()&&btnTo("Undo and change it",again))))];
  }
  function pot(id){
    const p=pots().find(x=>x.id===id); if(!p) return [back(),el("p",{text:"That pot was removed."})]; const c=ctx(), has=PotSums.balances(all())[id]||0, o=owes(p)?PotSums.owed(p,all(),c):null, s=PotSums.suggest(p,all(),c), L=logs().filter(d=>(d.items||[]).some(i=>i.id===id&&(i.n||i.due!==undefined)));
    return [back(),el("section",{class:"ptotal"},el("span",{text:p.name}),el("b",{class:"pnum",text:gbp(has)}),p.goal>0&&[bar(has,p.goal),el("span",{class:"pfar",text:far(has,p.goal)})],p.goal>0&&el("span",{class:"small",text:"Goal "+gbp(p.goal)+(p.until?" by "+niceDate(p.until):"")+(has<p.goal?". "+gbp(p.goal-has)+" to go.":". Goal reached.")})),
      may()&&el("div",{class:"bar"},p.sort==="interest"?btnTo("Add interest",()=>paidDlg(p),true):btnTo("Put money in",()=>inDlg(p),true),has>0&&btnTo("Take money out",()=>outDlg(p)),has>0&&pots().length>1&&btnTo("Move to another pot",()=>moveDlg(p))),
      p.sort==="interest"&&el("p",{class:"muted",text:"The bank pays this in, so it isn’t part of your Mondays. Type it in when it arrives."}),
      owes(p)&&[el("h3",{text:"What’s owed"}),o?[sheet(o.parts.map(([t,v,e])=>{ const r=line(t,"",gbp(v)); if(e) r.querySelector(".label").after(" ",est()); return r; }).concat(line("Owed up to "+shortDate(add(c.mon,-1)),o.n>has?gbp(o.n-has)+" more needed":"The pot covers it",gbp(o.n)))),o.miss>0&&el("p",{class:"small muted",text:"Sales are missing for "+many(o.miss,"day")+", so this may be too low."})]:el("p",{class:"muted",text:"Say what you owe today, and HQ keeps count from there."}),may()&&el("div",{class:"bar"},btnTo(o?"Change what’s owed":"Say what’s owed",()=>dueDlg(p),!o))],
      p.sort==="plain"&&!doneFor(c.mon)&&!early(c.mon)&&el("p",{class:"muted",text:"For this Monday HQ suggests "+gbp(s.n)+". "+s.why}),
      el("h3",{text:"In and out"}),history(L,id),may()&&el("div",{class:"bar"},btnTo("Change this pot",()=>potDlg(p)),btnTo("The amount is wrong",()=>fixDlg(p,has)))];
  }
  function view(){
    const at=S.cat||"", top=el("div",{class:"head"},el("h2",{text:"Money pots"})), say=el("p",{class:"muted",text:"One bank account, shared out. HQ keeps count but never moves any money. Only directors see it."}), wrap=(...k)=>el("div",{class:"pots"},k.flat(9));
    if(!figs()) return wrap(top,say,hiddenNote("The pots are hidden.")); if(S.hrDown) return wrap(top,say,down());
    return at==="week"||at.slice(0,2)==="w:"?wrap(top,tabs(true),week(at.slice(2))):at==="log"?wrap(back(),el("h2",{text:"What went in and out"}),history(logs())):at.slice(0,2)==="p:"?wrap(pot(at.slice(2))):wrap(top,tabs(false),say,front());
  }
  const forget=()=>{ draft={}; cards={}; forMon=""; };
  return {view,forget};
})();
if(typeof module!=="undefined") module.exports=PotSums;
