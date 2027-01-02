"use strict";
/* ---- Pay rises, inside a staff profile ----
   Directors only. The figures arrive with the profile when a director opens it, and go when it closes. This file works out the rises, the percentages and the graph. */
const Rises=(()=>{
  const PER={h:"an hour",y:"a year"}, pay=r=>r.per==="y"&&r.pay%1===0?whole(r.pay):money(r.pay), full=r=>pay(r)+" "+PER[r.per];
  const pct=(a,b)=>a&&b&&a.pay>0&&a.per===b.per?(b.pay-a.pay)/a.pay*100:null; /* hourly and yearly pay can't be compared */
  const say=p=>{ const v=Math.round(p*10)/10; return (v>0?"+":v<0?"−":"")+Math.abs(v)+"%"; };
  const byDay=L=>L.slice().sort((a,b)=>(a.day||"9999").localeCompare(b.day||"9999"));
  const current=L=>L.filter(r=>r.day<=today()).pop()||null;
  /* The newest stretch paid the same way, so the graph has one scale */
  function stretch(L){ if(!L.length) return []; const per=(current(L)||L[0]).per; let e=L.length-1; while(e>=0&&L[e].per!==per) e--; let s=e; while(s>0&&L[s-1].per===per) s--; return L.slice(s,e+1); }

  /* ----- the graph: pay goes along level, then steps up on the day of each rise ----- */
  function graph(L){
    if(L.length<2) return null;
    const T=k=>Date.parse(k+"T12:00:00Z"), W=innerWidth<700?320:700, H=200, X0=58, X1=W-14, B=H-28, now=today(), t0=T(L[0].day), t1=Math.max(T(now),T(L[L.length-1].day)+30*864e5), X=k=>X0+(T(k)-t0)/(t1-t0)*(X1-X0);
    const P=L.map(r=>r.pay), lo=Math.min(...P), hi=Math.max(...P), gap=Math.max(hi-lo,hi*.05), step=[.01,.1,1,10,100,1e3,1e4,1e5].flatMap(b=>[1,2,5].map(a=>a*b)).find(s=>gap/s<=4)||1e5, bot=Math.max(0,Math.floor((lo-gap*.15)/step+1e-9)*step), top=Math.ceil((hi+gap*.15)/step-1e-9)*step, Y=v=>B-(v-bot)/(top-bot)*(B-22);
    const NS=(t,a)=>{ const n=document.createElementNS("http://www.w3.org/2000/svg",t); for(const k in a) n.setAttribute(k,a[k]); return n; }, first=L[0], last=L[L.length-1], cur=current(L)||first;
    const svg=NS("svg",{viewBox:"0 0 "+W+" "+H,role:"img","aria-label":"Pay from "+pay(first)+" on "+niceDate(first.day)+" to "+pay(last)+" on "+niceDate(last.day)+". Each change is listed below."});
    const txt=(x,y,t,an,o)=>{ const n=NS("text",Object.assign({x:x,y:y,"text-anchor":an,"font-size":13,fill:"var(--muted)"},o)); n.textContent=t; svg.append(n); };
    for(let i=0;bot+i*step<=top+step/2;i++){ const v=bot+i*step; svg.append(NS("line",{x1:X0,x2:X1,y1:Y(v),y2:Y(v),stroke:"var(--line)"})); txt(X0-7,Y(v)+4,step<1?money(v):whole(v),"end"); }
    /* years along the bottom, or the first and last dates when it's too short for two of them */
    const ys=[]; for(let y=+first.day.slice(0,4)+1;T(y+"-01-01")<=t1;y++) ys.push(y); const every=Math.ceil(ys.length/((X1-X0)/48));
    if(ys.length>1) ys.forEach((y,i)=>{ if(i%every===0) txt(Math.min(X(y+"-01-01"),X1-14),H-8,String(y),"middle"); }); else { txt(X0,H-8,niceDate(first.day),"start"); txt(X1,H-8,niceDate(new Date(t1).toISOString().slice(0,10)),"end"); }
    const line=(from,to,o)=>{ let d=""; from.forEach((r,i)=>{ const x=X(r.day), y=Y(r.pay), e=i<from.length-1?X(from[i+1].day):to; d+=(i?"V":"M"+x+" ")+y+"H"+e; }); svg.append(NS("path",Object.assign({d:d,fill:"none",stroke:"var(--accent)","stroke-width":2,"stroke-linejoin":"round","stroke-linecap":"round"},o))); };
    const past=L.filter(r=>r.day<=now), next=L.filter(r=>r.day>now);
    if(past.length) line(past,next.length?X(next[0].day):X1); if(next.length){ if(past.length){ const x=X(next[0].day); svg.append(NS("path",{d:"M"+x+" "+Y(past[past.length-1].pay)+"V"+Y(next[0].pay),stroke:"var(--accent)","stroke-width":2,"stroke-dasharray":"5 4",fill:"none"})); } line(next,X1,{"stroke-dasharray":"5 4"}); }
    const tell=el("div",{class:"small chartsay","aria-live":"polite"}), words=(r,i)=>{ const p=i?pct(L[i-1],r):null; return niceDate(r.day)+": "+full(r)+(p==null?i?"":", where they started on this graph":", "+say(p)); }, mark=NS("line",{y1:14,y2:B,stroke:"var(--edge)","stroke-width":1,visibility:"hidden"}); svg.append(mark);
    const dots=L.map(r=>{ const c=NS("circle",{cx:X(r.day),cy:Y(r.pay),r:5,fill:"var(--accent)",stroke:"var(--surface)","stroke-width":2}); svg.append(c); return c; });
    txt(X1,Y(last.pay)-9,pay(last),"end",{fill:"var(--ink)","font-weight":700,"font-size":14});
    const pick=i=>{ tell.textContent=words(L[i],i); mark.setAttribute("x1",X(L[i].day)); mark.setAttribute("x2",X(L[i].day)); mark.setAttribute("visibility","visible"); dots.forEach((c,j)=>c.setAttribute("r",j===i?7:5)); };
    const at=e=>{ const b=svg.getBoundingClientRect(), x=(e.clientX-b.left)/b.width*W; let k=0; L.forEach((r,i)=>{ if(Math.abs(X(r.day)-x)<Math.abs(X(L[k].day)-x)) k=i; }); pick(k); }; ["pointermove","click"].forEach(n=>svg.addEventListener(n,at));
    tell.textContent="Tap the graph to see each rise."; return el("div",{class:"chart risechart"},el("div",{class:"small",text:"Pay "+PER[cur.per]+(bot>0?", starting at "+(step<1?money(bot):whole(bot))+" so the rises show":"")}),svg,tell);
  }

  /* ----- on the profile ----- */
  function box(id,P,m,back){
    const L=byDay(P.pays||[]), now=current(L), run=stretch(L), rate=(S.staff[id]||{}).rate||0, from=now?run.find(r=>r.per===now.per):null, all=now&&from&&from!==now&&from.day<now.day?pct(from,now):null;
    const row=(r,i)=>{ const b=L[i-1], p=pct(b,r), d=p==null?0:r2(r.pay-b.pay); return el("div",{class:"row wrap"},el("div",{class:"grow"},el("div",{class:"label",text:full(r)}),el("div",{class:"small muted",text:["From "+niceDate(r.day),!b?"first pay written down":p==null?"changed from "+full(b):d===0?"no change":(d>0?"up ":"down ")+pay({pay:Math.abs(d),per:r.per})+" from "+pay(b)].filter(Boolean).join(" · ")}),r.why&&el("div",{class:"pre small",text:r.why})),
      r.day>today()&&el("span",{class:"tag plain",text:"Not started yet"}),p!=null&&el("span",{class:"tag "+(d>0?"ok":d<0?"warn":"plain"),text:say(p)})); };
    const differ=m&&now&&now.per==="h"&&now.pay!==rate;
    return [el("h3",{text:"Pay"}),el("p",{class:"small muted noprint",text:"Only directors can see this."}),FigPin.cover("Their pay and pay rises are hidden.",()=>[el("div",{class:"head"},el("h3",{text:"Pay rises"}),btnTo(L.length?"Add or change pay rises":"Add pay rises",()=>dlg(draft(id,P,rate),back))),
      now&&el("div",{class:"risenow"},el("div",{class:"big",text:full(now)}),el("div",{text:"Since "+niceDate(now.day)+(all!=null?". That’s "+(all===0?"the same as":(all>0?"up ":"down ")+say(all).slice(1)+" since")+" "+niceDate(from.day)+", when it was "+pay(from)+".":".")})),
      graph(run),run.length>1&&run.length<L.length&&el("p",{class:"small muted",text:"The graph only shows pay "+PER[run[0].per]+", because hourly and yearly pay can’t share one."}),
      differ&&el("div",{class:"banner risediff"},el("p",{text:rate?"HQ works out staff costs with "+money(rate)+" an hour for them, not "+money(now.pay)+".":"HQ has no hourly pay for them yet, so its staff costs leave them out."}),btnTo("Change it to "+money(now.pay),async()=>{ if(await save([{op:"riseUse",id:id,pay:now.pay}])){ toast("Changed"); back(); } })),
      el("div",{class:"sheet"},L.length?L.map(row).reverse():emptyRow(m&&rate?"None written down yet. HQ has "+money(rate)+" an hour as their pay now.":"None written down yet."))])];
  }

  /* ----- adding and changing them ----- */
  const fresh=(day,per)=>({day:day,pay:"",pc:"",per:per,why:""});
  const draft=(id,P,rate)=>{ const L=byDay(P.pays||[]).map(r=>({day:r.day,pay:String(r.pay),pc:"",per:r.per,why:r.why||""})); return {title:P.name+"’s pay rises",id:id,v:P.v||0,rate:rate,L:L.length?L:[fresh(P.started||"","h")]}; };
  function dlg(d,back){
    const again=x=>dlg(x,()=>People.open(x.id)), list=el("div",{class:"stack"}), inp=(o,v)=>{ const n=el("input",o); n.value=v; return n; };
    let rows=[]; const val=k=>({day:k.day,pay:num(k.pay)||0,per:k.per}), order=()=>byDay(d.L), prev=k=>{ const O=order(), i=O.indexOf(k); return i>0?O[i-1]:null; };
    /* Pay is what's kept. A percentage typed in works the pay out, to the nearest penny, and any other change works the percentage out again. */
    const work=skip=>rows.forEach(r=>{ const b=prev(r.k), p=b&&num(r.k.pay)>0?pct(val(b),val(r.k)):null; r.pcBox.hidden=!b||b.per!==r.k.per; r.head.textContent=b?r.k.day?"Pay from "+niceDate(r.k.day):"A pay rise":"Starting pay"; if(r.pc!==skip) r.pc.value=p==null?"":String(Math.round(p*100)/100); });
    const card=k=>{
      const day=inp({type:"date"},k.day), amt=inp({type:"text",inputmode:"decimal",maxlength:"10",autocomplete:"off"},k.pay), pc=inp({type:"text",inputmode:"decimal",maxlength:"7",autocomplete:"off"},""), why=inp({type:"text",maxlength:"200",placeholder:"Such as yearly review"},k.why), per=el("select",null,Object.keys(PER).map(x=>el("option",{value:x,text:PER[x],selected:x===k.per}))), head=el("h4",{class:"risehead"}), pcBox=field("Rise, %",pc);
      day.addEventListener("input",()=>{ k.day=day.value; work(); }); amt.addEventListener("input",()=>{ k.pay=amt.value; work(); }); per.addEventListener("change",()=>{ k.per=per.value; work(); }); why.addEventListener("input",()=>{ k.why=why.value; });
      pc.addEventListener("input",()=>{ const b=prev(k), p=num(pc.value); if(!b||p==null||!(num(b.pay)>0)) return; k.pay=(Math.round(num(b.pay)*(100+p)+1e-7)/100).toFixed(2); amt.value=k.pay; work(pc); });
      rows.push({k:k,head:head,pc:pc,pcBox:pcBox,day:day,amt:amt}); return el("div",{class:"card in riserow"},el("div",{class:"cardh"},head,el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>{ d.L.splice(d.L.indexOf(k),1); draw(); }})),
        el("div",{class:"risegrid"},field("From",day),field("Pay, £",amt),field("For",per),pcBox),field("Why (optional)",why)); };
    const draw=()=>{ rows=[]; list.replaceChildren(...(d.L.length?d.L.map(card):[emptyRow("Nothing here. Tap “Add a pay rise”.")])); work(); }; draw();
    const more=()=>{ const O=order(), l=O[O.length-1]; d.L.push(fresh("",l?l.per:"h")); draw(); rows[rows.length-1].day.focus(); };
    const payBox=FigPin.cover("Their pay is hidden. Anything you’ve typed is still here.",()=>[d.rate?el("p",{class:"small muted",text:"HQ has "+money(d.rate)+" an hour as their pay now."}):null,list,el("div",{class:"bar"},btnTo("Add a pay rise",more))]);
    Hr.show(Hr.start(d,again),d.title,[el("p",{class:"muted",text:"Start with what they were first paid, then add each rise with the day it started. Type the new pay or the percentage, and HQ works out the other."}),payBox],
      [btnTo("Save",async()=>{ for(const r of rows){ if(!r.k.day){ toast("Put in the date it started."); r.day.focus(); payBox.need(r.day); return; } if(!(num(r.k.pay)>0)){ toast("Type the pay as a number, such as 12.75."); r.amt.focus(); payBox.need(r.amt); return; } }
        if(await save([{op:"riseSave",id:d.id,v:d.v,pays:d.L.map(k=>({day:k.day,pay:num(k.pay),per:k.per,why:k.why.trim()}))}])){ toast("Saved"); back(); } },true),btnTo("Back",back)],true);
  }
  return {box};
})();
