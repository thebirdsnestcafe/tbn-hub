/* What is still left to do on a day before it is signed off. The page and Google both use this file, so nobody is refused for something the page didn't show.
   Cooking and hot holding are never "left": they are only written down when that food is made. */
var DayGaps=(function(){
  var NAMES={open:"Opening checks",close:"Closing checks",clean:"Cleaning checks",deep:"Kitchen deep clean",temps:"Fridge and freezer temperatures",cool:"Food still cooling",fix:"No fix written down",delivery:"Delivery not finished"};
  /* The kitchen deep clean is one job a night, Tuesday to Friday. Sunday is 0. Our own rule, not the law. "Not enough time" and "Couldn’t be done today" are answers too, so a night is only left when nothing at all was written down. */
  var DEEP_NIGHTS=[2,3,4,5], deepDue=function(day){ return DEEP_NIGHTS.indexOf(new Date(day+"T12:00:00Z").getUTCDay())>=0; };
  var TEMPS=2, APART=2*36e5, some=function(L){ return L.slice(0,4).join(", ")+(L.length>4?" and "+(L.length-4)+" more":""); };
  /* How many times round a fridge has been checked. A second look within two hours, such as after a warm reading, is the same round, so the afternoon one is still asked for. */
  function rounds(times){ var n=0, from=null; times.slice().sort(function(a,b){return a-b;}).forEach(function(t){ if(from===null||t-from>=APART){ n++; from=t; } }); return n; }
  function tempRounds(en){ var at={}, n={}, k; for(k in en) if(en[k]&&en[k].kind==="temp") (at[en[k].unit]=at[en[k].unit]||[]).push(en[k].at||0); for(k in at) n[k]=rounds(at[k]); return n; }
  /* The fridges to check. If every one is marked as not in use they are all still owed, so a day with nothing checked is never called finished. */
  function inUse(units,en){ var on=(units||[]).filter(function(u){ return !en["n_"+u.id]; }); return on.length?on:units||[]; }
  /* x: {en: that day's records by key, lists: {open:[ids],close:[ids],clean:[ids],deep:[ids]}, units:[{id,name}], deepOff: not a deep clean night, deliveries:[{id,supplier,done}]} */
  function left(x){
    var out=[], en=x.en||{}, k, e, add=function(kind,say,id){ out.push({k:kind,t:NAMES[kind],say:say,id:id||""}); };
    ["open","temps","clean","deep","close"].forEach(function(l){
      if(l==="temps"){ var n=tempRounds(en), short, off=(x.units||[]).length>0&&(x.units||[]).every(function(u){ return en["n_"+u.id]; });
        if(off){ if(x.units.some(function(u){ return (n[u.id]||0)<TEMPS; })) add(l,"Every fridge and freezer is marked as not in use"); return; }
        short=(x.units||[]).filter(function(u){ return !en["n_"+u.id]&&(n[u.id]||0)<TEMPS; }).map(function(u){ return u.name+" ("+(n[u.id]||0)+" of "+TEMPS+")"; }); if(short.length) add(l,Object.keys(n).length?some(short):"Not started"); return; }
      var ids=(x.lists||{})[l]||[], todo=ids.filter(function(id){ return !en["c_"+id]; }).length; if(!todo||(l==="deep"&&x.deepOff)) return;
      add(l,l==="deep"?"Nothing written down yet":todo===ids.length?"Not started":todo+" of "+ids.length+" not answered"); });
    var hot=[], bare=[]; for(k in en){ e=en[k]; if(!e) continue; if(e.kind==="cool"&&e.type==="start"&&!en["cf_"+k.slice(3)]) hot.push(e.label); if(e.status==="fail"&&!String(e.action||"").trim()) bare.push(e.label); }
    if(hot.length) add("cool",some(hot)+": no finish temperature"); if(bare.length) add("fix",some(bare));
    (x.deliveries||[]).forEach(function(d){ if(!d.done) add("delivery",d.supplier+": questions not finished",d.id); });
    return out;
  }
  /* How far through the day everyone is. Each question, each of the two temperatures, each food cooling and each delivery is one step. It only says 100 when nothing at all is left. */
  function progress(x){
    var done=0, total=0, en=x.en||{}, k, n=tempRounds(en), add=function(d,t){ done+=d; total+=t; };
    ["open","clean","close"].forEach(function(l){ var ids=(x.lists||{})[l]||[]; add(ids.filter(function(id){ return en["c_"+id]; }).length,ids.length); });
    var deep=(x.lists||{}).deep||[]; if(deep.length&&!(x.deepOff&&!deep.some(function(id){ return en["c_"+id]; }))) add(deep.every(function(id){ return en["c_"+id]; })?1:0,1);
    for(k in en){ if(!en[k]) continue; if(en[k].kind==="cool"&&en[k].type==="start") add(en["cf_"+k.slice(3)]?1:0,1); }
    inUse(x.units,en).forEach(function(u){ add(Math.min(TEMPS,n[u.id]||0),TEMPS); });
    (x.deliveries||[]).forEach(function(d){ add(d.done?1:0,1); });
    var L=left(x); return {left:L,done:done,total:total,pct:L.length?Math.min(99,Math.floor(100*done/(total||1))):100};
  }
  /* A reason has to be words. "." or "n/a" tells nobody anything. */
  function says(t){ var w=String(t||"").toLowerCase().replace(/[^\p{L}]/gu,""); return w.length>2&&!/^(na)+$/.test(w)&&!/^(.)\1*$/.test(w)&&["none","nothing","notapplicable","test","asdf","tbc","dunno","idontknow"].indexOf(w)<0; }
  /* Readings outside the safe limit that day, and how many problems were reported. Signing off can still say nothing went wrong, but has to say why. */
  function odd(en){
    var bad=[], slow=[], told=0, k, e; for(k in en||{}){ e=en[k]; if(!e) continue; if(e.kind==="problem"||(e.kind==="log"&&(["maintenance","pest","accident","complaint"].indexOf(e.type)>=0||(e.type==="recall"&&e.unit!=="none"&&e.unit!=="batch")))){ told++; continue; } if(e.status!=="fail") continue;
      if(e.kind==="cool") slow.push(e.label); else if(["temp","probe"].indexOf(e.kind)>=0) bad.push(e.label+(typeof e.value==="number"?" "+e.value+"°C":"")); }
    return [bad.length?"outside the safe limit: "+some(bad):"",slow.length?"not cooled safely: "+some(slow):"",told?told+(told===1?" problem":" problems")+" reported":""].filter(Boolean).join(". ");
  }
  return {deepDue:deepDue,left:left,progress:progress,rounds:rounds,inUse:inUse,APART:APART,says:says,odd:odd};
})();
