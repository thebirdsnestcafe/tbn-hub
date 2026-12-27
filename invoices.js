/* Supplier invoices, for directors: what each one changed, anything that needs an answer, and a way to add one that isn't emailed. */
const Bills=(()=>{
  const READY=!!window.TBN_BILLS; /* off while the ingredient names are being sorted out. Set it to true to bring back adding invoices. */
  let got=null, asking=false, whose="", all=false;
  const id=()=>S.me.id+(S.practice?"p":""), may=()=>!!S.me.prices, plural=(n,w)=>n+" "+w+(n===1?"":"s");
  async function load(){ if(asking) return; asking=true; const w=id(); let r=null; try{ r=await Hub.ask({do:"bills"}); }finally{ asking=false; } if(!S.me||id()!==w) return; if(r) got=r.bills; else if(!got) got=false; if(S.tab==="bills") render(true); }
  const count=(b,s)=>(b.lines||[]).filter(l=>l.s===s).length, each=x=>x.k?" · "+x.k:"";
  const sum=b=>b.status==="credit"?"Credit note, so its prices aren’t used":b.status!=="read"?b.why:[count(b,"ask")&&plural(count(b,"ask"),"question"),count(b,"price")&&plural(count(b,"price"),"price")+" changed",count(b,"new")&&count(b,"new")+" new",b.same&&b.same+" the same",b.older&&b.older+" older than HQ’s price"].filter(Boolean).join(" · ")||"Nothing changed";
  const when=b=>b.day?niceDate(b.day):"No date";
  async function send(op,said){ if(!await save([op])) return; toast(said); await load(); }
  function answers(b,n,l,after){ const go=(say,said)=>async()=>{ if(after) closeDlg(); await send({op:"billAnswer",id:b.id,n,say},said); };
    return el("div",{class:"bar",style:"margin:.4rem 0 0"},el("button",{class:"btn",type:"button",text:"Same item, use this price",onclick:go("same","Price updated")}),el("button",{class:"btn ghost",type:"button",text:"Add as a new one",onclick:go("new","Added")}),el("button",{class:"btn quiet",type:"button",text:"Leave it",onclick:go("skip","Left as it was")})); }
  function question(b,n,l,after){ return el("div",{class:"row",style:"flex-wrap:wrap"},el("div",{class:"grow",style:"flex:1 1 100%"},el("div",null,el("b",{text:l.d}),each(l)+", "+money(l.now)),
      el("div",{class:"small muted",text:"Is this “"+l.n+"”"+(l.wasPack?" ("+l.wasPack+")":"")+", now "+money(l.was)+"? "+(l.why||"")+" "+b.supplier+", "+when(b)+"."}),may()&&answers(b,n,l,after))); }
  function line(b,n,l){
    if(l.s==="ask") return question(b,n,l,true);
    const up=l.now-l.was, ing=S.ingredients.find(i=>i.id===l.id), tag=l.s==="new"?["ok","New"]:l.s==="undone"?["plain","Put back"]:l.s==="skip"?["plain","Left alone"]:l.s==="price"?[up>0?"warn":"ok",(up>0?"Up ":"Down ")+(l.was?Math.max(1,Math.abs(Math.round(up/l.was*100)))+"%":"")]:null;
    return el("div",{class:"row",style:"flex-wrap:wrap"},el("div",{class:"grow"},ing?el("button",{class:"plain",type:"button",text:l.n,onclick:()=>ingDlg(ing)}):el("div",{text:l.n}),
      el("div",{class:"small muted",text:l.s==="new"?[l.k,"allergens not checked yet",l.unsure&&"needs its pack size"].filter(Boolean).join(" · "):l.s==="price"?"was "+money(l.was)+each(l):l.s==="same"?"same price":l.k||""})),
      tag&&el("span",{class:"tag "+tag[0],text:tag[1]}),el("span",{class:"num",text:money(l.now)}),
      may()&&(l.s==="price"||l.s==="new")&&el("button",{class:"btn quiet",type:"button",text:l.s==="new"?"Take it out":"Put it back",onclick:async()=>{ closeDlg(); await send({op:"billUndo",id:b.id,n},l.s==="new"?"Taken out":"Put back to "+money(l.was)); }}));
  }
  function open(b){
    const rank={ask:0,price:1,new:2,undone:3,skip:4,same:5}, L=(b.lines||[]).map((l,n)=>({l,n})).sort((x,y)=>rank[x.l.s]-rank[y.l.s]);
    openDlg(b.supplier+", "+when(b),[el("p",{class:"muted",text:[b.inv&&"Invoice "+b.inv,b.total!=null&&money(b.total)+" before VAT",b.how==="email"?"from email":b.how==="order"?"from the order email":"added by "+b.by].filter(Boolean).join(" · ")}),
      b.status!=="read"&&el("p",{class:"banner",text:b.why||sum(b)}),b.note&&el("p",{class:"small",text:b.note}),L.length>0&&el("div",{class:"sheet"},L.map(x=>line(b,x.n,x.l))),
      b.older>0&&el("p",{class:"small muted",text:plural(b.older,"line")+" went into Price history only, because HQ already has a newer price."})],[el("button",{class:"btn",type:"button",text:"Close",onclick:closeDlg})],true);
  }
  /* The words are taken out of the PDF here on the device and sent to HQ, which works out the lines and prices. The file itself is never sent. */
  const ASK=12;
  async function readFile(f,said){
    const pages=PdfText.pages(new Uint8Array(await f.arrayBuffer())), found=[]; let from=0;
    while(from<pages.length){ const part=pages.slice(from,from+ASK), more=from+ASK<pages.length; said(from+1,pages.length); const r=await Hub.ask({do:"billRead",pages:part}); if(!r) throw {oops:true,message:"HQ couldn’t read this one."};
      let L=r.bills; if(more&&L.length>1) L=L.slice(0,-1); /* the last one may carry on to the next page, so it is asked for again */
      L.forEach(b=>found.push(Object.assign(b,{pages:part.slice(b.at,b.at+b.n)}))); const last=L[L.length-1]; from+=more&&r.bills.length>1?last.at+last.n:part.length; }
    return found;
  }
  function addDlg(){
    const file=el("input",{type:"file",accept:"application/pdf,.pdf",multiple:true}), out=el("div",{"aria-live":"polite"}), btn=el("button",{class:"btn",type:"button",text:"Use these prices",disabled:true}); let L=[];
    file.addEventListener("change",async()=>{ L=[]; btn.disabled=true; const bad=[], F=[...file.files]; out.replaceChildren(el("p",{text:"Reading…"})); await new Promise(r=>setTimeout(r,30));
      for(const f of F){ try{ (await readFile(f,(n,of)=>{ if(of>ASK) out.replaceChildren(el("p",{text:"Reading page "+n+" of "+of+"…"})); })).forEach(b=>{ if(b.ok&&!b.have) L.push(b); else bad.push([b.inv?"Invoice "+b.inv:f.name,b.have?"HQ already has this one.":b.why]); }); }catch(e){ if(!e.oops) console.error(e); bad.push([f.name,e.oops?e.message:"HQ couldn’t open this file."]); } }
      L.sort((a,b)=>a.day<b.day?-1:1); btn.disabled=!L.length;
      out.replaceChildren(L.length?el("p",null,el("b",{text:plural(L.length,"invoice")+" read. "}),"Every one adds up to the total printed on it."):"",L.length?el("div",{class:"sheet"},L.slice(-6).reverse().map(b=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:b.supplier+", "+niceDate(b.day)}),el("div",{class:"small muted",text:"Invoice "+b.inv+" · "+plural(b.lines,"line")})),el("span",{class:"num",text:money(b.total)}))),L.length>6&&el("div",{class:"row"},el("div",{class:"small muted",text:"and "+(L.length-6)+" more"}))):"",
        bad.length?el("div",null,el("h3",{text:"Not used"}),el("div",{class:"sheet"},bad.map(x=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:x[0]}),el("div",{class:"small muted",text:x[1]})))))):""); });
    btn.addEventListener("click",async()=>{ btn.disabled=true; file.disabled=true; const todo=L, bad=[]; let done=0; /* a few at a time, so nobody else's save waits long */
      for(let i=0;i<todo.length;i+=4){ btn.textContent="Saving "+Math.min(i+4,todo.length)+" of "+todo.length+"…"; const part=todo.slice(i,i+4); const res=await Hub.save(part.map(b=>({op:"billAdd",pages:b.pages}))); if(!res.length||res.every(r=>!r.ok&&!r.message)){ out.replaceChildren(el("p",{class:"banner",text:(done?plural(done,"invoice")+" saved, then it stopped. ":"")+"Pick the same file again. Anything already saved is skipped."})); file.disabled=false; btn.textContent="Use these prices"; L=[]; load(); return; } res.forEach((r,j)=>{ if(r.ok) done++; else bad.push([part[j].supplier+", invoice "+part[j].inv,r.message||"Couldn’t save this one."]); }); }
      S.inv=null; const show=()=>{ if(S.tab!=="bills") go("menu","bills"); load(); }; if(bad.length){ openDlg("Some weren’t used",[done>0&&el("p",{text:plural(done,"invoice")+" added."}),el("div",{class:"sheet"},bad.map(x=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:x[0]}),el("div",{class:"small muted",text:x[1]})))))],[el("button",{class:"btn",type:"button",text:"Close",onclick:closeDlg})]); show(); return; } closeDlg(); show(); toast(plural(done,"invoice")+" added"); });
    openDlg("Add an invoice PDF",[el("p",{text:"For invoices that don’t come by email. Download them as PDFs from the supplier’s website, then add them here, as many as you like."}),dropField("PDF files",file),out],[btn,cancelBtn()],true);
  }
  function view(){
    if(whose!==id()){ whose=id(); got=null; all=false; } if(got===null) setTimeout(load,0);
    const out=[el("h2",{text:"Supplier invoices"}),el("p",{class:"muted",text:"HQ looks for new invoices in the café’s email early each morning. It updates the prices, adds anything new, and puts the month in front of the name. Your recipes follow."}),
      el("div",{class:"bar"},READY&&may()&&btnTo("Add an invoice PDF",addDlg,true),btnTo("Refresh",load)),!READY&&el("p",{class:"banner",text:"Paused while the ingredient names are being tidied up. No prices are changing from invoices yet."})].filter(Boolean);
    if(!may()) out.push(el("p",{class:"small muted",text:"Only "+(S.me.priceNames||"a director")+" can change prices, so this page is for looking."}));
    if(got===null||got===false){ out.push(el("div",{class:"sheet"},emptyRow(got===null?"Looking…":"Couldn’t load the invoices. Check the connection and tap “Refresh”."))); return out; }
    const ask=got.flatMap(b=>(b.lines||[]).map((l,n)=>({b,l,n})).filter(x=>x.l.s==="ask"));
    if(ask.length) out.push(el("h3",{text:"Needs your answer",style:"margin:1.2rem 0 .4rem"}),el("div",{class:"sheet"},ask.slice(0,30).map(x=>question(x.b,x.n,x.l))));
    const L=all?got:got.slice(0,25);
    out.push(el("h3",{text:"Invoices",style:"margin:1.2rem 0 .4rem"}),el("div",{class:"sheet"},L.length?L.map(b=>el("button",{class:"row",type:"button",onclick:()=>open(b)},el("span",{class:"grow"},el("span",{text:b.supplier+", "+when(b)}),el("div",{class:"small muted",text:sum(b)})),
      b.status==="unread"&&el("span",{class:"tag warn",text:"Not used"}),b.waiting>0&&el("span",{class:"tag warn",text:"Needs you"}),b.total!=null&&el("span",{class:"num",text:money(b.total)}))):emptyRow("No invoices yet.")));
    if(got.length>L.length) out.push(el("div",{class:"bar"},btnTo("Show all "+got.length,()=>{ all=true; render(true); })));
    return out;
  }
  return {view,add:addDlg,ready:READY};
})();
