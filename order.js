"use strict";
/* ---- The directors' week ----
   1. What was used last week and how much to order: coffee, bread and cakes, worked out from the sales.
   2. The week report: each day's sales, how the drawer came out, and the note about the day.
   All the products, pack sizes and figures live in the café's Google Sheet, not in this file. */
const Week=(()=>{
  const cfg=()=>S.settings.weekUse||null, low=s=>String(s||"").trim().toLowerCase().replace(/\s+/g," "), up=v=>Math.max(0,Math.ceil(v-1e-9)), r1=v=>Math.round(v*10)/10, n1=(n,a,b)=>r1(n).toLocaleString("en-GB")+" "+(r1(n)===1?a:b), dayName=k=>keyDate(k).toLocaleDateString("en-GB",{weekday:"long"});
  const cups=c=>Math.max(1,Math.floor(1000/(c.gram||17))-(c.lost||0)), rx=t=>{ try{ return new RegExp(t,"i"); }catch(e){ return /$^/; } }, line=(c,k)=>c.lines.find(l=>l.id===k||l.kind===k);
  /* On a Sunday the week just worked is finished, so it is the one to order from. Any other day it is last week. */
  const mon=()=>{ const m=dayKey(mondayOf(new Date())); return addDays(m,(wday(today())===7?0:-7)+7*(S.wkBack||0)); };

  /* ----- what one till item uses ----- */
  const COFFEE=/espresso|americano|long black|macchiato|cortado|flat white|latte|capp?uc+ino|mocha|piccolo|affogato|extra shot|dirty chai/, FILTER=/filter|v60|clever dripper|batch brew|pour ?over/, BAG=/\b(227 ?g(rams?)?|1 ?kg|beans|retail)\b/;
  const DRY=/\btea\b|chai|matcha|turmeric|hot choc|babyc+ino|\bmilk\b|milkshake|smoothie|juice|kombucha|\bcola\b|\bcoke\b|fanta|pellegrino|cawston|smartwater|\bwater\b|ginger beer|fruit shoot|boba|\bcider\b|\bbeer\b|lager|\bwine\b|malbec|sauvignon|syrup|\boat\b|\bsoya?\b/;
  const plain=s=>low(s).replace(/\b(old|new|oct ?(20)?26|nov ?(20)?26|2026)\b/g," ").replace(/[^a-z0-9]+/g," ").trim();
  function dish(name){ const hit=matchRec(name)||S.recipes.find(r=>low(r.menuName)===low(name)); if(hit) return hit; const p=plain(name), L=p?S.recipes.filter(r=>r.type==="dish"&&plain(r.name)===p):[]; return L.find(onMenu)||L.find(r=>/nov ?26|^new\b/i.test(r.name))||L[L.length-1]||null; }
  /* gives {line id: amount} in cups, bags, slices or single items. null means nobody has said yet. */
  function uses(c,name,set){
    const n=low(name), link=own(c.links||{},n)?c.links[n]:null;
    if(link==="none") return {}; if(link&&link.startsWith("r:")){ const r=recById(link.slice(2)); return r?bread(c,r):null; } if(link&&line(c,link)) return {[link]:1};
    const tea=/\btea\b|breakfast$|earl grey|rooibos/.test(n);
    if(!tea&&BAG.test(n)&&!DRY.test(n)){ const id=/decaf/.test(n)?"decafBag":/house blend|\bcoco\b/.test(n)?"houseBag":/coffee|single|origin|beans|227/.test(n)?"singleBag":""; if(id) return {[id]:1}; }
    const dirty=/dirty/.test(n);
    if(/^(make it )?(a )?decaf$/.test(n)) return {decaf:1,house:-1}; /* a decaf button pressed on top of a normal coffee */
    if(!tea&&FILTER.test(n)) return {[/decaf/.test(n)?"decaf":"single"]:1};
    if(COFFEE.test(n)&&!(/chai|matcha|turmeric|hot choc/.test(n)&&!dirty)&&!/turmeric|martini/.test(n)) return {[/decaf/.test(n)?"decaf":"house"]:1};
    for(const l of c.lines) if(l.words&&l.words.split(",").some(w=>low(w)&&n.includes(low(w)))) return {[l.id]:1};
    const r=dish(name); if(r) return bread(c,r);
    return DRY.test(n)?{}:null;
  }
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const breadLine=(c,i)=>i&&c.lines.find(l=>(l.kind==="slices"||l.kind==="each")&&l.ing&&rx(l.ing).test(i.name));
  function bread(c,r){ const u=recipeCalc(r).use, o={}, p=r.portions||1; for(const id in u){ const l=breadLine(c,ingById(id)); if(l) o[l.id]=(o[l.id]||0)+u[id]/p; } return o; }

  /* ----- the sums for one week ----- */
  /* "Cake of the week" changes, so its slices come from the cake picked on the stock count: the one sent nearest the end of that week, or the latest before it. */
  function thisCake(c,from){ const w=c&&(c.lines||[]).find(l=>l.kind==="cake"&&countWeekCake({t:l.n})); if(!w) return c; const end=keyDate(addDays(from,9)).getTime(), C=Object.values(S.counts||{}).filter(x=>x.kind==="count"&&x.at<end).sort((a,b)=>b.at-a.at);
    for(const x of C){ const r=(x.items||[]).find(i=>i.c&&i.c.length); if(!r) continue; const s=Math.round(r.c.reduce((t,k)=>t+k.s,0)/r.c.length); return Object.assign({},c,{lines:c.lines.map(l=>l===w?Object.assign({},l,{per:s}):l)}); } return c; }
  function sums(from){
    const c=thisCake(cfg(),from), u={}, bin={}, odd=[], days=[], T=(o,m,q,k)=>{ for(const id in m) o[id]=(o[id]||0)+m[id]*q; }; let open=0, staff=0, noRota=0;
    for(let i=0;i<7;i++){ const k=addDays(from,i), s=S.sales[k]; if(openOn(k)) open++; const worked=s||openOn(k)&&k<=today();
      if(s) days.push(k);
      if(worked){ const ids=new Set(rotaFor(keyDate(k)).map(x=>x.m.id)); Object.keys(hoursFor(k)).forEach(id=>ids.add(id)); if(ids.size) staff+=ids.size; else if(s){ noRota++; staff+=c.people||0; } }
      entriesOf(k).forEach(e=>{ if(e.kind!=="waste") return; const q=parseFloat(e.qty)||0; if(!(q>0)) return; /* the record keeps the name and how much, not which item it was */
        const i2=S.ingredients.find(x=>x.name===e.label), l=i2&&(breadLine(c,i2)||c.lines.find(x=>x.ing&&rx(x.ing).test(i2.name)));
        if(!l) return T(bin,uses(c,e.label)||{},q);
        if(l.kind==="house"||l.kind==="decaf"||/Bag$/.test(l.kind)) return T(bin,{[l.kind.replace("Bag","")]:1},q*(/kg/.test(e.qty)?1:.001)*cups(c));
        T(bin,{[l.id]:1},l.kind==="cake"?q*l.per:q); }); }
    salesIn(from,addDays(from,6)).items.forEach((x,name)=>{ const m=uses(c,name); if(m) T(u,m,x.q); else odd.push({n:name,q:x.q}); });
    return {c,from,u,bin,odd:odd.sort((a,b)=>b.q-a.q),days,open,staff,noRota};
  }
  function rows(w,before){
    const c=w.c, per=cups(c), get=id=>Math.max(0,w.u[id]||0), bin=id=>w.bin[id]||0;
    return c.lines.map(l=>{ let packs=0, say="", why="";
      if(l.kind==="house"){ const s=get("house"), t=w.staff*(c.staff||0), b=bin("house"); packs=(s+t+b)/per; say=n1(s+t+b,"coffee","coffees"); why=n1(s,"sold","sold")+(t?", "+n1(t,"for staff","for staff"):"")+(b?", "+n1(b,"binned","binned"):"")+", "+per+" to a bag"; }
      else if(l.kind==="decaf"){ const s=get("decaf")+bin("decaf"); packs=s/per; say=n1(s,"coffee","coffees"); why=per+" to a bag"; }
      else if(l.kind==="houseBag"||l.kind==="decafBag"){ packs=get(l.kind); say=n1(packs,"bag sold","bags sold"); }
      else if(l.kind==="single"){ const s=get("single")+bin("single"), b=get("singleBag"), g=s*(c.filter||15), t=w.days.length?(c.taste||0)*(c.filter||15)/(c.tasteWeeks||1):0; packs=b+(g+t)/(l.per||227); say=n1(s,"filter","filters")+", "+n1(b,"bag sold","bags sold"); why=Math.round(g+t)+" g brewed"+(t?", "+Math.round(t)+" g of it for tasting":""); }
      else { const s=get(l.id), b=bin(l.id), one=l.kind==="slices"||l.kind==="cake"?["slice","slices"]:["used","used"]; packs=(s+b)/(l.per||1); say=n1(s+b,one[0],one[1]); why=[b&&n1(b,"of them binned","of them binned"),l.per>1&&l.per+" to a "+(l.kind==="cake"?"cake":"loaf")].filter(Boolean).join(", ");
        if(l.kind==="cake"&&before&&before.days.length&&w.days.length){ const p=before.u[l.id]||0; if(p>=6&&s===0) l={...l,flag:["warn","None sold"]}; else if(s-p>=6&&s>=p*1.5) l={...l,flag:["ok","Up from "+r1(p)]}; else if(p-s>=6&&s<=p*.6) l={...l,flag:["warn","Down from "+r1(p)]}; } }
      return {l,packs,say,why}; });
  }
  /* what's left and any changed amounts, kept on this device until the next week */
  const DK=()=>"tbn-use"+(S.practice?"-p":""); let D=null;
  function draft(from){ if(D&&D.from===from&&D.p===Dev.mode()) return D; let d=null; try{ d=JSON.parse(Dev.getItem(DK())||"null"); }catch(e){} D=d&&d.from===from&&d.have&&d.order?d:{from:from,have:{},order:{}}; D.p=Dev.mode(); return D; }
  /* what was left at the end of that week, from the stock count sent on or after its Friday */
  function counted(from,name){ const a=keyDate(addDays(from,4)).getTime(), b=keyDate(addDays(from,9)).getTime(), k=low(name), C=Object.values(S.counts||{}).filter(c=>c.kind==="count"&&c.at>=a&&c.at<b).sort((x,y)=>y.at-x.at); for(const c of C){ const r=(c.items||[]).find(i=>low(i.t)===k&&i.q!=null); if(r) return {q:r.q,by:c.by,at:c.at}; } return null; }
  const leftOf=(d,l)=>d.have[l.id]!=null?num(d.have[l.id])||0:(counted(d.from,l.n)||{q:0}).q;
  /* whole packs of one line sold in the latest week with every day in, for the stock counts page */
  function per(name){ const c=cfg(), l=c&&c.lines.find(x=>low(x.n)===low(name)); if(!l) return null; const m=dayKey(mondayOf(new Date())), from=addDays(m,wday(today())===7?0:-7), w=sums(from); if(!w.days.length||w.days.length<w.open) return null; return rows(w).find(x=>x.l.id===l.id).packs; }
  const keep=()=>{ try{ Dev.setItem(DK(),JSON.stringify(D)); }catch(e){} };
  const buy=l=>{ if(!l.ing) return null; const w=low(l.sup).split(" ")[0], L=S.ingredients.filter(i=>rx(l.ing).test(i.name)&&low(i.supplier).includes(w)&&i.packCost>0); return L[L.length-1]||null; }, priceOf=l=>{ const i=buy(l); return i?i.packCost:null; };
  const orderId=sup=>today()+"-"+slug(sup)+"-week";

  function card(){
    const c=cfg(); if(!c) return null; const from=mon(), w=sums(from), R=rows(w,sums(addDays(from,-7))), d=draft(from), end=addDays(from,6), body=el("div",{class:"in"});
    const nav=el("div",{class:"bar"},btnTo("Week before",()=>{ S.wkBack=(S.wkBack||0)-1; render(true); }),(S.wkBack||0)<0&&btnTo("Latest week",()=>{ S.wkBack=0; render(true); }),btnTo("Change the figures",figuresDlg));
    const head=el("div",{class:"cardh"},el("h3",{text:"Used, and what to order"}),el("span",{class:"small muted",text:shortDate(from)+" to "+shortDate(end)}));
    if(!w.days.length){ body.append(el("p",{text:end<salesFrom()?"This fills in once the café is open again and the first week’s sales are in.":"No sales are in for this week yet, so there’s nothing to work out."}),nav); return el("section",{class:"card pad1 usec"},head,body); }
    if(w.days.length<w.open) body.append(el("p",{class:"banner",text:"Only "+w.days.length+" of "+w.open+" days of sales are in, so these amounts are too low."}));
    if([...Array(7).keys()].some(i=>(S.sales[addDays(from,i)]||{}).trimmed)) body.append(el("p",{class:"banner",text:"This week is too old: HQ only keeps what each day sold for five weeks."}));
    const sups=[...new Set(c.lines.map(l=>l.sup))];
    sups.forEach(sup=>{ const L=R.filter(x=>x.l.sup===sup), foot=el("span",{class:"grow small muted"}), sent=S.orders[orderId(sup)], qty=x=>{ const o=d.order[x.l.id]; return o!=null&&o!==""?Math.max(0,num(o)||0):up(x.packs-leftOf(d,x.l)); };
      const total=()=>{ const P=L.map(x=>({q:qty(x),c:priceOf(x.l)})).filter(x=>x.q>0), sum=P.reduce((t,x)=>t+x.q*(x.c||0),0), miss=P.filter(x=>x.c==null).length; foot.textContent=!P.length?"Nothing to order":figs()?"About "+money(sum)+" before VAT"+(miss?", plus "+miss+" with no price":""):""; };
      const inp=(o,x,label,ph)=>{ const i=el("input",{type:"text",inputmode:"decimal",value:o[x.l.id]!=null?String(o[x.l.id]):"",placeholder:ph,"aria-label":label+" "+x.l.n}); return i; };
      body.append(el("h4",{text:sup}),el("div",{class:"uses"},L.map(x=>{ const h=inp(d.have,x,"How many left of",String(leftOf({from,have:{}},x.l))), o=inp(d.order,x,"How many to order of",String(qty({...x}))), hint=()=>{ const v=d.order[x.l.id]; delete d.order[x.l.id]; o.placeholder=String(qty(x)); if(v!=null) d.order[x.l.id]=v; total(); };
        h.addEventListener("input",()=>{ if(h.value==="") delete d.have[x.l.id]; else d.have[x.l.id]=h.value; keep(); hint(); }); o.addEventListener("input",()=>{ if(o.value==="") delete d.order[x.l.id]; else d.order[x.l.id]=o.value; keep(); total(); }); hint();
        return el("div",{class:"row sun"},el("div",{class:"grow"},el("div",null,x.l.n+" ",x.l.flag&&el("span",{class:"tag "+x.l.flag[0],text:x.l.flag[1]})),el("div",{class:"small muted",text:[x.say,x.why].filter(Boolean).join(" · ")})),el("label",{class:"mini"},el("span",{text:"Left"}),h),el("label",{class:"mini"},el("span",{text:"Order"}),o)); })),
        el("div",{class:"bar"},foot,sent&&el("span",{class:"tag ok",text:sent.received?"Arrived":"Sent today"}),btnTo("Copy order",()=>{ if(notNum(L.map(x=>x.l),d)) return; const P=L.map(x=>({n:x.l.n,q:qty(x)})).filter(x=>x.q>0); P.length?copyText("Order for The Bird’s Nest, "+longDate(today())+"\n"+P.map(x=>x.q+" x "+x.n).join("\n")):toast("Nothing to order from "+sup+"."); }),btnTo(sent?"Send again":"Mark as sent",()=>notNum(L.map(x=>x.l),d)||send(sup,L,qty))));
      total(); });
    if(w.odd.length) body.append(el("details",{class:"more","data-k":"odd",open:w.odd.length<6},el("summary",{text:n1(w.odd.length,"thing sold isn’t","things sold aren’t")+" counted yet"}),el("p",{class:"small muted",text:"HQ doesn’t know what these use. Tell it once and it remembers."}),w.odd.slice(0,40).map(x=>el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:x.n}),el("div",{class:"small muted",text:r1(x.q)+" sold"})),btnTo("Say what it uses",()=>linkDlg(x.n))))));
    const cn=c.lines.map(l=>counted(from,l.n)).find(Boolean); if(cn) body.append(el("p",{class:"small muted",text:"“Left” is filled in from "+String(cn.by).split(" ")[0]+"’s stock count on "+shortDate(dayKey(new Date(cn.at)))+". Type over it if it’s changed."}));
    body.append(el("p",{class:"small muted",text:"“Left” and “Order” are in bags, loaves or whole cakes. Orders round up to a full one. "+(w.staff?"Staff coffees: "+w.staff+" shifts at "+(c.staff||0)+" each. ":"")+(w.noRota?n1(w.noRota,"day has","days have")+" no rota, so "+(c.people?"I used "+c.people+" people.":"staff coffees aren’t counted there. "):"")+" Nothing is sent to a supplier until you do it."}),nav);
    return el("section",{class:"card pad1 usec"},head,body);
  }
  async function send(sup,L,qty){ if(!needWho(()=>send(sup,L,qty))) return; const P=L.map(x=>({id:(buy(x.l)||{id:"use-"+x.l.id}).id,name:x.l.n,pack:"",q:qty(x)})).filter(x=>x.q>0); if(!P.length){ toast("Nothing to order from "+sup+"."); return; }
    if(await saveDoc("orders",orderId(sup),{date:today(),supplier:sup,lines:P,total:0})) toast("Order for "+sup+" marked as sent"); }
  const put=async x=>{ const r=await saveDoc("settings","main",{weekUse:Object.assign({},cfg(),x)}); if(r){ closeDlg(); toast("Saved"); } return r; };
  function linkDlg(name){ const c=cfg(), s=el("select",null,el("option",{value:"",text:"Choose…"}),el("option",{value:"none",text:"None of these: no coffee, bread or cake"}),el("optgroup",{label:"Coffee"},[["house","A coffee made with the house blend"],["decaf","A decaf coffee"],["single","A filter coffee"],["houseBag","A 227 g bag of house blend"],["decafBag","A 227 g bag of decaf"],["singleBag","A bag of single origin"]].map(([v,t])=>el("option",{value:v,text:t}))),
      el("optgroup",{label:"Cakes and bakery, one each"},c.lines.filter(l=>l.kind==="cake"||l.kind==="each"||l.kind==="slices").map(l=>el("option",{value:l.id,text:l.kind==="slices"?"One slice of "+l.n.toLowerCase():l.n}))),el("option",{value:"dish",text:"The same bread as one of our dishes"})), pick=itemPicker({value:"",dishes:()=>true,fixed:true,only:v=>v[0]==="r"&&(recById(v.slice(2))||{}).type==="dish",onpick:()=>{}}), dish=findField("Which dish?",pick), val=()=>s.value==="dish"?pick.value:s.value;
    dish.hidden=true; s.addEventListener("change",()=>{ dish.hidden=s.value!=="dish"; if(!dish.hidden) pick.box.focus(); });
    openDlg(name,[field("What does one of these use?",s),dish],[btnTo("Save",()=>{ if(!val()){ toast(s.value?"Pick the dish from the list first.":"Pick one first."); return; } return put({links:Object.assign({},cfg().links,{[low(name)]:val()})}); },true),cancelBtn()]); }
  function figuresDlg(){
    const c=cfg(), mk=v=>el("input",{type:"text",inputmode:"decimal",value:v==null?"":String(v)}), F={gram:"Grams in one coffee",lost:"Coffees lost from each 1 kg bag, setting up",filter:"Grams in one filter coffee",taste:"Filters used for tasting a new coffee",tasteWeeks:"Weeks between new filter coffees",staff:"Free coffees per person, per day",people:"People working on a day with no rota"}, I={}, say=el("p",{class:"banner"});
    const calc=()=>{ const g=num(I.gram.value)||17, x=num(I.lost.value)||0; say.textContent="That makes "+cups({gram:g,lost:x})+" coffees from a 1 kg bag."; }; Object.keys(F).forEach(k=>{ I[k]=mk(c[k]); }); [I.gram,I.lost].forEach(i=>i.addEventListener("input",calc)); calc();
    const P=c.lines.filter(l=>["slices","cake"].includes(l.kind)).map(l=>({l,i:mk(l.per)})), cakes=el("div");
    const box=()=>cakes.replaceChildren(...P.filter(x=>x.l.kind==="cake").map(x=>el("div",{class:"row"},el("div",{class:"grow"},field(x.l.n+", slices",x.i)),btnTo("Remove",()=>{ P.splice(P.indexOf(x),1); box(); })))); box();
    const nn=el("input",{type:"text",maxlength:"60"}), np=mk("");
    openDlg("Change the figures",[Object.keys(F).slice(0,2).map(k=>field(F[k],I[k])),say,Object.keys(F).slice(2).map(k=>field(F[k],I[k])),el("h3",{text:"Slices in a loaf"}),P.filter(x=>x.l.kind==="slices").map(x=>field(x.l.n,x.i)),el("h3",{text:"Slices in a cake"}),cakes,el("div",{class:"two"},field("New cake, as the till says it",nn),field("Slices",np))],
      [btnTo("Save",()=>{ const o={}; for(const k in F){ const v=num(I[k].value); if(v==null||v<0||(["gram","filter","tasteWeeks"].includes(k)&&!(v>0))){ toast("Check “"+F[k]+"”."); return; } o[k]=v; } if(P.some(x=>!(num(x.i.value)>0))){ toast("Every loaf and cake needs a number of slices."); return; } if(o.lost>=Math.floor(1000/o.gram)){ toast("That leaves no coffee in the bag."); return; }
        const cake=nn.value.trim(); if(cake&&!(num(np.value)>0)){ toast("How many slices in the new cake?"); return; } const cakeSup=(c.lines.find(l=>l.kind==="cake")||{}).sup||"Cakes";
        o.lines=c.lines.filter(l=>!["slices","cake"].includes(l.kind)||P.some(x=>x.l.id===l.id)).map(l=>{ const p=P.find(x=>x.l.id===l.id); return p?Object.assign({},l,{per:num(p.i.value)}):l; }); if(cake) o.lines.push({id:"c"+Date.now().toString(36),sup:cakeSup,n:cake,kind:"cake",per:num(np.value),words:cake.toLowerCase().replace(/,/g," ")});
        return put(o); },true),cancelBtn()],true); }

  /* ----- the week report ----- */
  function report(){
    const m=dayKey(mondayOf(new Date())), from=S.repWk||(wday(today())<=2?addDays(m,-7):m), days=[...Array(7).keys()].map(i=>addDays(from,i)).filter(k=>(openOn(k)&&k<=today())||S.sales[k]||S.cashups[k]), f=figs(), v=x=>f?pounds(x):"£•••";
    const diff=x=>Math.abs(x)<.005?"matches the till":v(Math.abs(x))+(x>0?" over":" short"), tag=c=>el("span",{class:"tag "+(!c?"plain":Math.abs(c.diff||0)<1?"ok":"warn"),text:!c?"Not cashed up":Math.abs(c.diff||0)<.005?"Till matches":v(Math.abs(c.diff))+(c.diff>0?" over":" short")});
    const sale=s=>s&&(s.gross!=null?s.gross:s.net), C=days.map(k=>S.cashups[k]).filter(Boolean), sum=C.reduce((t,c)=>t+Math.round((c.diff||0)*100),0)/100, all=days.filter(k=>S.sales[k]), best=all.slice().sort((a,b)=>sale(S.sales[b])-sale(S.sales[a]))[0], notes=days.filter(k=>(S.cashups[k]||{}).dayNote), offs=days.filter(k=>Math.abs((S.cashups[k]||{}).diff||0)>=1), vat=all.every(k=>S.sales[k].gross!=null);
    const T=all.reduce((t,k)=>t+(vat?S.sales[k].gross:S.sales[k].net||0),0);
    const busiest=s=>{ const h=s&&s.hours, k=h&&Object.keys(h).sort((a,b)=>h[b]-h[a])[0]; return k!=null&&h[k]>0?"busiest "+((k%12)||12)+(k<12?"am":"pm")+" to "+(((+k+1)%12)||12)+(+k+1<12?"am":"pm"):""; };
    const facts=k=>{ const s=S.sales[k], p=S.sales[addDays(k,-7)], c=S.cashups[k], a=s?(vat?s.gross:s.net):null, b=p?(vat?p.gross:p.net):null; return [s?v(a)+(vat?" with VAT":" before VAT")+(b>0?Math.abs(a-b)<.005?" (same as the week before)":" ("+(a>b?"up ":"down ")+v(Math.abs(a-b))+" on the week before)":""):"no sales added",s&&s.orders>0&&s.orders+" orders",busiest(s),c&&"cashed up by "+(c.by||"someone")].filter(Boolean).join(" · "); };
    const sumUp=[C.length?"The drawer was cashed up on "+C.length+" of "+days.length+" days and came out "+(Math.abs(sum)<.005?"level":v(Math.abs(sum))+(sum>0?" over":" short"))+" for the week.":"Nobody has cashed up yet this week.",offs.length?"Out by a pound or more on "+offs.map(k=>dayName(k)+" ("+diff(S.cashups[k].diff)+")").join(", ")+".":C.length?"No day was out by a pound or more.":"",all.length?"Sales came to "+v(T)+(vat?" with VAT":" before VAT")+" over "+all.length+" days. The best day was "+dayName(best)+".":"No sales are in yet.",notes.length?"Notes were left on "+notes.map(dayName).join(", ")+".":"No notes were left."].filter(Boolean);
    const title=shortDate(from)+" to "+shortDate(addDays(from,6)), text=()=>"Week report, "+title+"\n\n"+sumUp.join("\n")+"\n"+days.map(k=>{ const c=S.cashups[k]||{}; return "\n"+shortDate(k)+"\n"+facts(k)+"\nTill: "+(S.cashups[k]?diff(c.diff||0):"not cashed up")+(c.dayNote?"\nNote: "+c.dayNote:"")+(c.notes?"\nAbout the cash: "+c.notes:""); }).join("\n");
    const dayRows=()=>el("div",{class:"sheet"},days.length?days.map(k=>{ const c=S.cashups[k]; return el("div",{class:"row wrap repd"},el("div",{class:"grow"},el("b",{text:dayName(k)+" "+shortDate(k).replace(/^\S+\s/,"")}),el("div",{class:"small muted",text:facts(k)}),c&&c.dayNote?el("p",{class:"pre",text:c.dayNote}):el("p",{class:"small muted",text:"No note"}),c&&c.notes&&el("div",{class:"small muted",text:"About the cash: "+c.notes})),tag(c)); }):emptyRow("The café hasn’t been open yet this week."));
    return [el("div",{class:"head"},el("h2",{text:"Week report"}),el("div",{class:"bar noprint"},btnTo("Earlier week",()=>{ S.repWk=addDays(from,-7); render(); }),from<m&&btnTo("Later week",()=>{ S.repWk=addDays(from,7); render(); }))),!f&&hiddenNote("Takings are hidden."),
      el("section",{class:"card pad1"},el("div",{class:"cardh"},el("h3",{text:title})),el("div",{class:"in"},el("ul",{class:"plainl"},sumUp.map(t=>el("li",{text:t}))),el("div",{class:"bar noprint"},btnTo("Copy the report",()=>copyText(text())),btnTo("Print",()=>openDlg("Week report",[el("p",{},el("b",{text:title})),el("ul",{class:"plainl"},sumUp.map(t=>el("li",{text:t}))),dayRows()],[btnTo("Print",()=>Paper.print(),true),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})],true))))),
      dayRows(),
      el("p",{class:"small muted",text:"Only directors see this page. Notes are written on the Cash up page at the end of each day."})];
  }
  return {card,report,sums,rows,uses,cups,mon,per};
})();
