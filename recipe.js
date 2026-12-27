/* Making a recipe: finding an ingredient by typing a few letters */
/* A box you type in, with the matches under it. value is "i:<id>" for an ingredient or "r:<id>" for a sub-recipe, or "" until one is picked. */
let pickerN=0;
function itemPicker({value,name,skip,onpick}){
  const SHOW=8, id="pick"+(++pickerN); let pool=null;
  const nameOf=v=>{ const [k,x]=v.split(":"), o=k==="r"?recById(x):ingById(x); return o?o.name:""; };
  const items=()=>{ if(pool) return pool; const used=usageMap(); return pool=[...S.recipes.filter(r=>r.type==="prep"&&r.id!==skip).map(r=>({v:"r:"+r.id,name:r.name,more:"Sub-recipe",hay:r.name.toLowerCase(),used:true})),
    ...S.ingredients.filter(i=>i.use!==false).map(i=>({v:"i:"+i.id,name:i.name,more:[i.supplier,i.pack].filter(Boolean).join(" · "),hay:(i.name+" "+(i.supplier||"")).toLowerCase(),used:used.has(i.id)}))]; };
  const box=el("input",{type:"text",role:"combobox",autocomplete:"off",autocapitalize:"off",spellcheck:"false","aria-expanded":"false","aria-controls":id,"aria-autocomplete":"list","aria-label":"Ingredient or sub-recipe",placeholder:"Type to search"});
  const list=el("div",{class:"picks",id,role:"listbox",hidden:true}); let val=value||"", at=-1, hits=[];
  const label=()=>val?nameOf(val)||(name||"Missing item")+" (not in the list)":"";
  box.value=label();
  /* every word typed has to be there; names that start with it come first, then things already used in recipes */
  function find(t){
    const w=t.toLowerCase().split(/\s+/).filter(Boolean); if(!w.length) return [];
    const score=x=>{ const n=x.name.toLowerCase(); return (n.startsWith(w[0])?0:(" "+n).includes(" "+w[0])?1:n.includes(w[0])?2:3)*2+(x.used?0:1); };
    return items().filter(x=>w.every(p=>x.hay.includes(p))).map(x=>[score(x),x]).sort((a,b)=>a[0]-b[0]||a[1].name.localeCompare(b[1].name)).map(x=>x[1]);
  }
  function shut(){ list.hidden=true; at=-1; box.setAttribute("aria-expanded","false"); box.removeAttribute("aria-activedescendant"); }
  function mark(n){ at=n; [...list.querySelectorAll("[role=option]")].forEach((b,i)=>{ b.setAttribute("aria-selected",String(i===n)); if(i===n){ box.setAttribute("aria-activedescendant",b.id); b.scrollIntoView({block:"nearest"}); } }); }
  function pick(x){ val=x.v; box.value=x.name; shut(); onpick(); }
  function draw(){
    const t=box.value.trim(), all=find(t); hits=all.slice(0,SHOW);
    if(!t){ shut(); return; }
    list.replaceChildren(...(hits.length?hits.map((x,i)=>el("button",{type:"button",role:"option",tabindex:"-1",id:id+"-"+i,"aria-selected":"false",onmousedown:e=>e.preventDefault(),onclick:()=>pick(x)},el("span",{text:x.name}),el("span",{class:"small muted",text:x.more}))):[el("p",{class:"small muted",text:"Nothing matches “"+t+"”. Try fewer letters."})]),
      ...(all.length>SHOW?[el("p",{class:"small muted",text:(all.length-SHOW)+" more. Type a bit more to narrow it down."})]:[]));
    list.hidden=false; box.setAttribute("aria-expanded","true"); mark(hits.length?0:-1); if(innerWidth<640) box.scrollIntoView({block:"start"}); /* leaves room for the matches above a phone keyboard */
  }
  box.addEventListener("input",()=>{ if(val){ val=""; onpick(true); } draw(); });
  box.addEventListener("focus",()=>{ if(val) box.select(); });
  box.addEventListener("blur",shut);
  box.addEventListener("keydown",e=>{
    if(list.hidden){ if(e.key==="ArrowDown"&&!val) draw(); return; }
    if(e.key==="ArrowDown"||e.key==="ArrowUp"){ e.preventDefault(); if(hits.length) mark((at+(e.key==="ArrowDown"?1:hits.length-1))%hits.length); }
    else if(e.key==="Enter"){ e.preventDefault(); if(hits[at]) pick(hits[at]); }
    else if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); shut(); }
  });
  return {box,list,get value(){return val;},label,typed:()=>box.value.trim()};
}
