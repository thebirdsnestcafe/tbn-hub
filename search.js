"use strict";
/* ---- Search anything ----
   Looks only through what this device already holds for the person signed in (S), and only at pages they may open.
   Nothing typed is ever stored or sent. All text goes in through el(), as text and never as markup. */
const Find=(()=>{
  const WORDS={home:"dashboard start",family:"home rota family children school run pick up tea teas dinner meal planner favourites recipes cooking shopping",todos:"tasks jobs reminders calendar lists organiser",requests:"ask elliot answer",reviews:"review google tripadvisor trip advisor stars rating feedback customers reply complaint",treats:"treat code voucher reward free customer feedback card qr",glitches:"glitch bug broken not working error fault problem with hq report",ideas:"idea suggestion suggestions improve software feedback",board:"notice news message announcement staff",gear:"equipment service repair warranty probe check calibrate engineer",plan:"haccp hazard critical control point ccp food safety inspector eho",papers:"health and safety policy coshh chemicals risk assessment fire first aid meeting point sign",tips:"tronc service charge gratuity share",hrdocs:"handbook contract return to work sickness record of conversation policy form",training:"sign off induction certificate recap coshh pot wash fire first aid",absence:"late lateness sick sickness return to work off ill",learn:"menu test quiz lesson hygiene hand washing spicy",sheets:"cleaning sheet print paper checklist",social:"instagram insta facebook post posts photo caption marketing ideas",today:"checks opening closing cleaning temperatures fridge freezer probe cooking reheating cooling hot holding delivery deliveries sign close day food safety",prep:"prep list make ahead",allergens:"allergy allergic coeliac celiac intolerance intolerant vegan gluten free matrix print sheet customer",calendar:"checks calendar month missed days history done closed bank holiday",log:"log book recall recalled withdrawn alert actions fixed sorted pest fault complaint training problem something wrong report cafe broken broke fridge freezer oven repair",accidents:"accident injury injured hurt finger someone their burn cut near miss first aid riddor hse",lists:"checklist edit change questions jobs opening closing cleaning",
    count:"stock take inventory",weekdone:"sign off week weekly review end of week finish close",weekcount:"saturday deli shelf cakes coffee weekly stock take",waste:"bin thrown away",night:"order tonight nightly delivery minimum drinks",sunday:"supplier order shopping weekly",orders:"running out reorder",suppliers:"wholesaler contact",onmenu:"live menu switch dishes print customers ncass allergen list",roles:"job title jobs tasks duties what do i do",calc:"menu development quick costing work out what would it cost price to charge margin profit packaging staff time",menugp:"gp gross profit margin menu price",recipes:"dish cost costing method",subs:"sauce batch base",ingredients:"products labels pack price",prices:"price changes increase",bills:"supplier invoice email pdf price new ingredients",tocheck:"missing gaps labels",
    rota:"shifts who is on in off working today",hours:"payroll summary rotacloud upload csv planned worked wages staff cost week",holiday:"annual leave accrual accrued built up hours days left spreadsheet",leave:"holiday annual leave absence balance entitlement days left",times:"clock in hours wages timesheet",people:"staff pin certificate team member people profile notes late lateness sickness disciplinary address emergency contact",overview:"business figures wages food cost",pots:"bank account balance savings pots money put aside vat paye hmrc tax tips credit card christmas bonus goal monday",costs:"break even breakeven profit running costs overheads rent bills staff cost expenses",sales:"takings revenue lightspeed till import",cash:"till drawer float cashing up banking",records:"inspector eho report history",files:"documents certificate insurance policy risk assessment coshh licence expiry inspector",insure:"insurance certificate liability employers public membership market traders federation cover policy renew",setup:"backup settings targets vat email alerts café code equipment fridge backup"};
  const norm=s=>String(s==null?"":s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[’']/g,"").replace(/[^a-z0-9]+/g," ").trim();
  /* one letter wrong, missing, extra or swapped */
  function near(a,b){ if(Math.abs(a.length-b.length)>1) return false; let i=0; while(i<a.length&&i<b.length&&a[i]===b[i]) i++; const x=a.slice(i), y=b.slice(i);
    return x.slice(1)===y.slice(1)||x.slice(1)===y||x===y.slice(1)||(x.length>1&&x[0]===y[1]&&x[1]===y[0]&&x.slice(2)===y.slice(2)); }
  function score(q,words,name,more,loose){
    const n=norm(name), nw=n.split(" "), mw=norm(more).split(" "); if(n===q) return 100; if(n.startsWith(q)) return 80; let s=0;
    for(const w of words){ if(nw.some(x=>x.startsWith(w))) s+=20; else if(w.length>2&&n.includes(w)) s+=10; else if(mw.some(x=>x.startsWith(w))) s+=5; else if(loose&&w.length>3&&nw.concat(mw).some(x=>near(w,x.slice(0,w.length))||near(w,x))) s+=2; else return 0; }
    return s/words.length+(n.includes(q)?20:0);
  }
  const page=id=>{ for(const g of NAV) for(const t of g[2]) if(t[0]===id&&mayOpen(t)) return [g[0],t[0]]; return null; };
  const to=(id,cat)=>()=>{ const p=page(id); if(p) go(p[0],p[1],cat); };
  const tag=(c,t)=>({c:c,t:t}), openDish=r=>Simple.on()?recipeCard(r):recipeDlg(r); /* staff want the card, not the edit screen */
  /* [group, name, extra words to match, small line, tag, what a tap does] */
  function items(){
    const out=[], add=(g,name,more,sub,tg,fn)=>{ if(name) out.push({g:g,name:String(name),more:more||"",sub:sub||"",tag:tg||null,fn:fn}); };
    NAV.forEach(g=>g[2].filter(mayOpen).forEach(t=>add("Pages",t[1],g[1]+" "+(WORDS[t[0]]||""),g[1],null,()=>go(g[0],t[0]))));
    if(page("allergens")){
      ALLERGENS.forEach(([k,n])=>add("Pages","A customer can’t have "+n.toLowerCase(),"allergy allergen free "+k+(k==="gluten"?" coeliac celiac wheat":""),"Allergens",null,()=>guard(()=>{ S.avoid.clear(); S.avoid.add(k); to("allergens")(); })));
      allergenItems().forEach(d=>add("Dishes",d.name,(d.section||"")+" "+d.contains.map(aName).join(" "),(d.section?d.section+" · ":"")+(d.contains.length?"Contains "+d.contains.map(aName).join(", ")+(d.checked?"":", and maybe others"):d.checked?"None of the 14 allergens":"Allergens not known yet"),d.checked?null:tag("warn","Allergens not checked"),
        ()=>{ if(d.src==="recipe"&&page("recipes")) return openDish(d.raw); guard(()=>{ S.avoid.clear(); to("allergens")(); Alg.open(d); }); }));
    }
    if(page("files")) fileList().forEach(f=>{ const t=fileTag(f); add("Documents",f.name,f.group+" "+(f.notes||""),f.group,tag(t[0],t[1]),to(Docs.at(f)[1])); });
    if(who()) Object.keys(S.posts).forEach(k=>add("Noticeboard",S.posts[k].title,S.posts[k].text,shortDate(dayKey(new Date(S.posts[k].at))),null,to("board")));
    if(page("gear")) Object.keys(S.gear).forEach(k=>add("Equipment",S.gear[k].name,[S.gear[k].make,S.gear[k].place,S.gear[k].serial].filter(Boolean).join(" "),"Equipment log",null,()=>More.gearOpen(k)));
    if(page("plan")) Object.keys(S.plan).filter(k=>k!=="main").forEach(k=>add("Food safety plan",S.plan[k].step,"haccp "+(S.plan[k].control||""),"Food safety plan",null,to("plan")));
    if(page("hrdocs")||page("training")||page("starters")||page("sheets")) Hr.list().filter(d=>!d.empty).forEach(d=>add("HR",d.name,"hr "+(d.about||""),d.kind==="train"?"Training":d.kind==="start"?"New starters":d.kind==="sheet"?"Check sheet":"HR",null,()=>Hr.open(d.id))); /* only what this person has been let into, and never the filled-in records */
    if(page("recipes")) S.recipes.filter(r=>r.type==="dish"&&!onMenu(r)).forEach(r=>add("Dishes",r.name,r.section,"Not on the menu",null,()=>openDish(r)));
    if(page("subs")) S.recipes.filter(r=>r.type!=="dish").forEach(r=>add("Sub-recipes",r.name,r.section,"Sub-recipe",null,()=>openDish(r)));
    if(page("recipes")) Arch.list().forEach(r=>add("Archived",r.name,(r.section||"")+" archive old",r.type==="prep"?"Archived sub-recipe":"Archived",null,()=>openDish(r)));
    if(page("ingredients")) S.ingredients.forEach(i=>add("Ingredients",i.name,[i.supplier,i.category,i.desc,i.sku].join(" "),[i.supplier,(costs()||!/£/.test(i.pack||""))&&i.pack].filter(Boolean).join(" · "),labelChecked(i)?null:tag("warn","Label not checked"),()=>ingDlg(i)));
    if(page("today")){
      const lists=Object.keys(CK); lists.forEach(l=>add("Checks",CK[l],"list today","Today",null,()=>guard(()=>{ to("today")(); openList(today(),l); })));
      lists.forEach(l=>ckItems(l).forEach(c=>add("Checks",c.name||c.text,l==="temps"?"fridge freezer temperature":"",CK[l],null,()=>guard(()=>{ to("today")(); openList(today(),l); }))));
      Object.keys(S.deliveries).forEach(id=>{ const d=S.deliveries[id]; add("Checks","Delivery from "+d.supplier,"",d.at?shortDate(dayKey(new Date(d.at))):"",null,()=>guard(()=>{ to("today")(); ck({page:"delivery",id:id}); })); });
    }
    if(page("log")) Object.keys(S.days).sort().reverse().forEach(k=>entriesOf(k).filter(e=>e.kind==="log"||e.kind==="problem").forEach(e=>add("Problems",e.label,e.action,[shortDate(k),e.by].filter(Boolean).join(" · "),e.resolved===false?tag("warn","Open"):null,to("log"))));
    if(page("todos")) todos().filter(t=>mineToo(t)||lvl()>=1).forEach(t=>add("Jobs",t.text,[t.list,t.section,t.notes,(t.steps||[]).map(s=>s.t).join(" ")].join(" "),[t.area==="home"?"Home":"Work",t.done?"Done":t.due&&shortDate(t.due)].filter(Boolean).join(" · "),null,lvl()>=1&&!t.done?()=>todoDlg(t):to("todos")));
    if(page("requests")) reqs().forEach(r=>add("Requests",r.text,r.details+" "+r.by,r.by,r.status==="open"?tag("warn","Waiting"):null,to("requests",["open","back"].includes(r.status)?"":"old")));
    if(who()) S.team.forEach(m=>page("people")&&add("People",m.name,m.role+" staff",m.role,null,()=>People.open(m.id)));
    if(page("suppliers")) [...new Set(S.ingredients.map(i=>i.supplier).concat(Object.values(S.suppliers).map(s=>s.name)).filter(Boolean))].forEach(n=>add("Suppliers",n,"supplier","Supplier",null,()=>supplierDlg(n)));
    return out;
  }
  const ORDER=["Pages","Dishes","Labels","Jobs","Checks","Ingredients","Sub-recipes","Requests","People","Suppliers","Documents","HR","Equipment","Noticeboard","Food safety plan","Problems","Archived"], FEW=4;
  let all=[], more=new Set(), hits=[];
  const d=el("dialog",{id:"find","aria-label":"Search HQ"}), box=el("input",{type:"search",id:"findBox",placeholder:"Search HQ","aria-label":"Search HQ",autocomplete:"off",autocapitalize:"off",spellcheck:"false",enterkeyhint:"search",maxlength:"80"}), list=el("div",{class:"found"}), said=el("p",{class:"small muted",role:"status"});
  d.append(el("div",{class:"findtop"},el("span",{class:"ic","aria-hidden":"true"}),box,el("button",{class:"btn quiet",type:"button",text:"Close",onclick:()=>shut()})),said,list); document.body.append(d);
  const shut=()=>{ wipe(); if(d.open) d.close(); }; /* clear first, so nothing is left behind even for a moment */
  function pick(x){ shut(); x.fn(); }
  function search(q){ const n=norm(q), w=n.split(" ").filter(Boolean); if(!n) return []; const run=loose=>all.map(x=>[score(n,w,x.name,x.more+" "+x.g,loose),x]).filter(x=>x[0]); let r=run(false); if(r.length<5){ const got=new Set(r.map(x=>x[1])); r=r.concat(run(true).filter(x=>!got.has(x[1])).map(x=>[Math.min(x[0],1),x[1]])); } return r.sort((a,b)=>b[0]-a[0]||a[1].name.localeCompare(b[1].name)); }
  function draw(){
    const q=box.value, r=search(q), groups=ORDER.map(g=>[g,r.filter(x=>x[1].g===g)]).filter(g=>g[1].length).sort((a,b)=>b[1][0][0]-a[1][0][0]); hits=[];
    said.textContent=!norm(q)?"Try a dish, ingredient, page, job, check or name.":r.length?r.length+(r.length===1?" result":" results"):"Nothing found for “"+q.trim()+"”. Try fewer or different words.";
    list.replaceChildren(...groups.map(([g,L])=>{ const show=more.has(g)?L.slice(0,60):L.slice(0,FEW); return el("section",{"aria-label":g},el("h3",{text:g}),el("div",{class:"sheet"},
      show.map(([,x])=>{ hits.push(x); return el("button",{class:"row",type:"button",onclick:()=>pick(x)},el("span",{class:"grow"},el("span",{class:"label",text:x.name}),x.sub&&el("span",{class:"small muted",text:x.sub})),x.tag&&el("span",{class:"tag "+x.tag.c,text:x.tag.t}),el("span",{class:"chev","aria-hidden":"true",text:"›"})); }),
      L.length>show.length&&!more.has(g)&&el("button",{class:"row all",type:"button",text:"Show all "+L.length+" in "+g.toLowerCase(),onclick:()=>{ more.add(g); draw(); box.focus(); }}))); }));
    if(more.size&&r.length>60) said.textContent+=". Up to 60 shown in each group";
  }
  function open(){ if(S.gate||d.open||$("dlg").open) return; all=items(); more.clear(); box.value=""; draw(); d.showModal(); box.focus(); }
  function wipe(){ all=[]; hits=[]; more.clear(); box.value=""; list.replaceChildren(); }
  box.addEventListener("input",()=>{ more.clear(); draw(); list.scrollTop=0; });
  d.addEventListener("close",wipe);
  d.addEventListener("click",e=>{ if(e.target===d) shut(); });
  d.addEventListener("keydown",e=>{ const b=[...list.querySelectorAll("button")], i=b.indexOf(document.activeElement);
    if(e.key==="Enter"&&document.activeElement===box){ e.preventDefault(); if(hits[0]) pick(hits[0]); }
    else if(e.key==="ArrowDown"&&b.length){ e.preventDefault(); b[Math.min(i+1,b.length-1)].focus(); } else if(e.key==="ArrowUp"&&i>=0){ e.preventDefault(); i?b[i-1].focus():box.focus(); } });
  document.addEventListener("keydown",e=>{ if((e.key==="/"&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))||(e.key.toLowerCase()==="k"&&(e.metaKey||e.ctrlKey))){ e.preventDefault(); open(); } });
  /* someone else signs in, or HQ locks itself: close, so nothing is left on the screen */
  let was=S.me&&S.me.id; new MutationObserver(()=>{ const now=S.me&&S.me.id; if(now!==was){ was=now; shut(); } }).observe($("whoBtn"),{childList:true,subtree:true,characterData:true});
  $("findBtn").addEventListener("click",open);
  return {open:open,items:items,search:q=>{ all=items(); const r=search(q).map(x=>x[1]); all=[]; return r; }};
})();
