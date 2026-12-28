"use strict";
/* ---- The 14 allergens, for saying what is in a dish ----
   All 14 always show, in the same order. Press one and it asks: contains, or may contain. What the ingredients already say is filled in, and can be raised here but never brought down.
   One nobody has answered says so. It never reads as "not in it" unless the page knows that.
   at(k): {v, floor, why, none}. v is what has been said by hand ("yes", "may" or ""), floor is what can't be brought down here, why is where that comes from, none is what to say when there is nothing.
   set(k,v): someone has answered. Leave it out and the 14 are only for looking at. Then "Contains" is a red warning, as it is in the list: green with a tick means finished everywhere else in HQ. */
function algPick(at,set){
  const RANK={"":0,may:1,yes:2}, WORD={yes:"Contains",may:"May contain"}, SIGN={yes:set?"✓":"!",may:"M"}; let open="";
  const say=(k,v)=>{ open=""; set(k,v); draw(); const t=tiles.find(x=>x.k===k); if(t) t.top.focus({preventScroll:true}); };
  const tiles=ALLERGENS.map(([k,name])=>{
    const mark=el("span",{class:"algm","aria-hidden":"true"}), word=el("b"), why=el("span",{class:"small muted"}), body=[mark,el("span",null,el("span",{text:name}),word,why)], more=el("div",{class:"algo",role:"group","aria-label":name});
    const top=set?el("button",{type:"button",class:"algt",onclick:()=>{ open=open===k?"":k; draw(); }},body):el("div",{class:"algt"},body); return {k,name,mark,word,why,top,more,node:el("div",{class:"alg","data-alg":k},top,more)};
  });
  function draw(){ tiles.forEach(t=>{
    const s=at(t.k), floor=s.floor||"", v=RANK[s.v||""]>RANK[floor]?s.v:floor, locked=floor==="yes"; if(locked&&open===t.k) open=""; const on=open===t.k;
    t.node.className="alg"+(v?" "+v:"")+(on?" on":""); t.mark.textContent=SIGN[v]||""; t.word.textContent=WORD[v]||""; t.why.textContent=(v?s.why:s.none||"Nobody has said")||""; if(!set) return;
    t.top.disabled=locked; t.top.setAttribute("aria-expanded",String(on)); t.more.hidden=!on; if(!on){ t.more.replaceChildren(); return; }
    const b=(x,text,to)=>el("button",{type:"button",class:"chip pick","aria-pressed":String(!!x&&v===x),text:text,onclick:()=>say(t.k,to)});
    t.more.replaceChildren(b("yes","Contains","yes"),b("may","May contain",floor==="may"?"":"may"),...(v&&floor===""?[b("","Clear","")]:[]),...(floor==="may"?[el("span",{class:"small muted",text:v==="yes"?"Press “May contain” to put it back.":"This is already set. Only press “Contains” if it really is an ingredient."})]:[]));
  }); }
  draw(); return {node:el("div",{class:"algs"+(set?"":" see")},tiles.map(t=>t.node)),draw};
}
/* Where each allergen in some lines comes from: {yes:{milk:["Butter"]}, may:{nuts:["Flour"]}} */
function algFrom(lines){
  const yes={}, may={}, put=(o,k,n)=>{ const L=o[k]=o[k]||[]; if(!L.includes(n)) L.push(n); };
  (lines||[]).forEach(l=>{ const o=l.k==="r"?recById(l.id):l.k==="i"?ingById(l.id):null, n=o?o.name:l.n||"an old item", c=calcRecipe({name:n,lines:[l]},ingById,recById); c.contains.forEach(k=>put(yes,k,n)); c.may.forEach(k=>put(may,k,n)); });
  return {yes,may};
}
const algList=n=>n.slice(0,3).join(", ")+(n.length>3?" and "+(n.length-3)+" more":"");
/* What has been said by hand, as the two lists a recipe keeps */
function algHand(also,alsoMay){ const m=new Map(); (alsoMay||[]).forEach(k=>m.set(k,"may")); (also||[]).forEach(k=>m.set(k,"yes")); return {get:k=>m.get(k)||"",set:(k,v)=>{ v?m.set(k,v):m.delete(k); },list:v=>ALLERGENS.map(a=>a[0]).filter(k=>m.get(k)===v),key:()=>ALLERGENS.map(a=>m.get(a[0])||"-").join()}; }
