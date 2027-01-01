/* ---- Shared by the app and the Google script, so both work out allergens and costs the same way ---- */
var ALLERGEN_KEYS=["celery","gluten","crustaceans","eggs","fish","lupin","milk","molluscs","mustard","peanuts","sesame","soya","sulphites","nuts"];
/* Cooked and reheated food has to stay at its temperature, not only touch it */
var needsHold=function(type){ return type==="cook"||type==="reheat"; };
function judge(type,v){
  if(type==="fridge") return v<=8?"ok":"fail"; /* the café decided on 29 Dec 2026: anything up to the legal limit is fine */
  if(type==="freezer") return v<=-18?"ok":v<=-15?"warn":"fail";
  if(type==="hot") return v>=63?"ok":"fail";
  if(type==="cook"||type==="reheat") return v>=75?"ok":"fail";
  if(type==="delivery") return v<=5?"ok":v<=8?"warn":"fail";
  if(type==="cooling") return v<=8?"ok":"fail";
  return "ok";
}
/* ---- Temperatures on a delivery ----
   They sit on the delivery question that asks about chilled or frozen food, as c (chilled) and f (frozen).
   Chilled: 8°C or colder, the legal limit and the café's own plan. Frozen: −18°C or colder, and the law lets quick-frozen food rise to −15°C for a short time on the road, so it is only out when warmer than that. */
var coldQ=function(t){ return /\b(chilled|frozen)\b/i.test(String(t||"")); };
var COLD={c:"Chilled food",f:"Frozen food"};
var coldOut=function(k,v){ return k==="f"?v>-15:v>8; };
/* The readings on one answer, or on every answer of a delivery */
function coldReads(a){ return ["c","f"].filter(function(k){ return a&&typeof a[k]==="number"; }).map(function(k){ return {k:k,what:COLD[k],v:a[k],out:coldOut(k,a[k]),by:a.by,at:a.at,x:a.x||""}; }); }
function deliveryReads(d){ return (d&&Array.isArray(d.answers)?d.answers:[]).reduce(function(L,a){ return L.concat(coldReads(a)); },[]); }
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
  (r.alsoMay||[]).concat(r.askedMay||[]).forEach(function(a){ out.may.add(a); }); /* "may contain", said by hand, or suggested and waiting for an answer. Anything that really is in there wins, below. */
  if(r.held){ (r.held.contains||[]).forEach(function(a){ out.contains.add(a); }); (r.held.may||[]).forEach(function(a){ out.may.add(a); }); } /* warnings that stay until someone signs off taking them away */
  (r.asked||[]).forEach(function(a){ out.contains.add(a); }); /* someone says it is in there, and nobody has answered yet */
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
/* A recipe's lines with someone's changes made: q a new amount, out taken out, in added. null when a line they changed isn't there any more, or has a different amount now. */
function tweakLines(lines,ops){
  var L=(lines||[]).map(function(l){return Object.assign({},l);}), n=L.length, used={}, ok=true;
  (ops||[]).forEach(function(o){
    if(o.a==="in"){ L.push(o.k==="x"?{k:"x",n:o.n,q:o.q,c:0,unit:o.unit||""}:{k:o.k,id:o.id,q:o.q}); return; }
    for(var i=0;i<n;i++) if(!used[i]&&L[i].k===o.k&&(o.k==="x"?L[i].n===o.n:L[i].id===o.id)&&L[i].q===o.was) break; if(i>=n){ ok=false; return; }
    used[i]=1; if(o.a==="out") L[i]._out=1; else L[i].q=o.q; });
  return ok?L.filter(function(l){return !l._out;}):null;
}
/* Changes if an allergen OR an ingredient changes, so a swap always clears the dish's "checked" mark. */
function algSig(c){ return Array.from(c.contains).sort().join(",")+"|"+Array.from(c.may).sort().join(",")+"|"+Array.from(c.ids).sort().join(","); }
var algReady=function(c){ return !c.unchecked.size&&!c.unknown.size; };
/* A monthly review question: which answer is the good one, or "text" for one you type. The last letter of its id says. */
function mqType(id){ var c=/^nmq\d+[nt]$/.test(id)?String(id).slice(-1):"y"; return c==="n"?"no":c==="t"?"text":"yes"; }

