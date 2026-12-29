"use strict";
/* ---- Costs and break-even: what the café pays out, and what it has to take to cover it ----
   Directors only. The sums are in CostSums so they can be tested without a screen. Every sum is before VAT.
   "Takings" always means what the till shows, VAT and all. */
const CostSums=(()=>{
  const TIMES={week:52,"4week":13,month:12,quarter:4,year:1};
  const known=r=>r.state!=="missing"&&r.state!=="none"&&r.amount>0, share=r=>r.every==="sales";
  const yearly=r=>known(r)&&!share(r)?r.amount/(1+(r.vat||0)/100)*TIMES[r.every]:0;
  /* rows: the list of costs. days: open days a year. vatOf: how much of every £100 taken is VAT. A break-even is null, never a guess, until there are figures for food, staff and running costs, and for food and staff that has to be the big one: National Insurance on its own isn't the wage bill. */
  function work(rows,days,vatOf){
    const sum=(g,f)=>rows.filter(r=>r.group===g).reduce((t,r)=>t+f(r),0), pc=r=>known(r)&&share(r)?r.amount/100:0, year={}, part={};
    ["food","staff","run","draw"].forEach(g=>{ year[g]=sum(g,yearly); part[g]=sum(g,pc); });
    const has=(g,big)=>rows.some(r=>r.group===g&&known(r)&&(r.big||!big)), lacks=["food","staff","run"].filter(g=>!has(g,g!=="run")||g!=="run"&&rows.some(r=>r.group===g&&r.big&&!known(r))), missing=rows.filter(r=>r.state==="missing"), bigGaps=missing.filter(r=>r.big&&r.group!=="draw");
    const moves=part.food+part.staff+part.run, stays=year.food+year.staff+year.run, keep=1-moves;
    const takings=need=>{ const net=need/keep, g=vatOf==null?null:net/(1-vatOf/100), per=n=>({net:net/n,gross:g===null?null:g/n}); return {year:per(1),month:per(12),week:per(52),day:days?per(days):null}; };
    const ready=!lacks.length&&keep>0;
    return {year,part,moves,stays,lacks,missing,bigGaps,gaps:missing.filter(r=>r.group!=="draw"),drawGaps:missing.filter(r=>r.group==="draw"),even:ready?takings(stays):null,plus:ready&&has("draw")&&keep-part.draw>0?(()=>{ const net=(stays+year.draw)/(keep-part.draw), k=net*keep; return takings(k); })():null,estimates:rows.filter(r=>r.state==="estimate").length};
  }
  /* What's left from some days' sales, before VAT: less the costs that move with sales, less those days' share of the costs that don't. */
  function left(w,net,n,days){ const g=k=>w.part[k]*net+w.year[k]/days*n, o={food:g("food"),staff:g("staff"),run:g("run"),draw:g("draw")}; o.left=net-o.food-o.staff-o.run; return o; }
  /* What a week's planned pay really costs. gov.uk and Pensions Regulator rates for 2026/27. */
  const PAY={year:"2026/27",till:"2027-04-05",ni:.15,niFrom:96,pen:.03,penFrom:120,penTo:967,penAt:192,hol:.1207};
  function payWeek(pays){ const o={pay:0,hol:0,ni:0,pen:0}; pays.forEach(p=>{ const h=p*PAY.hol, all=p+h; o.pay+=p; o.hol+=h; o.ni+=Math.max(0,all-PAY.niFrom)*PAY.ni; if(all>=PAY.penAt) o.pen+=(Math.min(all,PAY.penTo)-PAY.penFrom)*PAY.pen; }); o.all=o.pay+o.hol+o.ni+o.pen; return o; }
  /* A cost as a share of a year's sales before VAT, and as pounds a year. Null when the year's sales aren't known. */
  function shareOf(r,sales){ const s=sales>0?sales:null, p=!known(r)?null:share(r)?r.amount/100:s?yearly(r)/s:null; return {part:p,year:!known(r)?null:share(r)?(s?r.amount/100*s:null):yearly(r)}; }
  /* Labour with and without the owners' own salaries. The Staff group in the books holds everyone's National Insurance and pension, the owners' too, so "on" ({ni,pen}, theirs for a year) comes out of those two lines, never more than they hold, to leave "without". The salaries are the lines about salary under what the owners take, so dividends and tax never count as labour. Null, never a guess, while the wage bill or the salaries are missing. */
  const isPay=r=>r.group==="draw"&&/salar/i.test(r.name);
  function labour(rows,sales,on){
    const yr=r=>shareOf(r,sales).year, sum=L=>L.some(r=>known(r)&&yr(r)===null)?null:L.reduce((t,r)=>t+(yr(r)||0),0), staff=rows.filter(r=>r.group==="staff"), own=rows.filter(isPay), big=staff.filter(r=>r.big);
    const all=big.length&&big.every(known)?sum(staff):null, line=re=>sum(staff.filter(r=>re.test(r.name)&&known(r)))||0, off=all!==null&&on?Math.min(on.ni,line(/national insurance/i))+Math.min(on.pen,line(/pension/i)):0, took=off>0, without=all===null?null:all-off, mine=own.length&&!own.some(r=>r.state==="missing")?sum(own):null, both=all===null||mine===null?null:all+mine, pc=v=>v===null||!(sales>0)?null:v/sales;
    return {without,took,lines:own.length,own:mine,both,part:pc(without),partBoth:pc(both),estimate:staff.concat(own).some(r=>r.state!=="actual"&&r.state!=="none"),gap:staff.some(r=>r.state==="missing")};
  }
  return {TIMES,shareOf,labour,PAY,known,share,yearly,work,left,payWeek};
})();
if(typeof module!=="undefined") module.exports=CostSums;

