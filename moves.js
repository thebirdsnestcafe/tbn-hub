"use strict";
/* ---- What has gone up ----
   One card for the top of Ingredients and of Price changes: pick 1, 6 or 12 months and see what it comes to overall, then the rises that cost the most. The server works it out from the invoices (moves.js there).
   Only for people who can see what things cost. If it can't be worked out, the page simply carries on without it. */
const Moves=(()=>{
  const LONG={1:"month",6:"6 months",12:"12 months"}; let per=1, all=false, down=false, asking=null, was="", missed=0; /* missed: when it last couldn’t be fetched, so a lost connection isn’t asked again at every redraw */
  const key=()=>[S.practice?"p":"",S.me.id,today()].join("|"), price=v=>v<.995?Math.round(v*100)+"p":money(v), pounds=v=>"£"+Math.round(v).toLocaleString("en-GB"), some=p=>p.up.length+p.down.length+p.same;
  /* The supplier's way of writing a pack, made easier to read */
  function pack(k){ let s=String(k||"").replace(/×/g,"x").replace(/(\d)\s*x\s*(?=\d)/gi,"$1 x ").replace(/^1 x /,"").trim(); if(/not (stated|on the invoice)/i.test(s)) return ""; if(/^kg$/i.test(s)) return "a kilo"; if(/^(each|bottle|box|case|punnet|bunch|bag|dozen)$/i.test(s)) return /^each$/i.test(s)?"each":"a "+s.toLowerCase(); return s.replace(/^(Case|Box|Bag|Tray|Net|Sack)\s*\(([^)]+)\)$/i,(m,a,b)=>a.toLowerCase()+" of "+b.toLowerCase()); }
  function get(){ const k=key(); if(S.moves&&S.moves.k===k) return Promise.resolve(S.moves.r); if(asking&&asking.k===k) return asking.p; const a={k}; a.p=Hub.ask({do:"priceMoves"}).then(r=>{ if(asking===a) asking=null; if(r&&r.periods&&S.me&&key()===k) S.moves={k,r}; return r&&r.periods?r:null; },()=>{ if(asking===a) asking=null; return null; }); asking=a; return a.p; }
  function line(x){
    const i=ingById(x.id), up=x.b>x.a, extra=Math.abs(x.mo), size=pack(x.k), pc=Math.abs(x.pc);
    return el("button",{class:"row",type:"button",disabled:!i,onclick:()=>ingDlg(ingById(x.id))},el("span",{class:"grow"},el("b",{text:x.n}),el("div",{class:"small muted",text:price(x.a)+" to "+price(x.b)+(size?", "+size:"")+(x.offer?". It was on offer then, usually "+price(x.offer):extra>=1?". About "+pounds(extra)+(up?" more":" less")+" a month":"")})),
      el("span",{class:"tag "+(up?"warn":"ok"),text:(up?"Up ":"Down ")+(pc<1?"under 1":Math.round(pc))+"%"}));
  }
  /* Overall: a percentage, then the same thing in pounds */
  function sums(p){
    if(p.net===undefined||few(p)) return ""; const n=Math.abs(p.net), pc=Math.abs(p.pc), way=p.net>0?"more":"less", box=(big,small)=>el("div",{},el("b",{text:big}),el("span",{text:small})), yr=n*12, year=yr<100?Math.round(yr):Math.round(yr/10)*10;
    if(n<.05) return el("div",{class:"movesum"},box("No change","overall"));
    /* One month of fresh fruit and veg prices says little about a year, so the year only shows from 6 months on */
    return el("div",{class:"movesum"},box(pc<.1?"Under 0.1%":pc+"%",(p.net>0?"up":"down")+" overall"),box(n<1?"Under £1":pounds(n),way+" a month"),p.months>1?box("£"+year.toLocaleString("en-GB"),way+" a year"):"");
  }
  const few=p=>p.share!==undefined&&p.share<25; /* too little to compare for a fair overall figure */
  function words(p){
    const out=[], so=p.cost-p.saved, then=p.months===12?"a year ago":p.months===1?"a month ago":LONG[p.months]+" ago";
    if(few(p)) return [(p.share<1?"Hardly any":"Only about "+p.share+"%")+" of what you spend on food and drink has a price from "+then+" to compare, so there’s no fair overall figure yet."];
    if(p.net!==undefined) out.push("An estimate, at today’s prices and what you usually buy."+(p.rise>=1&&p.fall>=1?" Rises add about "+pounds(p.rise)+" a month, drops take off about "+pounds(p.fall)+".":""));
    const a=Math.abs(so)>=1?"So far it’s "+(so>0?"cost":"saved")+" you about "+pounds(Math.abs(so))+". ":"", b=p.share<95?"This covers about "+p.share+"% of what you spend on food and drink. The rest has no matching price from "+then+".":""; if(a||b) out.push((a+b).trim());
    return out;
  }
  function draw(box,r,on){
    const P=r.periods.find(p=>p.months===per)||r.periods[0], L=down?P.down:P.up, show=all||down?L:L.slice(0,5), again=id=>{ draw(box,r,id); };
    const more=(id,t,f)=>el("button",{class:"movemore",type:"button","data-m":id,text:t,onclick:()=>{ f(); again(id); }});
    box.replaceChildren(el("div",{class:"moveper",role:"group","aria-label":"How far back"},r.periods.map(p=>el("button",{class:"chip pick",type:"button","aria-pressed":String(p===P),"data-m":"p"+p.months,text:p.months+" month"+(p.months>1?"s":""),onclick:()=>{ per=p.months; all=down=false; again("p"+per); }}))),
      el("div",{class:"movetop","aria-live":"polite"},el("h3",{text:some(P)?P.up.length+" went up, "+P.down.length+" came down":"Nothing to compare yet"}),...(some(P)?[sums(P),...words(P).map(t=>el("p",{class:"muted",text:t}))]:[el("p",{class:"muted",text:"There aren’t enough invoices in HQ from "+(P.months===12?"a year":P.months===1?"a month":LONG[P.months])+" ago."})])),
      ...show.map(line),P.up.length>5&&!down?more("all",all?"Show fewer":"Show all "+P.up.length+" that went up",()=>{ all=!all; }):"",P.down.length?more("down",down?"Back to what went up":"Show the "+P.down.length+" that came down",()=>{ down=!down; all=false; }):"");
    if(on){ const b=box.querySelector('[data-m="'+on+'"]'); if(b) b.focus({preventScroll:true}); }
  }
  function card(){
    if(!costs()||Date.now()-missed<6e4) return null; const at=S.tab; if(at!==was) all=down=false; was=at; const box=el("section",{class:"card moves","aria-label":"What has gone up and down in price"}), had=S.moves&&S.moves.k===key()?S.moves.r:null, fit=r=>r&&r.periods.some(some);
    if(had){ if(!fit(had)) return null; draw(box,had); return box; }
    box.append(el("p",{class:"muted movewait",text:"Working out what’s gone up…"})); get().then(r=>{ if(fit(r)) draw(box,r); else { if(!r) missed=Date.now(); box.remove(); } }); return box;
  }
  return {card};
})();
