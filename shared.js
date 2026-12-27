/* ---- Shared by the app and the Google script, so both work out allergens and costs the same way ---- */
var ALLERGEN_KEYS=["celery","gluten","crustaceans","eggs","fish","lupin","milk","molluscs","mustard","peanuts","sesame","soya","sulphites","nuts"];
/* Cooked and reheated food has to stay at its temperature, not only touch it */
var needsHold=function(type){ return type==="cook"||type==="reheat"; };
function judge(type,v){
  if(type==="fridge") return v<=5?"ok":v<=8?"warn":"fail";
  if(type==="freezer") return v<=-18?"ok":v<=-15?"warn":"fail";
  if(type==="hot") return v>=63?"ok":"fail";
  if(type==="cook"||type==="reheat") return v>=75?"ok":"fail";
  if(type==="delivery") return v<=5?"ok":v<=8?"warn":"fail";
  if(type==="cooling") return v<=8?"ok":"fail";
  return "ok";
}
/* True only when all 14 allergens have an answer. A blank is "not checked", never "no". */
function allAnswered(d){ return ALLERGEN_KEYS.every(function(k){ return (d.contains||[]).indexOf(k)>=0||(d.may||[]).indexOf(k)>=0||(d.no||[]).indexOf(k)>=0; }); }
var labelChecked=function(i){ return !!(i&&i.algOk&&allAnswered(i)); };
var ingCost=function(i){ return i&&i.packQty>0?(i.packCost||0)/i.packQty:0; };
/* cost: known cost only. missing: lines here that can't be costed. subGap: sub-recipes with a gap inside.
   unchecked: ingredients whose label nobody has checked. unknown: things whose allergens can't be worked out at all. */
function calcRecipe(r,ingById,recById,depth){
  depth=depth||0;
  var out={cost:0,contains:new Set(),may:new Set(),use:{},missing:0,typed:0,subGap:0,unchecked:new Set(),unknown:new Set(),ids:new Set()};
  if(!r) return out;
  if(depth>6){ out.unknown.add(r.name); out.missing++; return out; }
  (r.also||[]).forEach(function(a){ out.contains.add(a); }); /* ticked by hand on the recipe, on top of what the ingredients say */
  if(r.held){ (r.held.contains||[]).forEach(function(a){ out.contains.add(a); }); (r.held.may||[]).forEach(function(a){ out.may.add(a); }); } /* warnings that stay until someone signs off taking them away */
  if(!(r.lines||[]).length){ out.unknown.add(r.name+" (no ingredients)"); }
  (r.lines||[]).forEach(function(l){
    (l.a||[]).forEach(function(a){ out.contains.add(a); });
    if(l.k==="x"){ out.cost+=(l.c||0)*(l.q||0); out.typed++; out.unknown.add(l.n||"typed item"); return; }
    if(l.k==="r"){
      var sub=recById(l.id); if(!sub){ out.missing++; out.unknown.add(l.n||"missing sub-recipe"); return; }
      var c=calcRecipe(sub,ingById,recById,depth+1), f=(l.q||0)/(sub.portions||1);
      c.contains.forEach(function(a){out.contains.add(a);}); c.may.forEach(function(a){out.may.add(a);});
      c.unchecked.forEach(function(a){out.unchecked.add(a);}); c.unknown.forEach(function(a){out.unknown.add(a);}); c.ids.forEach(function(a){out.ids.add(a);});
      if(c.missing||c.typed||c.subGap||!(sub.lines||[]).length) out.subGap++;
      if(l.u){ out.missing++; return; }
      out.cost+=c.cost*f; for(var id in c.use) out.use[id]=(out.use[id]||0)+c.use[id]*f;
      return;
    }
    var i=ingById(l.id); if(!i){ out.missing++; out.unknown.add(l.n||"missing ingredient"); return; }
    out.ids.add(i.id); if(!labelChecked(i)) out.unchecked.add(i.id);
    (i.contains||[]).forEach(function(a){out.contains.add(a);}); (i.may||[]).forEach(function(a){out.may.add(a);});
    if(l.u&&l.u!==i.base){ out.missing++; return; }
    out.use[i.id]=(out.use[i.id]||0)+(l.q||0);
    if(!(i.packQty>0)||!(i.packCost>0)) out.missing++;
    out.cost+=ingCost(i)*(l.q||0);
  });
  out.contains.forEach(function(a){out.may.delete(a);});
  return out;
}
/* Changes if an allergen OR an ingredient changes, so a swap always clears the dish's "checked" mark. */
function algSig(c){ return Array.from(c.contains).sort().join(",")+"|"+Array.from(c.may).sort().join(",")+"|"+Array.from(c.ids).sort().join(","); }
var algReady=function(c){ return !c.unchecked.size&&!c.unknown.size; };
/* A monthly review question: which answer is the good one, or "text" for one you type. The last letter of its id says. */
function mqType(id){ var c=/^nmq\d+[nt]$/.test(id)?String(id).slice(-1):"y"; return c==="n"?"no":c==="t"?"text":"yes"; }

/* The café started its sales fresh in 2027. Nothing older is kept here. */
var SALES_FROM="2027-01-01", TOO_EARLY="Sales on HQ start from 1 January 2027.";