/* Does this thing on the home rota fall on day k (yyyy-mm-dd)? hols are the school holidays, which only stop things marked term. */
function famFalls(d,k,hols){
  if(!d.day||k<d.day||(d.until&&k>d.until)) return false; if(!d.repeat) return k===d.day;
  if(d.term&&(hols||[]).some(function(h){ return k>=h.from&&k<=h.to; })) return false; if(((d.ex||{})[k]||{}).skip) return false;
  var n=function(x){ var p=x.split("-"); return Date.UTC(+p[0],p[1]-1,+p[2])/864e5; }, a=d.day.split("-").map(Number), b=k.split("-").map(Number), last=new Date(Date.UTC(b[0],b[1],0)).getUTCDate(), dom=b[2]===Math.min(a[2],last);
  if(d.repeat==="days") return String(d.days).indexOf(String(new Date(k+"T12:00:00Z").getUTCDay()||7))>=0;
  if(d.repeat==="week") return (n(k)-n(d.day))%7===0; if(d.repeat==="2week") return (n(k)-n(d.day))%14===0;
  return d.repeat==="month"?dom:d.repeat==="year"?dom&&a[1]===b[1]:false;
}

/* Hours a shift is paid for. RotaCloud takes 30 minutes off each shift longer than 6 hours for the unpaid break, and so does HQ, so planned and worked hours can be compared. */
function planHours(s){ if(!s) return 0; if(s.parts&&s.parts.length) return s.parts.reduce(function(n,p){ return n+planHours({s:p.s,e:p.e}); },0); if(!s.s||!s.e) return 0; var a=s.s.split(":"), b=s.e.split(":"), h=Math.max(0,(b[0]*60+ +b[1]-a[0]*60-a[1])/60); return h>6?h-.5:h; }

/* The café started its sales fresh in 2027. Nothing older is kept here. */
var SALES_FROM="2027-01-01", TOO_EARLY="Sales on HQ start from 1 January 2027.";
/* The return to work form, before it can be finished. The questions are found by their words, so the form can be changed. A question that has been taken out isn't asked for.
   miss: the first health question still to answer, or -1. bad: why they can't work with food yet, or "". */
function rtwHealth(fields,answers){
  var A=answers||{}, at=function(re,not){ for(var i=0;i<(fields||[]).length;i++) if(fields[i].t==="yesno"&&re.test(fields[i].q)&&!(not&&not.test(fields[i].q))) return i; return -1; }, set=function(i){ return A[i]==="yes"||A[i]==="no"; };
  var ill=at(/diarrhoea/i,/48 hours/i), clear=at(/48 hours/i), well=at(/well enough/i), miss=-1; if(ill>=0&&!set(ill)) miss=ill; else if(clear>=0&&(ill<0||A[ill]==="yes")&&!set(clear)) miss=clear; else if(well>=0&&!set(well)) miss=well;
  return {ill:ill,clear:clear,well:well,miss:miss,bad:clear>=0&&A[clear]==="no"?"They can’t work with food yet, because they need to be clear of it for 48 hours. Tell a director now.":well>=0&&A[well]==="no"?"They can’t work with food yet, because they don’t feel well enough. Tell a director now.":""};
}

/* ---- What a stock count says was used ----
   counts: the counts sent from one list, oldest first. What was used between two counts is what was there, plus what came in, less what is left.
   A gap where nobody said what came in is left out rather than guessed at. The latest four gaps make the usual amount, so it keeps up when things change.
   left: the latest count. per: the usual amount a day, or null when it isn't known yet. last: the latest gap. odd: more was there than there could have been. */
