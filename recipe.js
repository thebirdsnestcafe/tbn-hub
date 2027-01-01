/* Making a recipe: finding an ingredient by typing a few letters, and the page a recipe is written on */
/* A box you type in, with the matches under it. value is "i:<id>" for an ingredient or "r:<id>" for a sub-recipe, or "" until one is picked. */
let pickerN=0;
const pence=n=>n>0&&n<0.005?"under 1p":money(n), unitPrice=i=>money(ingCost(i)*BASE[i.base].f)+(i.base==="each"?" each":" per "+BASE[i.base].big);
const priced=i=>i.packQty>0&&i.packCost>0, slices=i=>i.base==="each"&&i.packQty>1&&(/slice/i.test(i.name+" "+(i.pack||""))||/sourdough|loaf/i.test(i.name)&&!/baguette|roll|bun/i.test(i.name)&&/^\d+\s*g$/i.test(String(i.pack||"").trim())); /* a loaf counted as more than one is counted in slices */
const packOf=i=>i.base==="each"?r2(i.packQty)+(slices(i)?" slices":""):r2(i.packQty/(i.packQty>=1000?1000:1))+" "+(i.packQty>=1000?BASE[i.base].big:i.base);
/* How a line's cost is worked out, in words, so nobody has to guess what a "1" means */
function lineSay(l,o){
  if(!l||!o) return ""; const q=l.q>0?l.q:0, each=l.k==="i"&&o.base==="each";
  if(l.u) return "This came across as “"+l.q+" "+l.u+"”, so it isn’t costed. Type the amount again"+(l.k==="i"&&!each?" in "+o.base:"")+".";
  if(l.k==="r"){ const n=o.portions||1, u=o.yieldUnit||"portion", c=recipeCalc(o).cost/n; return !costs()?"One batch makes "+n+" "+u+".":"A batch costs "+money(recipeCalc(o).cost)+" and makes "+n+" "+u+"."+(q?" "+q+" "+u+" costs "+pence(c*q)+".":""); }
  if(!costs()) return o.packQty>0?"A pack has "+packOf(o)+".":"";
  if(!priced(o)) return "No price yet, so this isn’t in the cost.";
  const word=slices(o)?(q===1?" slice":" slices"):each?"":" "+o.base;
  return "A pack is "+money(o.packCost)+" for "+packOf(o)+(each&&o.packQty===1?"":", so "+(slices(o)?money(ingCost(o))+" a slice":unitPrice(o)))+"."+(q?" "+q+word+(q===1||!each?" costs ":" cost ")+pence(ingCost(o)*q)+".":"");
}
/* dishes: a test for which dishes to offer as well as sub-recipes. fixed: only what is on the list, with no way to add to it. loose: something that isn’t on the list can be used as typed, as "x:<name>". amount: takes "250g" off the front of what is typed. only: a test on "r:<id>" or "i:<id>" for what may be offered at all. */
function itemPicker({value,name,skip,onpick,loose,amount,dishes,fixed,only}){
  const SHOW=innerWidth<640?5:8, id="pick"+(++pickerN); let pool=null, from=null;
  const nameOf=v=>{ const [k,x]=v.split(":"), o=k==="r"?recById(x):ingById(x); return o?o.name:""; };
  const items=()=>{ if(pool&&from===S.ingredients) return pool; from=S.ingredients; const used=usageMap(); return pool=[...S.recipes.filter(r=>r.id!==skip&&(r.type==="prep"||!!dishes&&dishes(r))).map(r=>({v:"r:"+r.id,name:r.name,more:r.type==="prep"?"Sub-recipe":"Dish",cost:()=>money(recipeCalc(r).cost/(r.portions||1))+perWord(r.yieldUnit),hay:r.name.toLowerCase(),used:true})),
    ...S.ingredients.filter(i=>i.use!==false).map(i=>({v:"i:"+i.id,name:i.name,more:[i.supplier,i.pack].filter(Boolean).join(" · "),cost:()=>priced(i)?unitPrice(i):"No price yet",hay:(i.name+" "+(i.supplier||"")).toLowerCase(),used:used.has(i.id)}))]; };
  const box=el("input",{type:"text",role:"combobox",autocomplete:"off",autocapitalize:"off",spellcheck:"false","aria-expanded":"false","aria-controls":id,"aria-autocomplete":"list","aria-label":"Ingredient or sub-recipe",placeholder:"Type to search"});
  const list=el("div",{class:"picks",id,role:"listbox",hidden:true}); let val=value||"", at=-1, hits=[];
  const label=()=>val?nameOf(val)||(name||"Missing item")+" (not in the list)":"";
  box.value=label();
  /* every word typed has to be there; names that start with it come first, then things already used in recipes */
  function find(t){
    const w=t.toLowerCase().split(/\s+/).filter(Boolean); if(!w.length) return [];
    const score=x=>{ const n=x.name.toLowerCase(); return (n.startsWith(w[0])?0:(" "+n).includes(" "+w[0])?1:n.includes(w[0])?2:3)*2+(x.used?0:1); };
    return items().filter(x=>(!only||only(x.v))&&w.every(p=>x.hay.includes(p))).map(x=>[score(x),x]).sort((a,b)=>a[0]-b[0]||a[1].name.localeCompare(b[1].name)).map(x=>x[1]);
  }
  function shut(){ list.hidden=true; at=-1; box.setAttribute("aria-expanded","false"); box.removeAttribute("aria-activedescendant"); }
  function mark(n,go){ at=n; [...list.querySelectorAll("[role=option]")].forEach((b,i)=>{ b.setAttribute("aria-selected",String(i===n)); if(i===n){ box.setAttribute("aria-activedescendant",b.id); if(go) b.scrollIntoView({block:"nearest"}); } }); }
  function pick(x){ val=x.v; box.value=x.name; shut(); onpick(); }
  const fresh=t=>ingDlg(null,null,{name:t,done:id=>{ const i=ingById(id); if(i) pick({v:"i:"+id,name:i.name}); }});
  /* Moves the page once, when the matches first open, and only as far as they need to clear a phone keyboard. Moving it on every letter made the page jump about under your finger. */
  function room(){ const v=window.visualViewport, end=v?v.offsetTop+v.height:innerHeight, sc=box.closest(".dlg"), bar=sc||document.querySelector(".top"), top=sc?sc.getBoundingClientRect().top:bar?bar.getBoundingClientRect().bottom:0, by=Math.min(list.getBoundingClientRect().bottom+8-end,box.getBoundingClientRect().top-Math.max(top,0)-8); if(by>0) (sc||window).scrollBy(0,by); }
  function draw(){
    const t=box.value.trim(), all=find(t); hits=all.slice(0,SHOW);
    if(!t){ shut(); return; }
    list.replaceChildren(...(hits.length?hits.map((x,i)=>el("button",{type:"button",role:"option",tabindex:"-1",id:id+"-"+i,"aria-selected":"false",onmousedown:e=>e.preventDefault(),onclick:()=>pick(x)},el("span",{text:x.name}),el("span",{class:"small muted",text:[x.more,costs()&&x.cost()].filter(Boolean).join(" · ")}))):[el("p",{class:"small muted",text:"Nothing matches “"+t+"”. Try fewer letters."})]),
      ...(all.length>SHOW?[el("p",{class:"small muted",text:(all.length-SHOW)+" more. Type a bit more to narrow it down."})]:[]),...(fixed?[]:[el("button",{type:"button",class:"new",tabindex:"-1",onmousedown:e=>e.preventDefault(),onclick:()=>{ if(loose) return pick({v:"x:"+t,name:t}); shut(); fresh(t); }},el("span",{text:loose?"Use “"+t+"”. It’s not on our list yet":"Add “"+t+"” as a new ingredient"}))]));
    const first=list.hidden; list.hidden=false; box.setAttribute("aria-expanded","true"); mark(hits.length?0:-1); if(first) room();
  }
  box.addEventListener("input",()=>{ const m=amount&&/^\s*(\d+(?:[.,]\d+)?)\s*(kg|g|grams?|ml|litres?|l)?\s+(?:of\s+)?([a-z].*)$/i.exec(box.value); if(m&&!/^(kg|g|grams?|ml|litres?|l|of|o)$/i.test(m[3].trim())&&amount(m[1],m[2]||"")) box.value=m[3]; if(val){ val=""; onpick(true); } draw(); });
  box.addEventListener("focus",()=>{ if(val) box.select(); });
  box.addEventListener("blur",shut);
  box.addEventListener("keydown",e=>{
    if(list.hidden){ if(e.key==="ArrowDown"&&!val) draw(); return; }
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){ e.preventDefault(); if(hits.length) mark((at+(e.key==="ArrowDown"?1:hits.length-1))%hits.length,true); }
    else if(e.key==="Enter"){ e.preventDefault(); if(hits[at]) pick(hits[at]); }
    else if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); shut(); }
  });
  return {box,list,get value(){return val;},label,typed:()=>box.value.trim()};
}

