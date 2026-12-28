/* What is still left to do on a day before it is signed off. The page and Google both use this file, so nobody is refused for something the page didn't show.
   Cooking and hot holding are never "left": they are only written down when that food is made. */
var DayGaps=(function(){
  var NAMES={open:"Opening checks",close:"Closing checks",clean:"Cleaning checks",deep:"Kitchen deep clean",temps:"Fridge and freezer temperatures",cool:"Food still cooling",fix:"No fix written down",delivery:"Delivery not finished"};
  var TEMPS=2, some=function(L){ return L.slice(0,4).join(", ")+(L.length>4?" and "+(L.length-4)+" more":""); };
  /* x: {en: that day's records by key, lists: {open:[ids],close:[ids],clean:[ids],deep:[ids]}, units:[{id,name}], deepDone: a deep clean in the last week, deliveries:[{id,supplier,done}]} */
  function left(x){
    var out=[], en=x.en||{}, k, e, add=function(kind,say,id){ out.push({k:kind,t:NAMES[kind],say:say,id:id||""}); };
    ["open","temps","clean","deep","close"].forEach(function(l){
      if(l==="temps"){ var n={}, short; for(k in en) if(en[k]&&en[k].kind==="temp") n[en[k].unit]=(n[en[k].unit]||0)+1;
        short=(x.units||[]).filter(function(u){ return !en["n_"+u.id]&&(n[u.id]||0)<TEMPS; }).map(function(u){ return u.name+" ("+(n[u.id]||0)+" of "+TEMPS+")"; }); if(short.length) add(l,Object.keys(n).length?some(short):"Not started"); return; }
      var ids=(x.lists||{})[l]||[], todo=ids.filter(function(id){ return !en["c_"+id]; }).length; if(!todo||(l==="deep"&&x.deepDone)) return;
      add(l,l==="deep"?"Not done in the last week":todo===ids.length?"Not started":todo+" of "+ids.length+" not answered"); });
    var hot=[], bare=[]; for(k in en){ e=en[k]; if(!e) continue; if(e.kind==="cool"&&e.type==="start"&&!en["cf_"+k.slice(3)]) hot.push(e.label); if(e.status==="fail"&&!String(e.action||"").trim()) bare.push(e.label); }
    if(hot.length) add("cool",some(hot)+": no finish temperature"); if(bare.length) add("fix",some(bare));
    (x.deliveries||[]).forEach(function(d){ if(!d.done) add("delivery",d.supplier+": questions not finished",d.id); });
    return out;
  }
  /* How far through the day everyone is. Each question, each of the two temperatures, each food cooling and each delivery is one step. It only says 100 when nothing at all is left. */
  function progress(x){
    var done=0, total=0, en=x.en||{}, k, n={}, add=function(d,t){ done+=d; total+=t; };
    ["open","clean","close"].forEach(function(l){ var ids=(x.lists||{})[l]||[]; add(ids.filter(function(id){ return en["c_"+id]; }).length,ids.length); });
    var deep=(x.lists||{}).deep||[]; if(deep.length) add(x.deepDone||deep.every(function(id){ return en["c_"+id]; })?1:0,1);
    for(k in en){ if(!en[k]) continue; if(en[k].kind==="temp") n[en[k].unit]=(n[en[k].unit]||0)+1; if(en[k].kind==="cool"&&en[k].type==="start") add(en["cf_"+k.slice(3)]?1:0,1); }
    (x.units||[]).forEach(function(u){ if(!en["n_"+u.id]) add(Math.min(TEMPS,n[u.id]||0),TEMPS); });
    (x.deliveries||[]).forEach(function(d){ add(d.done?1:0,1); });
    var L=left(x); return {left:L,done:done,total:total,pct:L.length?Math.min(99,Math.floor(100*done/(total||1))):100};
  }
  return {left:left,progress:progress};
})();
