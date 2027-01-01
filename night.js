"use strict";
/* ---- Tonight's order: one night's order to the big supplier, started for you ----
   The server works out what is left, how many a day sell and what usually comes (src/night.js), and names the supplier. This page only shows it, adds up the total against the minimum and keeps the order as sent. HQ never sends anything to the supplier. */
const Night=(()=>{
  const isN=v=>{ const n=num(v); return typeof n==="number"&&n>=0; };
  const KEY="tbn-night", MORE=12, may=()=>lvl()>=1&&!(S.me&&S.me.look)&&!S.view;
  let got=null, whose="", busy=false, failed=false, all=false, change=false, copied=false, find="";
  const mark=()=>[S.me&&S.me.id,S.practice,S.as,S.view&&S.view.id,S.view||S.practice?"":today()].join("|"), it=id=>got.items[id]||{}, day=k=>keyDate(k).toLocaleDateString("en-GB",{weekday:"long"});
  async function load(){ if(busy) return; busy=true; const m=mark(), r=await Hub.ask({do:"night"}); busy=false; if(m!==mark()) return; if(r&&r.plan) got=Object.assign(r.plan,{at:Date.now()}); else failed=true; if(S.tab==="night") render("bg"); }
  /* What's been changed tonight stays on this tablet until the order is marked as sent */
  function draft(){ if(S.nightD&&S.nightD.day===got.night) return S.nightD; let d=null; try{ d=JSON.parse(Dev.getItem(KEY)||"null"); }catch(e){} return S.nightD=d&&d.day===got.night&&d.q?d:{day:got.night,q:{}}; }
  function keep(){ try{ Dev.setItem(KEY,JSON.stringify(S.nightD)); }catch(e){} }
  const key=k=>k+"-"+slug(got.supplier)+"-tonight", sent=()=>S.orders[key(got.night)]||null;
  const qty=id=>{ const d=draft().q; if(Object.hasOwn(d,id)) return d[id]; const o=sent(); if(o) return ((o.lines||[]).find(l=>l.id===id)||{}).q||0; return it(id).q||0; };
  const put=(id,n)=>{ draft().q[id]=Math.max(0,Math.min(99,n)); copied=false; keep(); render("bg"); };
  const list=()=>S.ingredients.filter(i=>got.items[i.id]), price=i=>i.packCost>0?i.packCost:0, sum=L=>r2(L.reduce((t,i)=>t+qty(i.id)*price(i),0));

  /* ---------- saying why ---------- */
  const plural=(n,w)=>n+" "+w+(n===1?"":"s");
  const every=n=>n<=1.5?"You get this most nights":n<7?"Usually every "+Math.round(n)+" days":n<11?"Usually once a week":"Usually every "+Math.round(n/7)+" weeks";
  const lastHad=o=>o.last?"Last had "+(o.lastQ||"")+(o.lastQ?" on ":"")+shortDate(o.last):"";
  function why(i){ const o=it(i.id); if(o.till) return (o.ran?"Should have run out":(o.guess?"About ":"")+o.left+" left")+", sells about "+(o.per<1?"1 every "+Math.round(1/o.per)+" days":Math.round(o.per)+" a day");
    return [o.names&&o.names.length&&!o.c?"Not counted yet":o.left!=null?o.left+" left":"",o.every?every(o.every):"",!(o.every<=1.5)&&lastHad(o)].filter(Boolean).slice(0,2).join(". "); }

  /* ---------- pieces ---------- */
  const step=i=>may()?el("span",{class:"nstep"},el("button",{type:"button","aria-label":"One less "+i.name,text:"−",onclick:()=>put(i.id,qty(i.id)-1)}),el("b",{text:String(qty(i.id))}),el("button",{type:"button","aria-label":"One more "+i.name,text:"+",onclick:()=>put(i.id,qty(i.id)+1)})):el("b",{class:"num",text:String(qty(i.id))});
  const addB=i=>may()&&el("button",{class:"btn ghost nadd",type:"button","aria-label":"Add "+i.name,text:costs()&&price(i)?"Add "+money(price(i)):"Add",onclick:()=>put(i.id,it(i.id).usual||1)});
  const row=(i,end)=>el("div",{class:"row nrow"},el("div",{class:"grow"},may()?el("button",{type:"button",class:"nname",text:i.name,onclick:()=>itemDlg(i)}):el("div",{text:i.name}),el("div",{class:"small muted",text:[i.pack,costs()&&(price(i)?money(price(i)):"no price in HQ")].filter(Boolean).join(", ")}),why(i)&&el("div",{class:"small muted",text:why(i)})),end);
  const card=(t,say,rows,foot)=>el("section",{class:"card ncard"},el("div",{class:"cardh"},el("h3",{text:t})),say&&el("p",{class:"small muted nsay",text:say}),rows,foot);

  /* What the till calls it, how many are left and whether it keeps */
  function itemDlg(i){
    const o=it(i.id), left=el("input",{type:"text",inputmode:"numeric",maxlength:"4",value:o.left!=null?String(o.left):""}), was=left.value, names=(o.names||[]).slice(), nice=n=>got.till.find(t=>t.toLowerCase()===n)||n;
    const box=el("div"), draw=()=>box.replaceChildren(...names.map((n,x)=>el("div",{class:"row"},el("span",{class:"grow",text:nice(n)}),el("button",{class:"btn quiet",type:"button",text:"Take off",onclick:()=>{ names.splice(x,1); draw(); }}))),
      (()=>{ const s=el("select",{"aria-label":"What the till calls it"},el("option",{value:"",text:names.length?"Add another till name":"Not a drink we sell one at a time"}),got.till.filter(t=>!names.includes(t.toLowerCase())).map(t=>el("option",{value:t.toLowerCase(),text:t}))); s.addEventListener("change",()=>{ if(s.value&&names.length<5) names.push(s.value); draw(); }); return s; })());
    const kp=el("input",{type:"checkbox",checked:!!o.keep}); draw();
    openDlg(i.name,[lastHad(o)&&el("p",{class:"muted",text:lastHad(o)+"."}),field(o.n>1?"How many are left, in singles (a case is "+o.n+")":"How many are left",left),el("div",{class:"field"},el("b",{text:"What the till calls it"}),box),el("label",{class:"row"},kp,el("span",{class:"grow"},"This keeps for weeks",el("div",{class:"small muted",text:"HQ can suggest it when you’re short of the minimum."})))],
      [el("button",{class:"btn",type:"button",text:"Save",onclick:async()=>{ const op={op:"nightSave",id:i.id}, v=left.value.trim(); if(v!==was){ if(v&&!isN(v)) return toast("Type how many are left."); op.left=v?num(v):null; } if(names.join("|")!==(o.names||[]).join("|")) op.till=names; if(kp.checked!==!!o.keep) op.keep=kp.checked; if(Object.keys(op).length>2&&!await save([op])) return; closeDlg(); load(); }}),cancelBtn()]);
  }
  function countDlg(){
    const L=drinks(), F=L.map(i=>{ const o=it(i.id); return {i,o,b:el("input",{type:"text",inputmode:"numeric",maxlength:"4","aria-label":"How many "+i.name+" are left",placeholder:o.till?"about "+o.left:""})}; });
    openDlg("Count the drinks",[el("p",{class:"muted",text:"Count single bottles and cans once you’ve closed. Leave any you didn’t count. HQ takes off what sells, so once a week is plenty."}),el("div",{class:"sheet"},F.map(f=>el("div",{class:"row"},el("div",{class:"grow"},f.i.name,f.o.n>1&&el("div",{class:"small muted",text:"A case is "+f.o.n})),el("label",{class:"mini"},el("span",{text:"Left"}),f.b))))],
      [el("button",{class:"btn",type:"button",text:"Save the count",onclick:async()=>{ const ops=F.filter(f=>f.b.value.trim()!==""); if(!ops.length) return toast("Type how many are left of at least one."); if(ops.some(f=>!isN(f.b.value))) return toast("Type each one as a number."); ops.forEach(f=>{ delete draft().q[f.i.id]; }); keep(); if(await save(ops.map(f=>({op:"nightSave",id:f.i.id,left:num(f.b.value)})))){ closeDlg(); toast("Counted"); load(); } }}),cancelBtn()]);
  }
  const drinks=()=>list().filter(i=>(it(i.id).names||[]).length&&(it(i.id).often||it(i.id).c)).sort((a,b)=>a.name.localeCompare(b.name));

  /* ---------- sending ---------- */
  const lines=()=>S.ingredients.filter(i=>qty(i.id)>0&&(got.items[i.id]||Object.hasOwn(draft().q,i.id)));
  const words=L=>"Order for The Bird’s Nest, for "+longDate(got.first)+"\n"+L.map(i=>qty(i.id)+" x "+i.name+[i.pack&&" ("+i.pack+")",i.sku&&" code "+codeOf(i.sku)].filter(Boolean).join("")).join("\n");
  async function send(L){ if(!needWho(()=>send(L))) return; const d=draft();
    if(await save([{op:"set",col:"orders",id:key(got.night),data:{date:got.night,supplier:got.supplier,lines:L.map(i=>({id:i.id,name:i.name,pack:i.pack||"",q:qty(i.id),cost:r2(qty(i.id)*price(i))})),total:sum(L),by:who().name,at:Date.now(),received:false}}])){ d.q={}; keep(); change=copied=false; toast("Marked as sent"); render(); } }
  /* The last one of these that nobody has said came */
  function came(){ const k=Object.keys(S.orders).filter(k=>k.endsWith("-"+slug(got.supplier)+"-tonight")&&S.orders[k].date<got.night&&!S.orders[k].received).sort().pop(); if(!k) return null; const o=S.orders[k];
    return card("Did "+day(o.date)+" night’s order come?",null,[el("div",{class:"bar nbar"},el("button",{class:"btn",type:"button",text:"Yes, it came",onclick:async()=>{ if(await save([{op:"arrive",id:k}])){ toast("Added to your stock"); load(); } }}),
      el("button",{class:"btn ghost",type:"button",text:"No",onclick:()=>confirmDlg("It didn’t come?","This takes the order out of HQ, so it isn’t counted as stock. It doesn’t tell the supplier.","Take it out",async()=>{ if(await delDoc("orders",k)) load(); })}))]); }

  function view(){
    const m=mark(); if(whose!==m){ whose=m; got=null; failed=all=change=copied=false; find=""; } if((!got||Date.now()-got.at>6e5)&&!failed) load();
    if(!got) return [el("h2",{text:"Tonight’s order"}),failed?el("div",{class:"sheet"},emptyRow("Couldn’t work it out. Check the Wi-Fi."),el("div",{class:"bar nbar"},el("button",{class:"btn",type:"button",text:"Try again",onclick:()=>{ failed=false; render(); }}))):el("p",{class:"muted",text:"Working it out…"})];
    const o=sent(), L=lines(), out=[el("h2",{text:"Tonight’s "+got.supplier+" order"}),el("p",{class:"muted",text:"Comes "+longDate(got.first)+". The next one after that is "+day(got.then)+"."})];
    if(!list().length) return out.concat(el("div",{class:"sheet"},emptyRow("Nothing in Ingredients is bought from "+got.supplier+" yet.")));
    if(o&&!change) return out.concat(el("p",{class:"banner good",text:"Marked as sent by "+(o.by||"someone")+" at "+time(o.at)+". "+(costs()?money(o.total)+" before VAT.":"")}),el("section",{class:"card ncard"},(o.lines||[]).map(l=>el("div",{class:"row"},el("span",{class:"grow",text:l.q+" x "+l.name}),costs()&&el("span",{class:"num",text:money(l.cost)})))),
      may()&&el("button",{class:"btn ghost nwide",type:"button",text:"Change it",onclick:()=>{ change=true; render(); }}),may()&&el("button",{class:"btn quiet nwide",type:"button",text:"Copy it again",onclick:()=>copyText(words(L))}));
    const total=sum(L), gap=r2(got.min-total), ok=gap<=0, none=L.filter(i=>!price(i)).length, inIt=new Set(L.map(i=>i.id)), rest=list().filter(i=>!inIt.has(i.id));
    if(may()) out.push(came());
    out.push(costs()?el("section",{class:"card pad1 ntot","aria-live":"polite"},el("p",null,el("b",{text:money(total)})," of "+money(got.min)+", before VAT"),el("div",{class:"nbarr"},el("i",{class:ok?"on":"",style:"width:"+Math.max(0,Math.min(100,Math.round(total/got.min*100)))+"%"})),el("b",{text:ok?"Enough for a delivery":money(gap)+" to go before they’ll deliver"}),none>0&&el("p",{class:"small",text:plural(none,"item")+" in this order "+(none===1?"has":"have")+" no price in HQ, so the real total is higher."}))
      :el("p",{class:"banner",text:"You can’t see prices, so ask someone who can whether it’s enough for a delivery."}));
    const D=drinks(), un=D.filter(i=>!it(i.id).till&&!it(i.id).c).length, guess=D.filter(i=>it(i.id).c).map(i=>it(i.id).c.day).sort()[0];
    if(D.length&&may()) out.push(el("button",{class:"card pad1 ncount",type:"button",onclick:countDlg},el("b",{text:"Count the drinks"}),el("span",{class:"small muted",text:un===D.length?"Count them once and HQ works out how many cases you need from what the till sells.":un?plural(un,"drink")+" not counted yet.":guess===got.night?"Counted tonight.":"Last counted "+day(guess)+". HQ has taken off what’s sold since."})));
    const byWhy=(a,b)=>(it(b.id).often||0)-(it(a.id).often||0)||a.name.localeCompare(b.name);
    out.push(card(L.length?"In this order":"Nothing in this order yet",L.length?"HQ starts it with what you get most nights and the drinks that will run out. Change anything.":"Add things from the list below.",L.slice().sort(byWhy).map(i=>row(i,step(i)))));
    let tops=[]; if(!ok&&costs()){ tops=rest.filter(i=>it(i.id).keep&&it(i.id).soon!=null&&it(i.id).soon<=21&&price(i)).sort((a,b)=>it(a.id).soon-it(b.id).soon).slice(0,5);
      if(tops.length) out.push(card("You’re "+money(gap)+" short","These keep, and you’ll need them in the next few weeks anyway. Or if nothing is urgent, skip tonight. The next one comes "+day(got.then)+".",tops.map(i=>row(i,addB(i))))); }
    const usual=rest.filter(i=>it(i.id).often>1&&!tops.includes(i)).sort(byWhy), show=all?usual:usual.slice(0,MORE);
    if(usual.length&&may()) out.push(card("Need any of these?","What you buy most often. Have a look round, then tap what you need.",show.map(i=>row(i,addB(i))),usual.length>show.length&&el("button",{class:"btn quiet nwide",type:"button",text:"Show "+(usual.length-show.length)+" more",onclick:()=>{ all=true; render("bg"); }})));
    if(may()){ const q=el("input",{type:"search",placeholder:"Search everything from "+got.supplier,"aria-label":"Add something else",value:find}), hits=el("div"), fill=()=>{ find=q.value; const w=find.trim().toLowerCase(); hits.replaceChildren(...(w.length<2?[]:(h=>h.length?h.slice(0,20).map(i=>row(i,qty(i.id)>0?step(i):addB(i))):[emptyRow("Nothing matches.")])(list().filter(i=>i.name.toLowerCase().includes(w))))); }; q.addEventListener("input",fill); fill();
      out.push(card("Add something else",null,[el("div",{class:"nfind"},q),hits]));
      out.push(el("button",{class:"btn nwide"+(copied?" ghost":""),type:"button",disabled:!L.length,text:ok||!costs()?"Copy the order":"Copy it anyway and collect it",onclick:async()=>{ await copyText(words(L),"Copied. Now paste it to "+got.supplier+"."); copied=true; render("bg"); }}),
        el("p",{class:"small muted",text:"HQ doesn’t send it for you. Once you’ve ordered, tap “Mark as sent” so HQ knows what’s coming."}),el("button",{class:"btn nwide"+(copied?"":" ghost"),type:"button",disabled:!L.length,text:"Mark as sent",onclick:()=>send(L)})); }
    return out;
  }
  return {view};
})();
