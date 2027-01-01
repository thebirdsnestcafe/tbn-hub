"use strict";
/* ---- Which temperature checks each dish needs ----
   Chosen on the dish: cooking or reheating, cooling record, hot holding, or none. Only ticked dishes that are on the menu come up in those three lists.
   Foods typed into a list by hand (Edit the checklists) stay. One with the same name as a dish follows that dish once its checks are chosen, and keeps its own id, so its older readings stay with it.
   A dish nobody has chosen for is never left out: it waits at the bottom of each list.
   "Not today" takes a food off one list for one day. It's a record like any other: who, when, and it's back the next day. A reading always beats it. */
const DishChecks=(()=>{
  const L=["cook","cool","hothold"], NAME={cook:"Cooking or reheating",cool:"Cooling record",hothold:"Hot holding"}, OFF={cook:"not cooked or reheated",cool:"not cooled down",hothold:"not kept hot"};
  const of=r=>{ const p=String(r&&r.probes||""); return !p?null:p==="none"?[]:L.filter(k=>p.split(",").includes(k)); }, called=r=>r.menuName||r.name, say=r=>{ const c=of(r); return !c?"Not chosen yet":c.length?c.map(k=>NAME[k]).join(", "):"None needed"; };
  /* "Shin of Beef (new) Nov 26" and "Shin of beef" are the same dish. "Thai massaman (tofu)" and "Thai massaman" aren't. */
  const seen=new Map(), norm=t=>{ t=String(t||""); if(!seen.has(t)) seen.set(t,t.toLowerCase().replace(/[^a-z0-9]+/g," ").replace(/\b((jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec) ?\d{2,4}|20\d\d|new|old)\b/g," ").split(" ").filter(Boolean).map(w=>w.replace(/([^s])s$/,"$1")).join(" ")); return seen.get(t); };
  const isIt=(r,text)=>{ const t=norm(text); return !!t&&(norm(r.name)===t||norm(r.menuName)===t); }, dishes=()=>S.recipes.filter(r=>r.type==="dish"), typed=l=>checkList().filter(c=>c.list===l);
  const reads=(l,e)=>!!e&&(l==="cook"?e.kind==="probe"&&(e.type==="cook"||e.type==="reheat"):l==="hothold"?e.kind==="probe"&&e.type==="hot":e.kind==="cool"&&e.type==="start");

  /* ---------- the three lists ---------- */
  function build(l,day){
    const D=dishes(), used=new Set(), out=[];
    /* only a dish that is on the menu can take a typed food's place. If two dishes have its name they are listed themselves, so the record says which */
    typed(l).forEach(c=>{ const live=D.filter(r=>onMenu(r)&&isIt(r,c.text)); if(live.length&&live.every(of)&&(live.length>1||!of(live[0]).includes(l))) return; live.forEach(r=>used.add(r.id)); out.push(c); });
    D.forEach(r=>{ if(onMenu(r)&&!used.has(r.id)&&(of(r)||[]).includes(l)) out.push({id:r.id,list:l,text:called(r)}); });
    /* anything written down that day stays, whatever has been changed since, so a food still cooling is never lost */
    Object.values(enOf(day)).forEach(e=>{ if(e&&e.unit&&(reads(l,e)||e.kind==="off"&&e.list===l)&&!out.some(x=>x.id===e.unit)) out.push({id:e.unit,list:l,text:e.kind==="off"?e.label.replace(": "+OFF[l],""):e.label}); });
    /* everything else we sell, so a one-off can always be written down. The ones nobody has chosen for come first, then the other dishes, ones just taken off the menu included, then foods typed in for the other two lists */
    const rest=D.filter(r=>(onMenu(r)||of(r))&&!used.has(r.id)&&!out.some(x=>x.id===r.id)), row=r=>({id:r.id,list:l,text:called(r)}), none=rest.filter(r=>!of(r));
    const last=none.concat(rest.filter(of)).map(row), names=new Set(out.concat(last).map(x=>norm(x.text))); L.filter(k=>k!==l).flatMap(typed).forEach(c=>{ const n=norm(c.text); if(!names.has(n)){ names.add(n); last.push({id:c.id,list:l,text:c.text}); } });
    return {out,none:none.map(row),rest:last};
  }
  const items=(l,day)=>{ const b=build(l,day||today()); return b.out.length?b.out:b.rest; }, more=(l,day)=>{ const b=build(l,day); return b.out.length?b.rest:[]; }, unset=(l,day)=>build(l,day).none;
  const key=(l,id)=>"n_"+l+"_"+id, off=(l,id,day)=>{ const e=enOf(day)[key(l,id)]; return e&&!readings(l,id,day).length?e:null; }, offs=(l,day)=>items(l,day).filter(x=>off(l,x.id,day)).length;
  function flip(l,x,day){ if(!needWho(()=>flip(l,x,day))){ render(); return; } const was=off(l,x.id,day); logEntry(key(l,x.id),was?null:{kind:"off",list:l,unit:x.id,label:x.text+": "+OFF[l],status:"ok"},{day}); }

  /* ---------- choosing ---------- */
  function picker(v,done){ /* v: null for not chosen, or a list */
    let now=v?[...v]:null; const box=el("div",{class:"chips dcpick"}), b=(t,on,fn)=>el("button",{class:"chip",type:"button","aria-pressed":String(on),text:t,onclick:()=>{ const i=[...box.children].indexOf(document.activeElement); fn(); draw(); if(box.children[i]) box.children[i].focus(); if(done) done(now); }});
    const draw=()=>box.replaceChildren(...L.map(k=>b(NAME[k],!!now&&now.includes(k),()=>{ const s=now||[]; now=s.includes(k)?s.filter(x=>x!==k):L.filter(x=>x===k||s.includes(x)); if(!now.length) now=null; })),b("None of these",!!now&&!now.length,()=>{ now=now&&!now.length?null:[]; }));
    draw(); return {box,value:()=>!now?"":now.length?now.join(","):"none"};
  }
  /* A first idea to look over, never saved by itself: the café's own food lists first, then what is in the recipe */
  const RISK=/\b(egg|sausage|bacon|ham|gammon|chorizo|nduja|chicken|turkey|beef|steak|pork|pig|lamb|goat|mince|duck|meatball|burger|prawn|crab|mussel|fish|cod|haddock|salmon|tuna|sardine|rice)(?:e?s)?\b/g;
  /* "None" is only ever suggested when every single thing in the dish is one of these, or is on the cooking list by itself */
  const PLAIN=/\b(bread|sourdough|loaf|hovis|brioche|waffles?|butter|jam|conserve|honey|syrup|chutney|nutella|sugar|salt|olive oil|chives|limes?|lemons?|avocados?|bananas?)\b/g, BUN=/brioche burger bun/i;
  /* sizes, makes and the like. Anything else left over in the name means it isn't plain: "bread sauce", "butter bean stew" */
  const FILL=/\b(\d+[a-z]*|(oct|nov|dec|jan)\d*|price|catering|house|country|white|large|tin|sliced|best|of|both|thick|plain|burger|bun|st|pierre|belgian|waffle\d*pk|salted|unsalted|maldon|sea|flakes|bonne|maman|raspberry|strawberry|mini|jar|kirkland|maple|tomato|hass|icing|s|spoon|cl)\b/g, plain=n=>{ const t=n.toLowerCase(), cut=t.replace(PLAIN," "); return cut!==t&&!/[a-z]/.test(cut.replace(FILL," ")); };
  function suggest(r){
    const hit=L.filter(l=>typed(l).some(c=>isIt(r,c.text))); if(hit.length) return {v:hit,why:"The same as your food lists now."}; if(!(r.lines||[]).length) return null;
    const goods=[], went=new Set(); let lost=false; (function walk(x){ (x.lines||[]).forEach(n=>{ if(n.k==="x") return goods.push(n.n||""); const o=n.k==="r"?recById(n.id):ingById(n.id); if(!o){ lost=true; return; } if(n.k==="i") goods.push(o.name); else if(!went.has(o.id)){ went.add(o.id); if(!(o.lines||[]).length) lost=true; walk(o); } }); })(r);
    const risk=n=>[...n.replace(BUN,"bun").toLowerCase().matchAll(RISK)].map(m=>m[1]), found=[...new Set(goods.flatMap(risk))], all=norm(called(r)+" "+goods.join(" ")).split(" "), have=typed("cook").filter(c=>norm(c.text)&&norm(c.text).split(" ").every(w=>all.includes(w))), by=f=>have.some(c=>norm(c.text).split(" ").includes(f)), open=found.filter(f=>!by(f)), and=A=>A.join(", ").replace(/, ([^,]*)$/," and $1");
    if(open.length) return {v:null,why:"It has "+and(open)+" in it, and isn’t on your food lists now. Please choose."}; /* never guessed */
    if(lost||goods.some(n=>!risk(n).length&&!plain(n))) return null;
    return {v:[],why:found.length?"“"+and(have.map(c=>c.text))+"” is already on the cooking list by itself.":"Only bread, spreads and the like in its recipe."};
  }
  const left=()=>dishes().filter(r=>onMenu(r)&&!of(r)).length, picks=new Map(); let whose=null; /* answers not saved yet, kept until somebody else signs in */
  let busy=false;
  const str=v=>!v?"":v.length?v.join(","):"none";
  async function send(ids){
    if(busy) return; busy=true; render(true); let n=0;
    for(let i=0;i<ids.length;i+=10){ const part=ids.slice(i,i+10), set={}; part.forEach(id=>{ const p=picks.get(id); set[id]={to:p.to,was:p.was}; }); if(!await save([{op:"probesSet",set}])) break; part.forEach(id=>picks.delete(id)); n+=part.length; }
    busy=false; render(true); if(n===ids.length) toast(n===1?"Saved":"Saved for "+n+" dishes");
  }
  function page(){
    const back=()=>S.ck.from==="menu"?go("menu","onmenu"):Simple.on()?Simple.checks():goHome(); if(!mayBuild()) return [crumb("Temperature checks for each dish","",back),el("p",{class:"muted",text:"Only a director can choose these."})];
    if(whose!==S.me.id){ picks.clear(); whose=S.me.id; }
    const D=dishes().filter(onMenu).sort((a,b)=>called(a).localeCompare(called(b))), ideas=new Map(), done=D.filter(of); D.forEach(r=>{ if(!of(r)) ideas.set(r.id,suggest(r)); }); const ask=r=>{ const i=ideas.get(r.id); return i&&i.v?1:0; }, todo=D.filter(r=>!of(r)).sort((a,b)=>ask(a)-ask(b)); /* the ones only a person can answer come first */
    const row=r=>{ const was=String(r.probes||""), idea=ideas.get(r.id)||null, p=picks.get(r.id); if(p&&(p.was!==was||p.idea)) picks.delete(r.id); /* a suggestion is worked out again each time, so it never outlives a change to the recipe */ if(!picks.has(r.id)&&idea&&idea.v) picks.set(r.id,{to:str(idea.v),was,idea:true});
      const now=picks.get(r.id), v=now?now.to==="none"?[]:now.to?now.to.split(","):null:of(r), k=picker(v,()=>{ const to=k.value(); to===was&&was?picks.delete(r.id):picks.set(r.id,{to,was}); render(true); });
      return el("div",{class:"dcrow","data-dish":r.id},el("div",{class:"label",text:called(r)}),idea&&el("div",{class:"small muted",text:!idea.v?idea.why:"Suggested: "+(idea.v.length?idea.v.map(x=>NAME[x].toLowerCase()).join(", "):"none")+". "+idea.why}),!idea&&!of(r)&&el("div",{class:"small muted",text:"No suggestion, so please choose."}),of(r)&&now&&!now.to&&el("div",{class:"small muted",text:"Tick at least one, or “None of these”. It still has: "+say(r)+"."}),k.box); };
    const A=todo.map(row), B=done.map(row), ready=D.map(r=>r.id).filter(id=>picks.has(id)&&picks.get(id).to);
    return [crumb("Temperature checks for each dish",todo.length?todo.length+" to choose":"All chosen",back),el("p",{class:"muted",text:"Tick the checks each dish needs. Only ticked dishes come up in those checks. The suggestions are only a start, so look at each one before you save."}),
      section("To choose",todo.length,A,"Every dish on the menu has its checks chosen."),done.length>0&&el("details",{class:"more","data-k":"dcdone"},el("summary",{text:"Already chosen ("+done.length+")"}),section("Already chosen",done.length,B,"")),
      ready.length>0&&el("button",{class:"btn savefab",type:"button",disabled:busy,text:busy?"Saving…":ready.length===1?"Save 1 dish":"Save these "+ready.length+" dishes",onclick:()=>send(ready)})].filter(Boolean);
  }
  const open=from=>ck({page:"dishes",from}), button=from=>mayBuild()&&btnTo("Temperature checks"+(left()?" ("+left()+" to choose)":""),()=>open(from));
  return {items,more,unset,off,offs,flip,picker,of,say,page,open,button,suggest,left};
})();
