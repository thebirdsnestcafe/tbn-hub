"use strict";
/* ---- What has gone up ----
   One card for the top of Ingredients and of Price changes: pick 1, 6 or 12 months and see the rises that cost the most. The server works it out from the invoices (moves.js there).
   Only for people who can see what things cost. If it can't be worked out, the page simply carries on without it. */
const Moves=(()=>{
  const LONG={1:"month",6:"6 months",12:"12 months"}; let per=1, all=false, down=false, asking=null, was="", missed=0; /* missed: when it last couldn’t be fetched, so a lost connection isn’t asked again at every redraw */
  const key=()=>[S.practice?"p":"",S.me.id,today()].join("|"), price=v=>v<.995?Math.round(v*100)+"p":money(v), pounds=v=>"£"+Math.round(v).toLocaleString("en-GB"), some=p=>p.up.length+p.down.length+p.same, n1=(n,a,b)=>n+" "+(n===1?a:b);
  /* The supplier's way of writing a pack, made easier to read */
  function pack(k){ let s=String(k||"").replace(/×/g,"x").replace(/(\d)\s*x\s*(?=\d)/gi,"$1 x ").replace(/^1 x /,"").trim(); if(/not (stated|on the invoice)/i.test(s)) return ""; if(/^kg$/i.test(s)) return "a kilo"; if(/^(each|bottle|box|case|punnet|bunch|bag|dozen)$/i.test(s)) return /^each$/i.test(s)?"each":"a "+s.toLowerCase(); return s.replace(/^(Case|Box|Bag|Tray|Net|Sack)\s*\(([^)]+)\)$/i,(m,a,b)=>a.toLowerCase()+" of "+b.toLowerCase()); }
  function get(){ const k=key(); if(S.moves&&S.moves.k===k) return Promise.resolve(S.moves.r); if(asking&&asking.k===k) return asking.p; const a={k}; a.p=Hub.ask({do:"priceMoves"}).then(r=>{ if(asking===a) asking=null; if(r&&r.periods&&S.me&&key()===k) S.moves={k,r}; return r&&r.periods?r:null; },()=>{ if(asking===a) asking=null; return null; }); asking=a; return a.p; }
  function line(x){
    const i=ingById(x.id), up=x.b>x.a, extra=up?x.x:-x.x, size=pack(x.k), pc=Math.abs(x.pc);
    return el("button",{class:"row",type:"button",disabled:!i,onclick:()=>ingDlg(ingById(x.id))},el("span",{class:"grow"},el("b",{text:x.n}),el("div",{class:"small muted",text:price(x.a)+" to "+price(x.b)+(size?", "+size:"")+(x.offer?". It was on offer then, usually "+price(x.offer):extra>=1?(up?". Extra: ":". Saved: ")+pounds(extra):"")})),
      el("span",{class:"tag "+(up?"warn":"ok"),text:(up?"Up ":"Down ")+(pc<1?"under 1":Math.round(pc))+"%"}));
  }
  function words(p){
    const out=[], left=p.none; if(p.same) out.push(p.same+" stayed the same."); if(p.cost>=1) out.push("The rises added about "+pounds(p.cost)+"."); if(p.saved>=1) out.push("The drops saved about "+pounds(p.saved)+".");
    if(some(p)<30&&p.months>1) out.push("Only "+n1(some(p),"thing has","things have")+" an invoice from "+(p.months===12?"a year":LONG[p.months])+" ago to compare with, so this is a small sample."); else if(left) out.push(n1(left,"other","others")+" have no matching price to compare.");
    return out.join(" ");
  }
  function draw(box,r,on){
    const P=r.periods.find(p=>p.months===per)||r.periods[0], L=down?P.down:P.up, show=all||down?L:L.slice(0,5), again=id=>{ draw(box,r,id); };
    const more=(id,t,f)=>el("button",{class:"movemore",type:"button","data-m":id,text:t,onclick:()=>{ f(); again(id); }});
    box.replaceChildren(el("div",{class:"moveper",role:"group","aria-label":"How far back"},r.periods.map(p=>el("button",{class:"chip pick",type:"button","aria-pressed":String(p===P),"data-m":"p"+p.months,text:p.months+" month"+(p.months>1?"s":""),onclick:()=>{ per=p.months; all=down=false; again("p"+per); }}))),
      el("div",{class:"movetop","aria-live":"polite"},el("h3",{text:some(P)?P.up.length+" went up, "+P.down.length+" came down":"Nothing to compare yet"}),el("p",{class:"muted",text:some(P)?words(P):"There aren’t enough invoices in HQ from "+(P.months===12?"a year":P.months===1?"a month":LONG[P.months])+" ago."})),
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
