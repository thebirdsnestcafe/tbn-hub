"use strict";
/* ---- The recipe archive ----
   Recipes that aren't used any more, kept to look back at. They sit under "Archived", at the end of the row of categories, and show nowhere else.
   One has to be unarchived before it can be changed, put on the menu or put into another recipe. The rules live on the server, in src/archive.js.
   take() in app.js keeps them out of S.recipes, in S.archived, so every other page leaves them out by itself. recById still finds them. */
const Arch=(()=>{
  const KEY="@archived", is=r=>!!r&&r.archived>0, list=type=>(S.archived||[]).filter(r=>!type||r.type===type), can=()=>lvl()>=2&&(!Look.on()||Look.asks());
  const on=()=>S.cat===KEY, chip=type=>[KEY,"Archived"+(list(type).length?" ("+list(type).length+")":"")];
  const day=ms=>new Date(ms).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"}), month=ms=>new Date(ms).toLocaleDateString("en-GB",{month:"short",year:"numeric"});
  /* what one portion cost that day, with wastage, and the profit it made. Worked out the same way as costW and gpOf. */
  const each=w=>w.cost/(w.portions||1)*(1+(w.waste||0)/100), profit=w=>{ const ex=(w.price||0)/(w.vat&&!w.zeroVat?1.2:1); return ex>0?(ex-each(w))/ex:null; };
  const said=(r,t)=>x=>{ if(!x) return false; if(!x[0].waits) toast(t); return true; };

  /* ---------- the page behind the tab ---------- */
  function page(type,top){
    const box=el("div",{class:"sheet"}), all=list(type), fill=()=>{ const L=all.filter(r=>matchQ(r.name)).sort((a,b)=>b.archived-a.archived||a.name.localeCompare(b.name));
      box.replaceChildren(...(L.length?L.map(row):[emptyRow(all.length?"Nothing matches.":type==="prep"?"No sub-recipes are archived.":"Nothing is archived yet. Open a recipe you don’t use any more and press “Archive”.")])); };
    fill(); return [...top(searchBox("Search the archive",fill)),el("p",{class:"small muted",text:"Kept to look back at. Tap one to read it. It has to be unarchived before it can go on the menu or be changed."}),box];
  }
  function row(r){ const w=r.archWas;
    return el("div",{class:"row wrap"},el("button",{class:"grow plain",type:"button",onclick:()=>recipeCard(r)},el("span",{class:"label",text:r.name}),el("div",{class:"small muted",text:[r.section,"archived "+day(r.archived),costs()&&w&&(r.type==="dish"?"cost "+money(each(w))+(w.price?", sold at "+money(w.price):""):"cost "+money(w.cost)+" a batch")].filter(Boolean).join(" · ")})),
      can()&&el("button",{class:"btn ghost",type:"button","aria-label":"Unarchive "+r.name,text:"Unarchive",onclick:()=>bring(r)})); }

  /* ---------- putting one away, and bringing it back ---------- */
  const op=(r,off)=>({op:"archive",id:r.id,v:r.v||0,on:true,off:!!off});
  function away(r,then){
    const live=onMenu(r), go=async()=>{ if(said(r,r.name+" is archived")(await save([op(r,live)]))){ closeDlg(); if(then) then(); } };
    openDlg("Archive "+r.name+"?",[live&&el("p",{class:"banner",text:"It’s on the menu now. Archiving it takes it off the menu and the Allergens page."}),el("p",{text:"It moves to “Archived”. Nothing is deleted, and you can unarchive it any time."+(costs()?" HQ keeps what it costs and sells for today, to compare with later.":"")}),r.prepPar>0&&el("p",{text:"It also comes off “Keep ready each day”."})],[btnTo(live?"Take it off and archive it":"Archive it",go,true),cancelBtn()]);
  }
  async function bring(r,then){ if(!needWho(()=>bring(r,then))) return; if(said(r,r.name+" is back in "+(r.type==="prep"?"Sub-recipes":"Recipes")+(r.type==="dish"?". It isn’t on the menu yet.":""))(await save([{op:"archive",id:r.id,v:r.v||0,on:false}]))&&then) then(); }

  /* ---------- several at once ---------- */
  const OLD=/\bold\b|\btest\b|\btrial\b|\bcopy\b|\bpre\b.*\bincrease\b/i;
  function several(){
    const D=S.recipes.filter(r=>r.type==="dish").sort((a,b)=>a.name.localeCompare(b.name)), partOf=new Set(S.recipes.flatMap(r=>(r.lines||[]).filter(l=>l.k==="r").map(l=>l.id))), pool=D.filter(r=>!partOf.has(r.id)), picks=new Set(), box=el("div"), q=el("input",{type:"text",autocomplete:"off",placeholder:"Search recipes","aria-label":"Search recipes",oninput:()=>draw()}), btn=btnTo("Archive",go,true);
    const groups=[["The name says it’s an old one",r=>OLD.test(r.name)],["Never been on the menu",r=>!onMenu(r)&&!r.served],["Has been on the menu, but isn’t now",r=>!onMenu(r)],["On the menu now",()=>true]], at=r=>groups.findIndex(g=>g[1](r));
    const word=()=>{ btn.textContent=picks.size?"Archive "+picks.size:"Archive"; btn.disabled=!picks.size; };
    const tick=r=>el("label",{class:"archpick"},el("input",{type:"checkbox",checked:picks.has(r.id),onchange:e=>{ e.target.checked?picks.add(r.id):picks.delete(r.id); word(); }}),el("span",{class:"grow"},el("span",{text:r.name}),el("div",{class:"small muted",text:[r.section,costs()&&r.price>0&&money(r.price),onMenu(r)&&at(r)===0&&"on the menu now"].filter(Boolean).join(" · ")})));
    function draw(){ const t=q.value.trim().toLowerCase(), L=pool.filter(r=>!t||r.name.toLowerCase().includes(t)); box.replaceChildren(...(L.length?groups.map((g,i)=>[g[0],L.filter(r=>at(r)===i)]).filter(g=>g[1].length).flatMap(g=>[el("h3",{text:g[0]+" ("+g[1].length+")"}),el("div",{class:"archpicks"},g[1].map(tick))]):[emptyRow("Nothing matches.")])); }
    async function go(){
      const R=pool.filter(r=>picks.has(r.id)).map(r=>recById(r.id)).filter(r=>r&&!is(r)), live=R.filter(onMenu); if(!R.length) return;
      const run=async()=>{ btn.disabled=true; const res=await Hub.save(R.map(r=>op(r,true))), bad=res.filter(x=>!x.ok), sent=res.some(x=>x.waits); closeDlg(); toast(bad.length?(R.length-bad.length)+" of "+R.length+" archived. "+(bad[0].message||"The rest didn’t save, so try them again."):sent?"Sent to "+Waits.boss():R.length+(R.length===1?" recipe is":" recipes are")+" archived"); };
      if(!live.length) return run();
      openDlg("Take "+(live.length===1?"this":"these "+live.length)+" off the menu?",[el("p",{text:"Archiving "+(live.length===1?"it takes it":"them takes them")+" off the menu and the Allergens page:"}),el("ul",null,live.map(r=>el("li",{text:r.name}))),R.length>live.length&&el("p",{text:"The other "+(R.length-live.length)+" you ticked "+(R.length-live.length===1?"isn’t":"aren’t")+" on the menu."})],[btnTo("Archive all "+R.length,run,true),cancelBtn()]);
    }
    draw(); word(); openDlg("Archive several recipes",[el("p",{class:"muted",text:"Tick the ones you don’t use any more. Nothing is deleted, and you can unarchive any of them."}),q,box],[btn,cancelBtn()],true);
  }

  /* ---------- then and now ---------- */
  function compare(r){
    const w=r.archWas; if(!w||!costs()) return null; const c=recipeCalc(r), dish=r.type==="dish", cell=(t,cls)=>el("span",{class:"num"+(cls?" "+cls:""),text:t}), amt=l=>l.q+(l.u&&l.u!=="each"?" "+l.u+(l.u==="portion"&&l.q!==1?"s":""):"");
    const now=l=>{ if(l.k==="x") return l.c; const o=l.k==="i"?ingById(l.id):recById(l.id); if(!o) return null; const x=calcRecipe({name:"",lines:[{k:l.k,id:l.id,q:l.q}]},ingById,recById); return x.missing?null:x.cost; }, p=v=>v==null?"No price":pence(v);
    const rows=w.lines.map(l=>{ const n=l.c==null?null:now(l), up=l.c!=null&&n!=null&&Math.abs(n-l.c)>=0.005; return el("div",{class:"tn"},el("span",{class:"grow"},l.n,el("span",{class:"small muted",text:" "+amt(l)})),cell(p(l.c)),cell(p(n),up?n>l.c?"up":"down":"")); });
    const tot=(t,a,b)=>el("div",{class:"tn tot"},el("span",{class:"grow",text:t}),cell(a),cell(b));
    return el("section",{class:"card pad1 thennow"},el("div",{class:"cardh"},el("h3",{text:"Then and now"})),el("div",{class:"in"},el("div",{class:"tn head"},el("span",{class:"grow small muted",text:"What was in it"}),el("b",{class:"num",text:month(w.at)}),el("b",{class:"num",text:"Today"})),rows,
      dish?[tot("Cost with wastage"+((w.portions||1)===1?"":", a portion"),money(each(w)),money(costW(r))),tot("Sold at",w.price?money(w.price):"–",r.price?money(r.price):"–"),tot("Gross profit",pct(profit(w)),pct(gpOf(r)))]:tot("One batch",money(w.cost),money(c.cost)),
      !!(w.gap||gapIn(c))&&el("p",{class:"small muted",text:"Not the full cost, because something in it has no price."}),w.par>0&&el("p",{class:"small muted",text:"It used to be on the prep list, "+w.par+" a day."})));
  }
  const note=(r,done)=>el("div",{class:"banner archnote"},el("p",{text:"Archived "+day(r.archived)+(r.archBy?" by "+r.archBy.split(" ")[0]:"")+". You can read it here. To change it or put it on the menu, unarchive it first."}),can()&&btnTo("Unarchive",()=>bring(r,done),true));
  return {KEY,is,on,chip,list,page,row,can,away,bring,several,compare,note};
})();
