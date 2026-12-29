"use strict";
/* ---- Who can use HQ yet ----
   At the top of a director's home page: a switch for each person, so HQ can be shown to people one at a time. The server decides (src/staffon.js). This draws the switches and leaves people who are off out of the names to tap.
   Directors have no switch, because they are always on. */
const StaffOn=(()=>{
  const first=n=>n.split(" ")[0], KEY="tbn-staffon", can=()=>lvl()>=2&&!S.gate&&!S.practice&&!S.view&&!Look.on(), crew=()=>S.team.filter(m=>m.role!=="Director");
  const inHQ=()=>S.team.filter(m=>!m.off), isOff=id=>!!(S.team.find(m=>m.id===id)||{}).off;
  const folded=()=>{ try{ return localStorage.getItem(KEY)==="shut"; }catch(e){ return false; } }, fold=v=>{ try{ localStorage.setItem(KEY,v?"shut":"open"); }catch(e){} };
  const say=m=>m.off?"Off":m.hello?"On, welcome code waiting":m.pinHash?"On":"On, no PIN yet";
  const set=(who,on)=>save([{op:"staffOn",who:who,on:on}]);
  /* Someone with no PIN goes straight on to their welcome code, which is what they need next */
  let at="", me=""; /* at: the switch just pressed, so a redraw gives the keyboard its place back */
  async function flip(m,on){
    at=m.id; me=S.me.id; setTimeout(()=>{ if(at===m.id) at=""; },5000);
    if(!await set(m.id,on)){ render(); return; } if(!can()||S.me.id!==me) return;
    if(on&&!m.pinHash){ if(S.tab==="home"&&!$("dlg").open) Welcome.invite(m); else toast(first(m.name)+" is on. Make their welcome code when you’re ready"); } else toast(on?first(m.name)+" can sign in now":first(m.name)+" is switched off and can’t sign in");
  }
  function row(m){
    const b=el("input",{type:"checkbox",role:"switch",checked:!m.off,"aria-label":"HQ for "+m.name,onchange:e=>{ e.target.disabled=true; flip(m,e.target.checked); }});
    if(at===m.id) queueMicrotask(()=>{ if(b.isConnected&&document.activeElement===document.body) b.focus({preventScroll:true}); });
    return el("div",{class:"onrow"},el("div",{class:"grow"},el("div",{class:"label",text:m.name}),el("div",{class:"small muted",text:say(m)}),!m.off&&!m.pinHash&&el("button",{class:"onpin",type:"button","aria-label":(m.hello?"New code for ":"Make a code for ")+m.name,text:m.hello?"New code":"Make a code",onclick:()=>Welcome.invite(m)})),el("label",{class:"sw"},b,el("span")));
  }
  const all=(L,on)=>confirmDlg(on?"Switch everyone on?":"Switch everyone off?",on?"Everyone goes back on the login page. Anyone with no PIN may need a welcome code from you first.":"Only directors can sign in until you switch people back on, and anyone signed in now is signed out. The daily checks still need doing, so use the paper sheet or fill them in yourself. Nothing already saved is deleted.",on?"Switch on":"Switch off",async()=>{ if(await set(L.map(m=>m.id),on)) toast(on?"Everyone is on":"Everyone is off"); });
  function card(){
    const L=crew(); if(!can()||!L.length) return null; const on=L.filter(m=>!m.off), off=L.filter(m=>m.off);
    return el("details",{class:"card staffon","data-k":"staffon",open:!folded(),ontoggle:e=>{ if(e.target.isConnected) fold(!e.target.open); }},el("summary",null,el("h3",{text:"Who can use HQ"}),el("span",{class:"count",text:on.length+" of "+L.length+" on"})),
      el("p",{class:"in small muted",text:"Switch someone on when you’re ready to show them. Anyone who is off can’t sign in, and nothing of theirs is lost. Directors are always on."}),el("div",{class:"ongrid"},L.map(row)),
      el("div",{class:"cardf"},off.length>0&&btnTo("Switch everyone on",()=>all(off,true)),on.length>0&&btnTo("Switch everyone off",()=>all(on,false))));
  }
  const tag=m=>m.off?el("span",{class:"tag plain",text:"Switched off"}):null;
  return {card,inHQ,isOff,tag};
})();