/* A recipe on a page of its own. The page is built once and kept, so news arriving from Google never wipes what someone is typing. */
const RecipePage=(()=>{
  let page=null; /* {node,save,dirty,y} */
  const on=()=>!!page, shown=()=>!!page&&!page.make&&page.node.isConnected, busy=()=>!!page&&page.dirty, drop=()=>{ page=null; }, reading=()=>!!page&&!!page.read;
  const view=()=>{ if(page&&page.make) page.node=page.make(); return page?[page.node]:null; }; /* a page for reading is made fresh each time, so it always shows the latest */
  function back(){ const y=page?page.y:0; drop(); render(); window.scrollTo(0,y); }
  /* Leaving with something unsaved asks first */
  function leave(fn){
    const off=()=>{ const n=page&&page.node; drop(); fn(); if(!page&&n&&n.isConnected) render(); };
    if(!page||!page.dirty) return off();
    openDlg("Save this recipe?",el("p",{text:"You’ve made changes that aren’t saved yet."}),[
      el("button",{class:"btn",type:"button",text:"Save recipe",onclick:async()=>{ closeDlg(); if(await page.save(true)) off(); }}),
      el("button",{class:"btn quiet",type:"button",text:"Don’t save",onclick:()=>{ closeDlg(); off(); }}),cancelBtn()]);
  }
  const card=(title,...kids)=>el("section",{class:"card pad1"},el("div",{class:"cardh"},el("h3",{text:title})),el("div",{class:"in stack"},kids));

  function open(rec,asType,from){ /* from: what a new recipe starts filled in with */
    if(!mayBuild()||Arch.is(rec)){ if(rec) read(rec); return; }
    if(page) return leave(()=>open(rec,asType,from)); closeDlg(); const mine=!!S.me.prices; /* drafts belong to whoever does the costing */
    const d=rec||Object.assign({status:mine?"Developing":"",name:"",type:asType||"dish",section:"",portions:1,price:0,lines:[],also:[],method:"",tillName:"",prepPar:0,zeroVat:false,onMenu:false},from);
    const me={node:null,save:null,dirty:!!from,y:window.scrollY}, touch=()=>{ me.dirty=true; };
    const name=el("input",{type:"text",maxlength:"80",value:d.name});
    const type=el("select",null,[["dish","Menu item we sell"],["prep","Sub-recipe used in other recipes"]].map(([v,t])=>el("option",{value:v,text:t,selected:d.type===v})));
    const part=Sections.picker(d.type==="prep"?"":d.section), group=el("input",{type:"text",maxlength:"40",value:d.type==="prep"?d.section||"":"",list:"secs"}), partW=field("Which part of the menu?",part), groupW=field("Category",group), dls=el("datalist",{id:"secs"},[...new Set(S.recipes.filter(r=>r.type==="prep").map(r=>r.section).filter(Boolean))].sort().map(s=>el("option",{value:s})));
    const portions=el("input",{type:"text",inputmode:"decimal",value:String(d.portions||1)}), spice=Learn.spicePick(d.spice,()=>touch()), spiceW=el("div",{class:"hq"},el("b",{text:"Is it spicy?"}),spice.box);
    const yunit=el("select",null,["portion","g","ml","each"].map(u=>el("option",{value:u,text:u,selected:(d.yieldUnit||"portion")===u})));
    const price=el("input",{type:"text",inputmode:"decimal",value:d.price?String(d.price):""});
    const zero=el("input",{type:"checkbox",checked:!!d.zeroVat}), live=el("select",null,[...(mine?[["dev","Draft, only you can see it"]]:[]),["off","Finished, not on the menu"],["on","Finished and on the menu now"]].map(([v,t])=>el("option",{value:v,text:t,selected:v===menuState(d)})));
    const waste=el("input",{type:"text",inputmode:"decimal",value:d.wastage!=null?String(d.wastage):"",placeholder:String(wasteOf(null)*100)});
    const tgt=el("input",{type:"text",inputmode:"decimal",value:d.targetGP!=null?String(d.targetGP):"",placeholder:String(Math.round(targetGP()*100))});
    const till=el("input",{type:"text",maxlength:"80",value:d.tillName||""});
    const par=el("input",{type:"text",inputmode:"decimal",value:d.prepPar?String(d.prepPar):""});
    const ta=(v,max)=>{const t=el("textarea",{maxlength:String(max||600)}); t.value=v||""; return t;};
    const method=ta(d.method,3000), storage=ta(d.storage), plating=ta(d.plating), algNote=ta(d.allergenNote);
    const shelf=el("input",{type:"text",maxlength:"80",value:d.shelf||""}), mname=el("input",{type:"text",maxlength:"80",value:d.menuName||"",placeholder:d.name});
    const linesBox=el("div"), sum=el("p",{class:"banner sofar"}), foot=el("dl",{class:"foot"}), whatGoes=el("h3"), whatFor=el("p",{class:"small muted"}), makes=el("span"), preview=el("p",{class:"banner"}), rows=[], probes=DishChecks.picker(DishChecks.of(d),()=>touch());

    /* ----- what goes in it ----- */
    const partOf=v=>{ if(!v) return null; const [k,id]=v.split(":"); return k==="r"?recById(id):ingById(id); };
    function unitOf(v){ if(!v) return ""; const o=partOf(v); if(v[0]==="i"&&o&&slices(o)) return "slices"; const [k,id]=v.split(":"); if(k==="r"){const s=recById(id); return s?(s.yieldUnit||"portion"):"";} const i=ingById(id); return i?i.base:""; }
    function addLine(l){
      const row={orig:l||null};
      const rm=()=>el("button",{type:"button","aria-label":"Remove line",text:"✕",onclick:()=>{rows.splice(rows.indexOf(row),1); row.node.remove(); touch(); calc();}});
      if(l&&l.k==="x"){ row.x=l; row.node=el("div",{class:"line"},el("span",{class:"small",text:l.n+(costs()?" (typed cost, "+money(l.c)+" each)":" (typed in)")}),el("span",{class:"small",text:String(l.q)}),el("span",{class:"small muted",text:l.unit||""}),rm()); }
      else{
        const sel=itemPicker({value:l?l.k+":"+l.id:"",name:l&&l.n,skip:rec&&rec.id,onpick:cleared=>{ touch(); u.textContent=unitOf(sel.value); calc(); if(!cleared) q.focus(); }});
        const q=el("input",{type:"text",inputmode:"decimal","aria-label":"How much",value:l?String(l.q):""}), u=el("span",{class:"small muted",text:(l&&l.u)||unitOf(sel.value)});
        const how=el("p",{class:"small muted how"}); row.sel=sel; row.q=q; row.node=el("div",{class:"line item"},sel.box,q,u,rm(),sel.list,how);
        row.say=()=>{ const n=num(q.value), o=row.orig, v=sel.value, same=o&&o.u&&o.k+":"+o.id===v&&o.q===n; how.textContent=lineSay(v&&{k:v[0],q:n,u:same?o.u:""},partOf(v)); how.hidden=!how.textContent; };
        q.addEventListener("keydown",e=>{ if(e.key==="Enter"&&num(q.value)>0){ e.preventDefault(); if(row===rows[rows.length-1]) addLine(null); const n=rows[rows.indexOf(row)+1]; if(n&&n.sel) n.sel.box.focus(); } });
        q.addEventListener("input",()=>{ if(row.orig&&row.orig.u) u.textContent=unitOf(sel.value); calc(); });
      }
      rows.push(row); linesBox.append(row.node);
    }
    const collect=any=>rows.map(r=>{ if(r.x) return r.x; if(!r.sel.value) return null; const [k,id]=r.sel.value.split(":"); let q=num(r.q.value); if(!(q>0)){ if(!any) return null; q=1; }
      const o=r.orig, out={k,id,q}; if(o&&o.k===k&&o.id===id){ if(o.n) out.n=o.n; if(o.a) out.a=o.a; if(o.note) out.note=o.note; if(o.u&&o.q===q) out.u=o.u; } return out; }).filter(Boolean);

    /* ----- the 14 allergens -----
       Ticks from the ingredients can't be taken off here. Anyone writing the recipe can add more. A blank box is only ever a "no" once every label has been checked. */
    const hand=algHand(d.also,d.alsoMay), algSay=el("p",{class:"banner"}), H=d.held||{}, inList=(L,k)=>(L||[]).includes(k), later=k=>inList(d.asked,k)||inList(d.askedMay,k)?"Suggested, and waiting for an answer":"Stays on until it’s signed off"; let src=algFrom([]), ready=false;
    const algs=algPick(k=>{ const y=src.yes[k], m=src.may[k], v=hand.get(k), keep=v!=="yes"&&(inList(H.contains,k)||inList(d.asked,k)), keepM=!v&&!m&&(inList(H.may,k)||inList(d.askedMay,k)); return {v:v,floor:y||keep?"yes":m||keepM?"may":"",why:y?"In "+algList(y):keep?later(k):v==="yes"||v&&!m?"Added by hand":m?"From "+algList(m):later(k),none:ready?"Not in any ingredient":"Not known yet"}; },(k,v)=>{ hand.set(k,v); touch(); });
    function drawAlg(){
      const L=collect(true), c=calcRecipe({name:"This recipe",lines:L},ingById,recById); src=algFrom(L); ready=algReady(c); algs.draw();
      const names=uncheckedNames(c).filter(x=>x!=="This recipe (no ingredients)");
      algSay.className="banner"+(ready?" good":""); algSay.textContent=!L.length?"Add the ingredients and these will tick themselves.":ready?"Every label is checked, so a blank box means it isn’t in any of the ingredients.":"A blank box doesn’t mean free from. "+(names.length===1?"This still needs its label checking: ":"These still need their labels checking: ")+names.slice(0,5).join(", ")+(names.length>5?" and "+(names.length-5)+" more":"")+".";
    }

    /* ----- costs ----- */
    const priceWrap=el("div",{class:"two"},costs()&&field("Menu price in £, with VAT",price),field("Name on the till, if different",till));
    const gpWrap=el("div",{class:"two"},field("Wastage allowance, %",waste),field("Profit target, %",tgt));
    const zeroW=lvl()>=2&&el("label",{class:"c"},zero,"No VAT on this item"), yWrap=field("Measured in",yunit);
    const sell=card("Selling it",priceWrap,zeroW,gpWrap,field("Name customers see on the menu, if different",mname),el("p",{class:"small muted",text:"Customers’ allergens and the printed menu only ever use dishes that are on the menu now."}));
    const costCard=costs()&&card("What it costs",preview), tempCard=card("Temperature checks",el("p",{class:"small muted",text:"Which checks does this dish need? It only comes up in the ones you tick, while it’s on the menu. On a day it isn’t made, staff can mark it “Not today”."}),probes.box);
    function calc(){
      const prep=type.value==="prep"; sell.hidden=tempCard.hidden=partW.hidden=prep; groupW.hidden=!prep; const onOpt=[...live.options].find(o=>o.value==="on"); onOpt.hidden=onOpt.disabled=prep; if(prep&&live.value==="on") live.value="off"; draftBar.hidden=live.value!=="dev"; upWrap.hidden=prep&&!mine; gpWrap.hidden=!costs()||lvl()<2; yWrap.hidden=!prep; const n=num(portions.value)||1;
      whatGoes.textContent=prep?"What goes in one batch?":"What goes in this dish?"; makes.textContent=prep?"One batch makes":"How many portions does it make?";
      whatFor.textContent=(prep?"":n===1?"Put in what one portion uses. ":"Put in what all "+n+" portions use. ")+"Weights in grams, liquids in ml, or a count.";
      rows.forEach(r=>{ if(r.say) r.say(); }); drawAlg(); sum.hidden=foot.hidden=!costs()||!collect().length; if(!costs()) return;
      const tmp={portions:num(portions.value)||1,price:prep?0:num(price.value)||0,zeroVat:zero.checked,wastage:num(waste.value),targetGP:num(tgt.value),lines:collect()};
      if(!tmp.lines.length){ preview.textContent="Add ingredients and amounts to see the cost."; return; }
      const pc=portionCost(tmp), g=gpOf(tmp), gap=gapIn(recipeCalc(tmp))?"Some lines can’t be costed, so the real cost is higher. ":"";
      sum.textContent=gap+(prep?"So far a batch costs "+money(recipeCalc(tmp).cost)+", "+pence(pc)+perWord(yunit.value)+".":"So far it costs "+money(recipeCalc(tmp).cost)+" to make"+(n===1?"":", "+money(pc)+" a portion")+". With wastage, "+money(costW(tmp))+(n===1?"":" a portion")+". "+(g==null?"Add a menu price to see the profit.":"Sold at "+money(tmp.price)+", it makes "+pct(g)+" gross profit."));
      /* the same figures as the yellow box, set out like the foot of a receipt */
      const row=(t,v,big)=>[el("dt",{class:big?"big":"",text:t}),el("dd",{class:big?"big":"",text:v})];
      foot.replaceChildren(...[...row(prep?"Total for one batch":n===1?"Total to make":"Total for "+n+" portions",money(recipeCalc(tmp).cost),true),
        ...(prep?row(yunit.value==="each"?"Each one":"Per "+yunit.value,pence(pc)):[...(n===1?[]:row("Per portion",money(pc))),...row("With "+Math.round(wasteOf(tmp)*1000)/10+"% wastage"+(n===1?"":", per portion"),money(costW(tmp)))]),
        gap&&el("dt",{class:"small wide",text:"Not the full cost yet, because some lines have no price."})].filter(Boolean));
      preview.textContent=gap+(prep?"Costs "+money(recipeCalc(tmp).cost)+" a batch, "+(pc<0.1?"£"+pc.toFixed(4):money(pc))+perWord(yunit.value)+"."
        :"Costs "+money(pc)+" a portion, "+money(costW(tmp))+" with wastage."+(g==null?"":" Makes "+pct(g)+" gross profit.")+" To hit "+pct(tgtOf(tmp))+", charge "+money(recPrice(tmp))+".");
    }
    (d.lines||[]).forEach(addLine); if(!rows.length) addLine(null);
    [portions,price,waste,tgt].forEach(n=>n.addEventListener("input",calc)); [zero,type,yunit,live].forEach(n=>n.addEventListener("change",calc));

    /* ----- saving ----- */
    async function save(stay,said){
      const stop=(t,n)=>{ toast(t); if(n) n.focus(); return false; };
      if(!name.value.trim()) return stop("Give the recipe a name.",name);
      const lost=rows.find(r=>!r.x&&!r.sel.value&&(r.sel.typed()||num(r.q.value)>0)); if(lost) return stop(lost.sel.typed()?"Pick “"+lost.sel.typed()+"” from the list, or clear that line.":"Say what that amount is for, or clear the line.",lost.sel.box);
      const blank=rows.find(r=>!r.x&&r.sel.value&&!(num(r.q.value)>0)); if(blank) return stop("Type an amount in numbers for "+blank.sel.label()+".",blank.q);
      if(!(num(portions.value)>0)) return stop(type.value==="prep"?"Say how much one batch makes.":"Say how many portions it makes.",portions);
      const prep=type.value==="prep"; if(!prep&&!part.value&&live.value==="on") return stop("Choose which part of the menu it goes in.",part); if(badFig([price,"menu price"],[waste,"wastage"],[tgt,"profit target"],[par,"number to have ready"])) return false;
      const data={name:name.value.trim(),type:type.value,section:prep?group.value.trim():part.value,portions:num(portions.value)||1,yieldUnit:prep?yunit.value:"portion",
        price:prep?0:(num(price.value)||0),zeroVat:zero.checked,onMenu:!prep&&live.value==="on",status:live.value==="dev"?"Developing":d.status==="Developing"?"":d.status||"",wastage:num(waste.value),targetGP:num(tgt.value),lines:collect(),also:hand.list("yes"),alsoMay:hand.list("may"),method:method.value.trim(),plating:plating.value.trim(),
        spice:prep?"":spice.value,probes:prep?"":probes.value(),allergenNote:algNote.value.trim(),menuName:prep?"":mname.value.trim(),storage:storage.value.trim(),shelf:shelf.value.trim(),tillName:till.value.trim(),prepPar:num(par.value)||0};
      if(prep){ data.live=true; } if(!costs()) delete data.price; if(!costs()||lvl()<2) ["wastage","targetGP","zeroVat"].forEach(k=>{ delete data[k]; });
      saveBtn.disabled=true; const was=rec&&(Alg.waitFor("recipes",rec.id)||{}).v, ok=await saveDoc("recipes",rec&&rec.id,data,rec&&{exists:true,v:rec.v}); saveBtn.disabled=false; if(!ok) return false;
      me.dirty=false; if(!stay&&page===me) back(); if(rec) Alg.sent("recipes",rec.id,closeDlg,said||"Recipe saved",was); else toast(said||"Recipe saved"); if(!stay&&data.onMenu&&!(rec&&onMenu(rec))&&!$("dlg").open) PrepMenu.switched(rec?rec.id:ok,true); return true;
    }
    const upWrap=field("Where is it up to?",live), draftBar=el("div",{class:"banner"},el("p",{text:"This is a draft, so only you can see it. When it’s costed and right, mark it finished and the chefs can see it."}),el("button",{class:"btn ghost",type:"button",text:"Mark it finished",onclick:async()=>{ live.value="off"; calc(); if(!await save(false,"Finished. The chefs can see it now.")){ live.value="dev"; calc(); } }})); calc();
    me.save=save; const saveBtn=el("button",{class:"btn savefab",type:"button",text:"Save recipe",onclick:()=>save()});
    const extra=el("div",{class:"bar"},rec&&btnTo("See the recipe card",()=>recipeCard(rec)),
      rec&&Arch.can()&&btnTo("Archive",()=>{ const go=then=>Arch.away(recById(rec.id)||rec,then); me.dirty?leave(()=>go()):go(()=>{ if(page===me) back(); }); }),
      rec&&lvl()>=2&&el("button",{class:"btn quiet",type:"button",text:"Remove",onclick:()=>confirmDlg("Remove "+rec.name+"?","It comes off the costing, allergen list and prep list.","Remove",async()=>{ if(await delDoc("recipes",rec.id)&&page===me) back(); })}));
    me.node=el("div",{class:"recpage"},crumb(rec?rec.name:d.type==="prep"?"Add a sub-recipe":"Add a recipe",rec?"Edit recipe":"",()=>leave(()=>{ render(); window.scrollTo(0,me.y); })),Tweak.note(rec),draftBar,
      el("div",{class:"rcols"},
        el("div",null,card("The basics",field("Name",name),el("div",{class:"two"},field("What is it?",type),partW,groupW),dls,el("div",{class:"two"},el("label",{class:"f"},makes,portions),yWrap),spiceW,upWrap),
          el("section",{class:"card pad1"},el("div",{class:"cardh"},whatGoes),el("div",{class:"in stack"},whatFor,linesBox,el("div",{class:"bar"},btnTo("Add a line",()=>{addLine(null); rows[rows.length-1].sel.box.focus();})),sum,foot)),
          card("How to make it",field("Method",method),field("Plating and service",plating),el("div",{class:"two"},field("Storage",storage),field("Shelf life",shelf)),field("Keep this many ready each day (puts it on the prep list)",par))),
        el("div",null,card("Allergens",algSay,algs.node,field("Allergen and must-know notes",algNote)),tempCard,costCard,rec&&Arch.compare(rec),sell)),extra,saveBtn);
    me.node.addEventListener("input",touch); me.node.addEventListener("change",touch);
    page=me; render(); window.scrollTo(0,0); if(!rec) name.focus({preventScroll:true});
  }
  /* ---------- reading a recipe: the finished dish, then every part of it, with what each costs and how to make it ---------- */
  const amt=(l,o)=>l.u?l.q+" "+l.u:l.k==="x"?l.q+" "+(l.unit||""):l.k==="r"?l.q+(o&&o.yieldUnit==="each"?"":" "+((o&&o.yieldUnit)||"portion"))+(l.q>1&&o&&(o.yieldUnit||"portion")==="portion"?"s":""):l.q+(o&&o.base!=="each"?" "+o.base:slices(o||{})?(l.q===1?" slice":" slices"):"");
  function goods(r,top){
    const L=r.lines||[], c=recipeCalc(r), n=r.portions||1, u=r.yieldUnit||"portion", many=u==="portion"&&n!==1?"s":"", see=costs(), out=[];
    if(!L.length) return [el("p",{class:"muted",text:"No ingredients written yet."})];
    out.push(el("div",{class:"lines"},L.map(l=>{ const o=l.k==="r"?recById(l.id):l.k==="i"?ingById(l.id):null, cost=l.u||(l.k!=="x"&&!o)?null:l.k==="r"?recipeCalc(o).cost/(o.portions||1)*l.q:l.k==="x"?(l.c||0)*l.q:priced(o)?ingCost(o)*l.q:null;
      return el("div",{class:"row"},el("div",{class:"grow"},el("div",{text:l.n||(o?o.name:"Missing item")}),l.k==="r"&&o&&el("div",{class:"small muted",text:"How to make it is below"})),el("b",{text:amt(l,o)}),see&&el("span",{class:"num right cost",text:cost==null?"No price":pence(cost)})); })));
    if(see){ const row=(t,v,big)=>[el("dt",{class:big?"big":"",text:t}),el("dd",{class:big?"big":"",text:v})], each=c.cost/n, g=top&&r.type==="dish"?gpOf(r):null;
      out.push(el("dl",{class:"foot"},[...row(r.type==="prep"?"One batch costs":n===1?"Total to make":"Total for "+n+" portions",money(c.cost),true),...(r.type==="prep"?n===1?[]:row(u==="portion"?"Each portion":u==="each"?"Each one":"Per "+u,pence(each)):[...(n===1?[]:row("Per portion",money(each))),...row("With "+Math.round(wasteOf(r)*1000)/10+"% wastage"+(n===1?"":", per portion"),money(costW(r))),...(r.price?row("Sells at",money(r.price)):[]),...(g==null?[]:row("Gross profit",pct(g)))]),
        gapIn(c)&&el("dt",{class:"small wide",text:"Not the full cost yet, because something in it has no price."})].filter(Boolean))); }
    return out;
  }
  const words=(t,v)=>v?[el("h4",{text:t}),el("p",{class:"pre",text:v})]:[];
  const how=r=>[...(r.method?words("How to make it",r.method):[el("p",{class:"muted",text:"No method written yet."})]),...words("Plating and service",r.plating),...words("Storage",r.storage),...words("Shelf life",r.shelf)];
  function read(rec){
    if(page) return leave(()=>read(rec)); closeDlg();
    const me={node:null,save:null,dirty:false,y:window.scrollY,read:true}, id=rec.id, out=()=>leave(()=>{ render(); window.scrollTo(0,me.y); });
    me.make=()=>{
      const r=recById(id); if(!r) return el("div",{class:"recpage"},crumb("Recipe","",out),el("div",{class:"sheet"},emptyRow("That recipe isn’t here any more.")));
      const c=recipeCalc(r), parts=[], seen=new Set([id]), n=r.portions||1; (function walk(x,top){ (x.lines||[]).forEach(l=>{ const s=l.k==="r"&&recById(l.id); if(!s||seen.has(s.id)) return; seen.add(s.id); parts.push({s,l,by:top?null:x}); walk(s,false); }); })(r,true);
      const makes=(x,q)=>{ const k=x.portions||1, u=x.yieldUnit||"portion"; return "One batch makes "+k+" "+u+(u==="portion"&&k!==1?"s":"")+"."+(q||""); };
      return el("div",{class:"recpage read"},crumb(r.name,[r.section,Arch.is(r)?"Archived":r.type==="prep"?"Used in other dishes":onMenu(r)?"On the menu":"Not on the menu"].filter(Boolean).join(" · "),out),Arch.is(r)&&Arch.note(r),
        el("div",{class:"rcols"},el("div",null,
          card(r.type==="prep"?"What goes in one batch":"The finished dish",el("p",{class:"muted",text:r.type==="prep"?makes(r):n===1?"Makes one portion.":"Makes "+n+" portions."}),...goods(r,true),...how(r)),
          parts.map(p=>card(p.s.name,el("p",{class:"muted",text:makes(p.s," "+(p.by?p.by.name:"This dish")+" uses "+amt(p.l,p.s)+".")}),...goods(p.s),...how(p.s)))),
        el("div",null,card("Allergens",el("p",null,el("b",{text:"Contains: "}),[...c.contains].map(aName).join(", ")||(algReady(c)?"none of the 14 allergens":"not known yet")),
          c.may.size?el("p",null,el("b",{text:"May contain: "}),[...c.may].map(aName).join(", ")):null,!algReady(c)&&el("p",{class:"banner",text:"Allergens not checked for "+uncheckedNames(c).join(", ")+". Read the labels before you serve anyone with an allergy."}),(r.asked||[]).length>0&&el("p",{class:"small muted",text:r.asked.map(aName).join(", ")+(r.asked.length===1?" has":" have")+" been suggested and "+(r.asked.length===1?"is":"are")+" waiting for an answer. Treat it as in there."}),(r.askedMay||[]).length>0&&el("p",{class:"small muted",text:"“May contain” "+r.askedMay.map(aName).join(", ")+(r.askedMay.length===1?" has":" have")+" been suggested and "+(r.askedMay.length===1?"is":"are")+" waiting for an answer."}),r.allergenNote&&el("p",null,el("b",{text:"Must know: "}),r.allergenNote),r.type==="dish"&&el("p",null,el("b",{text:"Spicy? "}),Learn.spiceWord(r.spice)),r.type==="dish"&&el("p",null,el("b",{text:"Temperature checks: "}),DishChecks.say(r))),Arch.compare(r),!Arch.is(r)&&Tweak.box(r,parts.map(p=>p.s)))),
        el("div",{class:"bar noprint"},el("button",{class:"btn ghost",type:"button",text:"Print this recipe",onclick:()=>Paper.print()}),mayBuild()&&!Arch.is(r)&&btnTo("Edit recipe",()=>recipeDlg(r)),!mayBuild()&&!Arch.is(r)&&Arch.can()&&btnTo("Archive",()=>Arch.away(r)),r.type==="dish"&&onMenu(r)&&btnTo("See it on the Allergens page",()=>leave(()=>{ S.avoid.clear(); S.q=""; go("kitchen","allergens"); Alg.open({src:"recipe",id:r.id}); })),lvl()>=1&&!Arch.is(r)&&btnTo("Keep ready each day",()=>readyDlg(r))),
        !mayBuild()&&!Arch.is(r)&&lvl()>=1&&el("p",{class:"small muted noprint",text:(S.me.priceNames||"A director")+" writes and costs the recipes."+(S.me.look?"":" If something needs putting right, suggest a change above.")}));
    };
    page=me; render(); window.scrollTo(0,0);
  }
  function readyDlg(r){ const v=el("input",{type:"text",inputmode:"decimal",value:r.prepPar?String(r.prepPar):""}); openDlg(r.name,[field("How many should be ready each day?",v),el("p",{class:"small muted",text:"This puts it on the prep list. Leave it blank to take it off."})],[el("button",{class:"btn",type:"button",text:"Save",onclick:async()=>{ const n=v.value.trim()?num(v.value):0; if(n===null||n<0){ toast("Type a number."); return; } if(await save([{op:"merge",col:"recipes",id:r.id,v:r.v||0,data:{prepPar:n}}])){ closeDlg(); toast(n?"On the prep list":"Off the prep list"); } }}),cancelBtn()]); v.focus(); }
  const paper=()=>page&&page.read?page.node:null;
  return {on,reading,shown,busy,drop,view,leave,open,read,paper};
})();
/* Only directors write recipes. The server checks this again. */
function mayBuild(){ return lvl()>=2&&!Look.on(); }
function recipeCard(r){ RecipePage.read(r); }
/* The way in from everywhere else in HQ */
function recipeDlg(rec,asType,from){ RecipePage.open(rec,asType,from); }
