"use strict";
/* ---- The 4-digit PIN behind “Show figures” ----
   The server checks it, so it is never on this device. Once it's right, figures can be shown for two minutes, however many times HQ is hidden and shown by leaving it and coming back. Then they hide and it asks again.
   Pressing “Hide figures”, locking HQ, or changing who is signed in ends the two minutes early. Practice figures are made up, so practice never asks. */
const FigPin=(()=>{
  const FOR=2*60*1000; let until=0, tick=0, box=null;
  const open=()=>Date.now()<until&&until-Date.now()<=FOR; /* a clock put back can't make it last longer */
  /* called by showFigs, the one place figures go on or off */
  function shown(on){ clearInterval(tick); if(!on){ document.dispatchEvent(new Event("figshidden")); return; } if(!open()) until=Date.now()+FOR; tick=setInterval(look,500); }
  /* Time's up. Someone in the middle of typing on a page gets to finish the number first. A box that shows money shuts, unless something typed in it would be lost. */
  function look(){
    if(!S.figs){ clearInterval(tick); return; } if(open()) return;
    const a=document.activeElement, on=a&&a.closest&&a.closest("#main")&&/INPUT|TEXTAREA|SELECT/.test(a.tagName); if(on&&Date.now()-lastTouch<5000) return; if(on) a.blur();
    until=0; showFigs(false); /* parts of a box that can hide by themselves do it here, so the box can stay */
    if(!S.practice&&$("dlg").open&&!Typed.dirty()&&/£\s?\d/.test($("dlg").innerText)){ closeDlg(); toast("Two minutes are up, so the figures are hidden."); }
  }
  function shut(){ if(box&&box.open) box.close(); }
  function end(){ until=0; S.figs=false; clearInterval(tick); shut(); } /* also on the way in and out of practice, so real figures never show without the PIN */
  function hide(){ end(); showFigs(false); }
  /* then: what to do once they show, when the button was inside a box */
  function show(then){
    const go=()=>{ showFigs(true); if(then) then(); };
    if(S.practice||open()) return go(); if(S.figPin) return enter(go);
    if(S.view){ toast("Go back to being you first, then choose your figures PIN."); return; } choose(go);
  }
  /* Part of a box that only shows while figures do. make gives what goes in it. It hides and comes back by itself, and anything typed in it stays.
     say can be a function, for words that depend on what was typed. need asks for the PIN when something hidden has to be put right. */
  function cover(say,make){
    const n=el("div",{class:"stack figcover"}), draw=()=>n.replaceChildren(...[figs()?make():el("div",{class:"hush"},el("p",{class:"muted",text:typeof say==="function"?say():say}),btnTo("Show figures",()=>show(draw)))].flat(4).filter(Boolean));
    const late=()=>{ if(n.isConnected) draw(); else document.removeEventListener("figshidden",late); }; document.addEventListener("figshidden",late); draw();
    n.need=x=>{ if(!figs()) show(()=>{ draw(); if(x) x.focus(); }); }; return n;
  }
  const pin=(max,now)=>el("input",{type:"password",inputmode:"numeric",autocomplete:now||"off",maxlength:String(max)});
  /* its own box, so one already open underneath keeps what was typed in it */
  function put(title,body,first){
    if(!box){ box=el("dialog",{id:"figDlg"}); box.addEventListener("click",e=>{ if(e.target===box) box.close(); }); document.body.append(box); }
    box.replaceChildren(el("div",{class:"dlg"},el("h2",{text:title}),body)); if(!box.open) box.showModal(); first.focus();
  }
  const bar=(...b)=>el("div",{class:"bar"},b,el("button",{class:"btn quiet",type:"button",text:"Cancel",onclick:shut}));
  function enter(go){
    const n=pin(4), ok=el("button",{class:"btn",type:"button",text:"Show for 2 minutes"}); let busy=false;
    const send=async()=>{ if(busy) return; const v=n.value.trim(); if(!/^\d{4}$/.test(v)){ toast("Type your 4 numbers."); n.focus(); return; }
      busy=ok.disabled=true; const r=await Hub.ask({do:"figCheck",pin:v}); busy=ok.disabled=false; if(!ok.isConnected||!box.open) return; if(!r){ n.value=""; n.focus(); return; } shut(); go(); };
    ok.addEventListener("click",send); n.addEventListener("input",()=>{ if(n.value.length===4) send(); }); n.addEventListener("keydown",e=>{ if(e.key==="Enter") send(); });
    put("Show figures",[el("p",{class:"muted",text:"They stay on for 2 minutes, then hide."}),Who.box("Your 4-digit figures PIN",n),bar(ok,!S.view&&el("button",{class:"btn ghost",type:"button",text:"Forgotten it?",onclick:()=>choose(go)}))],n);
  }
  function choose(go){
    const old=pin(12), a=pin(4,"new-password"), b=pin(4,"new-password"), ok=el("button",{class:"btn",type:"button",text:"Save figures PIN"});
    const send=async()=>{ if(ok.disabled) return; const v=a.value.trim();
      if(!old.value.trim()){ toast("Type the PIN you sign in with."); old.focus(); return; } if(!/^\d{4}$/.test(v)){ toast("Your figures PIN needs to be 4 numbers."); a.focus(); return; } if(v!==b.value.trim()){ toast("The two figures PINs don’t match."); b.focus(); return; }
      ok.disabled=true; const r=await Hub.ask({do:"figSet",old:old.value.trim(),pin:v}); ok.disabled=false; if(r) S.figPin=true; if(!ok.isConnected||!box.open||!r) return; shut(); if(go) go(); toast("Your figures PIN is saved"); };
    ok.addEventListener("click",send); [old,a,b].forEach(x=>x.addEventListener("keydown",e=>{ if(e.key==="Enter") send(); }));
    put(S.figPin?"Change your figures PIN":"Choose your figures PIN",[el("p",{class:"muted",text:"4 numbers, just for showing sales, pay and takings. It’s only yours, and nobody can look it up."}),Who.box("The PIN you sign in with",old),Who.box("New figures PIN",a),Who.box("New figures PIN again",b),bar(ok)],old);
  }
  /* in the pop-up behind your name */
  const row=()=>who()&&lvl()>=2&&!S.practice&&!S.view&&!S.gate?el("button",{class:"row pinrow",type:"button",onclick:()=>{ closeDlg(); choose(); }},el("span",{class:"grow label",text:S.figPin?"Change your figures PIN":"Choose your figures PIN"}),el("span",{class:"chev","aria-hidden":"true",text:"›"})):null;
  return {show,hide,cover,end,shown,open,row};
})();
