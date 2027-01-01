"use strict";
/* ---- Every fridge and freezer on one page ----
   One number box each and one Save. To go back to opening them one at a time, put window.TBN_FRIDGES="each"; in config.js. Both ways write exactly the same records.
   Numbers wait on this device until Save is pressed, each person's kept apart from everyone else's, so they survive a lock and can never go down under the next person's name.
   Each number keeps the time it was typed. A blank box is never saved. */
const Fridges=(()=>{
  const KEY="tbn-temps", on=()=>window.TBN_FRIDGES!=="each"&&!(S.me&&S.me.look); let prac={};
  /* What is waiting: {person: {name, days: {day: {tm, a: {fridge: {v, minus, did, at}}}}}}. Practice numbers are never kept on the device. */
  function all(){ if(S.practice) return prac; try{ const x=JSON.parse(Dev.getItem(KEY)||"{}"), old=dayKey(daysAgo(7)); for(const p in x){ for(const d in x[p].days) if(d<old) delete x[p].days[d]; if(!Object.keys(x[p].days).length) delete x[p]; } return x; }catch(e){ return {}; } }
  function keep(x){ if(S.practice){ prac=x; return; } try{ Object.keys(x).length?Dev.setItem(KEY,JSON.stringify(x)):Dev.removeItem(KEY); }catch(e){} }
  const has=a=>!!(a&&String(a.v||"").trim());
  const mine=day=>{ const w=who(), p=w&&all()[w.id]; return p&&p.days[day]||{a:{}}; };
  function change(w,day,fn){ const x=all(), p=x[w.id]=x[w.id]||{name:w.name,days:{}}, d=p.days[day]=p.days[day]||{a:{}}; p.name=w.name; fn(d); for(const id in d.a) if(!has(d.a[id])) delete d.a[id]; if(!Object.keys(d.a).length) delete p.days[day]; if(!Object.keys(p.days).length) delete x[w.id]; keep(x); }
  const isOff=(u,day)=>!!enOf(day)["n_"+u.id], minusOf=(u,a)=>a&&a.minus!==undefined?a.minus:u.type==="freezer";
  const value=(u,a)=>{ let v=degIn(a&&a.v); if(v===null) return null; if(minusOf(u,a)&&v>0) v=-v; return Math.round(v*10)/10; };
  /* Which time round a fridge is due for: 1, 2, or 0 for nothing yet. The second counts from two hours after the first. */
  function due(u,day){ const r=readings("temps",u.id,day), n=DayGaps.rounds(r.map(e=>e.at)); return !n?1:n<2&&(day!==today()||Date.now()-r[0].at>=DayGaps.APART)?2:0; }
  const inUse=day=>S.units.filter(u=>!isOff(u,day)), typed=day=>{ const a=mine(day).a; return inUse(day).filter(u=>has(a[u.id])); };

  /* Everything typed goes in one press. If one number can't go, none do, so a reading that's out of range can't be left behind without anybody noticing. */
  async function save(day,then){
    const w=who(); if(!w){ needWho(()=>save(day,then)); return false; }
    const d=mine(day), L=typed(day), stop=(u,what,msg)=>{ closeDlg(); if(S.ck.page!=="list"||S.ck.list!=="temps"||S.ck.day!==day) openList(day,"temps"); toast(msg); const n=document.querySelector('[data-'+what+'="'+(u?u.id:"")+'"]'); if(n){ n.scrollIntoView({block:"center"}); n.focus({preventScroll:true}); } return false; };
    if(!L.length){ toast("Type a temperature first."); return false; }
    const out=[];
    for(const u of L){ const a=d.a[u.id], v=value(u,a); if(v===null) return stop(u,"temp","Type the temperature of "+u.name+" as a number."); if(v<-40||v>250) return stop(u,"temp","That number for "+u.name+" doesn’t look right.");
      const s=judge(u.type,v); if(s==="fail"&&!DayGaps.says(a.did)) return stop(u,"did","Say what you did about "+u.name+", in words.");
      let at=a.at; if(dayKey(new Date(at))!==day){ if(!d.tm) return stop(null,"tm","Put in the time these were taken."); const [h,m]=d.tm.split(":").map(Number), t=keyDate(day); t.setHours(h,m,0,0); at=t.getTime(); }
      const e={kind:"temp",unit:u.id,label:u.name,type:u.type,value:v,status:s}; if(s==="fail") e.action=a.did.trim(); out.push({u,a,key:"t_"+u.id+"_"+a.at,at:Math.min(at,Date.now()),e}); }
    const en=(S.days[day]=S.days[day]||{day:day,entries:{}}).entries;
    out.forEach(x=>{ en[x.key]=Object.assign({},x.e,{by:w.name,byId:w.id,at:x.at}); S.ckOpen.delete(day+"temps"+x.u.id); }); change(w,day,b=>out.forEach(x=>{ delete b.a[x.u.id]; }));
    const mode=Dev.mode(), p=Hub.save(out.map(x=>({op:"entry",key:x.key,day:day,typed:true,data:x.e,at:x.at}))); if(document.activeElement) document.activeElement.blur(); render(); if(then) then();
    const left=inUse(day).filter(u=>due(u,day)).length; toast((out.length===1?"1 temperature saved.":out.length+" temperatures saved.")+(left?" "+left+" still to do.":"")); if(!left&&!then) window.scrollTo(0,0);
    const res=await p, bad=out.filter((x,i)=>!res[i].ok); if(!bad.length) return true;
    /* Not saved: the numbers go back in their boxes, for the person who typed them */
    if(Dev.mode()===mode){ const now=(S.days[day]||{entries:{}}).entries; bad.forEach(x=>{ delete now[x.key]; }); change(w,day,b=>{ if(d.tm&&!b.tm) b.tm=d.tm; bad.forEach(x=>{ if(!has(b.a[x.u.id])) b.a[x.u.id]=x.a; }); }); render(); }
    toast(res.find(r=>!r.ok).message||"Couldn’t save. Try again."); return false;
  }

  function page(day){
    const D=mine(day), units=S.units, w=who(), boxes=[], count=el("p",{class:"frcount","aria-live":"polite"}), slot=el("div"), head=el("div",{class:"frhead"},count);
    const others=Object.entries(all()).filter(([id,p])=>(!w||id!==w.id)&&p.days[day]).map(([,p])=>{ const n=Object.keys(p.days[day].a).length; return p.name.split(" ")[0]+" typed "+n+(n===1?" number":" numbers")+" here and hasn’t saved "+(n===1?"it":"them")+". Only "+p.name.split(" ")[0]+" can save "+(n===1?"it":"them")+"."; });
    const edit=(u,k,v)=>{ change(who(),day,b=>{ const a=b.a[u.id]=Object.assign({},b.a[u.id]); a[k]=v; if(k!=="did"||!a.at) a.at=Date.now(); }); };
    function tally(){
      const T=new Set(typed(day).map(u=>u.id)), need=inUse(day).filter(u=>due(u,day)), blank=need.filter(u=>!T.has(u.id)).length, r1=inUse(day).flatMap(u=>{ const r=readings("temps",u.id,day); return r.length&&DayGaps.rounds(r.map(e=>e.at))<2?[r[0].at+DayGaps.APART]:[]; }).sort((a,b)=>a-b);
      const warm=inUse(day).filter(u=>{ const r=readings("temps",u.id,day); return r.length&&r[r.length-1].status!=="ok"&&!T.has(u.id); }).length, redo=warm===1?"1 is outside its target. Check it again":warm+" are outside their target. Check them again";
      count.textContent=!inUse(day).length?"Every one is marked as not in use":need.length?(blank?blank+" left to fill in":"All filled in. Now press Save"):T.size?"Now press Save":warm?redo:r1.length?"All done for now. The second check counts from "+time(r1[0]):"Both checks are done"; count.dataset.short=need.length?(blank?blank+" left":"All filled in"):T.size?"Press Save":warm?warm+" to recheck":"Done"; count.classList.toggle("ok",!blank&&(T.size>0||!warm)); if(typeof Stay!=="undefined") Stay.tell();
      slot.replaceChildren(...(T.size?[el("button",{class:"btn savefab",type:"button",text:"Save "+T.size+(T.size===1?" temperature":" temperatures"),onclick:()=>save(day)})]:need.length||warm?[el("button",{class:"btn savefab idle",type:"button",text:"Save",onclick:()=>save(day)})]:[]));
    }
    const next=from=>{ const i=boxes.indexOf(from), n=boxes.slice(i+1).find(b=>!b.closest("[hidden]")&&(b.dataset.did!==undefined||!b.value)); if(n){ n.focus(); n.scrollIntoView({block:"center",behavior:"smooth"}); } else { from.blur(); const s=slot.firstChild; if(s) s.focus(); } };
    const keys=e=>{ if(e.key!=="Enter") return; e.preventDefault(); next(e.target); }, ask=e=>{ if(!who()){ e.target.blur(); needWho(()=>render()); } };
    function box(u,again){
      const a0=D.a[u.id]||{}, verdict=el("p",{class:"muted small","aria-live":"polite",id:"fv-"+u.id}), did=el("textarea",{maxlength:"400",rows:"2",enterkeyhint:"next","data-did":u.id,onkeydown:keys}), didW=el("label",{class:"f",hidden:true},el("span",{text:"What did you do about it?"}),did), old=el("p",{class:"small muted"});
      const val=el("input",{type:"text",inputmode:"decimal",enterkeyhint:"next",autocomplete:"off",maxlength:"10","aria-label":u.name+" temperature, °C","aria-describedby":"fv-"+u.id,"data-temp":u.id,onkeydown:keys,onfocus:ask}); val.value=a0.v||""; did.value=a0.did||"";
      const sign=el("button",{class:"frsign",type:"button",onclick:()=>{ if(!who()) return needWho(()=>render()); minus=!minus; const v=val.value.replace(/^\s*[-−]\s*/,""); if(v!==val.value) val.value=v; if(v.trim()){ edit(u,"v",v); } edit2(); draw(); val.focus(); }}); let minus=minusOf(u,a0);
      const edit2=()=>{ if(has(mine(day).a[u.id])) edit(u,"minus",minus); };
      const draw=()=>{ const a={v:val.value,minus:minus}, v=value(u,a), s=v===null?"":judge(u.type,v); sign.textContent=minus?"−":"+"; sign.setAttribute("aria-label",u.name+": "+(minus?"below zero":"above zero")+". Tap to change"); sign.setAttribute("aria-pressed",String(minus));
        if(v===null) targetLine(verdict,u.type,null,"",val.value.trim()?"Type a number. Target: "+TARGET[u.type]:"Target: "+TARGET[u.type]); else targetLine(verdict,u.type,v,s,deg(v)+" is "+(s==="ok"?"fine. ":s==="warn"?"warmer than we want. Check again within the hour. ":"outside the safe limit. ")+"Target: "+TARGET[u.type]);
        didW.hidden=s!=="fail"; const at=(mine(day).a[u.id]||{}).at; old.textContent=at&&Date.now()-at>6e5?"Typed at "+time(at)+", not saved yet":""; old.hidden=!old.textContent; tally(); };
      val.addEventListener("input",()=>{ if(!who()) return; edit(u,"v",val.value); if(did.value) edit(u,"did",did.value); if(minus!==(u.type==="freezer")) edit2(); draw(); }); did.addEventListener("input",()=>{ edit(u,"did",did.value); }); boxes.push(val,did);
      return {node:el("div",{class:"frbox"},el("div",{class:"frin"},sign,val,el("span",{class:"frc","aria-hidden":"true",text:"°C"})),verdict,old,didW),draw};
    }
    /* In plain sight on every one, not behind the arrow */
    const more=u=>el("div",{class:"frmore"},el("button",{class:"btn quiet",type:"button",text:"Not in use today","aria-label":u.name+": not in use today",onclick:()=>{ if(needWho(()=>render())) off_([u]); }}),el("button",{class:"btn quiet link",type:"button",text:"Add one with another time","aria-label":u.name+": add one with another time",onclick:()=>readingDlg("temps",u,day)}));
    const draws=[], card=u=>{
      const off=enOf(day)["n_"+u.id], r=readings("temps",u.id,day), n=Math.min(2,ckDone("temps",u,day)), id=day+"temps"+u.id, open=S.ckOpen.has(id), last=r[r.length-1], again=last&&last.status!=="ok", gone=goneOf(day).filter(e=>e.unit===u.id&&e.kind==="temp");
      const name=el("span",{class:"uname",text:(u.type==="freezer"?"❄ ":"")+u.name});
      if(off) return el("div",{class:"unit frcard off"},el("div",{class:"frtop"},el("div",{class:"grow"},name),el("span",{class:"tag plain",text:"Not in use"})),el("p",{class:"small muted offwhy",text:(off.reason?off.reason+" · ":"")+stamp(off.by,off.at)}),el("button",{class:"btn quiet",type:"button",text:"Back in use","aria-label":u.name+" is back in use",onclick:()=>{ if(needWho(()=>render())) logEntry("n_"+u.id,null,{day:day}); }}));
      const b=due(u,day)||again||has(D.a[u.id])||open?box(u,again):null; if(b) draws.push(b.draw);
      return el("div",{class:"unit frcard"+(n===2?" done":"")},
        el("div",{class:"frtop"},el("button",{class:"grow",type:"button","aria-expanded":String(open),onclick:()=>{ open?S.ckOpen.delete(id):S.ckOpen.add(id); render(); }},name,el("span",{class:"chev","aria-hidden":"true",text:open?"⌃":"⌄"})),el("span",{class:"badge "+(n===2?"ok":"fail"),text:n+"/2"})),
        last&&!open&&el("p",{class:"small frlast"},el("b",{class:"deg "+last.status,text:deg(last.value)})," at "+time(last.at)+", "+last.by.split(" ")[0]+(again?". Check it again":"")),b&&b.node,n<2&&more(u),
        open&&el("div",{class:"unitb"},r.map(e=>readingRow("temps",u,e,day,false)),gone.map(e=>goneRow(e)),n===1&&day===today()&&el("p",{class:"notyet",text:"The second check counts from "+time(r[0].at+DayGaps.APART)+", two hours after the first"}),
          n===2&&more(u)));
    };
    const off_=xs=>offDlg(xs,xs.length===inUse(day).length&&xs.length>1,why=>xs.forEach(x=>logEntry("n_"+x.id,{kind:"off",list:"temps",unit:x.id,label:x.name+": not in use",reason:why,status:"ok"},{day:day})));
    const cards=units.map(card), rest=inUse(day).filter(u=>!readings("temps",u.id,day).length), gone=units.filter(u=>isOff(u,day)); draws.forEach(f=>f()); tally();
    const tm=el("input",{type:"time",value:D.tm||"","data-tm":"",onchange:e=>{ if(needWho(()=>render())&&Object.keys(mine(day).a).length) change(who(),day,b=>{ b.tm=e.target.value; }); else D.tm=e.target.value; }});
    if(day!==today()) slot.addEventListener("click",()=>{ if(tm.value&&typed(day).length) change(who(),day,b=>{ b.tm=tm.value; }); },true);
    return [...others.map(t=>el("p",{class:"banner",text:t})),head,day!==today()&&el("div",{class:"card in"},field("What time were these taken?",tm)),el("div",{class:"frgrid"},cards),
      el("div",{class:"bar frend"},rest.length>1&&el("button",{class:"btn quiet",type:"button",text:"None of the rest are in use",onclick:()=>{ if(needWho(()=>render())) off_(rest); }}),gone.length>1&&el("button",{class:"btn quiet",type:"button",text:"Bring them all back",onclick:()=>{ if(needWho(()=>render())) gone.forEach(u=>logEntry("n_"+u.id,null,{day:day})); }})),slot].filter(Boolean);
  }
  /* Leaving the page with numbers in the boxes */
  const here=()=>on()&&S.tab==="today"&&S.ck.page==="list"&&S.ck.list==="temps"&&canFill(S.ck.day)&&!!who()&&typed(S.ck.day).length>0;
  function leave(fn){ const day=S.ck.day, n=typed(day).length;
    openDlg("Save your temperatures?",el("p",{text:"You’ve typed "+n+(n===1?" temperature":" temperatures")+" and not saved "+(n===1?"it":"them")+"."}),[el("button",{class:"btn",type:"button",text:"Save now",onclick:()=>{ closeDlg(); save(day,fn); }}),el("button",{class:"btn quiet",type:"button",text:"Finish later",onclick:()=>{ closeDlg(); fn(); }}),cancelBtn()]); }
  /* On the Dashboard, so numbers that were typed and never saved aren't taken for done */
  function hint(){ const w=who(); if(!on()||!w) return null; const p=all()[w.id]; if(!p) return null; const days=Object.keys(p.days).filter(d=>canFill(d)&&typed(d).length).sort(); if(!days.length) return null; const n=typed(days[0]).length;
    return el("div",{class:"sheet"},ckRow("warn",n===1?"1 temperature isn’t saved yet":n+" temperatures aren’t saved yet",days[0]===today()?"You typed "+(n===1?"it":"them")+" today. Tap to finish":"You typed "+(n===1?"it":"them")+" for "+shortDate(days[0])+". Tap to finish",()=>openList(days[0],"temps"))); }
  return {on,page,here,leave,hint};
})();
