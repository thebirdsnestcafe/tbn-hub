"use strict";
/* ---- Each person's own colours ----
   Picked from the pop-up behind your name, saved to you, and used on any device you sign in on. When nobody is signed in, HQ goes back to café teal, so a shared iPad never keeps someone's choice.
   Red, amber and green mean the same in every scheme, so they aren't part of this. The colours are in colours.css. */
const Colours=(()=>{
  const LIST=[["teal","Café teal"],["blue","Sea blue"],["purple","Lavender"],["berry","Berry"],["grey","Stone grey"],["dark","Dark"]];
  const root=document.documentElement, metas=[...document.querySelectorAll('meta[name="theme-color"]')], first=metas.map(m=>m.content);
  let local=null, on=""; /* local: a choice that is still saving */
  const mine=()=>!S.me?"":local&&local.id===S.me.id?local.colour:S.me.colour||"";
  const night=()=>matchMedia("(prefers-color-scheme:dark)").matches, now=()=>on||(night()?"dark":"teal");

  function show(){
    if(S.practice&&S.me) return; /* trying HQ as someone made-up keeps your own colours */
    const c=mine(); if(c===on) return; on=c;
    if(c){ root.dataset.theme=c==="dark"?"dark":"light"; root.dataset.look=c; } else { delete root.dataset.theme; delete root.dataset.look; }
    const bg=c&&getComputedStyle(root).getPropertyValue("--bg").trim(); metas.forEach((m,i)=>{ m.content=bg||first[i]; }); /* the strip round the clock on a phone */
  }
  async function pick(c){
    const id=S.me.id, mark={id:id,colour:c}; local=mark; show(); draw();
    const r=(await Hub.save([{op:"colourSet",colour:c}]))[0]; if(local!==mark) return; /* they have picked another since */
    if(S.me&&S.me.id===id&&r&&r.ok) S.me.colour=c; local=null; show(); draw();
    if(S.me&&S.me.id===id&&!(r&&r.ok)) toast((r&&r.message)||"That didn’t save. Try again.");
  }
  function draw(){
    const box=document.querySelector("#dlg .looks"); if(!box) return; const at=box.contains(document.activeElement)?document.activeElement.dataset.c:null, cur=now();
    box.replaceChildren(...LIST.map(([c,name])=>el("button",{class:"look",type:"button","data-c":c,"aria-pressed":String(c===cur),onclick:()=>pick(c)},
      el("span",{class:"swatch","data-look":c,"aria-hidden":"true"},el("i",{class:"sw-nav"}),el("i",{class:"sw-top"}),el("i",{class:"sw-card"}),el("i",{class:"sw-btn"})),el("span",{class:"lookname",text:name}))));
    const auto=document.querySelector("#dlg .lookauto"); auto.hidden=!mine(); if(at!=null){ const b=box.querySelector('[data-c="'+at+'"]'); if(b) b.focus(); }
  }
  function open(){
    openDlg("Your colours",[el("p",{class:"muted",text:"This only changes HQ for you, wherever you sign in. Red and amber warnings stay the same."}),el("div",{class:"looks",role:"group","aria-label":"Colours"}),
      el("button",{class:"lookauto",type:"button",text:"Match this device’s light or dark setting instead",onclick:()=>pick("")})],[el("button",{class:"btn",type:"button",text:"Done",onclick:closeDlg})]); draw();
  }
  /* The way in, at the top of the pop-up behind your name */
  const row=()=>who()&&!S.practice&&!S.gate?el("button",{class:"row lookrow",type:"button",onclick:open},el("span",{class:"lookdot","aria-hidden":"true"}),el("span",{class:"grow label",text:"Your colours"}),el("span",{class:"small muted",text:LIST.find(x=>x[0]===now())[1]}),el("span",{class:"chev","aria-hidden":"true",text:"›"})):null;
  /* for the lock after a few quiet minutes, so this left open doesn't keep someone signed in */
  const shut=()=>{ if(!$("dlg").open||!document.querySelector("#dlg .looks")) return false; closeDlg(); return true; };
  return {show,open,row,shut,LIST};
})();
