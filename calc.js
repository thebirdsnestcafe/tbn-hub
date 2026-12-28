"use strict";
/* ---- Cost calculator: what would this cost, what should we charge, and what would we make? ----
   Nothing is saved. It puts together a recipe in memory and asks the same sums the recipe page uses (recipeCalc, costW, recPrice, gpOf), so the same dish always gives the same cost and gross profit.
   Staff time is kept out of gross profit, as it is everywhere else in HQ, and taken off afterwards on a line of its own. */
const Calc=(()=>{
  let kept=null; /* what has been typed, for as long as HQ is open */
  const box=(mode,more)=>el("input",Object.assign({type:"text",inputmode:mode||"decimal",autocomplete:"off"},more));
  const partOf=v=>v[0]==="r"?recById(v.slice(2)):v[0]==="i"?ingById(v.slice(2)):null, list=a=>[...new Set(a)].join(", ").replace(/, ([^,]*)$/," and $1");
  const unitOf=v=>{ const o=partOf(v); return !o?"":v[0]==="r"?o.yieldUnit||"portion":o.base==="each"&&slices(o)?"slices":o.base; };
  /* Staff time is for directors. The server never sends anyone else the hourly figure. */
  const mayStaff=()=>lvl()>=2;
  const mayKeep=()=>mayBuild()&&!S.me.look;

  function build(){
    const rows=[], linesBox=el("div"), me={who:S.me.id,node:null,draw:null};
    const makes=box("decimal",{value:"1"}), pack=box(), mins=box(), rate=box(), waste=box(), target=box(), price=box();
    const vat=el("select",null,el("option",{value:"",text:"Yes, 20%"}),el("option",{value:"no",text:"No VAT on this one"})), vatW=field("Is there VAT on it?",vat);
    const say=el("p",{class:"banner good sofar"}), warn=el("p",{class:"banner"}), tiles=el("div",{class:"stats","aria-live":"polite"}), near=el("p"), sums=el("dl",{class:"foot"}), empty=el("p",{class:"muted",text:"Add an ingredient and how much of it, and the answer shows here."});
    const rateSay=el("p",{class:"small muted"}), keepRate=el("button",{class:"btn ghost",type:"button",onclick:async()=>{ const n=num(rate.value); keepRate.disabled=true; const ok=await saveDoc("settings","main",{calcRate:n}); keepRate.disabled=false; if(ok){ toast("Saved"); draw(); } }});
    const make=el("button",{class:"btn",type:"button",text:"Turn this into a dish",onclick:toDish});
    let rateTyped=false, now=null;

    /* ----- one line: an ingredient, a sub-recipe, or something that isn't on the list with its cost typed in ----- */
    function line(){
      const row={size:""}, q=box("text",{autocapitalize:"off","aria-label":"How much"}), u=el("span",{class:"small muted"}), us=el("select",{"aria-label":"Measured in"},["g","ml","each"].map(x=>el("option",{value:x,text:x}))), how=el("p",{class:"small muted how"});
      const cost=box("decimal"), costW2=el("div",{class:"how xcost"},field("What does that much cost in £, before VAT?",cost));
      const sel=itemPicker({value:"",loose:true,amount:(n,unit)=>{ const p=Tweak.parse(n+unit); if(!p) return false; q.value=String(p.q); row.size=p.u; if(p.u) us.value=p.u; return true; },onpick:cleared=>{ draw(); if(!cleared) (!q.value?q:sel.value[0]==="x"?cost:another).focus(); }});
      row.sel=sel;
      row.show=()=>{ const v=sel.value, x=v[0]==="x", b=v&&!x?unitOf(v):"", p=Tweak.parse(q.value), o=v&&!x?partOf(v):null, base=b==="slices"?"each":b;
        us.hidden=!x; u.hidden=x; costW2.hidden=!x; u.textContent=b||row.size; row.bad=!!b&&!!row.size&&row.size!==base;
        how.textContent=row.bad?"HQ measures this in "+(base==="each"?"whole ones, so type how many":b)+". Type the amount again.":o?lineSay({k:v[0],q:p?p.q:0},o):""; how.hidden=!how.textContent; };
      /* null: an empty line. wait: why it isn't counted yet. hole: what has no price. */
      row.read=()=>{ const v=sel.value, t=sel.typed(), p=Tweak.parse(q.value);
        if(!v) return t?{wait:"“"+t+"” (pick it from the list)"}:q.value.trim()?{wait:"an amount with no ingredient"}:null;
        const x=v[0]==="x", o=x?null:partOf(v), n=x?v.slice(2):o?o.name:""; if(!x&&!o) return {wait:"something that isn’t in HQ any more"};
        if(!p||!(p.q>0)||row.bad) return {wait:n+" (type how much)"};
        if(x){ const c=num(cost.value), ok=c!=null&&c>=0; return {line:{k:"x",n:n,q:p.q,c:ok?c/p.q:0,unit:us.value},hole:ok?"":n}; }
        return {line:{k:v[0],id:v.slice(2),q:p.q},hole:v[0]==="i"?priced(o)?"":n:gapIn(recipeCalc(o))||!(o.lines||[]).length?"something in "+n:""}; };
      q.addEventListener("input",()=>{ const p=Tweak.parse(q.value); row.size=p?p.u:""; if(p&&p.u) us.value=p.u; draw(); });
      q.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); sel.value[0]==="x"?cost.focus():another.click(); } });
      sel.box.addEventListener("blur",()=>draw()); /* something typed but not picked is pointed out once they move on, not on every letter */
      cost.addEventListener("input",draw); cost.addEventListener("keydown",e=>{ if(e.key==="Enter"){ e.preventDefault(); another.click(); } });
      row.node=el("div",{class:"line item"},sel.box,q,el("span",{class:"tunit"},u,us),el("button",{type:"button","aria-label":"Remove line",text:"✕",onclick:()=>{ rows.splice(rows.indexOf(row),1); row.node.remove(); if(!rows.length) line(); draw(); }}),sel.list,how,costW2);
      rows.push(row); linesBox.append(row.node); row.show(); return row;
    }
    const another=btnTo("Another ingredient",()=>{ const last=rows[rows.length-1]; (last&&!last.sel.value&&!last.sel.typed()?last:line()).sel.box.focus(); });

    /* ----- the answer ----- */
    function draw(){
      if(!rateTyped) rate.value=S.settings.calcRate>0?String(S.settings.calcRate):"";
      waste.placeholder=String(r2(wasteOf(null)*100)); target.placeholder=String(Math.round(targetGP()*100)); vatW.hidden=!vatOn();
      rows.forEach(r=>r.show()); const got=rows.map(r=>r.read()).filter(Boolean), lines=got.filter(g=>g.line).map(g=>g.line), waits=got.filter(g=>g.wait).map(g=>g.wait), holes=got.map(g=>g.hole).filter(Boolean);
      const val=(n,lo,hi,t,bad)=>{ if(!n.value.trim()) return null; const v=num(n.value); if(v==null||v<lo||v>hi) bad.push(t); return v; }, bad=[];
      const n=num(makes.value); if(!(n>0)) bad.push("Say how many portions it makes.");
      const pk=val(pack,0,1e4,"Type the packaging cost in numbers.",bad)||0, mi=mayStaff()&&val(mins,0,1e5,"Type the minutes in numbers.",bad)||0, ra=mayStaff()&&val(rate,0,200,"Type the hourly figure in pounds.",bad)||0, wa=val(waste,0,50,"Wastage needs to be between 0 and 50.",bad), ta=val(target,1,95,"The profit target needs to be between 1 and 95.",bad), pr=val(price,0.01,1e4,"Type the price in pounds.",bad);
      const rateOk=ra>0&&!bad.some(b=>/hourly/.test(b)); rateSay.textContent=mi>0&&!ra?"Type what an hour of staff time costs and it’ll be counted.":"Use one round figure for everyone, with holiday pay and National Insurance in it."; keepRate.hidden=!(S.me.prices&&mayKeep()&&rateOk&&ra!==S.settings.calcRate); keepRate.textContent="Save "+money(ra)+" as our hourly figure";
      const show=lines.length>0&&!bad.length; [tiles,near,sums,say].forEach(x=>{ x.hidden=!show; }); empty.hidden=lines.length>0||bad.length>0; make.hidden=!lines.length||bad.length>0||!mayKeep(); now=null;
      const notes=bad.concat(holes.length?["This isn’t the full cost. There’s no price for "+list(holes)+", so the real cost is higher and the profit is lower."]:[],waits.length?["Not counted yet: "+list(waits)+"."]:[]); warn.hidden=!notes.length; warn.textContent=notes.join(" ");
      if(!show) return;
      const own={name:"This",type:"dish",portions:n,zeroVat:vat.value==="no",wastage:wa,targetGP:ta,lines:lines}, r=Object.assign({},own,{lines:lines.concat(pk>0?[{k:"x",n:"Packaging",q:n,c:pk,unit:"each"}]:[])}); now={own,pk,staff:mi>0};
      if(!(costW(r)>0)){ [tiles,near,sums,say].forEach(x=>{ x.hidden=true; }); return; }
      const rec=r2(recPrice(r)); r.price=pr||rec; const goal=pct(tgtOf(r)), gp=gpOf(r), more=holes.length?"Over ":"", less=holes.length?"Under ":"", taxed=vatOn()&&!r.zeroVat, each=n===1?"":" a portion";
      /* worked out from the rounded figures, so what's on the screen always adds up to the penny */
      const food=r2(recipeCalc(own).cost/n), base=r2(portionCost(r)), all=r2(costW(r)), ex=r2(exVat(r)), gross=r2(ex-all), staff=r2(mi/60*ra/n), left=r2(gross-staff), counted=mi>0&&rateOk;
      const tile=(t,v,s)=>el("div",{class:"stat"},el("span",{class:"small muted",text:t}),el("span",{class:"tv",text:v}),el("span",{class:"small muted",text:s}));
      tiles.replaceChildren(tile("It costs",more+money(all),(n===1?"":"a portion, ")+"with wastage"),tile(pr?"You’d charge":"Charge",(pr?"":more)+money(r.price),taxed?"with VAT":vatOn()?"no VAT on it":"no VAT added"),tile("You’d make",less+money(gross),(pr?less.toLowerCase():"")+pct(gp)+" gross profit"+each));
      const gap=pr?r2(pr-rec):0; near.textContent=!pr?"That price makes "+goal+", "+(ta==null?"your usual target":"the target you typed")+".":gap<0?"To make "+goal+" you’d need to charge "+money(rec)+", which is "+money(-gap)+" more.":gap>0?"That’s "+money(gap)+" more than you need to make "+goal+".":"That’s exactly the price that makes "+goal+"."; if(holes.length) near.textContent+=" That’s without the missing price"+(holes.length>1?"s":"")+"."; near.className=pr&&gap<0?"banner":"muted";
      const row=(t,v,big)=>[el("dt",{class:big?"big":"",text:t}),el("dd",{class:big?"big":"",text:v})], off=v=>"−"+money(v);
      sums.replaceChildren(...[...(n===1?[]:row("Ingredients for all "+n,money(recipeCalc(own).cost))),...row("Ingredients"+each,pence(food)),...(pk>0?row("Packaging"+each,money(r2(base-food))):[]),...row("Wastage, "+r2(wasteOf(r)*100)+"%",money(r2(all-base))),...row((holes.length?"Cost so far":"Cost")+each,money(all),true),
        ...row(taxed?"Price with VAT":"Price",money(r.price)),...(taxed?[...row("VAT in that",off(r2(r.price-ex))),...row("Price before VAT",money(ex))]:[]),...row("Cost",off(all)),...row("Gross profit"+each,money(gross),true),...(counted?[...row("Staff time"+each,off(staff)),...row("Left after staff time",money(left),true)]:[])]);
      say.textContent="Costs "+more.toLowerCase()+money(all)+each+". "+(pr?"At "+money(pr):"Charge "+more.toLowerCase()+money(rec)+(taxed?" with VAT":""))+(pr?" you’d make ":" and make ")+less.toLowerCase()+money(gross)+".";
    }

    /* ----- keeping it: opens the usual new recipe page with this filled in. Nothing is saved until they press Save there. ----- */
    function toDish(){
      if(!now) return; const o=now.own, d={portions:o.portions,price:num(price.value)||0,zeroVat:o.zeroVat,lines:o.lines}, lost=[now.pk>0&&"packaging",now.staff&&"staff time"].filter(Boolean); if(o.wastage!=null) d.wastage=o.wastage; if(o.targetGP!=null) d.targetGP=o.targetGP;
      const open=()=>{ closeDlg(); recipeDlg(null,"dish",d); }; if(!lost.length) return open();
      openDlg("Turn this into a dish",[el("p",{text:"The ingredients, portions and price go with it. The "+lost.join(" and ")+" won’t."+(now.pk>0?" To count packaging in a dish, add it as an ingredient first, then put it in the recipe.":"")})],[btnTo("Carry on",open,true),cancelBtn()]);
    }
    [makes,pack,mins,waste,target,price].forEach(x=>x.addEventListener("input",draw)); rate.addEventListener("input",()=>{ rateTyped=true; draw(); }); vat.addEventListener("change",draw);
    line();
    me.node=el("div",{class:"rcols calc"},
      el("div",null,
        el("section",{class:"card pad1"},el("div",{class:"cardh"},el("h3",{text:"What goes in it?"})),el("div",{class:"in stack"},el("p",{class:"small muted",text:"Type it like “250g chicken breast”, then pick the match. Cups and lids that are in HQ can go in here too."}),linesBox,el("div",{class:"bar"},another),field("How many portions does that make?",makes),say)),
        el("section",{class:"card pad1"},el("div",{class:"cardh"},el("h3",{text:"Anything else? (optional)"})),el("div",{class:"in stack"},field("Packaging for one portion, £ before VAT",pack),
          mayStaff()&&el("div",{class:"two"},field("Minutes of staff time for all of it",mins),field("Staff cost an hour, £",rate)),mayStaff()&&rateSay,mayKeep()&&keepRate, /* left out, not hidden, for a view-only sign-in: look.js greys out every box beside a hidden Save button */
          el("div",{class:"two"},field("Wastage, %",waste),field("Profit target, %",target)),vatW))),
      el("div",null,el("section",{class:"card pad1 answer"},el("div",{class:"cardh"},el("h3",{text:"The answer"})),el("div",{class:"in stack"},empty,warn,tiles,near,field("Try your own price, £"+(vatOn()?" with VAT if there is any":""),price),sums,
        el("div",{class:"bar"},make,el("button",{class:"btn quiet",type:"button",text:"Start again",onclick:()=>confirmDlg("Start again?","Everything typed here goes. Your recipes aren’t touched.","Start again",()=>{ kept=null; closeDlg(); render(); })}))))));
    me.draw=draw; return me;
  }
  function view(){
    if(!kept||kept.who!==S.me.id) kept=build(); kept.draw(); /* prices may have changed since it was last open */
    return [el("h2",{text:"Cost calculator"}),el("p",{class:"muted",text:"See what something would cost, what to charge and what you’d make. It uses today’s prices in HQ, and nothing is saved."}),kept.node];
  }
  return {view};
})();