function countUse(counts,id){
  var prev=null, got=0, known=true, runs=[], odd=false, out={left:null,at:0,per:null,last:null,odd:false,runs:0};
  (counts||[]).forEach(function(c){ var r=(c.items||[]).filter(function(i){ return i.id===id; })[0]; if(!r) return;
    if(prev){ if(!c.came) known=false; else got+=r.g||0; } if(r.q===null||r.q===undefined) return; out.left=r.q; out.at=c.at;
    if(prev){ var days=(c.at-prev.at)/864e5; if(days<1.5) return; /* counted again straight away, so it is the same gap */
      var used=prev.q+got-r.q; odd=known&&used<-0.001; out.last=known&&!odd?{used:Math.round(used*100)/100,days:days}:null; if(out.last) runs.push(out.last); }
    prev={q:r.q,at:c.at}; got=0; known=true; });
  var L=runs.slice(-4), days=L.reduce(function(t,x){ return t+x.days; },0); if(L.length) out.per=Math.max(0,L.reduce(function(t,x){ return t+x.used; },0)/days); out.odd=odd; out.runs=runs.length; return out;
}
/* What one line of a count is counted in, and which part of the list it sits in. Cakes are counted by the box, and a part box counts as a full one. Lists from before this still say "cakes". */
function countUnit(u){ return /^cakes?$/i.test(String(u||"").trim())?"boxes":String(u||"").trim(); }
function countOne(u){ return /(x|sh|ch|ss)es$/i.test(u)?u.slice(0,-2):u.replace(/s$/,""); }
function countSaid(q,u){ u=countUnit(u); return q+(u?" "+(q===1?countOne(u):u):""); }
var COUNT_PARTS=["Cakes","Coffee"];
function countPart(i){ return COUNT_PARTS.indexOf(i.s)>=0?i.s:i.s==="-"?"":/^(cakes?|box(es)?)$/i.test(String(i.u||"").trim())?"Cakes":/^bags?$/i.test(String(i.u||"").trim())?"Coffee":""; }
function countWhole(i){ return countPart(i)==="Cakes"; }
function countWeekCake(i){ return /^cake of the week$/i.test(String(i.t||"").trim()); }
/* How many to get so it lasts this many weeks: whole packs, and never less than none. */
function countBuyFor(per,left,weeks){ return Math.max(0,Math.ceil(per*7*weeks-(left||0)-1e-6)); }
/* A pack that can be opened: "24 x 330ml" holds 24, and so do "Case (24 x 330ml)", "Case of 24 x 330ml", "1 x 24x330ml" and "4 x 6x330ml". Null when it is only ever one thing, or is sold by weight, such as "Bag (10kg)". */
function openPack(pack){
  var p=String(pack||"").trim().replace(/^(?:case|box|tray|pack) ?\((\d{1,4})\)$/i,"case of $1").replace(/^(?:case|box|tray|pack) ?\((\d{1,4}\s*[x×].+)\)$/i,"$1").replace(/^(?:case|box|tray|pack) of (?=\d{1,4}\s*[x×])/i,"").replace(/^1\s*[x×]\s*(?=\d{1,4}\s*[x×])/i,"");
  var two=/^(\d{1,4})\s*[x×]\s*(\d{1,4})\s*[x×]\s*(.+)$/i.exec(p); if(two) return {n:two[1]*two[2],of:two[3]};
  var m=/^(\d{1,4})\s*[x×]\s*(.+)$/i.exec(p)||/^case of (\d{1,4})()$/i.exec(p)||/^(\d{1,4}) (eggs|pack)$/i.exec(p), n=m?+m[1]:0; return n>1?{n:n,of:!m[2]||/^pack$/i.test(m[2])?"singles":m[2]}:null;
}
/* ---------- who sees what, person by person ----------
   Everything the owner can switch for one person, and what is normal for each role: 0 hidden, 1 only look, 2 on. look: it can also be set to "only look".
   Directors see everything, so they have no switches. Allergens, daily checks, problems, adding to the accident book and urgent notices are always on, and pay, HR files, PINs, sales, costs and profit are always directors only, so none of those are here.
   Both halves use this list: src/sees.js decides what is sent and saved, web/sees.js draws the switches. */
var SEES={
  prep:{g:"Kitchen",n:"Prep sheet",say:"What to make today",M:2,C:2,K:2,T:0},
  waste:{g:"Kitchen",n:"Waste",say:"Write down what’s thrown away",M:2,C:2,K:2,T:0},
  weekdone:{g:"Kitchen",n:"Finish the week",say:"The end of week sign-off",M:2,C:0,K:0,T:0},
  onmenu:{g:"Menu",n:"On the menu",say:"Which dishes are on",look:1,M:0,C:2,K:0,T:0},
  recipes:{g:"Menu",n:"Recipes",say:"How to make each dish",M:2,C:2,K:0,T:0},
  ingredients:{g:"Menu",n:"Ingredients",say:"Packs and allergen labels",look:1,M:2,C:2,K:0,T:0},
  costs:{g:"Menu",n:"What food costs",say:"Costs and prices of dishes and ingredients",M:0,C:2,K:0,T:0},
  order:{g:"Stock",n:"Orders",say:"Orders, low stock and suppliers",M:2,C:2,K:0,T:0},
  counts:{g:"Stock",n:"Stock counts",say:"Saturday and Costco counts",M:2,C:0,K:0,T:0},
  rota:{g:"Team and inspections",n:"Team rota",say:"Everyone’s shifts, never pay",look:1,M:1,C:0,K:0,T:0},
  learn:{g:"Team and inspections",n:"Staff training",say:"Everyone’s menu tests and lessons",M:2,C:0,K:0,T:0},
  eho:{g:"Team and inspections",n:"EHO inspection",say:"The records an inspector asks for",M:2,C:2,K:0,T:0}};
/* st is the main settings. chefCosts is the old switch for every chef, so a café that had turned it off stays that way. */
function seeNormal(id,role,st){ if(role==="Director") return 2; if(id==="costs"&&role==="Chef"&&st&&st.chefCosts===false) return 0; var x=SEES[id], k=String(role||"Team").charAt(0); return x?x[k]||0:0; }
/* A level somebody could really be on */
function seeLevel(id,v){ var x=SEES[id]; return !!x&&(v===0||v===2||(v===1&&!!x.look)); }