const Costs=(()=>{
  const GROUPS=[["food","Food and drink"],["staff","Staff"],["run","Running costs"],["draw","What you take out, and tax"]], EVERY=[["week","A week"],["4week","Every 4 weeks"],["month","A month"],["quarter","Every 3 months"],["year","A year"],["sales","% of sales before VAT"]], AFTER={week:"a week","4week":"every 4 weeks",month:"a month",quarter:"every 3 months",year:"a year"};
  const STATES={actual:["ok","Actual"],estimate:["warn","Estimate"],missing:["fail","Missing"],none:["plain","None"]}, MIN_DAYS=20;
  const gbp=v=>(v<0?"−£":"£")+Math.abs(Math.round(v)).toLocaleString("en-GB"), looking=()=>typeof Look!=="undefined"&&Look.on(), chipRow=(label,L,now,fn)=>el("div",{class:"chips",role:"group","aria-label":label},L.map(([k,t])=>el("button",{class:"chip",type:"button","aria-pressed":String(k===now),text:t,onclick:()=>fn(k)})));
  let per="last", what="";
  const rows=()=>Object.keys(S.costs||{}).filter(id=>id!=="facts").map(id=>Object.assign({id},S.costs[id])), facts=()=>((S.costs||{}).facts||{}).facts||{};
  /* How much of the takings is VAT: from HQ's own sales once there are enough days, and from the saved figure until then. */
  function vatShare(){ let g=0,n=0,d=0; for(const k in S.sales){ const s=S.sales[k]; if(s.gross>0&&s.net>0&&k<=today()){ g+=s.gross; n+=s.net; d++; } } return d>=MIN_DAYS?{of:(g-n)/g*100,from:"the VAT, from your sales in HQ. The days, from "+(facts().from||"nowhere saved")}:facts().vatOf!=null?{of:facts().vatOf,from:facts().from||""}:{of:null,from:""}; }
  const sums=()=>CostSums.work(rows(),facts().days,vatShare().of);
  /* one decimal place, and never "0%" for something that is paid */
  const ofSales=p=>p>0&&p<.0005?"under 0.1%":(Math.round(p*1000)/10).toFixed(1)+"%";
  const down=()=>S.hrDown?el("p",{class:"banner",text:"The costs can’t be reached just now. "+S.hrDown}):null;
  const LACK={food:"food costs",staff:"staff costs",run:"running costs"}, list=L=>L.length<2?L.join(""):L.slice(0,-1).join(", ")+" and "+L[L.length-1];
  /* Until every big cost is in, the real figure can only be higher, and the page says so. */
  const least=w=>w.bigGaps.length?"At least ":"About ", stateTag=w=>w.bigGaps.length?el("span",{class:"tag fail",text:"Not complete"}):w.estimates||w.missing.length?el("span",{class:"tag warn",text:"Estimate"}):el("span",{class:"tag ok",text:"From actual bills"});
  const amount=x=>x?gbp(x.gross===null?x.net:x.gross):"–";
  function tiles(w,b){ return el("div",{class:"tiles evens"},[["day","Each open day"],["week","Each week"],["month","Each month"]].map(([k,t])=>el("div",{class:"tile"},el("span",{class:"small muted",text:t}),el("span",{class:"tv"+(b[k]?"":" none"),text:b[k]?amount(b[k]):"Add your open days"}),b[k]&&b[k].gross!==null?el("span",{class:"small muted",text:gbp(b[k].net)+" before VAT"}):null))); }

  function evenCard(w){
    const v=vatShare(), can=!!w.even, big=w.bigGaps.map(r=>r.name);
    return el("section",{class:"card costs"},el("div",{class:"cardh"},el("h3",{text:"To break even"}),can&&stateTag(w)),el("div",{class:"in"},
      !can&&el("p",{text:w.lacks.length?"HQ can’t work this out until there’s a figure for "+list(w.lacks.map(g=>LACK[g]))+(rows().some(r=>w.lacks.includes(r.group)&&r.group!=="run"&&CostSums.known(r)&&!r.big)?". The main food and wages lines need the “big one” tick.":"."):"The costs that go up with sales come to 100% or more, so nothing would ever be left. Check those lines below."}),
      can&&[big.length>0&&el("p",{class:"banner",text:"Not finished: "+list(big)+(big.length>1?" are":" is")+" missing, so the real figure is higher than this."}),
        el("p",null,el("b",{text:least(w)+amount(w.even.week)+" a week"}),(w.even.week.gross===null?" before VAT":" through the till, VAT included")+". That covers food, staff and running costs, with nothing left over."),tiles(w,w.even),
        (()=>{ const o=w.missing.filter(r=>!r.big&&r.group!=="draw"); return o.length>0&&el("p",{class:"small muted",text:"Also missing: "+list(o.map(r=>r.name))+"."}); })(),
        w.plus&&[el("h4",{text:"To cover what you take out as well"+(w.drawGaps.length?", at least":"")}),tiles(w,w.plus)],w.drawGaps.length>0&&el("p",{class:"small muted",text:"Missing from what you take out: "+list(w.drawGaps.map(r=>r.name))+"."})],
      v.of===null&&el("p",{class:"small muted",text:"Shown before VAT, because HQ doesn’t know yet how much of your takings is VAT."})));
  }
  /* ---- rough profit ---- */
  const bill=(label,v,cls)=>el("tr",{class:cls||null},el("td",{text:label}),el("td",{class:"num",text:v}));
  function leftTable(w,net,n,first){ const x=CostSums.left(w,net,n,facts().days), gone=w.gaps;
    return [el("table",{class:"figs"},bill(first,gbp(net)),bill("Food and drink","−"+gbp(x.food)),bill("Staff","−"+gbp(x.staff)),bill("Running costs","−"+gbp(x.run)),bill(x.left<0?"Rough loss":"Rough profit",gbp(x.left),"sum")),
      el("p",{class:"small muted",text:(gone.length?"The real figure is lower, because "+list(gone.map(r=>r.name))+(gone.length>1?" are":" is")+" missing. ":"")+(x.draw>0?"This is before what you take out and tax, about "+gbp(x.draw)+" for the same time.":"This is before what you take out and tax.")})]; }
  /* every date counts here, not only the days the kitchen wrote something down */
  function gapDays(a,b){ let n=0; for(let k=a>salesFrom()?a:salesFrom();k<=b&&k<today();k=addDays(k,1)) if(openOn(k)&&!S.sales[k]) n++; return n; }
  function profitCard(w){
    const chips=chipRow("Which days",[["last","Last week"],["week","This week"],["month","This month"],["year","This year"]],per,k=>{ per=k; render(); }), P=periodOf(per), a=salesIn(P.from,P.to), shut=P.from<=P.to?gapDays(P.from,P.to):0;
    const body=!a.n?el("p",{text:P.to<salesFrom()?SALES_NOTE+" Rough profit shows here once the first day is in.":"No sales added for these days yet."}):!w.even||!facts().days?el("p",{text:"This shows once break-even can be worked out."}):[leftTable(w,a.net,a.n,"Sales before VAT, "+a.n+" day"+(a.n>1?"s":"")),shut>0&&el("p",{class:"small muted",text:shut+" open day"+(shut>1?"s have":" has")+" no sales added, so "+(shut>1?"they’re":"it’s")+" left out."})];
    return el("section",{class:"card costs"},el("div",{class:"cardh"},el("h3",{text:"Rough profit"}),a.n>0&&w.even&&stateTag(w)),el("div",{class:"in"},chips,body));
  }
  function tryCard(w){
    if(!w.even||w.even.week.gross===null) return null; const v=vatShare().of, box=el("input",{type:"text",inputmode:"decimal",maxlength:"9",value:what,placeholder:"For example 10000"}), out=el("div",{"aria-live":"polite"});
    const draw=()=>{ what=box.value; const t=Number(what.replace(/[£,\s]/g,"")); if(!what.trim()){ out.replaceChildren(); return; } if(!(t>0)||t>1e6){ out.replaceChildren(el("p",{text:"Type a number, like 10000."})); return; } out.replaceChildren(...leftTable(w,t*(1-v/100),facts().days/52,"Sales before VAT")); };
    box.addEventListener("input",draw); if(facts().days) draw(); else return null;
    return el("section",{class:"card costs"},el("div",{class:"cardh"},el("h3",{text:"Try a number"})),el("div",{class:"in"},field("If you take this much in a week, VAT included, £",box),out));
  }
  /* ---- staff ---- */
  function rotaPay(){
    const wk=dayKey(mondayOf(new Date())), sh=(S.rota[wk]||{}).shifts||{}, pays=[]; let hours=0, none=0;
    S.team.forEach(m=>{ const my=sh[m.id]||{}; let h=0; for(let i=0;i<7;i++) if(!onLeave(m.id,addDays(wk,i))) h+=shiftHours(my[i]); if(!h) return; hours+=h; const r=(S.staff[m.id]||{}).rate||0; if(r>0) pays.push(h*r); else none++; });
    return {hours,none,pays,x:CostSums.payWeek(pays)};
  }
  function rotaLine(w){ return el("div",null,weekLine(w),planLine(w)); }
  /* what the last finished week really cost, from the hours a director brought in */
  function weekLine(w){ const L=Hours.last(), own=L&&L.own>0, plan=own?(CostSums.labour(rows(),facts().sales).both||0)/52:w.year.staff/52; return L?el("p",null,"The week "+shortDate(L.from)+" to "+shortDate(L.to)+" cost ",el("b",{text:"about "+gbp(L.all)}),", for "+r2(L.h)+" hours worked"+(plan>0?(own?", your own pay included. The staff costs above and your salaries come to ":". The staff costs above come to ")+gbp(plan)+" a week.":own?", your own pay included.":".")):null; }
  function planLine(w){
    const R=rotaPay(), P=CostSums.PAY; if(!R.hours) return el("p",{class:"small muted",text:"There’s no rota in HQ for this week, so it can’t be checked against the staff costs."});
    if(!R.pays.length) return el("p",{class:"small muted",text:"This week’s rota is "+r2(R.hours)+" hours. HQ can’t cost it, because nobody on it has a pay rate."});
    if(R.pays.length<2) return el("p",{class:"small muted",text:"This week’s rota is "+r2(R.hours)+" hours. Only one person on it has a pay rate, so HQ won’t cost it: that would show what they earn."});
    const plan=w.year.staff/52; return el("div",null,el("p",null,"This week’s rota: ",el("b",{text:"about "+gbp(R.x.all)}),", for "+r2(R.hours)+" hours"+(plan>0?". The staff costs above come to "+gbp(plan)+" a week.":".")),R.none>0&&el("p",{class:"banner",text:R.none+(R.none>1?" people on it have":" person on it has")+" no pay rate, so this is too low."}),
      el("details",{class:"more","data-k":"cost-rota"},el("summary",{text:"What’s in that"}),el("table",{class:"figs"},bill("Pay for the hours",gbp(R.x.pay)),bill("Holiday pay building up, 12.07%",gbp(R.x.hol)),bill("Employer’s National Insurance, 15%",gbp(R.x.ni)),bill("Employer’s pension, 3%",gbp(R.x.pen))),
        el("p",{class:"small muted",text:"An estimate, using "+P.year+" rates"+(today()>P.till?". Those have run out, so they need checking":"")+". Under-21s, anyone not in the pension and the National Insurance allowance would make it lower."})));
  }
  /* ---- the list ---- */
  function edit(r){
    if(looking()) return; r=r||{group:"run",state:"actual",every:"month",vat:20}; const pick=(L,v)=>el("select",null,L.map(([k,t])=>el("option",{value:String(k),text:t,selected:k===v})));
    const name=el("input",{type:"text",maxlength:"80",value:r.name||""}), group=pick(GROUPS,r.group), state=pick([["actual","Actual, from a bill or statement"],["estimate","Estimate"],["missing","Missing, I don’t know yet"],["none","None, we don’t have this cost"]],r.state), amt=el("input",{type:"text",inputmode:"decimal",maxlength:"12",value:r.amount?String(r.amount):""}), every=pick(EVERY,r.every), vat=pick([[20,"Yes, 20%"],[5,"Yes, 5%"],[0,"No VAT in it"]],r.vat||0), from=el("input",{type:"text",maxlength:"200",value:r.from||"",placeholder:"For example: December bill"}), asOf=el("input",{type:"date",max:today(),value:r.asOf||""}), big=el("input",{type:"checkbox",checked:!!r.big}), note=el("input",{type:"text",maxlength:"300",value:r.note||""});
    const known=el("div",{class:"stack"},el("div",{class:"two"},field("Amount",amt),field("How often",every)),field("Is there VAT in that amount?",vat),field("Where the figure came from",from),field("Date of the bill (optional)",asOf)), sync=()=>{ const no=state.value==="none"; known.hidden=state.value==="missing"; [amt,vat,asOf].forEach(n=>{ n.parentElement.hidden=no; }); every.parentElement.hidden=no; if(no) return; vat.parentElement.hidden=every.value==="sales"; }; state.addEventListener("change",sync); every.addEventListener("change",sync); sync();
    openDlg(r.id?"Edit "+r.name:"Add a cost",[el("div",{class:"stack costbox"},field("What it is",name),field("Kind of cost",group),field("How sure is it?",state),known,el("label",{class:"tickline"},big,"It’s a big one, so don’t call break-even finished without it"),field("Note (optional)",note),group.value==="staff"||r.group==="staff"?el("p",{class:"small muted",text:"Put totals here, never what one person earns."}):null)],
      [el("button",{class:"btn",type:"button",text:"Save",onclick:async()=>{ const m=["missing","none"].includes(state.value), n=Number(amt.value.replace(/[£,%\s]/g,"")); if(!name.value.trim()){ toast("Give it a name."); return; } if(!m&&!(n>0)){ toast("Type the amount, or choose Missing."); return; } if(state.value!=="missing"&&!from.value.trim()){ toast("Say where the figure came from."); return; }
        if(await save([{op:"costSave",id:r.id||"",v:r.v||0,data:{name:name.value,group:group.value,state:state.value,every:every.value,vat:Number(vat.value),big:big.checked,note:note.value,from:from.value,asOf:m?"":asOf.value,...(m?{}:{amount:n})}}])){ closeDlg(); toast("Saved"); } }}),
       r.id&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove “"+r.name+"”?",r.big?"It’s one of the big ones, so break-even would come out lower than it really is. If you don’t know the figure, change it to Missing instead.":"It stops counting straight away.","Remove",async()=>{ if(await save([{op:"costDel",id:r.id,v:r.v}])) toast("Removed"); })}),cancelBtn()]);
  }
  function editFacts(){
    if(looking()) return; const f=facts(), days=el("input",{type:"text",inputmode:"numeric",maxlength:"3",value:f.days?String(f.days):""}), vat=el("input",{type:"text",inputmode:"decimal",maxlength:"6",value:f.vatOf!=null?String(f.vatOf):""}), sales=el("input",{type:"text",inputmode:"decimal",maxlength:"14",value:f.sales?String(f.sales):""}), from=el("input",{type:"text",maxlength:"200",value:f.from||""});
    openDlg("Edit yearly figures",[el("div",{class:"stack costbox"},field("Days you open in a year",days),field("Out of every £100 you take, how much is VAT? £",vat),el("p",{class:"small muted",text:"HQ works the VAT out from its own sales once it has "+MIN_DAYS+" days of them."}),field("Sales in a year, before VAT, £ (optional)",sales),field("Where the figures came from",from))],[el("button",{class:"btn",type:"button",text:"Save",onclick:async()=>{ const d=Number(days.value), v=vat.value.trim()===""?NaN:Number(vat.value); if(!(d>0)||!(v>=0)){ toast("Type the open days and the VAT."); return; } const y=sales.value.trim()===""?null:Number(sales.value.replace(/[£,\s]/g,"")); if(y!==null&&!(y>0)){ toast("Type a year’s sales as a number, or leave it empty."); return; } if(await save([{op:"costFacts",v:((S.costs||{}).facts||{}).v||0,data:{days:d,vatOf:v,sales:y,from:from.value}}])){ closeDlg(); toast("Saved"); } }}),cancelBtn()]);
  }
  function row(r){
    const t=STATES[r.state]||STATES.missing, z=CostSums.shareOf(r,facts().sales), money2=v=>pounds(v).replace(".00",""), said=!CostSums.known(r)?"":CostSums.share(r)?r.amount+"% of sales":r.every==="month"&&!r.vat?"":money2(r.amount)+" "+AFTER[r.every]+(r.vat?" with VAT":""), src=[said,r.from,r.asOf&&niceDate(r.asOf)].filter(Boolean).join(" · ");
    const kids=[el("span",{class:"grow"},el("span",{text:r.name}),src&&el("div",{class:"small muted",text:src}),r.note&&el("div",{class:"small muted",text:r.note})),el("span",{class:"tag "+t[0],text:t[1]}),el("span",{class:"num"},r.state==="none"?"£0":!CostSums.known(r)?"–":z.year===null?ofSales(z.part):gbp(z.year/12),z.year!==null&&z.part!==null&&el("span",{class:"small muted share",text:ofSales(z.part)}))];
    return looking()?el("div",{class:"row"},kids):el("button",{class:"row",type:"button",onclick:()=>edit(r)},kids);
  }
  function groupCard(g,name,all,w){
    const L=all.filter(r=>r.group===g).sort((a,b)=>(b.state==="missing")-(a.state==="missing")||(facts().sales>0?0:CostSums.share(b)-CostSums.share(a))||(CostSums.shareOf(b,facts().sales).year||0)-(CostSums.shareOf(a,facts().sales).year||0)||a.name.localeCompare(b.name)), n=facts().sales, any=w.part[g]>0||w.year[g]>0, tot=!any?"":n>0?gbp((w.year[g]+w.part[g]*n)/12)+" a month · "+ofSales(w.part[g]+w.year[g]/n)+" of sales":[w.part[g]>0&&r2(w.part[g]*100)+"% of sales",w.year[g]>0&&gbp(w.year[g]/12)+" a month"].filter(Boolean).join(" + ");
    return el("section",{class:"card costs"},el("div",{class:"cardh"},el("h3",{text:name}),tot&&el("span",{class:"num muted",text:tot})),L.length?L.map(row):emptyRow("Nothing added yet."),g==="staff"?el("div",{class:"in"},rotaLine(w)):g==="food"?foodLine():null);
  }
  /* ---- what sold ---- */
  function sold(){ const M=new Map(); let days=0; for(let i=0;i<28;i++){ const s=S.sales[dayKey(daysAgo(i))]; if(!s||!(s.items||[]).length) continue; days++; s.items.forEach(x=>{ const o=M.get(x.n)||{n:x.n,q:0,t:0}; o.q+=x.q||0; o.t+=x.t||0; M.set(x.n,o); }); } const L=[...M.values()]; L.forEach(o=>{ const r=matchRec(o.n); if(r&&exVat(r)>0&&!gapIn(recipeCalc(r))){ o.cost=costW(r)*o.q; o.net=exVat(r)*o.q; } }); return {days,L,all:L.reduce((t,o)=>t+o.t,0)}; }
  function foodLine(){ const s=sold(), C=s.L.filter(o=>o.net>0), net=C.reduce((t,o)=>t+o.net,0), known=C.reduce((t,o)=>t+o.t,0); if(!net) return el("div",{class:"in"},el("p",{class:"small muted",text:"Once sales are in, HQ checks this against what your recipes cost."}));
    return el("div",{class:"in"},el("p",null,"From your recipes: ",el("b",{text:pct(C.reduce((t,o)=>t+o.cost,0)/net)}),", over the last 4 weeks. That covers "+pct(known/s.all)+" of what sold. The rest has no finished recipe.")); }
  function soldCard(){
    const s=sold(), top=s.L.filter(o=>o.t>0).sort((a,b)=>b.t-a.t).slice(0,10);
    return el("section",{class:"card costs"},el("div",{class:"cardh"},el("h3",{text:"What sells"}),s.days>0&&el("span",{class:"small muted",text:"Last 4 weeks, "+s.days+" day"+(s.days>1?"s":"")+" of sales"})),top.length?top.map(o=>el("div",{class:"row"},el("span",{class:"grow"},el("span",{text:o.n}),el("div",{class:"small muted",text:r2(o.q).toLocaleString("en-GB")+" sold · "+pct(o.t/s.all)+" of takings"+(o.net>0?" · "+pct(1-o.cost/o.net)+" left after food":"")})),el("span",{class:"num",text:gbp(o.t)}))):el("div",{class:"in"},el("p",{text:today()<salesFrom()?SALES_NOTE+" Your best sellers show here after that.":"No item sales added in the last 4 weeks."})));
  }
  const how=w=>el("details",{class:"more costs","data-k":"cost-how"},el("summary",{text:"How this is worked out"}),el("div",null,
    el("p",{text:"Food and card fees go up and down with sales, so they count as a share of every pound: "+r2(w.moves*100)+"% before VAT. Everything else is the same whether you’re busy or quiet: "+gbp(w.stays)+" a year. Break-even is the second figure divided by what’s left of each pound after the first."}),
    el("p",{text:"Costs you claim VAT back on are counted without it. A year is "+(facts().days||"an unknown number of")+" open days"+(vatShare().of!=null?", and "+pounds(vatShare().of)+" of every £100 you take is VAT":"")+(facts().from?". Those come from: "+facts().from:"")+"."}),el("p",{text:"The week is a year divided by 52. You don’t open the same number of days every week, so the daily figure times your days won’t match it exactly."}),el("p",{text:"Not counted: wear on equipment, money owed, and paying back what you’ve borrowed, unless it’s on the list."})));

  function view(){
    const head=el("div",{class:"head"},el("h2",{text:"Costs and profit"}),el("div",{class:"bar"},!looking()&&btnTo("Add a cost",()=>edit(),true),!looking()&&btnTo("Edit yearly figures",editFacts))), guide=el("p",{class:"muted",text:"A rough guide to help you plan. It isn’t your accounts. Only directors see it."});
    if(!figs()) return [head,guide,hiddenNote("Costs and sales are hidden.")]; if(S.hrDown) return [head,guide,down()];
    const all=rows(), w=sums(); return [head,guide,evenCard(w),profitCard(w),tryCard(w),el("h2",{text:"What you pay out"}),el("p",{class:"muted costs",text:"The amounts on the right are for a month, before VAT."+(facts().sales>0?" The percentages are each cost’s share of a year’s sales before VAT, "+gbp(facts().sales)+(facts().salesFrom?" ("+facts().salesFrom+")":"")+".":looking()?"":" To see each one as a share of sales, add a year’s sales under “Edit yearly figures”.")}),GROUPS.map(([g,n])=>groupCard(g,n,all,w)),soldCard(),how(w)];
  }
  /* The short version on the Overview page */
  function card(){ if(S.hrDown||!rows().length) return null; const w=sums(); return el("section",{class:"card costs"},el("div",{class:"cardh"},el("h3",{text:"To break even"}),w.even&&stateTag(w)),el("div",{class:"in"},w.even?el("p",null,el("b",{text:least(w)+amount(w.even.week)+" a week"}),w.even.day?" or "+amount(w.even.day)+" each open day":"",w.even.week.gross===null?", before VAT.":", VAT included."):el("p",{text:"Not known yet: some big costs are missing."}),el("div",{class:"bar"},btnTo("Costs and profit",()=>go("biz","costs"))))); }
  /* The owners' own National Insurance and pension for a year, both together, from the week's pay a director typed on Weekly hours. Null until it's typed */
  const onCosts=()=>{ const m=typeof Hours!=="undefined"&&Hours.mine?Hours.mine():null; return m&&m.ni>=0&&m.pen>=0?{ni:m.ni*52,pen:m.pen*52}:null; };
  /* Labour on the Overview page: with the owners' salaries, and without */
  function labourCard(){
    if(S.hrDown||!rows().length) return null; const x=CostSums.labour(rows(),facts().sales,onCosts()), L=typeof Hours!=="undefined"?Hours.last():null, tile=(t,v,p,after)=>el("div",{class:"tile"},el("span",{class:"small muted",text:t}),el("span",{class:"tv"+(v===null?" none":""),text:v===null?"Not known yet":p===null?gbp(v):ofSales(p)}),v!==null&&el("span",{class:"small muted",text:p===null?after:gbp(v)+" "+after}));
    const pair=(a,pa,b,pb,after)=>el("div",{class:"tiles duo"},tile("With your pay",b,pb,after),tile("Without your pay",a,pa,after)), m=v=>v===null?null:v/12;
    let wk=null; if(L&&L.own>0&&L.all>L.own){ const a=salesIn(L.from,L.to), miss=daysBetween0(L.from,L.to), p=v=>a.net>0&&!miss?v/a.net:null; wk=[el("h4",{text:"Last week brought in, "+shortDate(L.from)+" to "+shortDate(L.to)}),pair(L.all-L.own,p(L.all-L.own),L.all,p(L.all),"for the week"),p(1)===null&&el("p",{class:"small muted",text:"No percentage, because "+(a.n&&miss?"sales are missing for "+miss+" open day"+(miss>1?"s":""):"HQ has no sales for that week")+"."})]; }
    return el("section",{class:"card costs labour"},el("div",{class:"cardh"},el("h3",{text:"Labour cost"}),x.without!==null&&(x.gap?el("span",{class:"tag fail",text:"Not complete"}):(x.estimate||x.took)&&el("span",{class:"tag warn",text:"Estimate"}))),el("div",{class:"in"},
      el("p",{class:"muted",text:x.part!==null?"Share of a year’s sales before VAT"+(facts().salesFrom?" ("+facts().salesFrom+")":"")+".":x.without===null?"The year’s wages aren’t filled in on Costs and profit yet.":"There’s no year’s sales on Costs and profit yet, so this can’t be a share of sales."}),pair(m(x.without),x.part,m(x.both),x.partBoth,"a month"),
      x.own===null&&el("p",{class:"small muted",text:x.lines?"Your salaries aren’t filled in on Costs and profit yet.":looking()?"Your salaries aren’t on Costs and profit yet.":"To see it with your pay, add a line with “salaries” in its name under what you take out, on Costs and profit."}),
      wk,x.without!==null&&el("p",{class:"small muted",text:x.took?"“Without” leaves out your salaries, and your own National Insurance and pension at this year’s weekly amounts. The Staff total on Costs and profit still has those last two in it.":"“Without” leaves out your salaries, but still has your own National Insurance and pension in it."+(typeof Hours!=="undefined"&&Hours.mine&&!looking()?" Put a Sage report in on Weekly hours and pay, or type your pay and pension there, to take them out.":"")}),
      el("p",{class:"small muted",text:"Labour is wages, National Insurance, pension and training. Dividends aren’t in either figure."})));
  }
  /* open days with no sales, before HQ's own start date too */
  const daysBetween0=(a,b)=>{ let n=0; for(let k=a;k<=b;k=addDays(k,1)) if(openOn(k)&&!S.sales[k]) n++; return n; };
  /* A cost box left open must not stop HQ locking itself */
  const leave=()=>{ if(!$("dlg").open||!$("dlg").querySelector(".costbox")) return false; closeDlg(); return true; };
  return {view,card,labourCard,edit,sums,leave,forget:()=>{ what=""; per="last"; }};
})();
