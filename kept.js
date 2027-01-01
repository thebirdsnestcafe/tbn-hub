"use strict";
/* ---- What this phone or tablet keeps for when the connection drops ----
   What the owners agreed to on 29 December 2026: the allergen list and staff names only. So each dish keeps its name, section, allergens and whether it was checked, and each person keeps a first name and the heading it sits under.
   Never anything else: no recipes, amounts, prices, notes, records, rota or HR. If a dish has a note, only the fact that there is one is kept.
   It is written again every time HQ hears from the Google Sheet, and taken off when this device needs the café code again. Practice and View as never touch it. */
const Kept=(()=>{
  const KEY="tbn-kept", V=1, SLOW=15000; let from=0, timer=0, up=false;
  const get=()=>{ try{ const k=JSON.parse(localStorage.getItem(KEY)||"null"); return k&&k.v===V&&k.at>0&&Array.isArray(k.dishes)&&Array.isArray(k.names)?k:null; }catch(e){ return null; } };
  const drop=()=>{ try{ localStorage.removeItem(KEY); }catch(e){} };
  function keep(){
    from=0; up=false; if(S.practice||S.as||S.view) return;
    const dishes=allergenItems().map(d=>({n:d.name,s:Alg.secOf(d),c:d.contains,m:d.may,ok:d.checked===true,w:d.waits.length>0,note:!!String(d.notes||"").trim()})), names=StaffOn.inHQ().filter(TwoStep.shown).map(m=>({n:m.name.trim().split(/\s+/)[0],g:Who.of(m)}));
    try{ localStorage.setItem(KEY,JSON.stringify({v:V,at:Date.now(),dishes,names})); }catch(e){ drop(); } /* no room: better nothing than an old list */
  }
  const when=at=>new Date(at).toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"})+", "+time(at);
  const line=()=>{ const k=!S.gate&&!S.practice&&!S.view&&get(); return k?" Last updated "+when(k.at)+".":""; };
  const SORRY="No connection, so nobody can sign in. Write checks and temperatures on the paper sheet until it’s back.";
  function tap(n){ openDlg("You can’t sign in yet",[el("p",{text:"Signing in needs the connection, "+n+"."}),el("p",{text:"Use the paper sheet for checks and temperatures until it’s back. HQ opens by itself when it can."})],[
    el("button",{class:"btn",type:"button",text:"Try again",onclick:()=>{ closeDlg(); Hub.hello(); }}),el("button",{class:"btn quiet",type:"button",text:"Close",onclick:closeDlg})]); }
  function row(d){ const t=Alg.says({contains:d.c,may:d.m,checked:d.ok});
    return el("div",{class:"row wrap"},el("span",{class:"grow"},el("span",{class:"label",text:d.n}),el("span",{class:"small muted keptsay",text:t[0]}),t[1]&&el("span",{class:"small muted keptsay",text:t[1]}),d.note&&el("span",{class:"small keptsay",text:"There’s a note about this one that isn’t kept here. Ask the kitchen."})),
      !d.ok&&el("span",{class:"tag warn",text:"Not checked"}),d.w&&el("span",{class:"tag plain",text:"Waiting for sign-off"})); }
  /* The page shown instead of "Opening HQ…" when HQ can't get through. null when there is nothing to show, or it's too soon to say. */
  function view(){
    const was=up; up=false; if(S.gate!=="loading"||S.me||S.practice||S.as||S.view) return null; if(!from) from=Date.now();
    if(!S.offline&&Date.now()-from<SLOW){ clearTimeout(timer); timer=setTimeout(()=>{ if(S.gate==="loading") render("bg"); },SLOW-(Date.now()-from)+50); return null; }
    const k=get(); if(!k) return null; up=true; if(!was) requestAnimationFrame(()=>window.scrollTo(0,0)); /* the page before may have been scrolled down, which would hide the date */ const days=Math.floor((Date.now()-k.at)/864e5), un=k.dishes.filter(d=>!d.ok).length;
    const secs=Alg.SECTIONS.concat("Everything else").map(t=>[t,k.dishes.filter(d=>d.s===t).sort((a,b)=>a.n.localeCompare(b.n))]).filter(x=>x[1].length);
    return [el("div",{class:"kept"},el("h2",{class:"kepth",text:S.offline?"No connection":"HQ is slow to open"}),el("p",{class:"muted",text:"This is the allergen list this device kept. HQ opens by itself when it gets through. Until then nobody can sign in, so use the paper sheet for checks and temperatures."}),AlgPdf.button(),
      el("div",{class:"banner keptwarn"},el("b",{class:"keptat",text:"Last updated "+when(k.at)}),days>=1&&el("p",{text:"That’s "+(days===1?"a day":days+" days")+" old."}),el("p",{text:"It may have changed. Ask the kitchen and read the packets before you answer a customer."})),
      un?el("p",{class:"banner",text:un+" of the "+k.dishes.length+" "+(un===1?"hasn’t":"haven’t")+" been checked against the labels, so a blank there doesn’t mean free from."}):null,
      Alg.kitchen(),
      el("h2",{text:"Allergens on the menu"}),secs.length?secs.map(([t,L])=>el("section",{"data-sec":t},el("h3",{text:t}),el("div",{class:"sheet"},L.map(row)))):el("p",{class:"banner",text:"Nothing was on the menu. Read the packet of every ingredient before you answer a customer."}),
      k.names.length?[el("h2",{text:"Signing in"}),el("p",{class:"muted",text:"Signing in needs the connection. Use the paper sheet until it’s back."}),Who.names(k.names.map(p=>({name:p.n,under:p.g})),"door",m=>el("button",{class:"btn ghost",type:"button",onclick:()=>tap(m.name)},el("span",{class:"av","aria-hidden":"true",text:m.name[0]}),el("span",{class:"nm",text:m.name})))]:null)];
  }
  return {keep,drop,view,line,list:get,SORRY};
})();
