"use strict";
/* ---- The directors' home page: looking back a day at a time, and which dishes are doing well ---- */
const Day=(()=>{
  let day=null, whose=""; /* the day being looked at, or null for today, and who is looking */
  const FAR=395, n0=v=>Math.round(v).toLocaleString("en-GB"), many=(n,a,b)=>n0(n)+" "+(n===1?a:b);
  const on=()=>!!day&&day<today()&&!!S.me&&whose===S.me.id, reset=()=>{ day=null; };
  function top(){ if(S.group==="home"&&S.tab==="home") render(); else go("home","home"); window.scrollTo(0,0); }
  async function show(k){
    const first=dayKey(daysAgo(FAR)); if(k<first){ toast("That’s as far back as HQ goes here."); return; }
    if(k<dayKey(daysAgo(34))&&!Hub.covers(k)&&!await Hub.history(addDays(k,-31)>first?addDays(k,-31):first)) return; /* a month at a time */
    day=k>=today()?null:k; whose=S.me.id; top();
  }
  const bar=()=>Simple.dayBar(on()?day:today(),show,()=>{ reset(); top(); });

  /* ---------- one day that has gone ---------- */
  const line=(t,sub,v)=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:t}),sub&&el("div",{class:"small muted",text:sub})),v!=null&&el("span",{class:"num",text:v}));
  const card=(title,body,foot)=>el("section",{class:"card"},el("div",{class:"cardh"},el("h3",{text:title})),body,foot&&el("div",{class:"cardf"},foot));
  function money1(k){
    const s=S.sales[k], w=S.sales[addDays(k,-7)], c=S.cashups[k], dn=keyDate(k).toLocaleDateString("en-GB",{weekday:"long"}); if(!figs()) return card("Sales and cash up",el("div",{class:"in"},hiddenNote("Sales are hidden.")));
    const f=s&&s.gross!=null&&(!w||w.gross!=null)?"gross":"net", d=s&&w?(s[f]||0)-(w[f]||0):null, best=s?[...salesIn(k,k).items].sort((a,b)=>b[1].t-a[1].t).slice(0,3).map(([n,x])=>n+" ("+n0(x.q)+")").join(", "):"";
    const was=c&&c.counted!=null&&c.diff!=null?Math.abs(c.diff)<0.005?"Exactly right":pounds(Math.abs(c.diff))+(c.diff>0?" over":" short"):"";
    return card("Sales and cash up",[
      s?line(f==="gross"?"Sales with VAT":"Sales before VAT",d===null?"Nothing to compare with the "+dn+" before":Math.abs(d)<0.5?"The same as the "+dn+" before":whole(Math.abs(d))+(d>0?" more":" less")+" than the "+dn+" before",pounds(s[f]||0)):line("No sales added for this day",k<salesFrom()?SALES_NOTE:openOn(k)?"":"Not an open day"),
      s&&s.orders>0&&line("Orders",s.gross!=null?pounds(s.gross/s.orders)+" each on average":"",n0(s.orders)),best&&line("Best sellers",best),
      c?line("Cash up",(was?was+" · ":"")+"by "+c.by,pounds(c.counted||0)+" counted"):line("No cash up for this day",""),
      c&&c.dayNote&&line("How the day was",c.dayNote),c&&c.notes&&line("About the cash",c.notes)].filter(Boolean),
      [!s&&k>=salesFrom()&&btnTo("Add sales",()=>go("biz","sales")),btnTo(c?"Open the cash up":"Add the cash up",()=>c?cashDlg(c):go("biz","cash"))].filter(Boolean));
  }
  function jobs(k){
    const mine=todos().filter(mineToo), done=mine.filter(t=>t.done&&t.doneAt&&dayKey(new Date(t.doneAt))===k), left=mine.filter(t=>t.due===k&&!done.includes(t)), row=(t,sub,ok)=>el("div",{class:"row"},dotOf(ok,true),el("div",{class:"grow"},el("div",{text:t.text}),el("div",{class:"small muted",text:sub})));
    return card("Your jobs",done.length+left.length?done.map(t=>row(t,"Done at "+time(t.doneAt),true)).concat(left.map(t=>row(t,t.done?"Due this day, done "+shortDate(dayKey(new Date(t.doneAt))):"Due this day, still to do",!!t.done))):emptyRow("No jobs were due or finished."),[btnTo("Open the to-do list",()=>go("home","todos"))]);
  }
  function people(k){ const r=rotaFor(keyDate(k)); return card("Who was on",r.length?r.map(x=>line(x.m.name,shiftAreas(x.s)||"",x.s.s+" to "+x.s.e)):emptyRow("Nobody was on the rota.")); }
  const page=()=>[bar(),el("p",{class:"muted",text:"You’re looking at a day that has gone. Jobs, sales and checks are from that day only."}),el("div",{class:"cols"},el("div",null,money1(day),jobs(day),people(day)),el("div",null,...Simple.checksOn(day)))];

  /* ---------- top and low performers ----------
     This week against the same days last week, or last week against the one before. A dish is only called low if it was on the menu for all of it and HQ knows its name on the till. */
  function rank(P){
    const now=salesIn(P.from,P.to).items, was=salesIn(P.pf,P.pt).items, all=new Map(), known=new Set();
    const put=(m,f)=>m.forEach((x,n)=>{ const r=matchRec(n), k=r?r.id:"n:"+n, o=all.get(k)||{r:r||null,n:r?r.menuName||r.name:n,q:0,t:0,wq:0}; if(f){o.q+=x.q; o.t+=x.t;} else o.wq+=x.q; all.set(k,o); });
    put(now,true); put(was,false); for(const k in S.sales) (S.sales[k].items||[]).forEach(i=>{ const r=matchRec(i.n); if(r) known.add(r.id); });
    const out={rows:[],fresh:[],lost:[],prev:was.size>0}; S.recipes.filter(onMenu).forEach(r=>{ if(!known.has(r.id)) out.lost.push(r); else if(r.menuDay&&r.menuDay>P.from) out.fresh.push(r); else if(!all.has(r.id)) all.set(r.id,{r:r,n:r.menuName||r.name,q:0,t:0,wq:0}); });
    all.forEach(o=>{ const c=o.r&&recipeCalc(o.r); o.full=!!(o.r&&!gapIn(c)&&(o.r.lines||[]).length&&o.r.price>0); o.earn=o.full?o.q*(exVat(o.r)-costW(o.r)):null; o.low=!!o.r&&onMenu(o.r)&&!out.fresh.includes(o.r)&&!/^extra\b|^side\b/i.test(o.n); out.rows.push(o); });
    return out;
  }
  function sellers(){
    const head=(x)=>el("div",{class:"cardh"},el("h3",{text:"Top and low performers"}),x&&el("span",{class:"small muted",text:x})), box=(...x)=>el("section",{class:"card pad1 figc"},head(),el("div",{class:"in"},x));
    if(!figs()) return null; /* the sales card above has the button */
    const pr=salesPer()==="last"||salesPer()==="week"?salesPer():"last", P=periodOf(pr), R=P.from<=P.to?rank(P):null; if(!R||!R.rows.some(o=>o.q>0)) return box(el("p",{text:"Waiting for sales. "+(P.to<salesFrom()?SALES_NOTE+" ":"")+"Once a day’s sales are in, this shows which dishes sell and earn the most, and which don’t."}));
    const by=S.perf==="earn"?"earn":"q", val=o=>by==="earn"?o.earn:o.q, ok=R.rows.filter(o=>val(o)!=null), high=ok.filter(o=>o.q>0).sort((a,b)=>val(b)-val(a)||b.t-a.t).slice(0,5), low=ok.filter(o=>o.low&&!high.includes(o)).sort((a,b)=>val(a)-val(b)||a.t-b.t).slice(0,5);
    const move=o=>{ if(!R.prev) return null; const d=o.q-o.wq; return el("span",{class:"small "+(d?"delta "+(d>0?"up":"down"):"muted"),text:d?(d>0?"▲ ":"▼ ")+n0(Math.abs(d)):"Same"}); };
    const row=o=>el(o.r?"button":"div",{class:"row",...(o.r?{type:"button",onclick:()=>recipeCard(o.r)}:{})},el("span",{class:"grow"},el("span",{text:o.n}),el("div",{class:"small muted",text:(o.earn!=null?(o.earn<0?"lost "+pounds(-o.earn):pounds(o.earn)+" profit"):o.r?"profit not known, costing isn’t finished":"no recipe in HQ, so profit isn’t known")})),el("span",{class:"num perfn"},el("b",{text:n0(o.q)+" sold"}),move(o)));
    const list=(t,L,none)=>el("div",null,el("h4",{text:t}),L.length?el("div",{class:"sheet"},L.map(row)):el("p",{class:"small muted",text:none}));
    const names=L=>L.slice(0,4).map(r=>r.menuName||r.name).join(", ")+(L.length>4?" and "+(L.length-4)+" more":""), noCost=by==="earn"?R.rows.filter(o=>o.q>0&&o.earn==null).length:0;
    return el("section",{class:"card pad1 figc"},head(pr==="last"?"Last week":"This week so far"),el("div",{class:"in"},el("div",{class:"chips",role:"group","aria-label":"Rank by"},[["q","Number sold"],["earn","Profit made"]].map(([k,t])=>el("button",{class:"chip",type:"button","aria-pressed":String(k===by),text:t,onclick:()=>{ S.perf=k; render(); }}))),
      el("div",{class:"perf"},list("Top performers",high,"Nothing sold yet."),list("Low performers",low,"Nothing to show yet.")),
      el("p",{class:"small muted",text:(R.prev?"Arrows show how many more or fewer sold than "+P.was+". ":"There’s nothing from "+P.was+" to compare with yet. ")+"Profit is the price before VAT less the ingredients. Extras are left out of the low list."}),
      R.fresh.length>0&&el("p",{class:"small muted",text:"Too new to judge: "+names(R.fresh)+"."}),
      noCost>0&&el("p",{class:"small muted",text:many(noCost,"thing that sold isn’t","things that sold aren’t")+" ranked here, because HQ can’t work out the profit."}),
      R.lost.length>0&&el("p",{class:"small muted",text:"Not judged, because no sales have come in under "+(R.lost.length===1?"its name":"their names")+": "+names(R.lost)+". If "+(R.lost.length===1?"it does":"they do")+" sell, open the recipe and fill in its name on the till."})));
  }
  return {on,reset,bar,page,sellers,rank};
})();
